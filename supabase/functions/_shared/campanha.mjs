/* ============================================================
   Fluxos em massa no /remarketing (pedido do Jimmy em 10/12/2026)

   "Selecionar contatos em massa para disparar fluxos agendados, com intervalo
   de disparo entre um e outro aleatório pra não dar problemas com a Meta."
   Quem manda é o iGreen Turbo: a função "remarketing" cria lá uma campanha de
   fluxo (a da tela Campanhas do Turbo), que manda uma pessoa por vez, com a
   espera sorteada entre o mínimo e o máximo e só nos dias e horas marcados.
   Aqui ficam só as regras, sem rede nem tela: conferir o pedido, estimar
   quanto tempo leva e traduzir o que o Turbo devolve.

   ES5 de propósito, como conversa.mjs: a função importa este arquivo e o
   build.js cola o conteúdo no script do painel, no lugar do marcador da
   campanha. Tudo começa com "camp"/"CAMP". Testes: tests/campanha.test.mjs.
   ============================================================ */

/* O Turbo recusa menos de 20 s e mais de 2 h por API (src/lib/campaign-api.ts lá). */
export var CAMP_INTERVALO_MIN = 20;
export var CAMP_INTERVALO_MAX = 7200;
/* Contatos por pedido de "add" no Turbo (cada um novo é conferido no WhatsApp). */
export var CAMP_LOTE = 50;
export var CAMP_MAX_PESSOAS = 3000;
export var CAMP_MAX_INICIO_DIAS = 180;
/* Começa calmo: de 2 a 5 minutos entre uma pessoa e a próxima, de segunda a sábado, das 9h às 19h. */
export var CAMP_PADRAO = { min_minutos: 2, max_minutos: 5, dias: [1, 2, 3, 4, 5, 6], hora_inicio: 9, hora_fim: 19, instancia: "pessoal" };
export var CAMP_DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export var CAMP_INSTANCIAS = ["pessoal", "carregador"];
var CAMP_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var BRT_MS = 3 * 3600e3; /* Brasília, sem horário de verão desde 2019 */

function campInteiro(v) {
  if (typeof v === "number" && isFinite(v) && Math.floor(v) === v) return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v);
  return null;
}

/* Data e hora digitadas (horário de Brasília) → ISO. "2026-12-11", "08:30". */
export function campInicioBR(data, hora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || "")) || !/^\d{2}:\d{2}$/.test(String(hora || ""))) return null;
  var t = Date.parse(data + "T" + hora + ":00-03:00");
  return isFinite(t) ? new Date(t).toISOString() : null;
}

/* Confere o pedido do compositor (intervalo em segundos). Devolve {ok, dados} ou {ok:false, erro}. */
export function campConferir(c, agora) {
  c = c || {};
  var nome = typeof c.nome === "string" ? c.nome.replace(/\s+/g, " ").trim().slice(0, 200) : "";
  if (!nome) return { ok: false, erro: "Dê um nome à campanha." };
  if (typeof c.fluxo_id !== "string" || !CAMP_UUID.test(c.fluxo_id)) return { ok: false, erro: "Escolha o fluxo." };
  if (CAMP_INSTANCIAS.indexOf(c.instancia) < 0) return { ok: false, erro: "Escolha por qual número sai." };
  var min = campInteiro(c.intervalo_min), max = campInteiro(c.intervalo_max);
  if (min === null || max === null) return { ok: false, erro: "Intervalo inválido." };
  if (min < CAMP_INTERVALO_MIN) return { ok: false, erro: "A espera mínima é de " + CAMP_INTERVALO_MIN + " segundos." };
  if (max < min) return { ok: false, erro: "A espera máxima tem que ser maior ou igual à mínima." };
  if (max > CAMP_INTERVALO_MAX) return { ok: false, erro: "A espera máxima é de 2 horas." };
  var dias = [];
  var lista = Array.isArray(c.dias) ? c.dias : [];
  for (var i = 0; i < lista.length; i++) {
    var d = campInteiro(lista[i]);
    if (d === null || d < 0 || d > 6) return { ok: false, erro: "Dia da semana inválido." };
    if (dias.indexOf(d) < 0) dias.push(d);
  }
  if (!dias.length) return { ok: false, erro: "Marque pelo menos um dia da semana." };
  dias.sort(function (a, b) { return a - b; });
  var hi = campInteiro(c.hora_inicio), hf = campInteiro(c.hora_fim);
  if (hi === null || hf === null || hi < 0 || hi > 23 || hf < 1 || hf > 24 || hi >= hf) return { ok: false, erro: "O horário de envio precisa começar antes de terminar." };
  var inicio = null;
  if (c.inicio_em) {
    var t = Date.parse(c.inicio_em);
    if (!isFinite(t)) return { ok: false, erro: "Data de início inválida." };
    if (t > agora + CAMP_MAX_INICIO_DIAS * 864e5) return { ok: false, erro: "O início pode ser marcado até 180 dias à frente." };
    if (t > agora + 60e3) inicio = new Date(t).toISOString();
  }
  var fluxoNome = typeof c.fluxo_nome === "string" ? c.fluxo_nome.trim().slice(0, 200) : "";
  return {
    ok: true,
    dados: { nome: nome, fluxo_id: c.fluxo_id.toLowerCase(), fluxo_nome: fluxoNome || null, instancia: c.instancia,
             intervalo_min: min, intervalo_max: max, dias: dias, hora_inicio: hi, hora_fim: hf, inicio_em: inicio }
  };
}

/* Quando cada envio cai, de "inicio" em diante, respeitando os dias e as horas (Brasília).
   O Turbo anda a fila uma vez por minuto: a espera real fica perto da média + 30 s. */
function campDentroDaJanela(t, dias, hi, hf) {
  for (var volta = 0; volta < 15; volta++) {
    var b = new Date(t - BRT_MS), h = b.getUTCHours() + b.getUTCMinutes() / 60;
    var meiaNoite = t - (((b.getUTCHours() * 60 + b.getUTCMinutes()) * 60 + b.getUTCSeconds()) * 1000 + b.getUTCMilliseconds());
    if (dias.indexOf(b.getUTCDay()) >= 0 && h < hf) return h >= hi ? t : meiaNoite + hi * 3600e3;
    t = meiaNoite + 864e5 + hi * 3600e3;
  }
  return t;
}
export function campEstimar(n, min, max, dias, hi, hf, inicio) {
  if (!n || !dias || !dias.length || !(hf > hi)) return null;
  var passo = ((min + max) / 2 + 30) * 1000;
  var t = campDentroDaJanela(inicio, dias, hi, hf), primeiro = t;
  for (var i = 1; i < n; i++) t = campDentroDaJanela(t + passo, dias, hi, hf);
  return { primeiro: primeiro, ultimo: t, por_dia: Math.max(1, Math.floor((hf - hi) * 3600e3 / passo)) };
}

/* "~2 a 5 min", "~45 s a 2 min" */
export function campEspera(seg) {
  if (seg < 60) return seg + " s";
  var m = Math.round(seg / 6) / 10;
  return (m === Math.floor(m) ? String(m) : String(m).replace(".", ",")) + " min";
}
export function campJanela(dias, hi, hf) {
  var nomes;
  var seq = dias.length > 2 && dias[dias.length - 1] - dias[0] === dias.length - 1;
  if (dias.length === 7) nomes = "todo dia";
  else if (seq) nomes = CAMP_DIAS[dias[0]] + " a " + CAMP_DIAS[dias[dias.length - 1]];
  else nomes = dias.map(function (d) { return CAMP_DIAS[d]; }).join(", ");
  return nomes + ", " + hi + "h às " + hf + "h";
}

/* O que o Turbo devolve → o espelho daqui. */
export function campStatusDoTurbo(s) {
  return { draft: "preparando", running: "rodando", paused: "pausada", completed: "concluida", cancelled: "cancelada" }[s] || null;
}
export function campPessoaDoTurbo(s) {
  return { sent: "enviado", failed: "falhou", skipped: "pulado", processing: "na_fila", pending: "na_fila" }[s] || null;
}
export function campAtiva(status) { return status === "preparando" || status === "rodando" || status === "pausada"; }

/* Selo da pessoa na lista: a campanha ativa em que ela espera vence; senão, o último envio.
   linhas = [{campanha_id, status, enviado_em}], campanhas = {id: {status, inicio_em, nome}}. */
export function campSelo(linhas, campanhas, agora) {
  var ativa = null, enviado = null, falhou = null;
  for (var i = 0; i < (linhas || []).length; i++) {
    var l = linhas[i], c = campanhas[l.campanha_id];
    if (!c) continue;
    if ((l.status === "pendente" || l.status === "na_fila") && campAtiva(c.status)) ativa = { l: l, c: c };
    else if (l.status === "enviado" && (!enviado || String(l.enviado_em) > String(enviado.l.enviado_em))) enviado = { l: l, c: c };
    else if (l.status === "falhou" && !falhou) falhou = { l: l, c: c };
  }
  if (ativa) {
    var t = ativa.c.inicio_em ? Date.parse(ativa.c.inicio_em) : 0;
    if (ativa.c.status === "pausada") return { tipo: "pausada", curto: "Fluxo pausado", titulo: "Na campanha \"" + ativa.c.nome + "\", pausada" };
    if (ativa.c.status === "preparando") return { tipo: "fila", curto: "Fluxo em preparo", titulo: "Entrando na campanha \"" + ativa.c.nome + "\"" };
    if (t > agora) return { tipo: "agendada", curto: "Fluxo a partir de " + campDiaHora(t), titulo: "Na campanha \"" + ativa.c.nome + "\"" };
    return { tipo: "fila", curto: "Fluxo na fila", titulo: "Na fila da campanha \"" + ativa.c.nome + "\"" };
  }
  if (enviado) return { tipo: "enviado", curto: "Fluxo enviado" + (enviado.l.enviado_em ? " " + campDiaHora(Date.parse(enviado.l.enviado_em)).split(" ")[0] : ""), titulo: "Recebeu o fluxo da campanha \"" + enviado.c.nome + "\"" };
  if (falhou) return { tipo: "falhou", curto: "Fluxo não saiu", titulo: "O fluxo da campanha \"" + falhou.c.nome + "\" não saiu" };
  return null;
}
/* "11/12 09:30" no horário de Brasília */
export function campDiaHora(t) {
  var b = new Date(t - BRT_MS), p = function (n) { return (n < 10 ? "0" : "") + n; };
  return p(b.getUTCDate()) + "/" + p(b.getUTCMonth() + 1) + " " + p(b.getUTCHours()) + ":" + p(b.getUTCMinutes());
}
