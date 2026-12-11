// A NOVA PROFISSÃO — função "remarketing" (10/12/2026)
// anovaprofissao.com.br/remarketing: quem está na rede do Jimmy no Escritório iGreen
// e não está ativo (licença vencida, cancelada ou nunca ativada). Os dados chegam do
// próprio navegador dele: o favorito "Atualizar remarketing" lê o Escritório já logado
// (painel/remarketing-coletor.js) e entrega ao /remarketing, que manda para cá. Este
// servidor nunca fala com o Escritório. Só quem está em painel_admins usa (db/37).
//
//   {action:"importar", dados:{mes, rede_total, ativos:[id], pessoas:[...]}} → {total, novos, renovaram, fora_da_rede, por_categoria}
//   {action:"status", id, status}                                            → {ok}
//   {action:"nota", id, texto}                                                → {nota}   (e grava no contato do Turbo)
//   {action:"notas_turbo"}                                                    → {enviadas, pendentes}  (tenta de novo as que não foram)
//
// Fluxos em massa (db/38): a campanha de fluxo é do iGreen Turbo (rota extension/campaign), que manda
// uma pessoa por vez, com a espera sorteada entre o mínimo e o máximo e só nos dias e horas marcados.
//   {action:"campanha_criar", nome, fluxo_id, fluxo_nome, instancia, intervalo_min, intervalo_max (s),
//    dias, hora_inicio, hora_fim, inicio_em?, ids:[idconsultor]}            → {campanha, entram, sem_whatsapp, ...}
//   {action:"campanha_lote", id}      põe os próximos 50 na fila do Turbo     → {restam, na_fila, pulados}
//   {action:"campanha_iniciar", id}                                           → {campanha}
//   {action:"campanha_status", id, status:"pausada"|"rodando"|"cancelada"}  → {campanha}
//   {action:"campanhas"}              lê o andamento no Turbo e devolve a lista → {campanhas}
//   {action:"ocultar", ids:[idconsultor], oculto:true|false}                 → {ok}  (só esmaece na tela)
//   {action:"whatsapp", id, numero}   troca o número (db/39); vazio volta ao do Escritório → {pessoa}
//
// As mensagens e os fluxos vão pela função "conversa", como na lista de leads.
// Publicar: supabase functions deploy remarketing --project-ref buapklmgdjcoyzrmhhcd --use-api

import { campConferir, campStatusDoTurbo, campPessoaDoTurbo, CAMP_LOTE, CAMP_MAX_PESSOAS } from "../_shared/campanha.mjs";
import { convNumeroDigitado } from "../_shared/conversa.mjs";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const TURBO = "https://igreenturbo.com.br";
const TURBO_TOKEN = Deno.env.get("TURBO_TOKEN") ?? "";
/** Observações entram pelo número pessoal (7007), o mesmo que a Conversa usa primeiro. */
const INSTANCIA_NOTAS = "pessoal";
const JIMMY = 1971;
const MAX_PESSOAS = 6000;
const LOTE = 500;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const STATUS = ["novo", "contatado", "em_conversa", "voltou", "sem_retorno", "descartado"];

async function rest(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, ...(init.headers ?? {}) },
  });
  const txt = await r.text();
  let corpo: any = null;
  try { corpo = txt ? JSON.parse(txt) : null; } catch { corpo = txt; }
  if (!r.ok) throw new Error(`rest ${path.split("?")[0]} HTTP ${r.status}: ${String(txt).slice(0, 300)}`);
  return corpo;
}

// só administrador do painel (db/37); o cadastro de contas do Supabase está aberto
async function administrador(req: Request): Promise<string | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token || token === SB_KEY) return null;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  if (typeof u?.id !== "string") return null;
  const a = await rest(`painel_admins?select=user_id&user_id=eq.${u.id}`).catch(() => []);
  return Array.isArray(a) && a.length ? u.id : null;
}

// ── leitura do que veio do Escritório ────────────────────────
const dia = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const texto = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const inteiro = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 ? (v as number) : null);
const numero = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
function whatsapp(v: unknown): string | null {
  const d = String(v ?? "").replace(/\D/g, "");
  return /^55[1-9][0-9]9?[0-9]{8}$/.test(d) ? d : null;
}
function hojeSP() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}
/** vencida: a validade passou; cancelada: cancelou no Escritório; nunca_ativou: sem validade e sem ativação. */
function categoria(p: { situacao: string; validade: string | null; ativo: string | null }, hoje: string) {
  if (p.situacao === "cancelado") return "cancelada";
  if (p.validade && p.validade < hoje) return "vencida";
  if (!p.validade && !p.ativo) return "nunca_ativou";
  return "inativa";
}
/** "MARIA DA SILVA" → "Maria da Silva" (o Escritório costuma mandar tudo em maiúsculas). */
function nomeBonito(nome: string) {
  if (nome !== nome.toUpperCase()) return nome;
  return nome.toLowerCase().split(/\s+/).map((p, i) =>
    i > 0 && /^(da|de|do|das|dos|e)$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)
  ).join(" ");
}

async function importar(dados: any) {
  if (!dados || typeof dados !== "object" || !Array.isArray(dados.pessoas)) return json({ error: "Os dados do Escritório vieram incompletos." }, 400);
  if (dados.pessoas.length > MAX_PESSOAS) return json({ error: "Vieram pessoas demais de uma vez." }, 400);
  const hoje = hojeSP();
  const agora = new Date().toISOString();
  const linhas: Record<string, unknown>[] = [];
  const vistos = new Set<number>();
  for (const p of dados.pessoas) {
    const id = inteiro(p?.id);
    const nome = texto(p?.nome, 160);
    if (!id || !nome || id === JIMMY || vistos.has(id)) continue;
    vistos.add(id);
    const situacao = p.situacao === "cancelado" ? "cancelado" : "inativo";
    const validade = dia(p.validade), ativo = dia(p.ativo);
    const linha = Array.isArray(p.linha)
      ? p.linha.slice(0, 40).map((x: any) => ({ id: inteiro(x?.id), nome: texto(x?.nome, 160), nivel: inteiro(x?.nivel), situacao: texto(x?.situacao, 20) }))
          .filter((x: any) => x.id && x.nome)
      : [];
    const pai = linha.length ? linha[linha.length - 1] : null;
    linhas.push({
      idconsultor: id,
      nome,
      // o número que vale (whatsapp_e164) sai do gatilho de db/39: o que o Jimmy trocou, senão este
      whatsapp_escritorio: whatsapp(p.wa) ?? whatsapp(p.celular ? "55" + String(p.celular).replace(/\D/g, "") : null),
      celular: texto(p.celular, 30),
      cidade: texto(p.cidade, 80),
      uf: texto(p.uf, 2),
      nivel: inteiro(p.nivel),
      direto: inteiro(p.patrocinador) === JIMMY || inteiro(p.nivel) === 1,
      patrocinador_id: inteiro(p.patrocinador),
      patrocinador_nome: inteiro(p.patrocinador) === JIMMY ? "Jimmy Fenner" : (pai?.nome ?? null),
      linha,
      situacao,
      categoria: categoria({ situacao, validade, ativo }, hoje),
      cadastro: dia(p.cadastro),
      data_ativo: ativo,
      validade,
      graduacao: texto(p.graduacao, 60),
      gp: numero(p.gp),
      clientes_ativos: Math.max(0, Math.round(numero(p.clientes_ativos))),
      fora_da_rede: false,
      atualizado_em: agora,
    });
  }
  if (!linhas.length) return json({ error: "Nenhuma pessoa válida nos dados do Escritório." }, 400);

  // em páginas: o PostgREST do Supabase devolve no máximo 1.000 linhas por pedido (na primeira
  // versão, sem isso, só 1.000 das 1.896 contavam como conhecidas)
  const antes: any[] = [];
  for (let de = 0; de < 100000; de += 1000) {
    const parte = await rest(`remarketing_licenciados?select=idconsultor,categoria,fora_da_rede&order=idconsultor&limit=1000&offset=${de}`);
    if (!Array.isArray(parte)) break;
    antes.push(...parte);
    if (parte.length < 1000) break;
  }
  const ja = new Map<number, { categoria: string; fora_da_rede: boolean }>(antes.map((x: any) => [x.idconsultor, x]));
  const novos = linhas.filter((l) => !ja.has(l.idconsultor as number)).length;

  for (let i = 0; i < linhas.length; i += LOTE) {
    await rest("remarketing_licenciados?on_conflict=idconsultor", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(linhas.slice(i, i + LOTE)),
    });
  }

  // quem estava na lista e agora está ativo no Escritório renovou; quem sumiu do mapa saiu da rede
  const ativos = new Set<number>((Array.isArray(dados.ativos) ? dados.ativos : []).map(inteiro).filter(Boolean) as number[]);
  const renovaram: number[] = [], sairam: number[] = [];
  for (const [id, x] of ja) {
    if (vistos.has(id)) continue;
    if (ativos.has(id)) { if (x.categoria !== "renovou") renovaram.push(id); }
    else if (!x.fora_da_rede) sairam.push(id);
  }
  for (let i = 0; i < renovaram.length; i += LOTE) {
    await rest(`remarketing_licenciados?idconsultor=in.(${renovaram.slice(i, i + LOTE).join(",")})`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ categoria: "renovou", situacao: "ativo", renovou_em: agora, fora_da_rede: false, atualizado_em: agora }),
    });
  }
  for (let i = 0; i < sairam.length; i += LOTE) {
    await rest(`remarketing_licenciados?idconsultor=in.(${sairam.slice(i, i + LOTE).join(",")})`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ fora_da_rede: true, atualizado_em: agora }),
    });
  }

  const porCategoria: Record<string, number> = {};
  for (const l of linhas) porCategoria[l.categoria as string] = (porCategoria[l.categoria as string] ?? 0) + 1;
  await rest("remarketing_importacoes", {
    method: "POST", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      mes: texto(dados.mes, 7), rede_total: inteiro(dados.rede_total), pessoas: linhas.length, novos,
      renovaram: renovaram.length, fora_da_rede: sairam.length, por_categoria: porCategoria,
    }),
  });
  return json({ total: linhas.length, novos, renovaram: renovaram.length, fora_da_rede: sairam.length, por_categoria: porCategoria });
}

// ── observação no contato do Turbo ───────────────────────────
async function notaNoTurbo(nota: { id: string; texto: string }, pessoa: { nome: string; whatsapp_e164: string | null }) {
  let erro: string | null = null;
  if (!pessoa.whatsapp_e164) erro = "Sem WhatsApp.";
  else if (!TURBO_TOKEN) erro = "O painel não está ligado ao iGreen Turbo.";
  else {
    try {
      const r = await fetch(`${TURBO}/api/public/extension/note`, {
        method: "POST",
        headers: { Authorization: `Bearer ${TURBO_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ phone: pessoa.whatsapp_e164, name: nomeBonito(pessoa.nome), content: nota.texto, instance_name: INSTANCIA_NOTAS }),
        signal: AbortSignal.timeout(30_000),
      });
      const j = await r.json().catch(() => null);
      if (r.status === 404 && !j?.error) erro = "O iGreen Turbo ainda não recebe observações por fora (falta publicar a rota nova lá).";
      else if (!r.ok) erro = typeof j?.message === "string" && j.message ? j.message : `O iGreen Turbo respondeu com erro (${r.status}).`;
    } catch {
      erro = "O iGreen Turbo não respondeu a tempo.";
    }
  }
  const mudanca = erro ? { turbo_erro: erro } : { turbo_em: new Date().toISOString(), turbo_erro: null };
  const [salva] = await rest(`remarketing_notas?id=eq.${nota.id}`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(mudanca),
  });
  return salva;
}


// ── fluxos em massa pelo iGreen Turbo (db/38) ────────────────
type RespTurbo = { ok: true; dados: any } | { ok: false; status: number; mensagem: string };
async function turboCampanha(corpo: Record<string, unknown>, limiteMs = 60_000): Promise<RespTurbo> {
  if (!TURBO_TOKEN) return { ok: false, status: 503, mensagem: "O painel não está ligado ao iGreen Turbo." };
  try {
    const r = await fetch(`${TURBO}/api/public/extension/campaign`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TURBO_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(limiteMs),
    });
    const j = await r.json().catch(() => null);
    if (r.ok) return { ok: true, dados: j ?? {} };
    console.error("[campanha] turbo", corpo.action, r.status, j?.error);
    if (r.status === 404 && !j?.error) return { ok: false, status: 502, mensagem: "O iGreen Turbo ainda não recebe campanhas por fora (falta publicar a rota nova lá)." };
    if (r.status === 401) return { ok: false, status: 502, mensagem: "O iGreen Turbo recusou a chave do painel." };
    const msg = typeof j?.message === "string" && j.message ? j.message : `O iGreen Turbo respondeu com erro (${r.status}).`;
    return { ok: false, status: r.status >= 500 ? 502 : r.status, mensagem: msg };
  } catch {
    return { ok: false, status: 504, mensagem: "O iGreen Turbo não respondeu a tempo." };
  }
}
const emLotes = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null);
const PESSOA_STATUS = ["pendente", "na_fila", "enviado", "falhou", "pulado"] as const;

async function contarPessoas(campanha: string) {
  const out: Record<string, number> = {};
  await Promise.all(PESSOA_STATUS.map(async (s) => {
    const r = await fetch(`${SB_URL}/rest/v1/remarketing_campanha_pessoas?select=idconsultor&campanha_id=eq.${campanha}&status=eq.${s}`, {
      method: "HEAD", headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Prefer: "count=exact" },
    });
    const m = (r.headers.get("content-range") ?? "").match(/\/(\d+)$/);
    out[s] = m ? Number(m[1]) : 0;
  }));
  return out;
}
async function umaCampanha(id: unknown) {
  const v = uuid(id);
  if (!v) return null;
  const [c] = await rest(`remarketing_campanhas?select=*&id=eq.${v}`);
  return c ?? null;
}
async function mudarCampanha(id: string, mudanca: Record<string, unknown>) {
  const [c] = await rest(`remarketing_campanhas?id=eq.${id}`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(mudanca),
  });
  return c;
}
/* grava várias pessoas de uma campanha de uma vez (todas as colunas obrigatórias vão junto) */
async function gravarPessoas(linhas: Record<string, unknown>[]) {
  for (const lote of emLotes(linhas, 500)) {
    await rest("remarketing_campanha_pessoas?on_conflict=campanha_id,idconsultor", {
      method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(lote),
    });
  }
}

async function campanhaCriar(body: Record<string, any>) {
  const conf = campConferir(body, Date.now());
  if (!conf.ok || !conf.dados) return json({ error: conf.erro ?? "Pedido inválido." }, 400);
  const d = conf.dados;
  const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(inteiro).filter(Boolean))] as number[];
  if (!ids.length) return json({ error: "Selecione pelo menos uma pessoa." }, 400);
  if (ids.length > CAMP_MAX_PESSOAS) return json({ error: `No máximo ${CAMP_MAX_PESSOAS} pessoas por campanha.` }, 400);

  const pessoas: any[] = [];
  for (const lote of emLotes(ids, 200)) {
    pessoas.push(...(await rest(`remarketing_licenciados?select=idconsultor,nome,whatsapp_e164,categoria&idconsultor=in.(${lote.join(",")})`)));
  }
  // quem já espera o fluxo de outra campanha não entra de novo
  const ocupados = new Set<number>();
  const ativas = await rest("remarketing_campanhas?select=id&status=in.(preparando,rodando,pausada)");
  if (ativas.length) {
    for (const lote of emLotes(ids, 200)) {
      const r = await rest(`remarketing_campanha_pessoas?select=idconsultor&status=in.(pendente,na_fila)` +
        `&campanha_id=in.(${ativas.map((a: any) => a.id).join(",")})&idconsultor=in.(${lote.join(",")})`);
      for (const x of r) ocupados.add(x.idconsultor);
    }
  }
  const entram = pessoas.filter((p) => p.whatsapp_e164 && p.categoria !== "renovou" && !ocupados.has(p.idconsultor));
  const resumo = {
    sem_whatsapp: pessoas.filter((p) => !p.whatsapp_e164).length,
    renovaram: pessoas.filter((p) => p.whatsapp_e164 && p.categoria === "renovou").length,
    ja_em_campanha: pessoas.filter((p) => p.whatsapp_e164 && p.categoria !== "renovou" && ocupados.has(p.idconsultor)).length,
    nao_achados: ids.length - pessoas.length,
  };
  if (!entram.length) return json({ error: "Ninguém da seleção pode entrar (sem WhatsApp, renovou ou já está em outra campanha).", ...resumo }, 400);

  const t = await turboCampanha({
    action: "create", name: d.nome, flow_id: d.fluxo_id, instance_name: d.instancia,
    interval_min_sec: d.intervalo_min, interval_max_sec: d.intervalo_max,
    window_days: d.dias, window_start_hour: d.hora_inicio, window_end_hour: d.hora_fim,
  });
  if (!t.ok) return json({ error: t.mensagem }, t.status);
  try {
    const [camp] = await rest("remarketing_campanhas", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        turbo_id: t.dados.id, nome: d.nome, fluxo_id: d.fluxo_id, fluxo_nome: d.fluxo_nome, instancia: d.instancia,
        intervalo_min: d.intervalo_min, intervalo_max: d.intervalo_max, dias: d.dias, hora_inicio: d.hora_inicio,
        hora_fim: d.hora_fim, inicio_em: d.inicio_em, status: "preparando", total: entram.length,
      }),
    });
    await gravarPessoas(entram.map((p) => ({
      campanha_id: camp.id, idconsultor: p.idconsultor, whatsapp_e164: p.whatsapp_e164, nome: nomeBonito(p.nome), status: "pendente",
    })));
    return json({ campanha: camp, entram: entram.length, ...resumo });
  } catch (e) {
    // sem o espelho daqui, a campanha do Turbo ficaria órfã (em rascunho, não manda nada)
    await turboCampanha({ action: "status", id: t.dados.id, status: "cancelled" }).catch(() => null);
    throw e;
  }
}

async function campanhaLote(id: unknown) {
  const c = await umaCampanha(id);
  if (!c) return json({ error: "Campanha não encontrada." }, 404);
  if (c.status !== "preparando") return json({ error: "Essa campanha já começou." }, 409);
  const fila = await rest(`remarketing_campanha_pessoas?select=idconsultor,whatsapp_e164,nome&campanha_id=eq.${c.id}&status=eq.pendente&order=idconsultor&limit=${CAMP_LOTE}`);
  if (fila.length) {
    const porFone = new Map<string, any>();
    for (const p of fila) if (!porFone.has(p.whatsapp_e164)) porFone.set(p.whatsapp_e164, p);
    const t = await turboCampanha({
      action: "add", id: c.turbo_id, contacts: [...porFone.values()].map((p) => ({ phone: p.whatsapp_e164, name: p.nome })),
    }, 140_000);
    if (!t.ok) {
      await mudarCampanha(c.id, { erro: t.mensagem });
      return json({ error: t.mensagem }, t.status);
    }
    const ok = new Map<string, string>((t.dados.added ?? []).map((a: any) => [String(a.phone), String(a.contact_id)]));
    const nao = new Map<string, string>((t.dados.skipped ?? []).map((s: any) => [String(s.phone), String(s.message || s.error || "")]));
    await gravarPessoas(fila.map((p: any) => {
      const contato = ok.get(p.whatsapp_e164);
      return {
        campanha_id: c.id, idconsultor: p.idconsultor, whatsapp_e164: p.whatsapp_e164, nome: p.nome,
        status: contato ? "na_fila" : "pulado", turbo_contato: contato ?? null,
        erro: contato ? null : (nao.get(p.whatsapp_e164) || "O iGreen Turbo não aceitou o contato.").slice(0, 300),
      };
    }));
  }
  const n = await contarPessoas(c.id);
  await mudarCampanha(c.id, { na_fila: n.na_fila, pulados: n.pulado, erro: null });
  return json({ restam: n.pendente, na_fila: n.na_fila, pulados: n.pulado, total: c.total });
}

async function campanhaIniciar(id: unknown) {
  const c = await umaCampanha(id);
  if (!c) return json({ error: "Campanha não encontrada." }, 404);
  if (c.status !== "preparando") return json({ error: "Essa campanha já começou." }, 409);
  const n = await contarPessoas(c.id);
  if (n.pendente) return json({ error: `Ainda faltam ${n.pendente} pessoas entrarem na fila.` }, 409);
  if (!n.na_fila) return json({ error: "Ninguém entrou na fila do iGreen Turbo." }, 409);
  const inicio = c.inicio_em && Date.parse(c.inicio_em) > Date.now() + 60_000 ? c.inicio_em : null;
  const t = await turboCampanha({ action: "start", id: c.turbo_id, start_at: inicio });
  if (!t.ok) {
    await mudarCampanha(c.id, { erro: t.mensagem });
    return json({ error: t.mensagem }, t.status);
  }
  const camp = await mudarCampanha(c.id, {
    status: "rodando", iniciada_em: new Date().toISOString(), inicio_em: inicio, proximo_envio: t.dados.next_send_at ?? null,
    na_fila: n.na_fila, pulados: n.pulado, erro: null,
  });
  return json({ campanha: camp });
}

async function campanhaStatus(id: unknown, pedido: unknown) {
  const c = await umaCampanha(id);
  if (!c) return json({ error: "Campanha não encontrada." }, 404);
  const turbo = ({ pausada: "paused", rodando: "running", cancelada: "cancelled" } as Record<string, string>)[String(pedido)];
  if (!turbo) return json({ error: "Pedido inválido." }, 400);
  const t = await turboCampanha({ action: "status", id: c.turbo_id, status: turbo });
  if (!t.ok) return json({ error: t.mensagem }, t.status);
  const agora = new Date().toISOString();
  if (pedido === "cancelada") {
    await rest(`remarketing_campanha_pessoas?campanha_id=eq.${c.id}&status=in.(pendente,na_fila)`, {
      method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "pulado", erro: "Campanha cancelada." }),
    });
  }
  const n = await contarPessoas(c.id);
  const camp = await mudarCampanha(c.id, {
    status: pedido, na_fila: n.na_fila, pulados: n.pulado, erro: null,
    ...(pedido === "cancelada" ? { concluida_em: agora, proximo_envio: null } : {}),
  });
  return json({ campanha: camp });
}

/* lê no Turbo quem já recebeu e marca aqui (e passa "novo" para "contatado") */
async function aplicarDestinatarios(c: any, recs: any[]) {
  const doTurbo = new Map<string, any>();
  for (const r of recs ?? []) if (r?.contact_id) doTurbo.set(String(r.contact_id), r);
  if (!doTurbo.size) return;
  const esperando: any[] = [];
  for (let de = 0; de < 20_000; de += 1000) {
    const pg = await rest(`remarketing_campanha_pessoas?select=*&campanha_id=eq.${c.id}&status=eq.na_fila&order=idconsultor&limit=1000&offset=${de}`);
    esperando.push(...pg);
    if (pg.length < 1000) break;
  }
  const mudaram = esperando.flatMap((p) => {
    const r = p.turbo_contato && doTurbo.get(p.turbo_contato);
    const novo = r && campPessoaDoTurbo(r.status);
    if (!novo || novo === "na_fila") return [];
    return [{ ...p, status: novo, enviado_em: novo === "enviado" ? r.sent_at ?? new Date().toISOString() : null,
              erro: novo === "enviado" ? null : String(r.error || (novo === "pulado" ? "Pulado no iGreen Turbo." : "Não saiu.")).slice(0, 300) }];
  });
  if (!mudaram.length) return;
  await gravarPessoas(mudaram);
  const receberam = [...new Set(mudaram.filter((p) => p.status === "enviado").map((p) => p.idconsultor))];
  for (const lote of emLotes(receberam, 200)) {
    await rest(`remarketing_licenciados?status=eq.novo&idconsultor=in.(${lote.join(",")})`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "contatado", status_em: new Date().toISOString() }),
    });
  }
}

async function campanhas() {
  const lista = await rest("remarketing_campanhas?select=*&order=criado_em.desc&limit=30");
  const seguir = lista.filter((c: any) => c.turbo_id && (c.status === "rodando" || c.status === "pausada"));
  if (seguir.length) {
    const t = await turboCampanha({ action: "list", ids: seguir.map((c: any) => c.turbo_id) }, 20_000);
    if (t.ok) {
      const porId = new Map<string, any>((t.dados.campaigns ?? []).map((x: any) => [x.id, x]));
      for (const c of seguir) {
        const x = porId.get(c.turbo_id);
        if (!x) continue;
        const r = await turboCampanha({ action: "recipients", id: c.turbo_id }, 30_000);
        if (r.ok) await aplicarDestinatarios(c, r.dados.recipients);
        const n = await contarPessoas(c.id);
        const status = campStatusDoTurbo(x.status) ?? c.status;
        const fim = status === "concluida" || status === "cancelada";
        Object.assign(c, await mudarCampanha(c.id, {
          status, na_fila: n.na_fila, enviados: n.enviado, falhas: n.falhou, pulados: n.pulado,
          proximo_envio: fim ? null : x.next_send_at ?? null, sincronizado_em: new Date().toISOString(),
          ...(fim && !c.concluida_em ? { concluida_em: x.finished_at ?? new Date().toISOString() } : {}),
        }));
      }
    }
  }
  return json({ campanhas: lista });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  try {
    if (!(await administrador(req))) return json({ error: "Só o administrador do painel entra aqui. Entre de novo." }, 401);
    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    const acao = body.action;

    if (acao === "importar") return await importar(body.dados);

    if (acao === "ocultar") {
      // não esconde: a tela esmaece e manda para o fim da lista (db/38)
      const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(inteiro).filter(Boolean))] as number[];
      if (!ids.length || ids.length > 5000) return json({ error: "Escolha quem ocultar." }, 400);
      const oculto = body.oculto === true;
      for (const lote of emLotes(ids, 200)) {
        await rest(`remarketing_licenciados?idconsultor=in.(${lote.join(",")})`, {
          method: "PATCH", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ oculto, oculto_em: oculto ? new Date().toISOString() : null }),
        });
      }
      return json({ ok: true, oculto, total: ids.length });
    }

    if (acao === "whatsapp") {
      // quem trocou de número (db/39): o digitado vale por cima do Escritório até ele apagar
      const id = inteiro(body.id);
      if (!id) return json({ error: "Pessoa inválida." }, 400);
      const digitado = String(body.numero ?? "").trim();
      let manual = digitado ? convNumeroDigitado(digitado) : null;
      if (digitado && !manual) return json({ error: "Número inválido. Digite o DDD e o celular, como (81) 98233-8123." }, 400);
      const CAMPOS = "idconsultor,whatsapp_e164,whatsapp_escritorio,whatsapp_manual,whatsapp_manual_em";
      const [antes] = (await rest(`remarketing_licenciados?select=${CAMPOS}&idconsultor=eq.${id}`)) ?? [];
      if (!antes) return json({ error: "Pessoa não encontrada na lista." }, 404);
      if (manual && manual === antes.whatsapp_escritorio) manual = null; // digitou o mesmo do Escritório
      const [p] = (await rest(`remarketing_licenciados?select=${CAMPOS}&idconsultor=eq.${id}`, {
        method: "PATCH", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ whatsapp_manual: manual, whatsapp_manual_em: manual ? new Date().toISOString() : null }),
      })) ?? [];
      // quem ainda não entrou na fila do Turbo vai com o número novo (quem já entrou, já foi com o antigo)
      await rest(`remarketing_campanha_pessoas?idconsultor=eq.${id}&status=eq.pendente`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify(p?.whatsapp_e164 ? { whatsapp_e164: p.whatsapp_e164 } : { status: "pulado", erro: "Ficou sem WhatsApp." }),
      });
      return json({ pessoa: p ?? null });
    }

    if (acao === "status") {
      const id = inteiro(body.id);
      if (!id || !STATUS.includes(body.status)) return json({ error: "Status inválido." }, 400);
      await rest(`remarketing_licenciados?idconsultor=eq.${id}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: body.status, status_em: new Date().toISOString() }),
      });
      return json({ ok: true });
    }

    if (acao === "nota") {
      const id = inteiro(body.id);
      const t = typeof body.texto === "string" ? body.texto.trim() : "";
      if (!id) return json({ error: "Pessoa inválida." }, 400);
      if (!t) return json({ error: "Escreva a observação." }, 400);
      if (t.length > 5000) return json({ error: "A observação passou de 5.000 caracteres." }, 400);
      const [pessoa] = await rest(`remarketing_licenciados?select=nome,whatsapp_e164&idconsultor=eq.${id}`);
      if (!pessoa) return json({ error: "Essa pessoa não está na lista." }, 404);
      const [nota] = await rest("remarketing_notas", {
        method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ idconsultor: id, texto: t }),
      });
      return json({ nota: await notaNoTurbo(nota, pessoa) });
    }

    if (acao === "notas_turbo") {
      const pend = await rest(
        "remarketing_notas?select=id,texto,remarketing_licenciados(nome,whatsapp_e164)&turbo_em=is.null&order=criado_em.asc&limit=20",
      );
      let enviadas = 0;
      for (const n of pend ?? []) {
        const s = await notaNoTurbo(n, n.remarketing_licenciados ?? { nome: "", whatsapp_e164: null });
        if (s?.turbo_em) enviadas++;
      }
      return json({ enviadas, pendentes: (pend ?? []).length - enviadas });
    }

    if (acao === "campanha_criar") return await campanhaCriar(body);
    if (acao === "campanha_lote") return await campanhaLote(body.id);
    if (acao === "campanha_iniciar") return await campanhaIniciar(body.id);
    if (acao === "campanha_status") return await campanhaStatus(body.id, body.status);
    if (acao === "campanhas") return await campanhas();

    return json({ error: "Ação desconhecida." }, 400);
  } catch (e) {
    console.error("[remarketing]", (e as Error).message);
    return json({ error: "Não consegui concluir agora. Tente de novo." }, 500);
  }
});
