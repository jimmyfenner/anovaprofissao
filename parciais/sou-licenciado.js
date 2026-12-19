/* Botão "SOU LICENCIADO" (13/12/2026, pedido do Jimmy). O build cola este arquivo no lugar do marcador
   LICENCIADO da página de integradores e da agenda de integradores (build.js, colarLicenciado).
   Quem é licenciado iGreen toca no botão e informa o ID; a página pergunta à rota da rede
   (sistemaigreen.com.br/api/public/rede/verificar, a mesma da apresentação) se o ID está na equipe do Jimmy.
   Da equipe, segue. Fora da equipe, aparece o aviso grande e o formulário não avança; o aparelho lembra o
   resultado (cookie anp_licenciado: 30 dias para a equipe, um ano para quem ficou fora). Quem não toca no
   botão segue normalmente: é declaração de quem preenche. Nada disso é gravado nem enviado com o cadastro.
   Os textos são os mesmos do querocarregador (src/lib/licenciado.ts).

   Uso: SouLicenciado.ligar(elemento, function(situacao){ ... })  desenha o botão no elemento
        SouLicenciado.bloqueia()  true enquanto não conferiu o ID ou está fora da equipe
        SouLicenciado.trava()     o mesmo, e mostra o que falta a quem ainda não conferiu
        SouLicenciado.situacao()  "livre" | "pedindo" | "equipe" | "fora" */
var SouLicenciado = (function(){
  var API = "https://sistemaigreen.com.br/api/public/rede/verificar?id=";
  var COOKIE = "anp_licenciado";
  var FALTA_ID = "Confira o seu ID iGreen para continuar, ou toque em “Não sou licenciado”.";
  var CSS = [
    ".slic{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem 1rem;margin:0;padding:.85rem 1rem;border-radius:14px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);text-align:left;font-size:.82rem;line-height:1.45;color:#B6C3BC;transition:box-shadow .2s,background .2s}",
    ".slic>span{flex:1 1 200px;min-width:0}",
    ".slic__btn{flex:none;font:inherit;font-size:.8125rem;font-weight:700;letter-spacing:.04em;color:#F1F4F1;cursor:pointer;padding:.65em 1.15em;border-radius:999px;border:0;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.24);transition:box-shadow .2s}",
    ".slic__btn:hover{box-shadow:inset 0 0 0 1px rgba(33,202,112,.6)}",
    ".slic__btn:focus-visible{outline:2px solid #21CA70;outline-offset:2px}",
    ".slic__btn:disabled{opacity:.6;cursor:default}",
    ".slic--ok{background:rgba(33,202,112,.08);box-shadow:inset 0 0 0 1px rgba(33,202,112,.5);color:#F1F4F1;font-size:.92rem;font-weight:600}",
    ".slic--pede{display:block;background:rgba(33,202,112,.06);box-shadow:inset 0 0 0 1px rgba(33,202,112,.32)}",
    ".slic--pede.falta{background:rgba(240,138,108,.08);box-shadow:inset 0 0 0 1px #F08A6C}",
    ".slic--pede label{display:block;font-size:.95rem;font-weight:600;line-height:1.35;color:#F1F4F1}",
    ".slic__lin{display:flex;gap:.6rem;margin-top:.6rem}",
    ".slic__lin input{flex:1;min-width:0;font:inherit;font-size:1rem;color:#F1F4F1;padding:.7em .9em;border-radius:12px;border:0;background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}",
    ".slic__lin input::placeholder{color:#6F8077}",
    ".slic__lin input:focus{outline:none;box-shadow:inset 0 0 0 1px rgba(33,202,112,.6),0 0 0 4px rgba(33,202,112,.12)}",
    ".slic__erro{margin:.55rem 0 0;font-size:.82rem;color:#F1977E}",
    ".slic__lnk{display:inline-block;font:inherit;font-size:.8125rem;color:#B6C3BC;background:none;border:0;padding:0;margin-top:.65rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer}",
    ".slic__lnk:hover{color:#F1F4F1}",
    ".slic-fora{padding:1.7rem 1.2rem;border-radius:18px;background:rgba(240,138,108,.12);box-shadow:inset 0 0 0 2px #F08A6C;text-align:center}",
    ".slic-fora b{display:block;font-size:clamp(1.35rem,3.6vw,1.9rem);font-weight:800;line-height:1.15;color:#F08A6C}",
    ".slic-fora span{display:block;margin-top:.75rem;font-size:clamp(.95rem,2.2vw,1.15rem);font-weight:700;line-height:1.35;color:#F1F4F1}"
  ].join("\n");

  var caixas = [];   // { el, aoMudar, n }

  function ler(){
    var m = document.cookie.match(/(?:^|;\s*)anp_licenciado=(equipe|fora)(?:;|$)/);
    return m ? m[1] : null;
  }
  function guardar(v){
    document.cookie = COOKIE + "=" + v + "; Max-Age=" + ((v === "equipe" ? 30 : 365) * 86400) + "; Path=/; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  }
  // livre: não disse que é licenciado. pedindo: disse e ainda não conferiu o ID.
  var situacao = ler() || "livre";

  function estilo(){
    if(document.getElementById("slic-css")) return;
    var s = document.createElement("style");
    s.id = "slic-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function desenha(c){
    if(situacao === "fora"){
      c.el.innerHTML = '<div class="slic-fora" role="alert"><b>PROCURE SUA LIDERANÇA NA IGREEN.</b>' +
        '<span>ESTE MATERIAL É APENAS PARA A EQUIPE DE VENDAS DO ACIONISTA JIMMY FENNER.</span>' +
        '<button type="button" class="slic__lnk" data-slic="denovo">Digitou o ID errado? Conferir de novo</button></div>';
    } else if(situacao === "equipe"){
      c.el.innerHTML = '<p class="slic slic--ok">ID conferido: você é da equipe do Jimmy Fenner. Pode continuar.</p>';
    } else if(situacao === "pedindo"){
      // quem já ficou fora da equipe neste aparelho só volta para o aviso, não para o formulário
      var campo = "slic-id-" + c.n;
      c.el.innerHTML = '<div class="slic slic--pede"><label for="' + campo + '">Qual é o seu ID iGreen?</label>' +
        '<div class="slic__lin"><input id="' + campo + '" type="text" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="Só os números">' +
        '<button type="button" class="slic__btn" data-slic="conferir">Conferir</button></div>' +
        '<p class="slic__erro" role="alert" hidden></p>' +
        '<button type="button" class="slic__lnk" data-slic="sair">' + (ler() === "fora" ? "Voltar" : "Não sou licenciado") + '</button></div>';
    } else {
      c.el.innerHTML = '<div class="slic"><span>É licenciado iGreen? Informe o seu ID antes de continuar.</span>' +
        '<button type="button" class="slic__btn" data-slic="sou">SOU LICENCIADO</button></div>';
    }
  }

  function muda(nova, foco){
    situacao = nova;
    caixas.forEach(desenha);
    caixas.forEach(function(c){ try{ if(c.aoMudar) c.aoMudar(situacao); }catch(e){ console.error("SouLicenciado:", e); } });
    if(foco && situacao === "pedindo"){
      var i = foco.el.querySelector("input");
      if(i) try{ i.focus({ preventScroll: true }); }catch(e){ i.focus(); }
    }
  }

  function aviso(c, msg){
    var p = c.el.querySelector(".slic__erro"), caixa = c.el.querySelector(".slic--pede");
    if(!p || !caixa) return;
    p.hidden = !msg;
    p.textContent = msg || "";
    caixa.classList.toggle("falta", !!msg);
  }

  function conferir(c){
    var campo = c.el.querySelector("input"), bt = c.el.querySelector('[data-slic="conferir"]');
    if(!campo || !bt || bt.disabled) return;
    var id = campo.value.replace(/\D/g, "");
    if(!id){ aviso(c, "Digite o número do seu ID iGreen."); return; }
    bt.disabled = campo.disabled = true;
    bt.textContent = "Conferindo…";
    aviso(c, "");
    fetch(API + encodeURIComponent(id), { headers: { accept: "application/json" } })
      .then(function(r){
        // erro da rota ou consultas demais não dizem nada sobre o ID: só a resposta normal vale
        if(!r.ok) throw new Error("rota " + r.status);
        return r.json();
      })
      .then(function(j){
        if(j && j.ok === true) return "equipe";
        if(j && j.ok === false) return "fora";
        throw new Error("resposta");
      })
      .then(function(resultado){ guardar(resultado); muda(resultado); })
      .catch(function(){
        bt.disabled = campo.disabled = false;
        bt.textContent = "Conferir";
        aviso(c, "Não consegui conferir o ID agora. Tente de novo em instantes.");
      });
  }

  function ligar(el, aoMudar){
    if(!el) return;
    estilo();
    var c = { el: el, aoMudar: aoMudar, n: caixas.length + 1 };
    caixas.push(c);
    el.addEventListener("click", function(e){
      var alvo = e.target.closest ? e.target.closest("[data-slic]") : null;
      if(!alvo) return;
      var o = alvo.getAttribute("data-slic");
      if(o === "sou" || o === "denovo") muda("pedindo", c);
      else if(o === "sair") muda(ler() === "fora" ? "fora" : "livre");
      else if(o === "conferir") conferir(c);
    });
    // Enter confere o ID; não envia o formulário em volta
    el.addEventListener("keydown", function(e){
      if(e.key === "Enter" && e.target.tagName === "INPUT"){ e.preventDefault(); conferir(c); }
    });
    el.addEventListener("input", function(e){
      if(e.target.tagName !== "INPUT") return;
      e.target.value = e.target.value.replace(/\D/g, "");
      aviso(c, "");
    });
    desenha(c);
    try{ if(aoMudar) aoMudar(situacao); }catch(e){ console.error("SouLicenciado:", e); }
  }

  function bloqueia(){ return situacao === "pedindo" || situacao === "fora"; }

  function trava(){
    if(situacao === "pedindo") caixas.forEach(function(c){ aviso(c, FALTA_ID); });
    return bloqueia();
  }

  return { ligar: ligar, bloqueia: bloqueia, trava: trava, situacao: function(){ return situacao; }, FALTA_ID: FALTA_ID };
})();
