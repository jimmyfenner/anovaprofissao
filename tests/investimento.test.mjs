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

// 27/12/2026 (pedido do Jimmy): ninguém fala com ele pela home sem antes deixar o pré-cadastro.
// O botão flutuante e o da condição especial abrem a janela de cadastro com uma etapa antes dos
// campos (animação opcional + marca obrigatória da licença); o WhatsApp só aparece no "Recebido".
// A animação da iGreen dentro da janela (#cd-vid) continua só na página de integradores.
test("home: os botões de WhatsApp abrem o pré-cadastro, com a marca da licença antes dos campos", () => {
  const home = pagina("home");
  assert.match(home, /<a class="float" id="float-wa" href="#"[^>]*data-contato="flutuante"/);
  assert.match(home, /<a [^>]*id="wa-condicao" href="#" data-contato="condicao"/);
  assert.match(home, /<div id="cd-antes" hidden>[\s\S]*?id="cd-ver"[\s\S]*?R\$&nbsp;1\.997 <small>por ano<\/small>[\s\S]*?id="cd-ciente"[\s\S]*?id="cd-seguir"[\s\S]*?<div id="cd-form">/);
  assert.ok(!home.includes('id="cd-vid"'), "a animação dentro da janela é só da página de integradores");

  // na home nenhum dos dois botões recebe link de WhatsApp: o código só os liga no espelho
  assert.ok(home.includes('function atualizarLinksWa(){\n    if(!LIC) return;'), "links diretos só no espelho");
  assert.ok(home.includes('if(!LIC) $$("[data-contato]").forEach('), "na home os botões abrem a janela");
  // sem a marca não se chega aos campos, e o lead leva a confirmação
  assert.ok(home.includes("if(!ciente.checked){"), "o Continuar confere a marca");
  assert.ok(home.includes('var CIENTE = "Ciente da licença de R$ 1.997 por ano"'));
  assert.ok(home.includes("if(cienteOk) lead.investimento = CIENTE +"), "o lead leva a confirmação");
  assert.ok(home.includes("cadastro_direto_ciente:1"), "a etapa entra no funil");

  // o que a tela "Recebido" oferece, conforme o que a pessoa pediu
  const m = home.match(/\/\* depois:inicio \*\/([\s\S]*?)\/\* depois:fim \*\//);
  assert.ok(m, "falta a função depoisDoCadastro entre os marcadores");
  const depois = new Function(m[1] + "; return depoisDoCadastro;")();
  const cond = depois("condicao", "Jimmy", "Ana Souza");
  assert.equal(cond.botao, "Perguntar a condição especial");
  assert.match(cond.msg, /^Oi, Jimmy! Sou Ana Souza\. Acabei de deixar meus dados .* Qual é a condição especial que você tem para mim\?$/);
  assert.match(depois("flutuante", "Jimmy", "Ana Souza").msg, /Acabei de deixar meus dados .* entender melhor a oportunidade\.$/);
  assert.match(depois(null, "Jimmy", "Ana Souza").msg, /cadastro de licenciado na iGreen Energy/);
});

test("página de transição: o botão flutuante leva ao pré-cadastro da home, não ao WhatsApp", () => {
  const html = pagina("transicao-energetica");
  assert.match(html, /<a class="float" id="float-wa" href="https:\/\/anovaprofissao\.com\.br\/\?falar=1"/);
  assert.ok(!/wa\.me/.test(html), "a página de transição não abre o WhatsApp direto");
  assert.ok(pagina("home").includes("[?&]falar=1(&|$)"), "a home abre a janela com ?falar=1");
});

test("espelho de licenciado: os botões continuam abrindo o WhatsApp do próprio licenciado", () => {
  const esp = pagina("fulanateste");
  assert.match(esp, /id="wa-condicao" href="https:\/\/wa\.me\/\d+\?text=/);
  assert.ok(!/id="wa-condicao"[^>]*data-contato/.test(esp), "o botão da licença do espelho é link direto");
  assert.ok(esp.includes("window.ANP_LIC"), "o espelho se identifica para o código não abrir a janela");
});
