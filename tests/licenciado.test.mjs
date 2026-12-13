// Botão "SOU LICENCIADO" (13/12/2026): a página de integradores e a agenda de integradores recebem
// parciais/sou-licenciado.js pelo build; a home, a agenda da home e os espelhos não.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");
const pagina = (p) => readFileSync(path.join(RAIZ, "dist", ...p.split("/"), "index.html"), "utf8");
const WIDGET = /var SouLicenciado = \(function\(\)\{[\s\S]*?\n\}\)\(\);/;

/** Roda o botão fora do navegador: só o que ele lê antes de ser ligado a um elemento. */
function carregar(js, cookie = "") {
  const ctx = { document: { cookie }, location: { protocol: "https:" }, console };
  vm.runInNewContext(js + "\nthis.S = SouLicenciado;", ctx);
  return ctx.S;
}

test("build cola o botão SOU LICENCIADO só nas páginas de integradores", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });

  for (const p of ["integradores", "integradores/agendar"]) {
    const html = pagina(p);
    assert.ok(!html.includes("@@LICENCIADO@@"), `${p}: o marcador tem que sumir no build`);
    const js = (html.match(WIDGET) || [])[0];
    assert.ok(js, `${p}: falta o SouLicenciado`);
    assert.ok(js.includes("PROCURE SUA LIDERANÇA NA IGREEN."), `${p}: falta o aviso de quem está fora da equipe`);
    assert.ok(js.includes("ESTE MATERIAL É APENAS PARA A EQUIPE DE VENDAS DO ACIONISTA JIMMY FENNER."), p);
    assert.ok(js.includes(">SOU LICENCIADO</button>"), `${p}: falta o botão`);
    assert.ok(!html.includes("Confirmo que não sou licenciado iGreen"), `${p}: a caixa de confirmação antiga saiu`);
  }
  assert.ok(pagina("integradores").includes('id="f-licenciado"'), "formulário de integradores");
  assert.ok(pagina("integradores").includes('id="cd-licenciado"'), "janela de cadastro direto");
  assert.ok(pagina("integradores/agendar").includes('id="ag-licenciado"'), "agenda de integradores");

  for (const p of ["home", "home-agendar", "fulanateste"]) {
    const html = pagina(p);
    assert.ok(!WIDGET.test(html), `${p}: o botão é só das páginas de integradores`);
    assert.ok(!html.includes("@@LICENCIADO@@"), p);
    for (const id of ["f-licenciado", "cd-licenciado", "ag-licenciado"]) assert.ok(!html.includes(`id="${id}"`), `${p}: ${id}`);
  }
});

test("o botão lê do aparelho quem já conferiu o ID", () => {
  const js = pagina("integradores").match(WIDGET)[0];

  const livre = carregar(js);
  assert.equal(livre.situacao(), "livre");
  assert.equal(livre.bloqueia(), false, "quem não tocou no botão segue normalmente");
  assert.equal(livre.trava(), false);

  const fora = carregar(js, "outro=1; anp_licenciado=fora");
  assert.equal(fora.situacao(), "fora");
  assert.equal(fora.bloqueia(), true, "ID fora da equipe não avança");
  assert.equal(fora.trava(), true);

  const equipe = carregar(js, "anp_licenciado=equipe");
  assert.equal(equipe.situacao(), "equipe");
  assert.equal(equipe.bloqueia(), false, "ID da equipe avança");

  assert.equal(carregar(js, "anp_licenciado=qualquer").situacao(), "livre", "valor desconhecido não vale");
});
