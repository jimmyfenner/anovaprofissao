// Vídeos do canal na home (28/12/2026): lista em dados/videos.json, montada no build,
// títulos no /admin e nada disso no espelho de um licenciado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");
const ler = (...p) => readFileSync(path.join(RAIZ, ...p), "utf8");
const videos = JSON.parse(ler("dados", "videos.json"));
execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
const home = ler("dist", "home", "index.html");

test("a lista tem dados completos e chaves que o banco aceita", () => {
  assert.equal(new Set(videos.map((v) => v.youtubeId)).size, videos.length);
  for (const v of videos) {
    assert.match("canal_play_" + v.chave, /^[a-z0-9_]{2,40}$/);
    for (const s of ["", "-m"]) assert.ok(existsSync(path.join(RAIZ, "media", "canal", v.chave + s + ".webp")), "capa de " + v.chave);
    // o site não mostra valor de ganho (os vídeos têm; o texto ao lado deles, não)
    assert.doesNotMatch(v.titulo + " " + v.resumo, /R\$|por mês/i);
  }
});

test("a home mostra no máximo cinco, com um só em destaque", () => {
  const itens = [...home.matchAll(/<li class="canal__item[^>]*>/g)].map((m) => m[0]);
  const visiveis = itens.filter((i) => !/ hidden/.test(i));
  assert.ok(visiveis.length >= 1 && visiveis.length <= 5);
  assert.equal(visiveis.filter((i) => i.includes("canal__item--dest")).length, 1);
  assert.ok(!home.includes("<!--canal:lista-->"));
  assert.ok(home.indexOf('id="videos"') < home.indexOf('id="perguntas"'), "fica antes das perguntas");
});

test("o painel recebe os títulos, e o marcador some", () => {
  const admin = ler("dist", "admin", "index.html");
  assert.ok(!admin.includes("@@CANAL@@"));
  for (const v of videos) assert.ok(admin.includes(JSON.stringify(v.titulo)), v.titulo);
});

test("o espelho do licenciado sai sem os vídeos do canal", () => {
  const slug = Object.keys(JSON.parse(ler("tests", "fixtures", "licenciados", "licenciados.json")))[0];
  const pasta = [["licenciados", slug], [slug]].map((p) => path.join(RAIZ, "dist", ...p, "index.html")).find((f) => existsSync(f));
  assert.ok(pasta, "espelho de teste gerado");
  const espelho = readFileSync(pasta, "utf8");
  assert.ok(!espelho.includes('id="videos"') && !espelho.includes('href="#videos"') && !espelho.includes("data-yt="));
});
