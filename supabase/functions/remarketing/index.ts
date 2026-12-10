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
// As mensagens e os fluxos vão pela função "conversa", como na lista de leads.
// Publicar: supabase functions deploy remarketing --project-ref buapklmgdjcoyzrmhhcd --use-api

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
      whatsapp_e164: whatsapp(p.wa) ?? whatsapp(p.celular ? "55" + String(p.celular).replace(/\D/g, "") : null),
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
  if (!pessoa.whatsapp_e164) erro = "Sem WhatsApp no Escritório.";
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  try {
    if (!(await administrador(req))) return json({ error: "Só o administrador do painel entra aqui. Entre de novo." }, 401);
    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    const acao = body.action;

    if (acao === "importar") return await importar(body.dados);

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

    return json({ error: "Ação desconhecida." }, 400);
  } catch (e) {
    console.error("[remarketing]", (e as Error).message);
    return json({ error: "Não consegui concluir agora. Tente de novo." }, 500);
  }
});
