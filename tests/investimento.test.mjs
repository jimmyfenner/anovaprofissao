// Confirmação do investimento (21/12/2026, pedido do Jimmy): nenhum lead do querovendercarregador.com.br
// chega sem a marca de que a pessoa sabe da licença de R$ 1.997 por ano. A janela de cadastro direto
// abre com a animação da iGreen e a licença anual, e os campos só aparecem depois da marca; o formulário
// e a agenda de integradores pedem a mesma marca antes de enviar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");
const pagina = (p) => readFileSync(path.join(RAIZ, "dist", ...p.split("/"), "index.html"), "utf8");

test("página de integradores: janela de cadastro e formulário pedem a confirmação do investimento", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
  const html = pagina("integradores");

  // a janela abre na etapa da animação + licença; os campos ficam escondidos até a marca
  assert.match(html, /<div id="cd-antes">[\s\S]*?id="cd-vid"[^>]*data-vimeo="\d+"[\s\S]*?id="cd-ciente"[\s\S]*?id="cd-seguir"[\s\S]*?<div id="cd-dados" hidden>/);
  assert.ok(html.indexOf('id="cd-dados" hidden') < html.indexOf('id="cd-nome"'), "os campos ficam na segunda etapa");
  assert.ok(html.includes('id="f-ciente"'), "o formulário tem a marca");

  // o envio para sem a marca, nos dois caminhos
  assert.ok(html.includes('if(!$("#f-ciente").checked)'), "formulário confere a marca");
  assert.ok(html.includes("if(!confirmou || !ciente.checked)"), "janela confere a marca");

  // e o lead leva a confirmação (leads.investimento) nos dois caminhos
  assert.equal((html.match(/L\[COL_CIENTE\] = textoCiente\((true|false)\)/g) || []).length, 2);
  // a página de integradores não leva a palavra "investimento" (Google Ads, verificação de serviços
  // financeiros: ver CLAUDE.md); a coluna do banco tem o nome montado no código
  assert.ok(!/investiment/i.test(html), "a página de integradores não pode ter a palavra investimento");
  assert.ok(html.includes('var CIENTE = "Ciente da licença de R$ 1.997 por ano"'));

  // a animação segue o vídeo de abertura da home quando ele é do Vimeo
  assert.ok(html.includes('c.chave === "video_hero" && c.valor) trocarAnimacao(c.valor)'));
});

test("agenda de integradores pede a licença anual, como a da home", () => {
  const integ = pagina("integradores/agendar"), home = pagina("home-agendar");
  for (const [nome, h] of [["integradores/agendar", integ], ["home-agendar", home]]) {
    assert.equal((h.match(/id="ciente"/g) || []).length, 1, `${nome}: uma marca de ciente`);
    assert.match(h, /R\$(?:&nbsp;| )1\.997 <small>por ano<\/small>/, `${nome}: falta o valor`);
    assert.ok(h.includes('ciente_investimento: $("#ciente").checked'), `${nome}: a marca vai no pedido da reunião`);
  }
  assert.ok(integ.includes("ciente.checked && !window.SouLicenciado.bloqueia()"), "integradores: o Continuar espera a marca");
  assert.ok(!/investiment/i.test(integ.replace(/ciente_investimento/g, "")), "a agenda de integradores não pode ter a palavra investimento");
  assert.ok(!home.includes("Você já assistiu ao vídeo de apresentação?"), "a agenda da home continua sem o vídeo da Mob");
});

test("home e espelhos não ganham a janela nova", () => {
  for (const p of ["home", "fulanateste"]) {
    assert.ok(!pagina(p).includes('id="cd-ciente"'), `${p}: a janela nova é só da página de integradores`);
  }
});
