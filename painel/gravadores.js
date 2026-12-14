/* ================= GRAVADORES DE ÁUDIO E DE VÍDEO REDONDO (14/12/2026) =================
   Saíram da janela da Conversa (painel/conversa-ui.js) para servir também ao painel
   dos grupos (grupos.html): o mesmo gravador nos dois lugares. Pedido do Jimmy:
   "gravar o PTV e áudios como faço nas outras plataformas".

   O build.js cola este arquivo no script do /admin (antes da janela da Conversa) e
   no do painel de grupos, sempre depois das contas de
   supabase/functions/_shared/conversa.mjs (convDuracao, convDbDasAmostras,
   convNivelDoDb, convSaiuMuda, convResumirNiveis). Usa também esc() da página.

   cvGravadorAudio(host, op) e cvGravadorVideo(host, op), com op:
     aoEnviar(arquivo) -> Promise<bool>, aoRegravar(), aoCancelar(), ocupado(), erroDoEnvio(),
     rotulo (texto do botão de mandar, padrão "Enviar") e, no vídeo, nota (embaixo da prévia).
   cvParaVideoRedondo(blob) -> Promise<Blob>: MP4 H.264 480x480 de até 60 s. */

var CV_MEDIABUNNY = "https://cdn.jsdelivr.net/npm/mediabunny@1.56.2/dist/bundles/mediabunny.min.mjs";

/* ---------- ícones (traço do Lucide) ---------- */
var CV_ICONES = {
  clipe: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  video: '<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2"/>',
  fluxo: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
  relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  enviar: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  check2: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
  alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  lixo: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  regravar: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  play: '<path d="M6 3l14 9-14 9V3Z" fill="currentColor"/>',
  pausa: '<rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
  parar: '<rect width="14" height="14" x="5" y="5" rx="2" fill="currentColor"/>',
  bola: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
  pasta: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  balao: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M13 8H7"/><path d="M17 12H7"/>',
  lapis: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>',
  fora: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  seta: '<path d="m9 18 6-6-6-6"/>'
};
function cvIc(nome, cls){
  return '<svg class="cv-ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (CV_ICONES[nome] || "") + "</svg>";
}
var CV_GIRA = '<span class="cv-gira" aria-hidden="true"></span>';

/* Vídeo redondo do WhatsApp: MP4 H.264 quadrado, até 60 s. Recorta o centro do que a câmera gravou. */
function cvParaVideoRedondo(entrada){
  return import(CV_MEDIABUNNY).catch(function(){
    throw new Error("Não consegui carregar o preparador de vídeo. Confira a internet e tente de novo.");
  }).then(function(mb){
    var input = new mb.Input({formats: mb.ALL_FORMATS, source: new mb.BlobSource(entrada)});
    var target = new mb.BufferTarget();
    var output = new mb.Output({format: new mb.Mp4OutputFormat({fastStart: "in-memory"}), target: target});
    return input.computeDuration().then(function(dur){
      var op = {input: input, output: output, video: {codec: "avc", width: 480, height: 480, fit: "cover"}, audio: {codec: "aac"}};
      if(dur > 60) op.trim = {start: 0, end: 60};
      return mb.Conversion.init(op);
    }).then(function(conv){
      if(!conv.isValid) throw new Error("Este aparelho não consegue preparar o vídeo redondo.");
      return conv.execute();
    }).then(function(){
      if(!target.buffer) throw new Error("O vídeo redondo saiu vazio.");
      return new Blob([target.buffer], {type: "video/mp4"});
    });
  });
}

/* formato que o gravador deste aparelho sabe fazer; no iPad, MP4 (o Turbo converte para o WhatsApp) */
function cvFormato(tipo){
  var op = tipo === "audio"
    ? ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm"]
    : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
  for(var i = 0; i < op.length; i++) if(typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(op[i])) return op[i];
  return tipo === "audio" ? "audio/mp4" : "video/mp4";
}
function cvExtensao(mime){
  return mime.indexOf("mp4") !== -1 ? (mime.indexOf("audio") === 0 ? "m4a" : "mp4") : mime.indexOf("ogg") !== -1 ? "ogg" : mime.indexOf("webm") !== -1 ? "webm" : "bin";
}
var CV_AVISO_SURDO = "Não estou ouvindo nada. Confira se o microfone está liberado e se outro app não está usando.";
var CV_AVISO_CORTADO = "O aparelho cortou o microfone (outro app ou uma ligação). A gravação pode sair muda.";
function cvAvisoGrav(t, escuro){ return '<p class="cv-alerta' + (escuro ? " cv-alerta--esc" : "") + '" role="alert">' + cvIc("alerta") + "<span>" + esc(t) + "</span></p>"; }

/* medidor de som do microfone: onda ao vivo, "surdo" (3 s sem som) e "cortado" (o aparelho tirou o microfone) */
function cvMedidor(stream, aoMudar){
  var m = {recentes: [], gravadas: [], pico: -Infinity, mediu: false, gravando: false, inicio: 0, surdo: false, cortado: false, ligado: true};
  m.comecar = function(){ m.gravadas = []; m.pico = -Infinity; m.mediu = false; m.inicio = performance.now(); m.gravando = true; };
  m.terminar = function(){ m.gravando = false; if(m.surdo){ m.surdo = false; aoMudar(); } };
  m.parar = function(){};
  var trilha = stream && stream.getAudioTracks()[0];
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if(!trilha || !Ctx) return m;
  var ctx;
  try{ ctx = new Ctx(); }catch(e){ return m; }
  var fonte = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
  an.fftSize = 1024;
  // ligado à saída por um volume zero: no Safari, analisador solto pode ler só zeros
  var calado = ctx.createGain();
  calado.gain.value = 0;
  fonte.connect(an); an.connect(calado); calado.connect(ctx.destination);
  var amostras = new Float32Array(an.fftSize);
  var acordar = function(){ if(ctx.state === "suspended") ctx.resume().catch(function(){}); };
  acordar();
  window.addEventListener("pointerdown", acordar);
  var muda = function(v){ if(m.cortado !== v){ m.cortado = v; aoMudar(); } };
  var aoCortar = function(){ muda(true); }, aoVoltar = function(){ muda(false); };
  trilha.addEventListener("mute", aoCortar);
  trilha.addEventListener("unmute", aoVoltar);
  trilha.addEventListener("ended", aoCortar);
  m.cortado = trilha.muted || trilha.readyState === "ended";
  var quadro = 0, ultima = 0, aberto = performance.now();
  var ler = function(agora){
    quadro = requestAnimationFrame(ler);
    // dá 1 s para o navegador ligar a medição antes de pedir um toque
    var lig = ctx.state === "running" || agora - aberto < 1000;
    if(lig !== m.ligado){ m.ligado = lig; aoMudar(); }
    if(ctx.state !== "running" || agora - ultima < 60) return;
    ultima = agora;
    an.getFloatTimeDomainData(amostras);
    var db = convDbDasAmostras(amostras), nivel = convNivelDoDb(db);
    m.recentes.push(nivel);
    if(m.recentes.length > 120) m.recentes.shift();
    if(!m.gravando) return;
    m.mediu = true;
    m.gravadas.push(nivel);
    if(db > m.pico) m.pico = db;
    var s = convSaiuMuda(true, m.pico) === true && agora - m.inicio > 3000;
    if(s !== m.surdo){ m.surdo = s; aoMudar(); }
  };
  quadro = requestAnimationFrame(ler);
  m.parar = function(){
    cancelAnimationFrame(quadro);
    window.removeEventListener("pointerdown", acordar);
    trilha.removeEventListener("mute", aoCortar);
    trilha.removeEventListener("unmute", aoVoltar);
    trilha.removeEventListener("ended", aoCortar);
    try{ fonte.disconnect(); }catch(e){}
    // fecha para o iPad voltar a tocar pelo alto-falante na prévia
    ctx.close().catch(function(){});
    m.recentes = [];
  };
  return m;
}
/* onda que corre da direita para a esquerda com o som que o microfone está captando agora */
function cvOndaAoVivo(tela, m){
  var g = tela.getContext("2d"), quadro = 0, cor = "", apagada = "";
  if(!g) return function(){};
  var desenhar = function(){
    quadro = requestAnimationFrame(desenhar);
    var dpr = window.devicePixelRatio || 1, w = tela.clientWidth, h = tela.clientHeight;
    if(!w || !h) return;
    if(tela.width !== Math.round(w * dpr) || tela.height !== Math.round(h * dpr) || !cor){
      tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
      var est = getComputedStyle(tela.parentElement || tela);
      cor = est.color; apagada = est.borderColor || cor;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    var passo = 5, cabem = Math.floor(w / passo), v = m.recentes.slice(-cabem);
    for(var i = 0; i < cabem; i++){
      var x = w - (cabem - i) * passo + 1, nivel = v[i - (cabem - v.length)];
      var alt = nivel === undefined ? 2 : Math.max(3, nivel * h);
      g.fillStyle = nivel === undefined || nivel < 0.05 ? apagada : cor;
      g.fillRect(x, (h - alt) / 2, 3, alt);
    }
  };
  quadro = requestAnimationFrame(desenhar);
  return function(){ cancelAnimationFrame(quadro); };
}
function cvMedirGravacao(m, desde){
  return {segundos: (performance.now() - desde) / 1000, niveis: m.gravadas.slice(), muda: convSaiuMuda(m.mediu, m.pico)};
}
/* onda da gravação pronta: a parte já tocada fica acesa, e um toque pula para aquele ponto */
function cvOndaGravadaHtml(niveis){
  var b = convResumirNiveis(niveis, 44);
  return '<div class="cv-onda" role="slider" aria-label="Posição na gravação" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">' +
    (b.length ? b.map(function(n){ return '<i style="height:' + Math.max(8, Math.round(n * 100)) + '%"></i>'; }).join("")
              : '<span class="cv-onda__linha"><b></b></span>') + "</div>";
}
/* toca a gravação pronta: play/pausa, posição e o tempo, sem depender da duração que o arquivo informa */
function cvPrevia(gravacao, midia, aoAndar){
  var p = {tocando: false, posicao: 0, defeito: false};
  var url = URL.createObjectURL(gravacao.arquivo);
  midia.src = url;
  midia.preload = "auto";
  var quadro = 0;
  var total = function(){ var d = midia.duration; return d && isFinite(d) ? d : gravacao.segundos || 1; };
  var seguir = function(){ quadro = requestAnimationFrame(seguir); p.posicao = midia.currentTime; aoAndar(); };
  midia.addEventListener("ended", function(){ cancelAnimationFrame(quadro); p.tocando = false; p.posicao = 0; aoAndar(); });
  midia.addEventListener("error", function(){ p.defeito = true; aoAndar(); });
  p.fracao = function(){ return Math.min(1, p.posicao / total()); };
  p.alternar = function(){
    if(midia.paused){
      midia.play().then(function(){ p.tocando = true; quadro = requestAnimationFrame(seguir); aoAndar(); }, function(){ p.defeito = true; aoAndar(); });
    }else{
      midia.pause(); cancelAnimationFrame(quadro); p.tocando = false; aoAndar();
    }
  };
  p.buscar = function(f){ midia.currentTime = f * total(); p.posicao = midia.currentTime; aoAndar(); };
  p.parar = function(){ midia.pause(); cancelAnimationFrame(quadro); p.tocando = false; };
  p.destruir = function(){ p.parar(); URL.revokeObjectURL(url); };
  return p;
}
function cvLigarOnda(raiz, previa){
  var onda = raiz.querySelector(".cv-onda");
  if(!onda) return;
  onda.addEventListener("click", function(e){
    var r = onda.getBoundingClientRect();
    previa.buscar(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
  });
}
function cvAndarOnda(raiz, fracao){
  var onda = raiz.querySelector(".cv-onda");
  if(!onda) return;
  onda.setAttribute("aria-valuenow", String(Math.round(fracao * 100)));
  var bs = onda.querySelectorAll("i");
  for(var i = 0; i < bs.length; i++) bs[i].classList.toggle("is-on", (i + 0.5) / bs.length <= fracao);
  var linha = onda.querySelector(".cv-onda__linha b");
  if(linha) linha.style.width = (fracao * 100) + "%";
}

/* Áudio de voz: começa a gravar ao abrir, Parar leva para a prévia, e só Enviar manda. */
function cvGravadorAudio(host, op){
  var g = {vivo: true, stream: null, rec: null, med: null, relogio: null, pararOnda: null, gravacao: null, previa: null};
  var desde = 0;
  var redesenhaAvisos = function(){
    var av = host.querySelector(".cv-g__avisos");
    if(av && g.med) av.innerHTML = g.med.cortado ? cvAvisoGrav(CV_AVISO_CORTADO) : g.med.surdo ? cvAvisoGrav(CV_AVISO_SURDO) : "";
    var toque = host.querySelector(".cv-g__toque");
    if(toque && g.med) toque.classList.toggle("hidden", g.med.ligado);
  };
  var telaGravando = function(){
    host.innerHTML = '<div class="cv-g cv-g--rec">' +
      '<span class="cv-g__bola">' + cvIc("bola") + "</span>" +
      '<span class="cv-g__tempo">0:00</span>' +
      '<span class="cv-g__onda"><canvas aria-hidden="true"></canvas><span class="cv-g__toque hidden">Toque aqui para ver o som</span><span class="cv-g__abrindo">Abrindo o microfone</span></span>' +
      '<button class="cv-bt cv-bt--g" type="button" data-g="descartar" aria-label="Descartar" title="Descartar">' + cvIc("lixo") + "</button>" +
      '<button class="cv-g__parar" type="button" data-g="parar" disabled>' + cvIc("parar") + " Parar</button></div>" +
      '<div class="cv-g__avisos"></div>';
    host.querySelector('[data-g="descartar"]').addEventListener("click", op.aoCancelar);
    host.querySelector('[data-g="parar"]').addEventListener("click", function(){ if(g.rec && g.rec.state === "recording") g.rec.stop(); });
  };
  var telaPrevia = function(){
    var gr = g.gravacao;
    host.innerHTML = '<div class="cv-g cv-g--prev"><div class="cv-g__linha">' +
      '<button class="cv-g__play" type="button" data-g="play" aria-label="Ouvir a gravação">' + cvIc("play") + "</button>" +
      cvOndaGravadaHtml(gr.niveis) + '<span class="cv-g__tempo">' + convDuracao(gr.segundos) + "</span></div>" +
      '<div class="cv-g__avisos">' + (gr.muda ? cvAvisoGrav("Este áudio saiu sem som. Confira o microfone e grave de novo.") : "") + "</div>" +
      '<div class="cv-g__acoes">' +
      '<button class="cv-bt cv-bt--g" type="button" data-g="descartar" aria-label="Descartar" title="Descartar">' + cvIc("lixo") + "</button>" +
      '<button class="btn btn--sm" type="button" data-g="regravar">' + cvIc("regravar") + " Gravar de novo</button>" +
      '<button class="btn ' + (gr.muda ? "" : "btn--primary ") + 'cv-g__env" type="button" data-g="enviar"></button></div>' +
      '<audio class="hidden"></audio></div>';
    var midia = host.querySelector("audio");
    g.previa = cvPrevia(gr, midia, function(){
      var p = g.previa;
      host.querySelector('[data-g="play"]').innerHTML = cvIc(p.tocando ? "pausa" : "play");
      host.querySelector('[data-g="play"]').setAttribute("aria-label", p.tocando ? "Pausar" : "Ouvir a gravação");
      host.querySelector(".cv-g__tempo").textContent = convDuracao(p.tocando || p.posicao > 0 ? p.posicao : gr.segundos);
      cvAndarOnda(host, p.fracao());
      if(p.defeito) host.querySelector(".cv-g__avisos").innerHTML = cvAvisoGrav("Este aparelho não conseguiu tocar a gravação. Grave de novo antes de mandar.");
    });
    cvLigarOnda(host, g.previa);
    host.querySelector('[data-g="play"]').addEventListener("click", function(){ g.previa.alternar(); });
    host.querySelector('[data-g="descartar"]').addEventListener("click", op.aoCancelar);
    host.querySelector('[data-g="regravar"]').addEventListener("click", op.aoRegravar);
    host.querySelector('[data-g="enviar"]').addEventListener("click", function(){ g.previa.parar(); op.aoEnviar(gr.arquivo); });
    g.atualizar();
  };
  g.atualizar = function(){
    var b = host.querySelector('[data-g="enviar"]');
    if(!b) return;
    var oc = op.ocupado();
    b.disabled = oc;
    b.innerHTML = (oc ? CV_GIRA : cvIc("enviar")) + " " + esc(op.rotulo || "Enviar") + (g.gravacao && g.gravacao.muda ? " mesmo assim" : "");
    host.querySelectorAll('[data-g="descartar"],[data-g="regravar"]').forEach(function(x){ x.disabled = oc; });
  };
  g.destruir = function(){
    g.vivo = false;
    clearInterval(g.relogio);
    if(g.pararOnda) g.pararOnda();
    if(g.rec && g.rec.state === "recording") g.rec.stop();
    if(g.stream) g.stream.getTracks().forEach(function(t){ t.stop(); });
    if(g.med) g.med.parar();
    if(g.previa) g.previa.destruir();
    host.innerHTML = "";
  };
  telaGravando();
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined"){
    host.innerHTML = '<div class="cv-g cv-g--erro">Este navegador não grava áudio. <button class="cv-link" type="button">Fechar</button></div>';
    host.querySelector("button").addEventListener("click", op.aoCancelar);
    return g;
  }
  navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}).then(function(stream){
    if(!g.vivo){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    g.stream = stream;
    var mime = cvFormato("audio"), rec = new MediaRecorder(stream, {mimeType: mime}), pedacos = [];
    desde = performance.now();
    g.med = cvMedidor(stream, redesenhaAvisos);
    g.med.comecar();
    rec.ondataavailable = function(e){ if(e.data.size) pedacos.push(e.data); };
    rec.onstop = function(){
      clearInterval(g.relogio);
      var medida = cvMedirGravacao(g.med, desde);
      stream.getTracks().forEach(function(t){ t.stop(); });
      if(g.pararOnda) g.pararOnda();
      g.med.parar();
      if(!g.vivo) return;
      var tipo = (rec.mimeType || mime).split(";")[0];
      medida.arquivo = new File([new Blob(pedacos, {type: tipo})], "audio-" + Date.now() + "." + cvExtensao(tipo), {type: tipo});
      g.gravacao = medida;
      telaPrevia();
    };
    rec.start(250);
    g.rec = rec;
    host.querySelector(".cv-g__abrindo").remove();
    host.querySelector('[data-g="parar"]').disabled = false;
    g.pararOnda = cvOndaAoVivo(host.querySelector("canvas"), g.med);
    redesenhaAvisos();
    g.relogio = setInterval(function(){
      var t = host.querySelector(".cv-g__tempo");
      if(t) t.textContent = convDuracao((performance.now() - desde) / 1000);
    }, 250);
  }).catch(function(){
    if(!g.vivo) return;
    host.innerHTML = '<div class="cv-g cv-g--erro">O microfone não foi liberado. Libere nas permissões do navegador e tente de novo. <button class="cv-link" type="button">Fechar</button></div>';
    host.querySelector("button").addEventListener("click", op.aoCancelar);
  });
  return g;
}

/* Vídeo redondo: câmera da frente, até 60 s; Parar prepara o MP4 quadrado e mostra para ver antes de mandar.
   Cobre a janela da conversa (host com position:absolute no quadro dela). */
var CV_VOLTA = 2 * Math.PI * 48;
function cvGravadorVideo(host, op){
  var g = {vivo: true, estado: "abrindo", stream: null, rec: null, med: null, relogio: null, pararOnda: null, gravacao: null, previa: null, segundos: 0, enviou: false, erro: null};
  var desde = 0;
  host.innerHTML = '<div class="cv-pv" role="dialog" aria-label="Gravar vídeo redondo"><div class="cv-pv__in">' +
    '<div class="cv-pv__circ"><div class="cv-pv__janela">' +
      '<video class="cv-pv__cam" muted playsinline autoplay></video>' +
      '<video class="cv-pv__prev hidden" playsinline></video>' +
      '<div class="cv-pv__conv hidden">' + CV_GIRA + " Preparando o vídeo</div>" +
      '<button class="cv-pv__ver hidden" type="button" aria-label="Ver o vídeo"><span>' + cvIc("play") + "</span></button>" +
    "</div>" +
    '<svg class="cv-pv__anel hidden" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="' + CV_VOLTA + '" stroke-dashoffset="' + CV_VOLTA + '"/></svg>' +
    "</div>" +
    '<div class="cv-pv__erro"></div>' +
    '<div class="cv-pv__mic hidden"><div class="cv-g__linha"><span class="cv-pv__rot">Microfone</span><span class="cv-g__onda cv-g__onda--esc"><canvas aria-hidden="true"></canvas><span class="cv-g__toque hidden">Toque aqui para ver o som</span></span></div><div class="cv-g__avisos"></div></div>' +
    '<div class="cv-pv__rev hidden"><div class="cv-g__linha cv-g__linha--esc"></div><div class="cv-pv__avisos"></div></div>' +
    '<div class="cv-pv__acoes"></div>' +
    '<p class="cv-pv__nota hidden">' + esc(op.nota || "O lead vê o vídeo assim, sem o espelho da câmera.") + '</p>' +
    "</div></div>";
  var $h = function(s){ return host.querySelector(s); };
  // clique dentro do gravador não fecha a conversa
  $h(".cv-pv").addEventListener("click", function(e){ e.stopPropagation(); });

  var avisos = function(){
    var av = $h(".cv-pv__mic .cv-g__avisos");
    if(av && g.med) av.innerHTML = g.med.cortado ? cvAvisoGrav(CV_AVISO_CORTADO, true) : g.med.surdo ? cvAvisoGrav(CV_AVISO_SURDO, true) : "";
    var toque = $h(".cv-pv__mic .cv-g__toque");
    if(toque && g.med) toque.classList.toggle("hidden", g.med.ligado);
  };
  var anel = function(fracao, cor){
    var a = $h(".cv-pv__anel");
    a.classList.remove("hidden");
    a.querySelector("circle").setAttribute("stroke-dashoffset", String(CV_VOLTA * (1 - fracao)));
    a.setAttribute("data-cor", cor);
  };
  var acoes = function(){
    var a = $h(".cv-pv__acoes"), oc = op.ocupado();
    if(g.estado === "revendo"){
      var muda = g.gravacao && g.gravacao.muda;
      a.innerHTML = '<button class="cv-pv__bt cv-pv__bt--icone" type="button" data-g="descartar" aria-label="Descartar" title="Descartar"' + (oc ? " disabled" : "") + ">" + cvIc("lixo") + "</button>" +
        '<button class="cv-pv__bt" type="button" data-g="regravar"' + (oc ? " disabled" : "") + ">" + cvIc("regravar") + " Gravar de novo</button>" +
        '<button class="cv-pv__bt ' + (muda ? "" : "cv-pv__bt--cor") + '" type="button" data-g="enviar"' + (oc ? " disabled" : "") + ">" + (oc ? CV_GIRA : cvIc("enviar")) + " " + esc(op.rotulo || "Enviar") + (muda ? " mesmo assim" : "") + "</button>";
    }else{
      a.innerHTML = '<button class="cv-pv__bt" type="button" data-g="cancelar">Cancelar</button>' +
        (g.estado === "pronto" && !g.erro ? '<button class="cv-pv__bt cv-pv__bt--rec" type="button" data-g="gravar">' + cvIc("bola") + " Gravar</button>" : "") +
        (g.estado === "gravando" ? '<button class="cv-pv__bt cv-pv__bt--rec" type="button" data-g="parar">' + cvIc("parar") + " Parar</button>" : "");
    }
    var liga = function(k, f){ var b = a.querySelector('[data-g="' + k + '"]'); if(b) b.addEventListener("click", f); };
    liga("descartar", op.aoCancelar);
    liga("cancelar", op.aoCancelar);
    liga("regravar", op.aoRegravar);
    liga("gravar", gravar);
    liga("parar", parar);
    liga("enviar", function(){
      if(!g.gravacao) return;
      g.previa.parar();
      g.enviou = true;
      op.aoEnviar(g.gravacao.arquivo).then(function(){ if(g.vivo){ acoes(); erroEnvio(); } });
      acoes();
    });
  };
  var erroEnvio = function(){
    var e = op.erroDoEnvio();
    $h(".cv-pv__avisos").innerHTML = (g.gravacao && g.gravacao.muda ? cvAvisoGrav("Este vídeo saiu sem som. Confira o microfone e grave de novo.", true) : "") +
      (g.previa && g.previa.defeito ? cvAvisoGrav("Este aparelho não conseguiu tocar o vídeo. Grave de novo antes de mandar.", true) : "") +
      (g.enviou && !op.ocupado() && e ? cvAvisoGrav(e, true) : "");
  };
  var mostraErro = function(t){
    g.erro = t;
    $h(".cv-pv__circ").classList.add("hidden");
    $h(".cv-pv__mic").classList.add("hidden");
    $h(".cv-pv__erro").innerHTML = cvAvisoGrav(t, true);
    acoes();
  };
  var parar = function(){
    clearInterval(g.relogio);
    if(g.rec && g.rec.state === "recording") g.rec.stop();
  };
  var gravar = function(){
    if(!g.stream) return;
    var stream = g.stream, mime = cvFormato("video"), pedacos = [];
    var rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 2000000});
    desde = performance.now();
    g.med.comecar();
    rec.ondataavailable = function(e){ if(e.data.size) pedacos.push(e.data); };
    rec.onstop = function(){
      // guarda a onda antes de soltar o microfone (que limpa o medidor)
      var medida = cvMedirGravacao(g.med, desde);
      g.med.terminar();
      stream.getTracks().forEach(function(t){ t.stop(); });
      if(g.pararOnda) g.pararOnda();
      g.med.parar();
      if(!g.vivo) return;
      g.stream = null;
      g.estado = "convertendo";
      $h(".cv-pv__mic").classList.add("hidden");
      $h(".cv-pv__anel").classList.add("hidden");
      $h(".cv-pv__conv").classList.remove("hidden");
      acoes();
      cvParaVideoRedondo(new Blob(pedacos, {type: (rec.mimeType || mime).split(";")[0]})).then(function(blob){
        if(!g.vivo) return;
        medida.segundos = Math.min(60, medida.segundos);
        medida.arquivo = new File([blob], "redondo-" + Date.now() + ".mp4", {type: "video/mp4"});
        g.gravacao = medida;
        g.estado = "revendo";
        revendo();
      }).catch(function(e){ if(g.vivo) mostraErro(e.message || "Não deu para preparar o vídeo redondo."); });
    };
    rec.start(250);
    g.rec = rec;
    g.segundos = 0;
    g.estado = "gravando";
    $h(".cv-pv__rot").innerHTML = '<span class="cv-g__bola">' + cvIc("bola") + '</span> <span class="cv-pv__t">0:00</span>';
    acoes();
    g.relogio = setInterval(function(){
      g.segundos = (performance.now() - desde) / 1000;
      var t = $h(".cv-pv__t");
      if(t) t.textContent = convDuracao(g.segundos);
      anel(Math.min(1, g.segundos / 60), "rec");
      // o WhatsApp corta o vídeo redondo em 1 minuto: para sozinho ali
      if(g.segundos >= 60) parar();
    }, 250);
  };
  var revendo = function(){
    var gr = g.gravacao;
    $h(".cv-pv__conv").classList.add("hidden");
    $h(".cv-pv__cam").classList.add("hidden");
    var v = $h(".cv-pv__prev");
    v.classList.remove("hidden");
    $h(".cv-pv__rev").classList.remove("hidden");
    $h(".cv-pv__nota").classList.remove("hidden");
    $h(".cv-pv__rev .cv-g__linha").innerHTML = cvOndaGravadaHtml(gr.niveis) + '<span class="cv-g__tempo">' + convDuracao(gr.segundos) + "</span>";
    var ver = $h(".cv-pv__ver");
    g.previa = cvPrevia(gr, v, function(){
      var p = g.previa;
      ver.classList.toggle("hidden", p.tocando);
      $h(".cv-pv__rev .cv-g__tempo").textContent = convDuracao(p.tocando || p.posicao > 0 ? p.posicao : gr.segundos);
      cvAndarOnda($h(".cv-pv__rev"), p.fracao());
      anel(p.fracao(), "cor");
      erroEnvio();
    });
    ver.classList.remove("hidden");
    ver.addEventListener("click", function(){ g.previa.alternar(); });
    v.addEventListener("click", function(){ g.previa.alternar(); });
    cvLigarOnda($h(".cv-pv__rev"), g.previa);
    anel(0, "cor");
    erroEnvio();
    acoes();
  };
  g.atualizar = function(){ if(g.estado === "revendo"){ acoes(); erroEnvio(); } };
  g.destruir = function(){
    g.vivo = false;
    clearInterval(g.relogio);
    if(g.pararOnda) g.pararOnda();
    if(g.rec && g.rec.state === "recording") g.rec.stop();
    if(g.stream) g.stream.getTracks().forEach(function(t){ t.stop(); });
    if(g.med) g.med.parar();
    if(g.previa) g.previa.destruir();
    host.innerHTML = "";
  };
  acoes();
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined"){
    mostraErro("Este navegador não grava vídeo.");
    return g;
  }
  navigator.mediaDevices.getUserMedia({
    video: {facingMode: "user", width: {ideal: 720}, height: {ideal: 720}, frameRate: {ideal: 30, max: 30}},
    audio: {echoCancellation: true, noiseSuppression: true}
  }).then(function(stream){
    if(!g.vivo){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    g.stream = stream;
    var cam = $h(".cv-pv__cam");
    cam.srcObject = stream;
    cam.play().catch(function(){});
    g.med = cvMedidor(stream, avisos);
    $h(".cv-pv__mic").classList.remove("hidden");
    g.pararOnda = cvOndaAoVivo($h(".cv-pv__mic canvas"), g.med);
    g.estado = "pronto";
    avisos();
    acoes();
  }).catch(function(){
    if(g.vivo) mostraErro("A câmera não foi liberada. Libere nas permissões do navegador e tente de novo.");
  });
  return g;
}
