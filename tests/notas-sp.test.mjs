// A nota da Vibra na S&P (29/12/2026, pedido do Jimmy): sai na home, nos espelhos e na página de
// integradores, com a lista das empresas brasileiras que têm BBB- ou mais (dados/notas-sp.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");
const ler = (...p) => readFileSync(path.join(RAIZ, ...p), "utf8");
execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
const { empresas, data } = JSON.parse(ler("dados", "notas-sp.json"));
const slug = Object.keys(JSON.parse(ler("tests", "fixtures", "licenciados", "licenciados.json")))[0];
const espelho = [["licenciados", slug], [slug]].map((p) => path.join("dist", ...p, "index.html")).find((f) => existsSync(path.join(RAIZ, f)));
const bloco = (html) => (html.match(/<div class="prova sp reveal" id="nota-vibra">[\s\S]*?<\/dl>[\s\S]*?<\/div>/) || [""])[0];

for (const [nome, arquivo] of [["home", "dist/home/index.html"], ["integradores", "dist/integradores/index.html"], ["espelho", espelho]]) {
  test(`${nome}: mostra a nota da Vibra e todas as empresas da lista`, () => {
    const b = bloco(ler(arquivo));
    assert.ok(b, "o bloco existe");
    assert.ok(!b.includes("<!--sp:"), "nenhum marcador sobrou");
    for (const e of empresas) assert.ok(b.includes(`>${e.nome}</dd>`), e.nome);
    assert.equal((b.match(/<dd/g) || []).length, empresas.length);
    // a nota sai como a S&P publica, com o sinal de menos, e com fonte e data
    assert.match(b, /A nota da Vibra é <span class="sp__n">BBB-<\/span>/);
    assert.ok(b.includes("lista de " + data.split("-").reverse().join("/")));
    // a nota é da Vibra: o texto não pode deixar parecer que é da iGreen
    assert.ok(b.includes("Esta é da Vibra, não da iGreen Energy"));
  });
}

test("integradores: o bloco não traz palavra de serviço financeiro (Google Ads, ver CLAUDE.md)", () => {
  assert.doesNotMatch(bloco(ler("dist/integradores/index.html")), /investiment|crédito|juros|ações|B3|dívida/i);
});

// As duas apresentações são cópias de decks que moram fora do repositório: se alguém copiar um deck antigo, ou
// trocar a lista em dados/notas-sp.json sem refazer o slide, o teste avisa.
for (const [nome, arquivo, abre] of [
  ["Plano de Negócios", "apresentacao/index.html", '<section class="slide vb-sl">'],
  ["integradores", "apresentacao-integradores/index.html", '<section class="s" id="s4b"'],
]) {
  test(`apresentação (${nome}): o slide da Vibra traz a nota, a data e as mesmas empresas da lista`, () => {
    const html = ler(arquivo);
    const ini = html.indexOf(abre);
    assert.ok(ini > 0, "o slide existe");
    const slide = html.slice(ini, html.indexOf("</section>", ini));
    for (const nota of new Set(empresas.map((e) => e.nota))) {
      const linha = slide.match(new RegExp(`<b>${nota.replace("+", "\\+")}</b><ul>(.*?)</ul>`));
      assert.ok(linha, "linha " + nota);
      assert.deepEqual([...linha[1].matchAll(/>([^<>]+)<\/li>/g)].map((m) => m[1]), empresas.filter((e) => e.nota === nota).map((e) => e.nome));
    }
    assert.match(slide, /BBB<span>-<\/span>/);
    assert.ok(slide.includes(data.split("-").reverse().join("/")));
    assert.ok(slide.includes("A nota é da Vibra, não da iGreen."));
    if (nome === "integradores") assert.doesNotMatch(slide, /investiment|crédito|juros|ações|B3|dívida/i);
  });
}
