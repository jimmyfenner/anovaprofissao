// O build cola o renderizador e o selo de mensagem agendada no painel
// (dist/admin/index.html), cada um no lugar do seu marcador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
// licenciados de teste no lugar do Supabase (tools/licenciados.mjs, LICENCIADOS_TESTE)
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");

test("build.js põe o renderizador e o selo no painel, sem export", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
  const html = readFileSync(path.join(RAIZ, "dist", "admin", "index.html"), "utf8");
  assert.match(html, /function renderizar\(modelo, dados, agora, sorteio\)/);
  assert.match(html, /function variaveisDesconhecidas\(/);
  assert.match(html, /var VARIAVEIS = \[/);
  assert.ok(!html.includes("export "), 'dist/admin/index.html não pode ter "export "');
  assert.ok(!html.includes("@@MENSAGEM@@"), "o marcador tem que sumir no build");
  // selo "mensagem agendada" (painel/selo.mjs), colado no mesmo script
  assert.match(html, /function selosMensagem\(envios, disparos, agora\)/);
  assert.match(html, /function seloDoNumero\(mapa, numero\)/);
  assert.ok(!html.includes("@@SELO@@"), "o marcador do selo tem que sumir no build");

  // conversa pelo iGreen Turbo (17/11/2026): as contas e a janela, no mesmo script
  assert.match(html, /function convSelo\(r, agora\)/);
  assert.match(html, /function cvAbrir\(l\)/);
  assert.ok(!html.includes("@@CONVERSA"), "os marcadores da conversa têm que sumir no build");
  assert.match(html, /id="conv"/, "a janela da conversa está no painel");

  // o script do painel continua válido (sintaxe) depois da colagem
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const painel = scripts.find((s) => s.includes("function renderizar("));
  assert.ok(painel, "script do painel com o renderizador");
  assert.ok(painel.includes("function selosMensagem("), "o selo entra no mesmo script do painel");
  assert.doesNotThrow(() => new vm.Script(painel, { filename: "admin.js" }));
});

test("a Conversa do /reunioes é a mesma do /admin", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
  const ler = (...p) => readFileSync(path.join(RAIZ, ...p), "utf8");
  const html = ler("dist", "reunioes", "index.html");
  assert.ok(!html.includes("@@"), "nenhum marcador sobra no build");
  for (const arq of ["conversa.html", "conversa.css"]) {
    const parte = ler("painel", arq);
    assert.equal(html.split(parte).length, 2, arq + " entra uma vez no /reunioes");
    assert.equal(ler("dist", "admin", "index.html").split(parte).length, 2, arq + " entra uma vez no /admin");
  }
  // todo elemento fixo que a janela procura existe na página (os outros a própria janela cria)
  const ids = new Set([...ler("painel", "conversa-ui.js").matchAll(/\$\("#((?:cv-|conv)[\w-]*)"\)\.addEventListener/g)].map((m) => m[1]));
  assert.ok(ids.size > 10);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), "falta #" + id + " no /reunioes");
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes("function cvAbrir("));
  assert.ok(script, "a janela entra no script da página");
  assert.doesNotThrow(() => new vm.Script(script, { filename: "reunioes.js" }));
  // CV_PAGINA precisa estar pronta antes da janela, e nenhuma função pode ter dois donos
  assert.ok(script.indexOf("var CV_PAGINA = {") < script.indexOf("var cvPag = "));
  const nomes = [...script.matchAll(/^(?:var|function) +([\w$]+)/gm)].map((m) => m[1]);
  assert.deepEqual(nomes.filter((n, i) => nomes.indexOf(n) !== i), []);
  // gravar áudio e vídeo redondo: o site precisa liberar microfone e câmera nesta página
  const regra = JSON.parse(ler("vercel.json")).headers.find((h) => h.source === "/reunioes");
  assert.match(regra.headers[0].value, /microphone=\(self\), camera=\(self\)/);
});

test("página de licenciada sai do banco com gênero, versão e sem nada do Jimmy", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
  const html = readFileSync(path.join(RAIZ, "dist", "fulanateste", "index.html"), "utf8");
  assert.match(html, /"versao":"20261104T190000"/, "versão que o /admin confere");
  assert.match(html, /licenciada independente da iGreen Energy em Balneário Camboriú\/SC/);
  assert.match(html, /src="\/media\/licenciados\/fulanateste-1762280000000\.jpg"/);
  assert.ok(!/Licenciad[ao] desde|Qualificação /.test(html), "sem data nem qualificação, os selos somem");
  assert.ok(!/5548991067007|99106-7007|[?&]id=1971\b/.test(html), "nada do Jimmy");
  const priv = readFileSync(path.join(RAIZ, "dist", "fulanateste", "privacidade", "index.html"), "utf8");
  assert.match(priv, /licenciada independente da iGreen Energy, estabelecida em Balneário Camboriú/);
  const termos = readFileSync(path.join(RAIZ, "dist", "fulanateste", "termos", "index.html"), "utf8");
  assert.match(termos, /mantido por Fulana Teste de Souza, licenciada independente/);
  assert.ok(!/licenciado independente/.test(termos.replace(/Jimmy Fenner, também licenciado independente/, "")), "o gênero vale em todo o texto");
});
