// Remarketing de licenciados (10/12/2026): o favorito "Atualizar remarketing" e a chegada da lista
// pela mesma aba (navegador do app do Claude), sem rede nem banco: o Escritório é um fetch falso.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import { codigoDoFavorito } from "../tools/remarketing-favorito.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const DESTINO = "https://anovaprofissao.com.br/remarketing#escritorio-aba";
const UA_APP = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Claude/18.57950.2 Chrome/156.0.0.0 Safari/537.36";
const UA_CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";

// rede de 120: o Jimmy, 114 ativos e 5 sem licença ativa (um com celular fora do padrão BR)
function rede() {
  const r = [{ idconsultor: 1971, nome: "Jimmy", situacao: "ativo", nivel: 0, patrocinador: null }];
  for (let i = 2; i <= 115; i++) r.push({ idconsultor: i, nome: "Ativo " + i, situacao: "ativo", nivel: 1, patrocinador: 1971, celular: "11987650000" });
  for (let i = 200; i < 205; i++) r.push({ idconsultor: i, nome: "Pessoa " + i, situacao: "vencido", nivel: 2, patrocinador: 2, celular: i === 204 ? "123" : "1198765" + String(i).padStart(4, "0") });
  return r;
}

function ambiente(ua) {
  const guardado = new Map();
  const pedidos = { data: 0, detalhe: 0, contato: 0 };
  const abriu = [];
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, set innerHTML(v) {}, textContent: "", parentNode: null });
  const ctx = {
    location: { hostname: "escritorio.igreenenergy.com.br", href: "https://escritorio.igreenenergy.com.br/" },
    navigator: { userAgent: ua },
    name: "",
    localStorage: { getItem: (k) => (guardado.has(k) ? guardado.get(k) : null), setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) },
    sessionStorage: { getItem: (k) => (k === "vo_session_token" ? "token-de-teste" : null) },
    document: { createElement: el, body: { appendChild() {} } },
    alert: (t) => { throw new Error("alert: " + t); },
    open: (url) => { abriu.push(url); return null; },        // janela bloqueada
    setTimeout: (fn) => { Promise.resolve().then(fn); return 1; },
    clearTimeout() {},
    addEventListener() {},
    fetch: async (url) => {
      const corpo = (b) => ({ ok: true, status: 200, json: async () => b });
      if (url.includes("/network-map/data")) { pedidos.data++; return corpo({ data: rede() }); }
      if (url.endsWith("/detalhe")) { pedidos.detalhe++; return corpo({ data: { perfil: { cadastro: "2024-01-02T00:00:00Z", dataAtivo: "2024-01-03T00:00:00Z", validadeLicenca: "2025-01-03T00:00:00Z" } } }); }
      if (url.endsWith("/contato")) { pedidos.contato++; return corpo({ data: { wa: "5599123456789" } }); }
      return { ok: false, status: 404, json: async () => null };
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  return { ctx, guardado, pedidos, abriu };
}

async function rodar(amb) {
  amb.ctx.__rmkRodando = false;
  amb.ctx.location.href = "https://escritorio.igreenenergy.com.br/";
  vm.runInContext(codigoDoFavorito(RAIZ), amb.ctx);
  for (let i = 0; i < 200 && amb.ctx.location.href !== DESTINO; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(amb.ctx.location.href, DESTINO, "a aba tem que ir sozinha para o /remarketing");
  assert.ok(amb.ctx.name.startsWith('{"rmk":"rmk-dados-v1"'), "a lista vai em window.name");
  return JSON.parse(amb.ctx.name).dados;
}

test("no navegador do app, o favorito lê na própria aba e leva a lista em window.name", async () => {
  const amb = ambiente(UA_APP);
  const dados = await rodar(amb);
  assert.equal(amb.abriu.length, 0, "não tenta abrir outra aba no app");
  assert.equal(dados.pessoas.length, 5);
  assert.deepEqual(amb.pedidos, { data: 1, detalhe: 5, contato: 1 });
  const p200 = dados.pessoas.find((p) => p.id === 200);
  assert.equal(p200.wa, "5511987650200");
  assert.equal(p200.validade, "2025-01-03");
  assert.equal(dados.pessoas.find((p) => p.id === 204).wa, "5599123456789");
  // o que fica guardado no Escritório: só situação e datas, sem nome nem telefone
  const g = amb.guardado.get("__rmk_conhecidos_v1");
  assert.equal(Object.keys(JSON.parse(g)).length, 5);
  assert.ok(!/Pessoa|wa|celular|5511/.test(g), "o guardado não pode ter nome nem telefone");

  // segunda vez: a sobra em window.name é apagada e o guardado evita reler as licenças
  amb.pedidos.detalhe = 0; amb.pedidos.contato = 0;
  const outra = await rodar(amb);
  assert.equal(amb.pedidos.detalhe, 0, "quem não mudou de situação não é relido");
  assert.equal(amb.pedidos.contato, 1, "o celular fora do padrão é perguntado de novo (não fica guardado)");
  assert.equal(outra.pessoas.find((p) => p.id === 201).validade, "2025-01-03");
});

test("pedido deixado pelo painel em window.name vale mesmo fora do app; janela bloqueada cai na mesma aba", async () => {
  const amb = ambiente(UA_CHROME);
  const conhecidos = {};
  for (let i = 200; i < 205; i++) conhecidos[i] = { situacao: "vencido", lido: true, validade: "2025-05-05", cadastro: "2024-01-02", ativo: null };
  amb.ctx.name = JSON.stringify({ rmk: "rmk-pedido-v1", em: Date.now(), conhecidos });
  const dados = await rodar(amb);
  assert.equal(amb.abriu.length, 0, "com pedido não abre janela");
  assert.equal(amb.pedidos.detalhe, 0);
  assert.equal(dados.pessoas.find((p) => p.id === 200).validade, "2025-05-05");

  // sem pedido, no Chrome: tenta a janela; bloqueada, faz na mesma aba
  const amb2 = ambiente(UA_CHROME);
  await rodar(amb2);
  assert.equal(amb2.abriu.length, 1);
  assert.equal(amb2.pedidos.detalhe, 5);
});

test("a página só aceita sozinha a lista que veio do Escritório", () => {
  const ui = readFileSync(path.join(RAIZ, "painel", "remarketing-ui.js"), "utf8");
  const ini = ui.indexOf("function rmkLerChegada(");
  const fim = ui.indexOf("\nvar rmkChegada");
  assert.ok(ini > 0 && fim > ini);
  const ctx = vm.createContext({ RMK_ESCRITORIO: "https://escritorio.igreenenergy.com.br" });
  vm.runInContext(ui.slice(ini, fim), ctx);
  const ler = ctx.rmkLerChegada;
  const nome = JSON.stringify({ rmk: "rmk-dados-v1", em: 1, dados: { pessoas: [{ id: 1 }] } });
  assert.equal(ler(nome, "https://escritorio.igreenenergy.com.br/").confiavel, true);
  assert.equal(ler(nome, "https://escritorio.igreenenergy.com.br/painel").confiavel, true);
  assert.equal(ler(nome, "https://escritorio.igreenenergy.com.br.golpe.com/").confiavel, false);
  assert.equal(ler(nome, "").confiavel, false);
  assert.equal(ler(JSON.stringify({ rmk: "rmk-dados-v1", dados: { pessoas: [] } }), ""), null);
  assert.equal(ler(JSON.stringify({ rmk: "rmk-pedido-v1", conhecidos: {} }), ""), null);
  assert.equal(ler('{"rmk":"rmk-dados-v1", quebrado', ""), null);
  assert.equal(ler("qualquer coisa", ""), null);
});

// Sessão nova do Escritório (24/12/2026): identidade em todo pedido e token de 15 minutos
const coletor = readFileSync(path.join(RAIZ, "painel", "remarketing-coletor.js"), "utf8");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (segundos, n) => `${b64({ alg: "x" })}.${b64({ exp: Math.floor(Date.now() / 1000) + segundos, n })}.a`;

function escritorioNovo({ token, validos = [], encerrada = false, falhasNaTroca = 0 }) {
  const pagina = { vo_identity_token: "ident-1", vo_session_token: token };
  const estado = { trocas: 0, recusas: 0, semIdentidade: 0, validos: new Set(validos), pagina };
  const responde = (status, b) => ({ ok: status < 300, status, json: async () => b });
  const ctx = {
    atob, Date, JSON,
    localStorage: { getItem: (k) => pagina[k] ?? null, setItem() { throw new Error("não pode gravar na sessão da página"); } },
    sessionStorage: { getItem: () => null },
    setTimeout: (fn) => { Promise.resolve().then(fn); return 1; },
    fetch: async (url, op) => {
      const h = op.headers;
      if (h["X-Identity-Session"] !== "ident-1") { estado.semIdentidade++; return responde(401, null); }
      if (encerrada) return responde(401, { error: { code: "IDENTITY_SESSION_ENDED" } });
      if (url.endsWith("/auth/identity-session")) {
        assert.equal(op.method, "POST");
        estado.trocas++;
        if (estado.trocas <= falhasNaTroca) return responde(503, null);
        const novo = jwt(900, estado.trocas);
        estado.validos.add(novo);
        return responde(201, { success: true, data: { token: novo, expiresIn: 900 } });
      }
      if (!estado.validos.has(h.Authorization.replace("Bearer ", ""))) { estado.recusas++; return responde(401, { error: { code: "UNAUTHORIZED" } }); }
      if (url.includes("/network-map/data")) return responde(200, { data: rede() });
      if (url.endsWith("/detalhe")) { estado.aoLer?.(); return responde(200, { data: { perfil: { validadeLicenca: "2025-01-03T00:00:00Z" } } }); }
      return responde(200, { data: { wa: "5599123456789" } });
    },
  };
  vm.createContext(ctx);
  vm.runInContext(coletor, ctx);
  return { ctx, estado };
}

test("sessão nova: token em dia vai com a identidade, sem pedir outro", async () => {
  const token = jwt(800, "pagina");
  const { ctx, estado } = escritorioNovo({ token, validos: [token] });
  assert.equal((await ctx.rmColetar({ ritmo: 1000 })).pessoas.length, 5);
  assert.deepEqual([estado.trocas, estado.recusas, estado.semIdentidade], [0, 0, 0]);
});

test("sessão nova: token vencido é trocado uma vez, mesmo se a primeira troca falhar", async () => {
  const { ctx, estado } = escritorioNovo({ token: jwt(-60, "pagina"), falhasNaTroca: 1 });
  assert.equal((await ctx.rmColetar({ ritmo: 1000 })).pessoas.length, 5);
  assert.deepEqual([estado.trocas, estado.recusas], [2, 0]);
});

test("sessão nova: token recusado no meio da leitura é trocado e nada se perde", async () => {
  const token = jwt(800, "pagina");
  const { ctx, estado } = escritorioNovo({ token, validos: [token] });
  let lidos = 0;
  estado.aoLer = () => { if (++lidos === 2) estado.validos.delete(token); };
  const dados = await ctx.rmColetar({ ritmo: 1000 });
  assert.equal(dados.pessoas.filter((p) => p.validade === "2025-01-03").length, 5);
  assert.equal(estado.trocas, 1);
  assert.equal(estado.pagina.vo_session_token, token);
});

test("sessão nova: login encerrado para com o aviso de entrar de novo", async () => {
  const { ctx } = escritorioNovo({ token: jwt(800, "pagina"), encerrada: true });
  await assert.rejects(ctx.rmColetar({ ritmo: 1000 }), /sessão do Escritório venceu/);
});
