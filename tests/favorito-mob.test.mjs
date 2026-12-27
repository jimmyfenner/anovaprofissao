// "Cadastrar no iGreen Mob" no /admin (27/12/2026): o painel só entrega os dados do lead à página da iGreen Mob que ele
// mesmo abriu, e anota no lead quando ela confirma.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";

const html = readFileSync(path.join(fileURLToPath(new URL("..", import.meta.url)), "admin.html"), "utf8");
const trecho = html.slice(html.indexOf('var MOB_ORIGEM = "'), html.indexOf("function salvarNota(id, texto){"));

function painel(){
  const enviados = [], notas = [], abertos = [];
  const janela = { postMessage: (m, destino) => enviados.push({ m, destino }) };
  let ouvir;
  const contexto = {
    leads: [{ id: "l1", nome: "Ana Souza", cpf: "52998224725", nascimento: "1990-03-25", email: "ana@exemplo.com", whatsapp: "(48) 99999-1234", whatsapp_e164: "5548999991234", anotacoes: "Ligar à tarde" }],
    window: { open: (url, nome) => { abertos.push({ url, nome }); return janela; }, addEventListener: (_t, f) => { ouvir = f; } },
    $: () => null, alert: () => {}, Date,
    salvarNota: (id, texto) => notas.push({ id, texto }),
  };
  vm.runInNewContext(trecho, contexto);
  return { contexto, janela, enviados, notas, abertos, ouvir: (e) => ouvir(e) };
}
const MOB = "https://igreenmob.com.br";

test("abre o pré-cadastro no link do Jimmy, sem dado do lead no endereço", () => {
  const p = painel();
  p.contexto.cadastrarNoMob("l1");
  assert.equal(p.abertos[0].url, MOB + "/pre-cadastro?ref=7d5d9d46-76c7-4815-b452-913a2369a43d");
  assert.ok(!/529|Ana|99999/.test(JSON.stringify(p.abertos)));
});

test("os dados só vão para a página da iGreen Mob que o painel abriu", () => {
  const p = painel();
  p.contexto.cadastrarNoMob("l1");
  p.ouvir({ origin: "https://outro.com", source: p.janela, data: { tipo: "mob-pronto" } });
  p.ouvir({ origin: MOB, source: {}, data: { tipo: "mob-pronto" } });
  assert.equal(p.enviados.length, 0);
  p.ouvir({ origin: MOB, source: p.janela, data: { tipo: "mob-pronto" } });
  assert.equal(p.enviados[0].destino, MOB);
  assert.equal(p.enviados[0].m.lead.cpf, "52998224725");
  assert.equal(p.enviados[0].m.lead.whatsapp, "5548999991234");
});

test("pré-cadastro confirmado vira uma linha nas anotações, sem apagar as que existem", () => {
  const p = painel();
  p.contexto.cadastrarNoMob("l1");
  p.ouvir({ origin: MOB, source: p.janela, data: { tipo: "mob-feito" } });
  assert.match(p.notas[0].texto, /^Ligar à tarde\nPré-cadastro iGreen Mob feito em \d{2}\/\d{2}\/\d{4}$/);
});

test("lead do espelho de um licenciado não tem o botão", () => {
  assert.match(html, /\(l\.licenciado \? '' : '<button class="btn btn--sm" type="button" data-mob=/);
});
