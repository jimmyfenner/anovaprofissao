/* Parte do navegador do window.DadosCadastro (o build junta este arquivo às regras de
   supabase/functions/_shared/cadastro.mjs, dentro da mesma função; ver build.js).

   ligar(c) põe máscara no CPF, na data de nascimento (dd/mm/aaaa) e no CEP, deixa a UF em maiúsculas e, com o CEP completo,
   busca rua, bairro, cidade e UF no ViaCEP (só o CEP vai para lá). Se o serviço falhar,
   a pessoa digita. c = { cpf, nascimento, cep, rua, numero, complemento, bairro, cidade, uf, aviso },
   todos elementos; aviso (opcional) é o parágrafo que diz o que aconteceu com o CEP.

   ler(c) devolve o resultado de conferirCadastro com o que está nos campos. */
function ligar(c) {
  var buscado = "";
  function avisa(texto, erro) {
    if (!c.aviso) return;
    c.aviso.textContent = texto;
    c.aviso.classList.toggle("erro", !!erro);
  }
  function buscar() {
    var d = soDigitos(c.cep.value);
    if (d.length !== 8 || d === buscado) return;
    buscado = d;
    avisa("Buscando o endereço…");
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var limite = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch("https://viacep.com.br/ws/" + d + "/json/", ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (e) {
        if (soDigitos(c.cep.value) !== d) return;   // a pessoa já trocou o CEP
        if (!e || e.erro) { avisa("Não achei esse CEP. Confira ou preencha o endereço.", true); return; }
        if (e.logradouro) c.rua.value = e.logradouro;
        if (e.bairro) c.bairro.value = e.bairro;
        if (e.localidade) c.cidade.value = e.localidade;
        if (e.uf) c.uf.value = e.uf;
        [c.rua, c.bairro, c.cidade, c.uf].forEach(function (el) {
          try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (x) {}
        });
        avisa(e.logradouro ? "Endereço encontrado. Confira e complete o número." : "Achei a cidade. Complete o endereço.");
        // só leva o cursor adiante se a pessoa ainda está no CEP
        if (document.activeElement === c.cep) { try { (e.logradouro ? c.numero : c.rua).focus(); } catch (x) {} }
      })
      .catch(function () {
        if (soDigitos(c.cep.value) !== d) return;
        buscado = "";
        avisa("Não consegui buscar o endereço agora. Preencha abaixo.", true);
      })
      .then(function () { clearTimeout(limite); });
  }
  c.cpf.addEventListener("input", function () {
    var m = mascaraCpf(c.cpf.value);
    if (m !== c.cpf.value) c.cpf.value = m;
  });
  if (c.nascimento) {
    c.nascimento.addEventListener("input", function () {
      var m = mascaraData(c.nascimento.value);
      if (m !== c.nascimento.value) c.nascimento.value = m;
    });
  }
  c.cep.addEventListener("input", function () {
    var m = mascaraCep(c.cep.value);
    if (m !== c.cep.value) c.cep.value = m;
    if (soDigitos(m).length === 8) buscar();
  });
  c.cep.addEventListener("blur", buscar);
  if (c.uf.tagName === "INPUT") {
    c.uf.addEventListener("input", function () {
      var u = c.uf.value.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 2);
      if (u !== c.uf.value) c.uf.value = u;
    });
  }
}

function ler(c) {
  return conferirCadastro({
    cpf: c.cpf.value, nascimento: c.nascimento ? c.nascimento.value : "", cep: c.cep.value, rua: c.rua.value, numero: c.numero.value,
    complemento: c.complemento ? c.complemento.value : "", bairro: c.bairro.value,
    cidade: c.cidade.value, uf: c.uf.value,
  });
}
