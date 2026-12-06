// Dados do cadastro de licenciado da iGreen, pedidos em todos os pontos de captação
// do anovaprofissao.com.br e do querovendercarregador.com.br (pedido de 06/12/2026):
// nome completo, CPF, e-mail, WhatsApp, CEP e endereço completo. Com eles o
// responsável faz o pré-cadastro de quem não concluir sozinho; quem não manda
// tudo não vira lead.
//
// Fonte única das regras. A função `agenda` importa este módulo, os testes também
// (tests/cadastro.test.mjs), e o build embute o mesmo código nas páginas, sem os
// "export", junto de parciais/cadastro-campos.js (máscaras e busca do CEP), como
// window.DadosCadastro. Por isso o estilo é o das páginas (var, function) e não há
// nome nem telefone de ninguém aqui: o mesmo código vai para os espelhos.

export var UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

export function soDigitos(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }

// dígitos verificadores; recusa também os de um número só (111.111.111-11)
export function cpfValido(v) {
  var c = soDigitos(v);
  if (!/^\d{11}$/.test(c) || /^(\d)\1{10}$/.test(c)) return false;
  for (var t = 9; t < 11; t++) {
    var s = 0;
    for (var i = 0; i < t; i++) s += Number(c[i]) * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== Number(c[t])) return false;
  }
  return true;
}

export function mascaraCpf(v) {
  var d = soDigitos(v).slice(0, 11);
  if (d.length > 9) return d.slice(0, 3) + "." + d.slice(3, 6) + "." + d.slice(6, 9) + "-" + d.slice(9);
  if (d.length > 6) return d.slice(0, 3) + "." + d.slice(3, 6) + "." + d.slice(6);
  if (d.length > 3) return d.slice(0, 3) + "." + d.slice(3);
  return d;
}

export function mascaraCep(v) {
  var d = soDigitos(v).slice(0, 8);
  return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
}

function limpo(v, max) { return String(v == null ? "" : v).trim().replace(/\s+/g, " ").slice(0, max); }

// nome e sobrenome: ao menos duas palavras de duas letras ("Zé Silva" passa, "Ana" não)
export function nomeCompleto(v) {
  var n = limpo(v, 120);
  var palavras = n.split(" ").filter(function (p) { return p.replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 2; });
  return palavras.length >= 2 ? n : null;
}

/**
 * Confere CPF, CEP e endereço. Recebe os campos como vieram do formulário
 * ({ cpf, cep, rua, numero, complemento, bairro, cidade, uf }) e devolve
 * { ok: true, dados: { cpf, cep, endereco, cidade, uf } }, com CPF e CEP só em
 * dígitos e o endereço como "rua, número, complemento, bairro", ou
 * { ok: false, campo, erro } com o primeiro problema, na ordem da tela.
 */
export function conferirCadastro(v) {
  v = v || {};
  var cpf = soDigitos(v.cpf), cep = soDigitos(v.cep);
  var rua = limpo(v.rua, 160), numero = limpo(v.numero, 12), complemento = limpo(v.complemento, 60);
  var bairro = limpo(v.bairro, 80), cidade = limpo(v.cidade, 80), uf = limpo(v.uf, 2).toUpperCase();
  if (!cpfValido(cpf)) return { ok: false, campo: "cpf", erro: "Confira o CPF." };
  if (cep.length !== 8) return { ok: false, campo: "cep", erro: "Confira o CEP." };
  if (rua.length < 3) return { ok: false, campo: "rua", erro: "Escreva o endereço (rua ou avenida)." };
  if (!numero) return { ok: false, campo: "numero", erro: "Escreva o número do endereço. Se não tiver, escreva S/N." };
  if (bairro.length < 2) return { ok: false, campo: "bairro", erro: "Escreva o bairro." };
  if (cidade.length < 2) return { ok: false, campo: "cidade", erro: "Escreva a cidade." };
  if (UFS.indexOf(uf) < 0) return { ok: false, campo: "uf", erro: "Confira o estado (UF)." };
  return {
    ok: true,
    dados: { cpf: cpf, cep: cep, endereco: [rua, numero, complemento, bairro].filter(Boolean).join(", "), cidade: cidade, uf: uf },
  };
}
