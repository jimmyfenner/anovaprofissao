// A NOVA PROFISSÃO — função "whatsapp"
// Conecta um número via QR (instância nova a cada conexão),
// informa o estado e avisa os destinatários quando entra um lead.
// A chave da Evolution vive nos Secrets do Supabase, nunca no site.

import { destinosDoAviso, emailDoAviso, linhaLicenca } from "../_shared/aviso.mjs";

const EVO_URL = (Deno.env.get("EVOLUTION_URL") ?? "").replace(/\/+$/, "");
const EVO_KEY = Deno.env.get("EVOLUTION_APIKEY") ?? "";
const SB_URL  = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
// E-mail pelo Forward Email (padrão de todos os sistemas do Jimmy desde nov/2026).
// O remetente segue a página do lead: anovaprofissao.com.br ou, para integradores,
// querovendercarregador.com.br (os dois com envio liberado na conta, em 03/11/2026).
// O Resend fica de reserva: se o Forward Email falhar, a mesma mensagem vai por ele.
const FE_TOKEN = Deno.env.get("FORWARDEMAIL_API_TOKEN") ?? "";
const FE_REMETENTES = {
  home:  "A Nova Profissão <no-reply@anovaprofissao.com.br>",
  integ: "Quero Vender Carregador <no-reply@querovendercarregador.com.br>",
};
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "A Nova Profissao <onboarding@resend.dev>";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function evo(path: string, init: RequestInit = {}) {
  const r = await fetch(`${EVO_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", apikey: EVO_KEY, ...(init.headers ?? {}) },
  });
  const txt = await r.text();
  let body: unknown = txt;
  try { body = JSON.parse(txt); } catch { /* não-JSON */ }
  return { ok: r.ok, status: r.status, body };
}

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`,
      ...(init.headers ?? {}),
    },
  });
  return r.ok ? await r.json().catch(() => null) : null;
}

// Desde 04/11/2026 os avisos saem pela instância `pessoal`, a mesma do iGreen
// Turbo (duas sessões do mesmo número no mesmo servidor travavam o recebimento
// das duas). Este site só pode desconectar ou apagar instância que ele mesmo
// criou (anovaprofissao-*); as outras ele apenas deixa de usar.
const criadaPeloSite = (nome: string | null | undefined) =>
  typeof nome === "string" && nome.startsWith("anovaprofissao-");

function novoNome() {
  const d = new Date(), p = (n: number) => String(n).padStart(2, "0");
  return `anovaprofissao-${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}` +
         `-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

// a Evolution já devolveu o QR em vários formatos ao longo das versões
function achaQR(o: any): string | null {
  if (!o || typeof o !== "object") return null;
  const c = o.base64 ?? o.qrcode?.base64 ?? o.qr?.base64 ??
            o.code ?? o.qrcode?.code ?? o.instance?.qrcode?.base64;
  if (typeof c !== "string" || !c) return null;
  return c.startsWith("data:") ? c : `data:image/png;base64,${c}`;
}
function achaEstado(o: any): string {
  return o?.instance?.state ?? o?.state ?? o?.status ??
         o?.instance?.connectionStatus ?? o?.connectionStatus ?? "desconhecido";
}

// tenta o formato v2 e cai para o v1 se a versão do servidor for antiga
async function enviar(inst: string, numero: string, texto: string) {
  let r = await evo(`/message/sendText/${encodeURIComponent(inst)}`, {
    method: "POST", body: JSON.stringify({ number: numero, text: texto }),
  });
  if (!r.ok) {
    r = await evo(`/message/sendText/${encodeURIComponent(inst)}`, {
      method: "POST", body: JSON.stringify({ number: numero, textMessage: { text: texto } }),
    });
  }
  return r;
}

async function enviarEmail(para: string, assunto: string, texto: string, remetente = FE_REMETENTES.home) {
  const html = `<pre style="font:14px/1.6 -apple-system,Segoe UI,sans-serif;white-space:pre-wrap">${
    texto.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))
  }</pre>`;
  let falhaFE = "";
  if (FE_TOKEN) {
    const r = await fetch("https://api.forwardemail.net/v1/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${btoa(FE_TOKEN + ":")}` },
      body: JSON.stringify({ from: remetente, to: para, subject: assunto, text: texto, html }),
    });
    const t = await r.text();
    if (r.ok) return { ok: true, status: r.status, body: "" };
    falhaFE = `Forward Email HTTP ${r.status}: ${t.slice(0, 200)} | `;
  }
  if (!RESEND_KEY) return { ok: false, status: 0, body: falhaFE + "RESEND_API_KEY nao configurada" };
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_KEY}` },
    body: JSON.stringify({ from: EMAIL_FROM, to: [para], subject: assunto, text: texto, html }),
  });
  const t = await r.text();
  return { ok: r.ok, status: r.status, body: (falhaFE + t).slice(0, 400) };
}

// toda tentativa vira uma linha — é isto que responde "por que nao chegou"
async function registrar(linhas: unknown[]) {
  if (!linhas.length) return;
  await fetch(`${SB_URL}/rest/v1/notificacoes_log`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Prefer: "return=minimal",
    },
    body: JSON.stringify(linhas),
  }).catch(() => {});
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let body: any = {};
  try { body = await req.json(); } catch { /* vazio */ }
  const acao = body.action ?? (body.type === "INSERT" && body.table === "leads" ? "notify" : null);

  try {
    if (acao === "connect") {
      const cfg = await db("whatsapp_config?id=eq.1&select=instancia");
      const antiga = cfg?.[0]?.instancia;
      if (criadaPeloSite(antiga)) {
        await evo(`/instance/logout/${encodeURIComponent(antiga)}`, { method: "DELETE" });
        await evo(`/instance/delete/${encodeURIComponent(antiga)}`, { method: "DELETE" });
      }
      const nome = novoNome();
      const criada = await evo("/instance/create", {
        method: "POST",
        body: JSON.stringify({ instanceName: nome, qrcode: true, integration: "WHATSAPP-BAILEYS" }),
      });
      if (!criada.ok) return json({ error: "Não foi possível criar a instância", detalhe: criada.body }, 502);
      let qr = achaQR(criada.body);
      if (!qr) qr = achaQR((await evo(`/instance/connect/${encodeURIComponent(nome)}`)).body);
      await db("whatsapp_config?id=eq.1", {
        method: "PATCH",
        body: JSON.stringify({ instancia: nome, conectada_em: null, atualizado_em: new Date().toISOString() }),
      });
      return json({ ok: true, instancia: nome, qr });
    }

    if (acao === "status") {
      const cfg = await db("whatsapp_config?id=eq.1&select=instancia,conectada_em");
      const inst = cfg?.[0]?.instancia;
      if (!inst) return json({ ok: true, instancia: null, estado: "sem_instancia" });
      const estado = achaEstado((await evo(`/instance/connectionState/${encodeURIComponent(inst)}`)).body);
      if (estado === "open" && !cfg?.[0]?.conectada_em) {
        await db("whatsapp_config?id=eq.1", {
          method: "PATCH", body: JSON.stringify({ conectada_em: new Date().toISOString() }),
        });
      }
      return json({ ok: true, instancia: inst, estado });
    }

    if (acao === "disconnect") {
      const cfg = await db("whatsapp_config?id=eq.1&select=instancia");
      const inst = cfg?.[0]?.instancia;
      if (criadaPeloSite(inst)) {
        await evo(`/instance/logout/${encodeURIComponent(inst)}`, { method: "DELETE" });
        await evo(`/instance/delete/${encodeURIComponent(inst)}`, { method: "DELETE" });
      }
      await db("whatsapp_config?id=eq.1", {
        method: "PATCH",
        body: JSON.stringify({ instancia: null, conectada_em: null, atualizado_em: new Date().toISOString() }),
      });
      return json({ ok: true });
    }

    if (acao === "notify" || acao === "teste") {
      // reenvio manual: o painel manda só o id e a função busca o lead
      let L: any = body.record ?? {};
      if (!L?.nome && body.lead_id) {
        const achado = await db(`leads?id=eq.${body.lead_id}&select=*`);
        L = achado?.[0] ?? {};
      }

      // Lead de espelho (anovaprofissao.com.br/<slug>): o aviso vai para o
      // licenciado dono da página, não para os destinatários do Jimmy. Se o
      // licenciado estiver inativo ou sem cadastro, o aviso cai para o Jimmy,
      // para o lead nunca ficar sem dono.
      let lic: any = null;
      if (L.licenciado) {
        const achadoLic = await db(`licenciados?slug=eq.${encodeURIComponent(L.licenciado)}&ativo=eq.true&select=slug,nome,whatsapp,email`);
        lic = achadoLic?.[0] ?? null;
      }
      const ehTeste = acao === "teste";
      // reunião marcada pela função "agenda" (migração 17): vem antes do ehInteg,
      // porque a reunião da página de integradores também cita a página no texto
      const ehAgenda = L.tipo === "agendamento";
      // quem recebe: regras em _shared/aviso.mjs (o e-mail de reunião marcada vai sempre
      // para o contato@, pedido de nov/2026; lead de licenciado manda cópia por e-mail
      // para o contato@, pedido de 04/12/2026)
      const dest: any[] = destinosDoAviso({
        lic, ehAgenda, ehTeste,
        destinatarios: lic ? [] : await db("notificacao_destinatarios?ativo=eq.true&select=numero,email,nome"),
      });
      if (!dest.length) return json({ error: "Nenhum destinatário ativo" }, 400);

      // quem veio pelo botão de cadastro direto já decidiu: o aviso é outro
      const ehDireto = L.tipo === "direto";
      // página de integradores (querovendercarregador.com.br); o segundo teste
      // cobre leads gravados antes da migração 10, que chegam sem o tipo
      const ehInteg = L.tipo === "integrador" || /página de integradores/.test(L.solucao ?? "");
      const onde = `${L.cidade ?? "?"}/${L.uf ?? "?"}`;
      const quando = L.agenda_inicio
        ? new Date(L.agenda_inicio).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })
        : "?";

      // desde 06/12/2026 todo ponto de captação pede os dados do cadastro de licenciado da
      // iGreen (db/33): o aviso traz CPF, endereço e CEP para o Jimmy (ou o licenciado)
      // fazer o pré-cadastro se a pessoa não fizer. Lead antigo, sem CPF: as linhas somem.
      const cpfFmt = (c: string) => String(c).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
      const cepFmt = (c: string) => String(c).replace(/^(\d{5})(\d{3})$/, "$1-$2");
      // data de nascimento desde 10/12/2026 (db/36); lead de antes: a linha some
      const nascFmt = (n: string) => String(n).slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
      const linhasCadastro = L.cpf
        ? [`CPF: ${cpfFmt(L.cpf)}`, L.nascimento ? `Nascimento: ${nascFmt(L.nascimento)}` : null,
          `Endereço: ${L.endereco ?? "—"}`, `${onde} — CEP ${L.cep ? cepFmt(L.cep) : "?"}`]
        : [null];

      const corpoAgenda = [
        ehInteg ? "📅 *Reunião agendada — Conexão Mob (integrador)*" : "📅 *Reunião agendada — Apresentação iGreen Energy*", "",
        `*${L.nome ?? "?"}*`,
        `WhatsApp: ${L.whatsapp ?? "?"}`,
        L.email ? `E-mail: ${L.email}` : null,
        ...linhasCadastro, "",
        `Quando: ${quando} (30 min)`,
        L.agenda_meet ? `Google Meet: ${L.agenda_meet}` : null,
        L.agenda_aceite ? `Confirmou: ${L.agenda_aceite}` : null,
        L.experiencia ? `Atuação: ${L.experiencia}` : null,
        typeof L.video_pct === "number" ? `Vídeo medido no site: ${L.video_pct}%` : null, "",
        "O convite com o link já foi para o e-mail da pessoa e está na sua agenda.",
        `Origem: ${L.utm_source ?? "direto"}${L.utm_campaign ? " / " + L.utm_campaign : ""}`,
        L.whatsapp_e164 ? `Abrir conversa: https://wa.me/${L.whatsapp_e164}` : null,
      ];

      // cadastro direto com os dados (06/12/2026, home, espelhos e querovendercarregador):
      // a pessoa não vai mais ao site da iGreen; a página diz quem vai chamar, e quem chama
      // faz o pré-cadastro se ela não fizer
      const preCadastro = ehDireto && !!L.cpf;
      const corpoPreCadastro = [
        ehInteg ? "🔴 *CADASTRO DIRETO — integrador decidido (Conexão Mob)*" : "🔴 *CADASTRO DIRETO — pessoa decidida*", "",
        `*${L.nome ?? "?"}*`,
        `WhatsApp: ${L.whatsapp ?? "?"}`,
        `E-mail: ${L.email ?? "—"}`,
        ...linhasCadastro, "",
        ehInteg
          ? "Veio do querovendercarregador.com.br e deixou os dados para o cadastro de licenciado."
          : lic
            ? "Veio da sua página e deixou os dados para o cadastro de licenciado."
            : "Veio do anovaprofissao.com.br e deixou os dados para o cadastro de licenciado.",
        lic
          ? "A página disse que você vai chamar a pessoa pelo seu WhatsApp."
          : "A página disse que você vai chamar pelo (48) 99106-7007.",
        "Se a pessoa não concluir sozinha, faça o pré-cadastro na iGreen com esses dados.",
        // confirmação da licença (21/12/2026): no querovendercarregador, a marca e a animação
        linhaLicenca(L, ehInteg),
        typeof L.video_pct === "number" ? `Apresentação: ${L.video_pct}% assistido` : null, "",
        `Origem: ${L.utm_source ?? "direto"}${L.utm_campaign ? " / " + L.utm_campaign : ""}`,
        L.whatsapp_e164 ? `Abrir conversa: https://wa.me/${L.whatsapp_e164}` : null,
      ];

      // lead "direto" sem CPF: gravado antes de 06/12/2026, quando a janela pedia só nome,
      // e-mail e WhatsApp e levava ao cadastro oficial (a página de integradores ganhou o
      // botão em 20/11/2026; o solucao cita a página)
      const corpoDireto = preCadastro ? corpoPreCadastro : [
        ehInteg ? "🔴 *CADASTRO DIRETO — integrador decidido (Conexão Mob)*" : "🔴 *CADASTRO DIRETO — pessoa decidida*", "",
        `*${L.nome ?? "?"}*`,
        `WhatsApp: ${L.whatsapp ?? "?"}`,
        `E-mail: ${L.email ?? "—"}`, "",
        ehInteg
          ? "Veio do querovendercarregador.com.br: clicou para se cadastrar como"
          : "Essa pessoa nao fez o quiz: clicou para se cadastrar agora e foi",
        ehInteg
          ? "licenciado e foi para o cadastro oficial. Fale com essa pessoa hoje —"
          : "levada ao cadastro oficial. Fale com ela hoje — provavelmente esta",
        ehInteg
          ? "provavelmente esta com o formulario da iGreen aberto neste momento."
          : "com o formulario da iGreen aberto neste momento.",
        typeof L.video_pct === "number" ? `Apresentação: ${L.video_pct}% assistido` : null, "",
        `Origem: ${L.utm_source ?? "direto"}${L.utm_campaign ? " / " + L.utm_campaign : ""}`,
        L.whatsapp_e164 ? `Abrir conversa: https://wa.me/${L.whatsapp_e164}` : null,
      ];

      const corpoInteg = [
        "🔌 *Integrador — eletropostos (Conexão Mob)*", "",
        `*${L.nome ?? "?"}* — ${onde}`,
        `WhatsApp: ${L.whatsapp ?? "?"}`,
        L.email ? `E-mail: ${L.email}` : null,
        ...linhasCadastro, "",
        `Atuação: ${L.experiencia ?? "—"}`,
        `Clientes atendidos: ${L.perfil ?? "—"}`,
        `Interesse: ${L.objetivo ?? "—"}`,
        // leads de integrador anteriores a out/2026 não têm momento: some a linha
        L.momento ? `Momento: ${L.momento}` : null,
        // confirmação da licença (21/12/2026); lead da página sem ela leva o alerta
        linhaLicenca(L, ehInteg),
        // quanto da apresentação assistiu (migração 14); null = sem medição
        typeof L.video_pct === "number"
          ? `Apresentação: ${L.video_pct >= 90 ? "assistiu completo" : L.video_pct > 0 ? "assistiu parte" : "não assistiu"} (${L.video_pct}%)`
          : null, "",
        `Origem: ${L.utm_source ?? "direto"}${L.utm_campaign ? " / " + L.utm_campaign : ""}`,
        L.whatsapp_e164 ? `Abrir conversa: https://wa.me/${L.whatsapp_e164}` : null,
      ];

      // quem respondeu "Hoje não consigo investir" recebeu a oferta de economia
      // gratuita, não a de licença — o aviso precisa deixar isso claro de cara
      const semInvestir = L.investimento === "Hoje não consigo investir";
      const soAgora = typeof L.momento === "string" && L.momento.startsWith("É só agora");

      const corpoQuiz = [
        semInvestir
          ? `*Lead novo — sem investimento agora${soAgora ? " (quer voltar depois)" : ""}*`
          : "*Lead novo — A Nova Profissao*",
        semInvestir ? "Recebeu a oferta gratuita de economia na conta de luz." : null, "",
        `${L.nome ?? "?"} — ${onde}`,
        `WhatsApp: ${L.whatsapp ?? "?"}`,
        L.email ? `E-mail: ${L.email}` : null,
        ...linhasCadastro, "",
        `Objetivo: ${L.objetivo ?? "—"}`,
        `Disponibilidade: ${L.tempo ?? "—"}`,
        `Experiencia: ${L.experiencia ?? "—"}`,
        `Interesse: ${L.solucao ?? "—"}`,
        `Perfil: ${L.perfil ?? "—"}`,
        // leads anteriores à migração 07 não têm a coluna: some a linha em vez de "—"
        L.investimento ? `Investimento: ${L.investimento}` : null,
        L.momento ? `Momento: ${L.momento}` : null, "",
        `Origem: ${L.utm_source ?? "direto"}${L.utm_campaign ? " / " + L.utm_campaign : ""}`,
        L.whatsapp_e164 ? `Abrir conversa: https://wa.me/${L.whatsapp_e164}` : null,
      ];

      // null = linha opcional ausente; "" = linha em branco proposital (Boolean apagaria as duas)
      const corpo = ehTeste
        ? "Teste do A Nova Profissao. Se voce recebeu esta mensagem, os avisos de lead estao funcionando."
        : (ehAgenda ? corpoAgenda : ehDireto ? corpoDireto : ehInteg ? corpoInteg : corpoQuiz).filter((l) => l !== null).join("\n");
      // no espelho, a primeira linha diz de qual página o lead veio
      // e a última lembra onde ele acompanha os leads dele (painel dos licenciados, db/19)
      const texto = lic && !ehTeste ? `Via a sua pagina anovaprofissao.com.br/${lic.slug}\n\n${corpo}\n\nSeus leads: anovaprofissao.com.br/painel` : corpo;

      const assuntoBase = ehTeste
        ? "Teste de aviso — A Nova Profissao"
        : ehAgenda
          ? `📅 Reunião agendada: ${L.nome ?? "?"} — ${quando}`
        : preCadastro
          ? `🔴 CADASTRO DIRETO: ${L.nome ?? "?"} deixou os dados para o cadastro — ${onde}`
        : ehDireto
          ? `🔴 CADASTRO DIRETO: ${L.nome ?? "?"} foi para o cadastro agora`
          : ehInteg
            ? `🔌 Integrador (eletropostos): ${L.nome ?? "?"} — ${onde}`
          : semInvestir
            ? `Lead novo (sem investimento agora): ${L.nome ?? "?"} — ${onde}`
            : `Lead novo: ${L.nome ?? "?"} — ${onde}`;
      const assunto = lic && !ehTeste ? `[anovaprofissao.com.br/${lic.slug}] ${assuntoBase}` : assuntoBase;

      const cfg = await db("whatsapp_config?id=eq.1&select=instancia");
      const inst = cfg?.[0]?.instancia;

      const log: any[] = [];
      let zap = 0, mail = 0;

      await Promise.allSettled(dest.flatMap((d: any) => {
        const tarefas: Promise<void>[] = [];

        if (d.numero) {
          tarefas.push((async () => {
            if (!inst) {
              log.push({ lead_id: L.id ?? null, lead_nome: L.nome ?? null, canal: "whatsapp",
                         destino: d.numero, ok: false, detalhe: "Nenhum WhatsApp conectado" });
              return;
            }
            const r = await enviar(inst, d.numero, texto);
            if (r.ok) zap++;
            log.push({ lead_id: L.id ?? null, lead_nome: L.nome ?? null, canal: "whatsapp",
                       destino: d.numero, ok: r.ok,
                       detalhe: r.ok ? null : `HTTP ${r.status}: ${JSON.stringify(r.body).slice(0, 300)}` });
          })());
        }

        if (d.email) {
          tarefas.push((async () => {
            const m = emailDoAviso(d, { lic, corpo, texto, assunto, assuntoBase, ehInteg, ehTeste });
            const r = await enviarEmail(d.email, m.assunto, m.texto.replace(/\*/g, ""),
                                        ehInteg ? FE_REMETENTES.integ : FE_REMETENTES.home);
            if (r.ok) mail++;
            log.push({ lead_id: L.id ?? null, lead_nome: L.nome ?? null, canal: "email",
                       destino: d.email, ok: r.ok,
                       detalhe: r.ok ? null : `HTTP ${r.status}: ${r.body}` });
          })());
        }

        return tarefas;
      }));

      await registrar(log);
      const falhas = log.filter((l) => !l.ok);
      return json({
        ok: falhas.length === 0,
        whatsapp: zap, email: mail, total: log.length,
        falhas: falhas.map((l) => `${l.canal} ${l.destino}: ${l.detalhe}`),
      });
    }

    return json({ error: "Ação desconhecida" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
