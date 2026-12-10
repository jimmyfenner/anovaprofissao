/* ================= REMARKETING DE LICENCIADOS (10/12/2026) =================
   Pedido do Jimmy: anovaprofissao.com.br/remarketing (e o botão Remarketing do /admin),
   só para o administrador. Quem está na rede dele no Escritório iGreen e não está ativo:
   licença vencida, cancelada, nunca ativada. Mostra o nível, se é direto dele ou de quem,
   a linha de patrocínio e o WhatsApp do balão do Escritório; dali ele abre a Conversa
   pelo iGreen Turbo (mensagem, áudio, vídeo, fluxo, agendamento), muda o status e
   escreve observações, que também vão para o contato no Turbo.

   Os dados chegam pelo favorito "Atualizar remarketing": clicado dentro do Escritório,
   abre esta página (#escritorio) e manda a rede lida lá (rmColetar, de
   painel/remarketing-coletor.js, colado pelo build antes deste arquivo). No navegador do
   app do Claude (e se a janela for bloqueada) o favorito lê na própria aba e volta para cá
   com a lista em window.name (#escritorio-aba). O servidor do site nunca fala com o Escritório.

   Usa as funções do painel ($, $$, esc, sb, CFG, DEMO, vista, mostrar, fmtNumero, fmtData,
   TEM_CONVERSA, cvAbrir, cvSeloHtml, cvPedirResumos, cvMotivo...). ES5, sem export. */

var RMK_ESCRITORIO = "https://escritorio.igreenenergy.com.br";
var RMK_STATUS = { novo: "Novo", contatado: "Contatado", em_conversa: "Em conversa", voltou: "Voltou", sem_retorno: "Sem retorno", descartado: "Descartado" };
var RMK_CAT = { vencida: "Licença vencida", cancelada: "Cancelada", nunca_ativou: "Nunca ativou", inativa: "Inativa", renovou: "Renovou" };
var RMK_PAGINA = 80;

var rmk = { lista: null, notas: {}, ultima: null, erro: null, aberto: null, mostrar: RMK_PAGINA, carregando: false, importando: null, ponte: null };

/* A lista que chega pela mesma aba (navegador do app do Claude, ou janela bloqueada): o favorito
   guarda a leitura em window.name e troca a aba do Escritório por esta página (#escritorio-aba).
   O window.name é lido e apagado logo ao abrir. Só grava sozinho quando a página veio do Escritório
   (document.referrer); vinda de outro lugar, pede confirmação, porque outro site também consegue
   deixar algo em window.name antes de mandar para cá. */
function rmkLerChegada(nome, referrer){
  if(typeof nome !== "string" || nome.indexOf('{"rmk":"rmk-dados-v1"') !== 0) return null;
  var o;
  try { o = JSON.parse(nome); } catch (e) { return null; }
  if(!o || !o.dados || !Array.isArray(o.dados.pessoas) || !o.dados.pessoas.length) return null;
  return { dados: o.dados, em: typeof o.em === "number" ? o.em : null, confiavel: String(referrer || "").indexOf(RMK_ESCRITORIO + "/") === 0 };
}
var rmkChegada = null;
try {
  if(String(window.name || "").indexOf('{"rmk":') === 0){ rmkChegada = rmkLerChegada(window.name, document.referrer); window.name = ""; }
} catch (e) { window.name = ""; }

/* ---------- função "remarketing" com o login ---------- */
function fnRmk(action, extra){
  return sb.auth.getSession().then(function(s){
    var t = s.data.session && s.data.session.access_token;
    return fetch(CFG.url + "/functions/v1/remarketing", {
      method: "POST",
      headers: {"Content-Type": "application/json", "apikey": CFG.anonKey, "Authorization": "Bearer " + t},
      body: JSON.stringify(Object.assign({action: action}, extra || {}))
    });
  }).then(function(r){
    return r.json().catch(function(){ return null; }).then(function(j){
      j = j && typeof j === "object" ? j : {};
      if(!r.ok && !j.error) j.error = r.status === 404 ? "A função do remarketing ainda não foi publicada." : "O servidor recusou o pedido (erro " + r.status + ").";
      return j;
    });
  }).catch(function(){ return {error: "Não consegui falar com o servidor agora. Confira a internet e tente de novo."}; });
}

/* ---------- nomes e textos ---------- */
function rmkNome(n){
  n = String(n || "").trim();
  if(n !== n.toUpperCase()) return n;
  return n.toLowerCase().split(/\s+/).map(function(p, i){
    return i > 0 && /^(da|de|do|das|dos|e)$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1);
  }).join(" ");
}
function rmkPrimeiro(n){ return rmkNome(n).split(" ")[0]; }
function rmkHoje(){ return new Date().toLocaleDateString("sv-SE", {timeZone: "America/Sao_Paulo"}); }
function rmkDias(d){ return d ? Math.round((Date.parse(rmkHoje()) - Date.parse(d)) / 864e5) : null; }
function rmkQuemTrouxe(p){
  if(p.direto) return "Direto seu";
  return "Nível " + (p.nivel || "?") + (p.patrocinador_nome ? " · de " + rmkNome(p.patrocinador_nome) : "");
}
function rmkSeloCat(p){
  var c = p.categoria, t = RMK_CAT[c] || c;
  if(c === "vencida" && p.validade) t = "Venceu " + fmtData(p.validade);
  if(c === "renovou" && p.renovou_em) t = "Renovou " + fmtData(String(p.renovou_em).slice(0, 10));
  return '<span class="pill pill--rmk-' + esc(c) + '">' + esc(t) + "</span>";
}
/* objeto no formato de lead que a janela da Conversa entende */
function rmkComoLead(p){
  return { id: "rmk-" + p.idconsultor, remarketing: p.idconsultor, nome: rmkNome(p.nome), whatsapp_e164: p.whatsapp_e164,
           cidade: p.cidade, uf: p.uf, tipo: "remarketing", status: p.status, licenciado: null };
}
function rmkAchar(id){ return (rmk.lista || []).find(function(x){ return x.idconsultor === id; }); }
function rmkAbrirConversa(id){
  var p = rmkAchar(id);
  if(p && TEM_CONVERSA) cvAbrir(rmkComoLead(p));
}

/* ---------- carga ---------- */
function rmkCarregar(){
  if(DEMO){ rmk.lista = []; rmk.erro = "Indisponível em modo demonstração."; rmkRender(); return Promise.resolve(); }
  if(rmk.carregando) return rmk.carregando;
  var acc = [];
  var pagina = function(de){
    return sb.from("remarketing_licenciados").select("*").order("idconsultor").range(de, de + 999).then(function(r){
      if(r.error) throw r.error;
      acc = acc.concat(r.data || []);
      return (r.data || []).length === 1000 && de < 20000 ? pagina(de + 1000) : acc;
    });
  };
  rmk.carregando = Promise.all([
    pagina(0),
    sb.from("remarketing_notas").select("*").order("criado_em", {ascending: false}).limit(5000),
    sb.from("remarketing_importacoes").select("*").order("feito_em", {ascending: false}).limit(1)
  ]).then(function(rs){
    rmk.lista = rs[0];
    if(rs[1].error) throw rs[1].error;
    rmk.notas = {};
    (rs[1].data || []).forEach(function(n){ (rmk.notas[n.idconsultor] = rmk.notas[n.idconsultor] || []).push(n); });
    rmk.ultima = (rs[2].data || [])[0] || null;
    rmk.erro = null;
  }).catch(function(e){
    console.error(e);
    rmk.lista = rmk.lista || [];
    rmk.erro = e && (e.code === "PGRST205" || e.code === "42P01") ? "As tabelas do remarketing ainda não existem no banco (db/37-remarketing.sql)."
      : "Não consegui ler a lista agora (" + (e && e.message || e) + ").";
  }).then(function(){
    rmk.carregando = false;
    rmkRender();
    rmkPonteAvisarPronto();
    rmkChegadaTratar();
  });
  return rmk.carregando;
}

/* ---------- filtros ---------- */
function rmkFiltrados(){
  var q = $("#rmk-busca").value.trim().toLowerCase(), qd = q.replace(/\D/g, "");
  var cat = $("#rmk-cat").value, quem = $("#rmk-quem").value, st = $("#rmk-status").value, zap = $("#rmk-zap").value;
  var fs = (rmk.lista || []).filter(function(p){
    if(cat === "abertas" ? (p.categoria === "renovou" || p.fora_da_rede) : cat && p.categoria !== cat) return false;
    if(quem === "diretos" && !p.direto) return false;
    if(quem === "n2" && p.nivel !== 2) return false;
    if(quem === "n3" && !(p.nivel >= 3)) return false;
    if(st && p.status !== st) return false;
    if(zap === "com" && !p.whatsapp_e164) return false;
    if(zap === "sem" && p.whatsapp_e164) return false;
    if(q){
      var alvo = [p.nome, p.cidade, p.uf, p.patrocinador_nome, String(p.idconsultor)].concat((p.linha || []).map(function(x){ return x.nome; })).join(" ").toLowerCase();
      if(alvo.indexOf(q) < 0 && !(qd.length >= 4 && String(p.whatsapp_e164 || "").indexOf(qd) >= 0)) return false;
    }
    return true;
  });
  var ordem = $("#rmk-ordem").value;
  var porValidade = function(a, b){ return String(b.validade || "") < String(a.validade || "") ? -1 : String(b.validade || "") > String(a.validade || "") ? 1 : 0; };
  fs.sort(ordem === "antigas" ? function(a, b){ return -porValidade(a, b); }
    : ordem === "nivel" ? function(a, b){ return (a.nivel || 99) - (b.nivel || 99) || porValidade(a, b); }
    : ordem === "nome" ? function(a, b){ return rmkNome(a.nome).localeCompare(rmkNome(b.nome), "pt-BR"); }
    : ordem === "clientes" ? function(a, b){ return (b.clientes_ativos || 0) - (a.clientes_ativos || 0) || porValidade(a, b); }
    : porValidade);
  return fs;
}

/* ---------- tela ---------- */
function rmkRender(){
  var lista = rmk.lista;
  $("#rmk-msg").innerHTML = rmk.erro ? '<p class="aviso aviso--erro">' + esc(rmk.erro) + "</p>" : "";
  if(!lista){ $("#rmk-lista").innerHTML = '<p class="sub" style="padding:1rem 1.15rem">Carregando…</p>'; return; }

  var abertas = lista.filter(function(p){ return p.categoria !== "renovou" && !p.fora_da_rede; });
  var conta = function(f){ return abertas.filter(f).length; };
  $("#rmk-n-venc").textContent = conta(function(p){ return p.categoria === "vencida"; });
  $("#rmk-n-canc").textContent = conta(function(p){ return p.categoria === "cancelada"; });
  $("#rmk-n-nunca").textContent = conta(function(p){ return p.categoria === "nunca_ativou"; });
  $("#rmk-n-dir").textContent = conta(function(p){ return p.categoria === "vencida" && p.direto; });
  $("#rmk-n-cont").textContent = conta(function(p){ return p.status !== "novo"; });
  $("#rmk-n-renov").textContent = lista.filter(function(p){ return p.categoria === "renovou"; }).length;
  var u = rmk.ultima;
  $("#rmk-ultima").textContent = u ? "Última atualização pelo Escritório: " + new Date(u.feito_em).toLocaleString("pt-BR", {dateStyle: "short", timeStyle: "short"}) +
    " (" + (u.rede_total || "?") + " pessoas na rede" + (u.novos ? ", " + u.novos + " novas na lista" : "") + (u.renovaram ? ", " + u.renovaram + " renovaram" : "") + ")."
    : "A lista ainda não foi atualizada pelo Escritório.";

  var fs = rmkFiltrados();
  $("#rmk-contador").textContent = fs.length + (fs.length === 1 ? " pessoa" : " pessoas");
  if(!fs.length){
    $("#rmk-lista").innerHTML = '<div class="empty"><p>Ninguém por aqui</p><p>' + (lista.length ? "Tente afrouxar os filtros." : "Atualize pelo Escritório (passo a passo acima).") + "</p></div>";
    return;
  }
  var vis = fs.slice(0, rmk.mostrar);
  if(TEM_CONVERSA) cvPedirResumos(vis.map(rmkComoLead));
  $("#rmk-lista").innerHTML = vis.map(rmkLinha).join("") +
    (fs.length > vis.length ? '<button class="btn btn--sm rmk-mais" type="button" id="rmk-mais">Mostrar mais ' + Math.min(RMK_PAGINA, fs.length - vis.length) + " (de " + (fs.length - vis.length) + ")</button>" : "");

  $$("#rmk-lista .lead__head").forEach(function(b){
    b.addEventListener("click", function(){
      var id = Number(b.closest(".lead").getAttribute("data-rmk"));
      rmk.aberto = rmk.aberto === id ? null : id;
      rmkRender();
    });
  });
  $$("#rmk-lista [data-rmk-conv]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); rmkAbrirConversa(Number(b.getAttribute("data-rmk-conv"))); });
  });
  $$("#rmk-lista [data-conv-abrir]").forEach(function(s){
    s.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); cvAbrirPorId(s.getAttribute("data-conv-abrir")); });
  });
  $$("#rmk-lista [data-rmk-status]").forEach(function(s){
    s.addEventListener("change", function(){ rmkMudarStatus(Number(s.getAttribute("data-rmk-status")), s.value); });
  });
  $$("#rmk-lista [data-rmk-nota]").forEach(function(b){
    b.addEventListener("click", function(){ rmkSalvarNota(Number(b.getAttribute("data-rmk-nota")), b); });
  });
  $$("#rmk-lista [data-rmk-copiar]").forEach(function(b){
    b.addEventListener("click", function(){
      var n = b.getAttribute("data-rmk-copiar");
      if(navigator.clipboard) navigator.clipboard.writeText(fmtNumero(n)).then(function(){ b.textContent = "Copiado"; setTimeout(function(){ b.textContent = "Copiar telefone"; }, 1500); });
    });
  });
  var mais = $("#rmk-mais");
  if(mais) mais.addEventListener("click", function(){ rmk.mostrar += RMK_PAGINA; rmkRender(); });
}

function rmkLinha(p){
  var aberta = rmk.aberto === p.idconsultor, l = rmkComoLead(p);
  var conv = TEM_CONVERSA && !cvMotivo(l);
  var notas = rmk.notas[p.idconsultor] || [];
  return '<div class="lead ' + (p.status === "novo" && p.categoria !== "renovou" ? "is-novo " : "") + (aberta ? "is-open" : "") + '" data-rmk="' + p.idconsultor + '">' +
    '<div class="lead__linha">' +
    '<button class="lead__head" type="button" aria-expanded="' + aberta + '">' +
      '<svg class="lead__chev" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M4 2.5L8 6l-4 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="lead__who"><strong>' + esc(rmkNome(p.nome)) + "</strong><span>" + esc(p.cidade || "—") + (p.uf ? " / " + esc(p.uf) : "") + " · " + esc(rmkQuemTrouxe(p)) + "</span>" +
        (TEM_CONVERSA ? cvSeloHtml(l) : "") +
      "</span>" +
      rmkSeloCat(p) +
      (p.direto ? '<span class="pill pill--direto">Direto</span>' : '<span class="src">Nível ' + esc(p.nivel || "?") + "</span>") +
      (notas.length ? '<span class="src" title="Observações">' + notas.length + (notas.length === 1 ? " obs." : " obs.") + "</span>" : "") +
      '<span class="pill pill--' + (p.status === "voltou" ? "ganho" : p.status) + '">' + esc(RMK_STATUS[p.status] || p.status) + "</span>" +
    "</button>" +
    (conv ? '<button class="btn btn--primary btn--sm lead__chamar" type="button" data-rmk-conv="' + p.idconsultor + '">Conversa</button>' : "") +
    "</div>" +
    (aberta ? rmkDetalhe(p) : "") +
  "</div>";
}

function rmkDetalhe(p){
  var l = rmkComoLead(p);
  var linha = (p.linha || []).map(function(x){ return rmkNome(x.nome) + (x.situacao && x.situacao !== "ativo" ? " (" + x.situacao + ")" : ""); });
  var caminho = ["Você"].concat(linha).concat([rmkPrimeiro(p.nome)]).join(" › ");
  var dias = rmkDias(p.validade);
  var notas = rmk.notas[p.idconsultor] || [];
  var d = function(k, v){ return '<div class="dl__r"><dt>' + k + "</dt><dd>" + esc(v == null || v === "" ? "—" : v) + "</dd></div>"; };
  return '<div class="detail">' +
    '<dl class="dl">' +
      '<div class="dl__r"><dt>WhatsApp</dt><dd>' + (p.whatsapp_e164 ? '<span class="mono">' + esc(fmtNumero(p.whatsapp_e164)) + '</span> · <a href="https://wa.me/' + esc(p.whatsapp_e164) + '" target="_blank" rel="noopener" style="color:var(--credit)">abrir no WhatsApp</a>' : "Sem celular no Escritório") + "</dd></div>" +
      d("Na rede", p.direto ? "Direto seu (nível 1)" : "Nível " + (p.nivel || "?") + ", cadastrado por " + rmkNome(p.patrocinador_nome || "?")) +
      d("Linha", caminho) +
      d("Licença", p.categoria === "vencida" ? "Venceu em " + fmtData(p.validade) + (dias != null ? " (há " + dias + (dias === 1 ? " dia)" : " dias)") : "")
        : p.categoria === "cancelada" ? "Cancelada no Escritório"
        : p.categoria === "nunca_ativou" ? "Cadastrado, mas a licença nunca foi ativada"
        : p.categoria === "renovou" ? "Renovou" + (p.renovou_em ? " (visto em " + fmtData(String(p.renovou_em).slice(0, 10)) + ")" : "")
        : "Inativo no Escritório" + (p.validade ? ", licença até " + fmtData(p.validade) : "")) +
      d("Cadastro", fmtData(p.cadastro)) +
      d("Ativação", fmtData(p.data_ativo)) +
      d("Graduação", p.graduacao) +
      d("Clientes ativos", String(p.clientes_ativos || 0)) +
      d("GP", String(p.gp || 0)) +
      d("Cidade", (p.cidade || "—") + (p.uf ? " / " + p.uf : "")) +
      d("ID Escritório", String(p.idconsultor)) +
      (p.fora_da_rede ? d("Atenção", "Não apareceu na última leitura da rede.") : "") +
    "</dl>" +
    '<div class="panelbox">' +
      '<div><h3>Status</h3><select class="inp" style="width:100%;margin-top:.4rem" data-rmk-status="' + p.idconsultor + '">' +
        Object.keys(RMK_STATUS).map(function(k){ return '<option value="' + k + '"' + (p.status === k ? " selected" : "") + ">" + RMK_STATUS[k] + "</option>"; }).join("") +
      "</select></div>" +
      '<div><h3>Observações</h3>' +
        '<textarea class="inp" style="margin-top:.4rem" id="rmk-nota-' + p.idconsultor + '" maxlength="5000" placeholder="O que conversaram, o que ficou combinado… (vai também para o contato no iGreen Turbo)"></textarea>' +
        '<div style="display:flex;gap:.5rem;align-items:center;margin-top:.5rem;flex-wrap:wrap"><button class="btn btn--sm" type="button" data-rmk-nota="' + p.idconsultor + '">Salvar observação</button><span class="dica" id="rmk-nota-msg-' + p.idconsultor + '"></span></div>' +
        (notas.length ? '<ul class="rmk-notas">' + notas.map(function(n){
          return "<li><p>" + esc(n.texto) + "</p><small>" + esc(new Date(n.criado_em).toLocaleString("pt-BR", {dateStyle: "short", timeStyle: "short"})) + " · " +
            (n.turbo_em ? "no iGreen Turbo" : '<span class="rmk-pend" title="' + esc(n.turbo_erro || "") + '">ainda não foi para o Turbo' + (n.turbo_erro ? ": " + esc(n.turbo_erro) : "") + "</span>") + "</small></li>";
        }).join("") + "</ul>" : "") +
      "</div>" +
      '<div class="acts">' +
        (TEM_CONVERSA && !cvMotivo(l) ? '<button class="btn btn--primary btn--sm" type="button" data-rmk-conv="' + p.idconsultor + '">Conversa</button>' : "") +
        (p.whatsapp_e164 ? '<button class="btn btn--sm" type="button" data-rmk-copiar="' + esc(p.whatsapp_e164) + '">Copiar telefone</button>' : "") +
      "</div>" +
    "</div>" +
  "</div>";
}

/* ---------- status e observações ---------- */
function rmkMudarStatus(id, status){
  var p = rmkAchar(id);
  if(!p || p.status === status) return;
  var antes = p.status;
  p.status = status;
  if(vista === "remarketing") rmkRender();
  fnRmk("status", {id: id, status: status}).then(function(r){
    if(r.error){ p.status = antes; alert(r.error); if(vista === "remarketing") rmkRender(); }
  });
}
function rmkSalvarNota(id, b){
  var campo = $("#rmk-nota-" + id), msg = $("#rmk-nota-msg-" + id);
  var t = campo.value.trim();
  if(!t){ msg.textContent = "Escreva a observação."; return; }
  b.disabled = true; b.textContent = "Salvando…"; msg.textContent = "";
  fnRmk("nota", {id: id, texto: t}).then(function(r){
    b.disabled = false; b.textContent = "Salvar observação";
    if(r.error){ msg.textContent = r.error; return; }
    (rmk.notas[id] = rmk.notas[id] || []).unshift(r.nota);
    rmkRender();
    var m2 = $("#rmk-nota-msg-" + id);
    if(m2) m2.textContent = r.nota && r.nota.turbo_em ? "Salva aqui e no iGreen Turbo." : "Salva aqui. No Turbo ainda não: " + ((r.nota && r.nota.turbo_erro) || "tente de novo depois.");
  });
}
/* observações que não chegaram ao Turbo: tenta de novo ao abrir a tela (no máximo a cada 10 min) */
function rmkReenviarNotas(){
  var pend = 0;
  Object.keys(rmk.notas).forEach(function(k){ rmk.notas[k].forEach(function(n){ if(!n.turbo_em) pend++; }); });
  if(!pend || Date.now() - (rmkReenviarNotas.t || 0) < 600e3) return;
  rmkReenviarNotas.t = Date.now();
  fnRmk("notas_turbo").then(function(r){ if(r.enviadas){ rmkCarregar(); } });
}

/* ---------- favorito "Atualizar remarketing" ----------
   Roda dentro do Escritório: abre esta página (#escritorio), espera ela dizer que está pronta
   (com quem já foi lido, para pedir só o que falta), lê a rede com rmColetar e entrega a ela. */
function rmkFavoritoCorpo(){
  /* tudo aqui roda na página do Escritório: nada do painel existe lá */
  var DESTINO = "https://anovaprofissao.com.br";
  var GUARDA = "__rmk_conhecidos_v1";          /* localStorage do Escritório: id -> situação e datas (sem nome nem telefone) */
  if(location.hostname !== "escritorio.igreenenergy.com.br"){ alert("Abra o Escritório iGreen (escritorio.igreenenergy.com.br), entre na sua conta e clique de novo no favorito."); return; }
  if(window.__rmkRodando){ alert("A atualização do remarketing já está rodando nesta aba."); return; }
  /* o painel pode ter deixado nesta aba (window.name) quem já conhece; qualquer sobra "rmk" é apagada */
  var pedido = null;
  try {
    var nm = String(window.name || "");
    if(nm.indexOf('{"rmk":') === 0){
      window.name = "";
      var o = JSON.parse(nm);
      if(o && o.rmk === "rmk-pedido-v1" && o.conhecidos && Date.now() - (o.em || 0) < 6 * 3600000) pedido = o.conhecidos;
    }
  } catch (e0) { window.name = ""; }
  var conhecidosDaqui = function(){
    if(pedido) return pedido;
    try { return JSON.parse(localStorage.getItem(GUARDA) || "{}") || {}; } catch (e) { return {}; }
  };
  var guardar = function(dados){
    try {
      var g = {};
      (dados.pessoas || []).forEach(function(p){ g[p.id] = { situacao: p.situacao, lido: true, validade: p.validade, cadastro: p.cadastro, ativo: p.ativo }; });
      localStorage.setItem(GUARDA, JSON.stringify(g));
    } catch (e) {}
  };
  var caixa = document.createElement("div");
  caixa.setAttribute("style", "position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:320px;background:#0B1A13;color:#E8F2EC;border:1px solid #34DB8B;border-radius:10px;padding:14px 16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)");
  document.body.appendChild(caixa);
  var mostra = function(t, fim){
    caixa.innerHTML = "";
    var b = document.createElement("b"); b.textContent = "Remarketing"; b.style.display = "block"; b.style.marginBottom = "4px";
    var s = document.createElement("span"); s.textContent = t;
    caixa.appendChild(b); caixa.appendChild(s);
    if(fim){ setTimeout(function(){ if(caixa.parentNode) caixa.parentNode.removeChild(caixa); }, 15000); }
  };
  var ETAPAS = { rede: "Lendo a sua rede", licencas: "Lendo a validade das licenças", whatsapp: "Lendo os WhatsApps" };
  var passo = function(x){ return (ETAPAS[x.etapa] || "Lendo") + (x.total > 1 ? ": " + x.feitos + " de " + x.total : "…") + (x.pausa ? " (o Escritório pediu uma pausa, já volta)" : ""); };

  /* Na mesma aba: lê aqui, guarda a lista em window.name e troca esta aba pelo painel, que lê e apaga
     o window.name ao abrir. É o caminho do navegador do app do Claude, onde abrir outra aba troca esta
     (e a ligação entre as duas se perde), e o de reserva quando o navegador bloqueia a janela. */
  function naMesmaAba(){
    window.__rmkRodando = true;
    mostra("Lendo a sua rede…");
    rmColetar({ conhecidos: conhecidosDaqui(), progresso: function(x){
      mostra(passo(x) + ". Não feche esta aba: no fim ela vai sozinha para o painel.");
    } }).then(function(dados){
      guardar(dados);
      mostra("Levando a lista para o painel…");
      window.name = JSON.stringify({ rmk: "rmk-dados-v1", em: Date.now(), dados: dados });
      location.href = DESTINO + "/remarketing#escritorio-aba";
    }).catch(function(er){
      window.__rmkRodando = false;
      mostra(String(er && er.message || er), true);
    });
  }
  if(pedido || /\bClaude\/\d/.test(navigator.userAgent)){ naMesmaAba(); return; }

  var w = window.open(DESTINO + "/remarketing#escritorio", "anp_remarketing");
  if(!w){ naMesmaAba(); return; }
  window.__rmkRodando = true;
  mostra("Esperando o painel abrir (entre lá se ele pedir)…");
  var comecou = false;
  var desiste = setTimeout(function(){ if(!comecou){ window.__rmkRodando = false; mostra("O painel não respondeu. Entre no painel (anovaprofissao.com.br/remarketing) e clique no favorito de novo.", true); } }, 180000);
  window.addEventListener("message", function ouvir(e){
    if(e.origin !== DESTINO || e.source !== w) return;
    var d = e.data || {};
    if(d.tipo === "rmk-pronto" && !comecou){
      comecou = true; clearTimeout(desiste);
      rmColetar({ conhecidos: d.conhecidos || {}, progresso: function(x){
        var t = passo(x);
        mostra(t + ". Deixe esta aba e a do painel abertas.");
        try { w.postMessage({ tipo: "rmk-progresso", texto: t }, DESTINO); } catch (er) {}
      } }).then(function(dados){
        guardar(dados);
        mostra("Enviando para o painel…");
        w.postMessage({ tipo: "rmk-dados", dados: dados }, DESTINO);
      }).catch(function(er){
        window.__rmkRodando = false;
        var t = String(er && er.message || er);
        mostra(t, true);
        try { w.postMessage({ tipo: "rmk-erro", erro: t }, DESTINO); } catch (er2) {}
      });
    }
    if(d.tipo === "rmk-importado"){ window.__rmkRodando = false; window.removeEventListener("message", ouvir); mostra(d.texto || "Pronto.", true); }
    if(d.tipo === "rmk-falhou"){ window.__rmkRodando = false; window.removeEventListener("message", ouvir); mostra(d.texto || "O painel não conseguiu gravar.", true); }
  });
}
function rmkFavoritoHref(){
  if(typeof rmColetar !== "function") return "";
  return "javascript:" + encodeURIComponent("(function(){" + rmColetar.toString() + "(" + rmkFavoritoCorpo.toString() + ")();})()");
}

/* ---------- a página aberta pelo favorito (#escritorio) ---------- */
function rmkPonteAtiva(){ return location.hash === "#escritorio" && window.opener && !window.opener.closed; }
function rmkPonteMostra(t, tom){
  var el = $("#rmk-ponte");
  el.className = "aviso" + (tom ? " aviso--" + tom : "");
  el.textContent = t;
  el.classList.toggle("hidden", !t);
}
function rmkPonteAvisarPronto(){
  if(!rmkPonteAtiva() || rmk.ponte) return;
  rmk.ponte = "lendo";
  var conhecidos = {};
  (rmk.lista || []).forEach(function(p){
    conhecidos[p.idconsultor] = { situacao: p.situacao, lido: true, validade: p.validade, cadastro: p.cadastro, ativo: p.data_ativo, wa: p.whatsapp_e164 };
  });
  rmkPonteMostra("Lendo a sua rede no Escritório. Deixe as duas abas abertas até terminar.");
  window.opener.postMessage({ tipo: "rmk-pronto", conhecidos: conhecidos }, RMK_ESCRITORIO);
}
window.addEventListener("message", function(e){
  if(e.origin !== RMK_ESCRITORIO || !window.opener || e.source !== window.opener) return;
  var d = e.data || {};
  if(d.tipo === "rmk-progresso" && rmk.ponte === "lendo") rmkPonteMostra(String(d.texto || "Lendo…") + ". Deixe as duas abas abertas.");
  if(d.tipo === "rmk-erro"){ rmk.ponte = null; rmkPonteMostra("O Escritório parou: " + String(d.erro || "erro"), "erro"); }
  if(d.tipo === "rmk-dados" && rmk.ponte === "lendo"){
    rmk.ponte = "gravando";
    rmkPonteMostra("Gravando a lista…");
    rmkImportar(d.dados).then(function(res){
      var abre = window.opener && !window.opener.closed ? window.opener : null;
      rmk.ponte = res.ok ? "feito" : null;
      rmkPonteMostra(res.texto, res.ok ? "ok" : "erro");
      if(abre) abre.postMessage({ tipo: res.ok ? "rmk-importado" : "rmk-falhou", texto: res.ok ? res.texto : "O painel não gravou: " + res.erro }, RMK_ESCRITORIO);
      if(res.ok){ history.replaceState(null, "", location.pathname); rmkCarregar(); }
    });
  }
});
function rmkImportar(dados){
  return fnRmk("importar", { dados: dados }).then(function(r){
    if(r.error) return { ok: false, erro: r.error, texto: "Não gravou: " + r.error };
    var pc = r.por_categoria || {};
    var t = "Pronto: " + r.total + " pessoas sem licença ativa (" + (pc.vencida || 0) + " vencidas, " + (pc.cancelada || 0) + " canceladas, " + (pc.nunca_ativou || 0) + " nunca ativaram)" +
      (r.novos ? ", " + r.novos + " novas" : "") + (r.renovaram ? ", " + r.renovaram + " renovaram" : "") + ".";
    return { ok: true, texto: t };
  });
}
function rmkChegadaGravar(){
  var c = rmkChegada;
  if(!c || rmk.ponte === "gravando") return;
  rmkChegada = null;
  rmk.ponte = "gravando";
  rmkPonteMostra("Gravando a lista que veio do Escritório (" + c.dados.pessoas.length.toLocaleString("pt-BR") + " pessoas)…");
  rmkImportar(c.dados).then(function(res){
    rmk.ponte = res.ok ? "feito" : null;
    rmkPonteMostra(res.texto, res.ok ? "ok" : "erro");
    if(location.hash === "#escritorio-aba") history.replaceState(null, "", location.pathname);
    if(res.ok) rmkCarregar();
  });
}
function rmkChegadaTratar(){
  if(!rmkChegada || rmk.ponte === "gravando") return;
  if(rmkChegada.confiavel){ rmkChegadaGravar(); return; }
  var c = rmkChegada, el = $("#rmk-ponte");
  var quando = c.em ? " (lida em " + new Date(c.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + ")" : "";
  el.className = "aviso";
  el.innerHTML = "";
  el.appendChild(document.createTextNode("Chegou nesta aba uma lista do Escritório com " + c.dados.pessoas.length.toLocaleString("pt-BR") + " pessoas" + quando +
    ", mas esta página não foi aberta pelo Escritório. Só grave se foi você quem atualizou agora. "));
  var g = document.createElement("button"); g.type = "button"; g.className = "btn btn--sm btn--primary"; g.textContent = "Gravar a lista";
  g.addEventListener("click", rmkChegadaGravar);
  var x = document.createElement("button"); x.type = "button"; x.className = "btn btn--sm"; x.textContent = "Descartar";
  x.addEventListener("click", function(){ rmkChegada = null; rmkPonteMostra(""); if(location.hash === "#escritorio-aba") history.replaceState(null, "", location.pathname); });
  el.appendChild(g); el.appendChild(document.createTextNode(" ")); el.appendChild(x);
}

/* ---------- abrir a tela ---------- */
function rmkAbrir(){
  if(!rmk.lista) rmkCarregar(); else { rmkRender(); rmkPonteAvisarPronto(); rmkChegadaTratar(); }
  rmkReenviarNotas();
  var a = $("#rmk-favorito");
  if(a && !a.getAttribute("data-pronto")){ a.setAttribute("href", rmkFavoritoHref()); a.setAttribute("data-pronto", "1"); }
}
["#rmk-busca", "#rmk-cat", "#rmk-quem", "#rmk-status", "#rmk-zap", "#rmk-ordem"].forEach(function(s){
  $(s).addEventListener(s === "#rmk-busca" ? "input" : "change", function(){ rmk.mostrar = RMK_PAGINA; rmkRender(); });
});
$("#rmk-recarregar").addEventListener("click", function(){ rmkCarregar(); });
$("#rmk-favorito").addEventListener("click", function(e){
  e.preventDefault();
  alert('Este botão funciona na barra de favoritos: arraste-o até lá, entre no Escritório iGreen e clique nele por lá.');
});
