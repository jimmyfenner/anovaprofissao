// Dados do cadastro da iGreen pedidos em todo ponto de captação (06/12/2026):
// as regras de supabase/functions/_shared/cadastro.mjs e a colagem delas nas páginas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import {
  conferirCadastro, conferirNascimento, cpfValido, mascaraCep, mascaraCpf, mascaraData, nomeCompleto, soDigitos,
} from "../supabase/functions/_shared/cadastro.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE = path.join(RAIZ, "tests", "fixtures", "licenciados");

// CPF de teste gerado pela própria regra (nenhum número de pessoa real no repositório)
function cpfDe(nove) {
  const d = nove.split("").map(Number);
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += d[i] * (t + 1 - i);
    d.push(((s * 10) % 11) % 10);
  }
  return d.join("");
}
const CPF = cpfDe("314159265");

const ENDERECO = { cpf: mascaraCpf(CPF), nascimento: "07/03/1990", cep: "01310-100", rua: "Avenida  Paulista ", numero: "1000",
  complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "sp" };

test("CPF: dígitos verificadores, com ou sem máscara", () => {
  assert.equal(cpfValido(CPF), true);
  assert.equal(cpfValido(mascaraCpf(CPF)), true);
  const errado = CPF.slice(0, 10) + String((Number(CPF[10]) + 1) % 10);
  assert.equal(cpfValido(errado), false);
  assert.equal(cpfValido("111.111.111-11"), false);
  assert.equal(cpfValido("123"), false);
  assert.equal(cpfValido(""), false);
});

test("máscaras de CPF e CEP", () => {
  assert.equal(mascaraCpf("1234"), "123.4");
  assert.equal(mascaraCpf("1234567"), "123.456.7");
  assert.equal(mascaraCpf("12345678901999"), "123.456.789-01");
  assert.equal(mascaraCep("013101"), "01310-1");
  assert.equal(mascaraCep("01310100"), "01310-100");
  assert.equal(soDigitos(" (48) 9 "), "489");
});

test("nome completo: nome e sobrenome", () => {
  assert.equal(nomeCompleto("  Ana   Souza "), "Ana Souza");
  assert.equal(nomeCompleto("Zé Silva"), "Zé Silva");
  assert.equal(nomeCompleto("Ana"), null);
  assert.equal(nomeCompleto("Ana S"), null);
  assert.equal(nomeCompleto(""), null);
});

test("data de nascimento: máscara, data que existe e maior de 18", () => {
  // 10/12/2026 às 12h de Brasília
  const HOJE = new Date(Date.UTC(2026, 11, 10, 15));
  assert.equal(mascaraData("0703"), "07/03");
  assert.equal(mascaraData("07031990999"), "07/03/1990");
  assert.deepEqual(conferirNascimento("07/03/1990", HOJE), { iso: "1990-03-07" });
  assert.deepEqual(conferirNascimento("07031990", HOJE), { iso: "1990-03-07" });
  assert.deepEqual(conferirNascimento("1990-03-07", HOJE), { iso: "1990-03-07" });
  assert.ok(conferirNascimento("31/02/1990", HOJE).erro, "31 de fevereiro não existe");
  assert.ok(conferirNascimento("07/13/1990", HOJE).erro);
  assert.ok(conferirNascimento("07/03/90", HOJE).erro);
  assert.ok(conferirNascimento("", HOJE).erro);
  assert.ok(conferirNascimento("01/01/1900", HOJE).erro, "mais de 110 anos");
  // 18 anos completos no dia do aniversário, não um dia antes
  assert.deepEqual(conferirNascimento("10/12/2008", HOJE), { iso: "2008-12-10" });
  assert.match(conferirNascimento("11/12/2008", HOJE).erro, /maiores de 18/);
  assert.match(conferirNascimento("01/01/2030", HOJE).erro, /Confira/);
});

test("conferirCadastro: devolve só dígitos e o endereço montado", () => {
  assert.deepEqual(conferirCadastro(ENDERECO), {
    ok: true,
    dados: { cpf: CPF, nascimento: "1990-03-07", cep: "01310100", endereco: "Avenida Paulista, 1000, Bela Vista", cidade: "São Paulo", uf: "SP" },
  });
  const comCompl = conferirCadastro({ ...ENDERECO, complemento: "apto 4" });
  assert.equal(comCompl.dados.endereco, "Avenida Paulista, 1000, apto 4, Bela Vista");
});

test("conferirCadastro: aponta o primeiro campo com problema", () => {
  const campo = (mudanca) => conferirCadastro({ ...ENDERECO, ...mudanca }).campo;
  assert.equal(campo({ cpf: "000.000.000-00" }), "cpf");
  assert.equal(campo({ nascimento: "" }), "nascimento");
  assert.equal(campo({ cep: "0131" }), "cep");
  assert.equal(campo({ rua: "" }), "rua");
  assert.equal(campo({ numero: " " }), "numero");
  assert.equal(campo({ bairro: "" }), "bairro");
  assert.equal(campo({ cidade: "" }), "cidade");
  assert.equal(campo({ uf: "XX" }), "uf");
  assert.equal(conferirCadastro(undefined).ok, false);
});

test("build cola as regras em todo ponto de captação, espelhos incluídos", () => {
  execFileSync(process.execPath, ["build.js"], { cwd: RAIZ, stdio: "pipe", env: { ...process.env, LICENCIADOS_TESTE: FIXTURE } });
  for (const pagina of ["home", "integradores", "home-agendar", "integradores/agendar", "fulanateste"]) {
    const html = readFileSync(path.join(RAIZ, "dist", ...pagina.split("/"), "index.html"), "utf8");
    assert.ok(!html.includes("@@CADASTRO@@"), `${pagina}: o marcador tem que sumir no build`);
    const js = (html.match(/var DadosCadastro = \(function\(\)\{[\s\S]*?\n\}\)\(\);/) || [])[0];
    assert.ok(js, `${pagina}: falta o DadosCadastro`);
    assert.ok(!/\bexport\s/.test(js), `${pagina}: o DadosCadastro não pode ter "export"`);
    const ctx = { window: {}, document: {} };
    vm.runInNewContext(js + "\nthis.D = DadosCadastro;", ctx);
    assert.equal(ctx.D.cpfValido(CPF), true, pagina);
    assert.equal(typeof ctx.D.ligar, "function", pagina);
    assert.equal(ctx.D.conferirCadastro(ENDERECO).ok, true, pagina);
  }
});
