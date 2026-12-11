/* ================= REMARKETING DE LICENCIADOS (10/12/2026) =================
   Pedido do Jimmy: anovaprofissao.com.br/remarketing (e o botão Remarketing do /admin),
   só para o administrador. Quem está na rede dele no Escritório iGreen e não está ativo:
   licença vencida, cancelada, nunca ativada. Mostra o nível, se é direto dele ou de quem,
   a linha de patrocínio e o WhatsApp do balão do Escritório; dali ele abre a Conversa
   pelo iGreen Turbo (mensagem, áudio, vídeo, fluxo, agendamento), muda o status e
   escreve observações, que também vão para o contato no Turbo.

   Os dados chegam pelo favorito "Atualizar remarketing": clicado dentro do Escritório,
   abre esta página (#escritorio) e manda a rede lida lá (rmColetar, de
   painel/remarketing-coletor.js, colado pelo build antes deste arquivo). No navegador do
   app do Claude (e se a janela for bloqueada) o favorito lê na própria aba e volta para cá
   com a lista em window.name (#escritorio-aba). O servidor do site nunca fala com o Escritório.

   Usa as funções do painel ($, $$, esc, sb, CFG, DEMO, vista, mostrar, fmtNumero, fmtData,
   TEM_CONVERSA, cvAbrir, cvSeloHtml, cvPedirResumos, cvMotivo...). ES5, sem export. */

var RMK_ESCRITORIO = "https://escritorio.igreenenergy.com.br";
var RMK_STATUS = { novo: "Novo", contatado: "Contatado", em_conversa: "Em conversa", voltou: "Voltou", sem_retorno: "Sem retorno", descartado: "Descartado" };
var RMK_CAT = { vencida: "Licença vencida", cancelada: "Cancelada", nunca_ativou: "Nunca ativou", inativa: "Inativa", renovou: "Renovou" };
var RMK_PAGINA = 80;

var rmk = { lista: null, notas: {}, ultima: null, erro: null, aberto: null, mostrar: RMK_PAGINA, carregando: false, importando: null, ponte: null,
            sel: {}, camps: null, campPorId: {}, campPessoas: {}, campConta: {}, campsErro: null, campsTodas: false, prep: {}, sincronizando: false, campTimer: null,
            waEditando: null, waRascunho: null, waMsg: "", waSalvando: false, waFocar: false, waAviso: null };

/* A lista que chega pela mesma aba (navegador do app do Claude, ou janela bloqueada): o favorito
   guarda a leitura em window.name e troca a aba do Escritório por esta página (#escritorio-aba).
   O window.name é lido e apagado logo ao abrir. Só grava sozinho quando a página veio do Escritório
   (document.referrer); vinda de outro lugar, pede confirmação, porque outro site também consegue
   deixar algo em window.name antes de mandar para cá. */
function rmkLerChegada(nome, referrer){
  if(typeof nome !== "string" || nome.indexOf('{"rmk":"rmk-dados-v1"') !== 0) return null;
  var o;
  try { o = JSON.parse(nome); } catch (e) { return null; }
  if(!o || !o.dados || !Array.isArray(o.dados.pessoas) || !o.dados.pessoas.length) return null;
  return { dados: o.dados, em: typeof o.em === "number" ? o.em : null, confiavel: String(referrer || "").indexOf(RMK_ESCRITORIO + "/") === 0 };
}
var rmkChegada = null;
try {
  if(String(window.name || "").indexOf('{"rmk":') === 0){ rmkChegada = rmkLerChegada(window.name, document.referrer); window.name = ""; }
} catch (e) { window.name = ""; }

/* ---------- função "remarketing" com o login ---------- */
function fnRmk(action, extra){
  return sb.auth.getSession().then(function(s){
    var t = s.data.session && s.data.session.access_token;
    return fetch(CFG.url + "/functions/v1/remarketing", {
      method: "POST",
      headers: {"Content-Type": "application/json", "apikey": CFG.anonKey, "Authorization": "Bearer " + t},
      body: JSON.stringify(Object.assign({action: action}, extra || {}))
    });
  }).then(function(r){
    return r.json().catch(function(){ return null; }).then(function(j){
      j = j && typeof j === "object" ? j : {};
      if(!r.ok && !j.error) j.error = r.status === 404 ? "A função do remarketing ainda não foi publicada." : "O servidor recusou o pedido (erro " + r.status + ").";
      return j;
    });
  }).catch(function(){ return {error: "Não consegui falar com o servidor agora. Confira a internet e tente de novo."}; });
}

/* ---------- nomes e textos ---------- */
function rmkNome(n){
  n = String(n || "").trim();
  if(n !== n.toUpperCase()) return n;
  return n.toLowerCase().split(/\s+/).map(function(p, i){
    return i > 0 && /^(da|de|do|das|dos|e)$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1);
  }).join(" ");
}
function rmkPrimeiro(n){ return rmkNome(n).split(" ")[0]; }
function rmkHoje(){ return new Date().toLocaleDateString("sv-SE", {timeZone: "America/Sao_Paulo"}); }
function rmkDias(d){ return d ? Math.round((Date.parse(rmkHoje()) - Date.parse(d)) / 864e5) : null; }
function rmkQuemTrouxe(p){
  if(p.direto) return "Direto seu";
  return "Nível " + (p.nivel || "?") + (p.patrocinador_nome ? " · de " + rmkNome(p.patrocinador_nome) : "");
}
function rmkSeloCat(p){
  var c = p.categoria, t = RMK_CAT[c] || c;
  if(c === "vencida" && p.validade) t = "Venceu " + fmtData(p.validade);
  if(c === "renovou" && p.renovou_em) t = "Renovou " + fmtData(String(p.renovou_em).slice(0, 10));
  return '<span class="pill pill--rmk-' + esc(c) + '">' + esc(t) + "</span>";
}
/* objeto no formato de lead que a janela da Conversa entende */
function rmkComoLead(p){
  return { id: "rmk-" + p.idconsultor, remarketing: p.idconsultor, nome: rmkNome(p.nome), whatsapp_e164: p.whatsapp_e164,
           cidade: p.cidade, uf: p.uf, tipo: "remarketing", status: p.status, licenciado: null };
}
function rmkAchar(id){ return (rmk.lista || []).find(function(x){ return x.idconsultor === id; }); }
function rmkAbrirConversa(id){
  var p = rmkAchar(id);
  if(p && TEM_CONVERSA) cvAbrir(rmkComoLead(p));
}

/* ---------- carga ---------- */
function rmkCarregar(){
  if(DEMO){ rmk.lista = []; rmk.erro = "Indisponível em modo demonstração."; rmkRender(); return Promise.resolve(); }
  if(rmk.carregando) return rmk.carregando;
  var acc = [];
  var pagina = function(de){
    return sb.from("remarketing_licenciados").select("*").order("idconsultor").range(de, de + 999).then(function(r){
      if(r.error) throw r.error;
      acc = acc.concat(r.data || []);
      return (r.data || []).length === 1000 && de < 20000 ? pagina(de + 1000) : acc;
    });
  };
  rmk.carregando = Promise.all([
    pagina(0),
    sb.from("remarketing_notas").select("*").order("criado_em", {ascending: false}).limit(5000),
    sb.from("remarketing_importacoes").select("*").order("feito_em", {ascending: false}).limit(1),
    rmkCarregarCamps()
  ]).then(function(rs){
    rmk.lista = rs[0];
    if(rs[1].error) throw rs[1].error;
    rmk.notas = {};
    (rs[1].data || []).forEach(function(n){ (rmk.notas[n.idconsultor] = rmk.notas[n.idconsultor] || []).push(n); });
    rmk.ultima = (rs[2].data || [])[0] || null;
    rmk.erro = null;
    rmkCampsAplicar();
  }).catch(function(e){
    console.error(e);
    rmk.lista = rmk.lista || [];
    rmk.erro = e && (e.code === "PGRST205" || e.code === "42P01") ? "As tabelas do remarketing ainda não existem no banco (db/37-remarketing.sql)."
      : "Não consegui ler a lista agora (" + (e && e.message || e) + ").";
  }).then(function(){
    rmk.carregando = false;
    rmkRender();
    rmkPonteAvisarPronto();
    rmkChegadaTratar();
    rmkCampsSync();
  });
  return rmk.carregando;
}

/* ---------- filtros ---------- */
function rmkFiltrados(){
  var q = $("#rmk-busca").value.trim().toLowerCase(), qd = q.replace(/\D/g, "");
  var cat = $("#rmk-cat").value, quem = $("#rmk-quem").value, st = $("#rmk-status").value, zap = $("#rmk-zap").value, ver = $("#rmk-ver").value;
  var fs = (rmk.lista || []).filter(function(p){
    if(cat === "abertas" ? (p.categoria === "renovou" || p.fora_da_rede) : cat && p.categoria !== cat) return false;
    if(quem === "diretos" && !p.direto) return false;
    if(quem === "n2" && p.nivel !== 2) return false;
    if(quem === "n3" && !(p.nivel >= 3)) return false;
    if(st && p.status !== st) return false;
    if(zap === "com" && !p.whatsapp_e164) return false;
    if(zap === "sem" && p.whatsapp_e164) return false;
    if(ver === "exibidos" && p.oculto) return false;
    if(ver === "ocultados" && !p.oculto) return false;
    if(q){
      var alvo = [p.nome, p.cidade, p.uf, p.patrocinador_nome, String(p.idconsultor)].concat((p.linha || []).map(function(x){ return x.nome; })).join(" ").toLowerCase();
      if(alvo.indexOf(q) < 0 && !(qd.length >= 4 && String(p.whatsapp_e164 || "").indexOf(qd) >= 0)) return false;
    }
    return true;
  });
  var ordem = $("#rmk-ordem").value;
  var porValidade = function(a, b){ return String(b.validade || "") < String(a.validade || "") ? -1 : String(b.validade || "") > String(a.validade || "") ? 1 : 0; };
  var base = ordem === "antigas" ? function(a, b){ return -porValidade(a, b); }
    : ordem === "nivel" ? function(a, b){ return (a.nivel || 99) - (b.nivel || 99) || porValidade(a, b); }
    : ordem === "nome" ? function(a, b){ return rmkNome(a.nome).localeCompare(rmkNome(b.nome), "pt-BR"); }
    : ordem === "clientes" ? function(a, b){ return (b.clientes_ativos || 0) - (a.clientes_ativos || 0) || porValidade(a, b); }
    : porValidade;
  // quem foi ocultado (olho) vai para o fim, em qualquer ordem
  fs.sort(function(a, b){ return (a.oculto ? 1 : 0) - (b.oculto ? 1 : 0) || base(a, b); });
  return fs;
}

/* ---------- tela ---------- */
function rmkRender(){
  var lista = rmk.lista;
  $("#rmk-msg").innerHTML = rmk.erro ? '<p class="aviso aviso--erro">' + esc(rmk.erro) + "</p>" : "";
  if(!lista){ $("#rmk-lista").innerHTML = '<p class="sub" style="padding:1rem 1.15rem">Carregando…</p>'; return; }

  var abertas = lista.filter(function(p){ return p.categoria !== "renovou" && !p.fora_da_rede; });
  var conta = function(f){ return abertas.filter(f).length; };
  $("#rmk-n-venc").textContent = conta(function(p){ return p.categoria === "vencida"; });
  $("#rmk-n-canc").textContent = conta(function(p){ return p.categoria === "cancelada"; });
  $("#rmk-n-nunca").textContent = conta(function(p){ return p.categoria === "nunca_ativou"; });
  $("#rmk-n-dir").textContent = conta(function(p){ return p.categoria === "vencida" && p.direto; });
  $("#rmk-n-cont").textContent = conta(function(p){ return p.status !== "novo"; });
  $("#rmk-n-renov").textContent = lista.filter(function(p){ return p.categoria === "renovou"; }).length;
  var u = rmk.ultima;
  $("#rmk-ultima").textContent = u ? "Última atualização pelo Escritório: " + new Date(u.feito_em).toLocaleString("pt-BR", {dateStyle: "short", timeStyle: "short"}) +
    " (" + (u.rede_total || "?") + " pessoas na rede" + (u.novos ? ", " + u.novos + " novas na lista" : "") + (u.renovaram ? ", " + u.renovaram + " renovaram" : "") + ")."
    : "A lista ainda não foi atualizada pelo Escritório.";

  rmkCampsRender();
  var fs = rmkFiltrados();
  var nOc = fs.filter(function(p){ return p.oculto; }).length;
  $("#rmk-contador").textContent = fs.length + (fs.length === 1 ? " pessoa" : " pessoas") + (nOc && nOc < fs.length ? " · " + nOc + (nOc === 1 ? " ocultada" : " ocultadas") : "");
  rmkSelAtualiza(fs);
  if(!fs.length){
    $("#rmk-lista").innerHTML = '<div class="empty"><p>Ninguém por aqui</p><p>' + (lista.length ? "Tente afrouxar os filtros." : "Atualize pelo Escritório (passo a passo acima).") + "</p></div>";
    return;
  }
  var vis = fs.slice(0, rmk.mostrar);
  if(TEM_CONVERSA) cvPedirResumos(vis.map(rmkComoLead));
  $("#rmk-lista").innerHTML = vis.map(rmkLinha).join("") +
    (fs.length > vis.length ? '<button class="btn btn--sm rmk-mais" type="button" id="rmk-mais">Mostrar mais ' + Math.min(RMK_PAGINA, fs.length - vis.length) + " (de " + (fs.length - vis.length) + ")</button>" : "");

  $$("#rmk-lista .lead__head").forEach(function(b){
    b.addEventListener("click", function(){
      var id = Number(b.closest(".lead").getAttribute("data-rmk"));
      rmk.aberto = rmk.aberto === id ? null : id;
      rmkRender();
    });
  });
  $$("#rmk-lista [data-rmk-conv]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); rmkAbrirConversa(Number(b.getAttribute("data-rmk-conv"))); });
  });
  $$("#rmk-lista [data-conv-abrir]").forEach(function(s){
    s.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); cvAbrirPorId(s.getAttribute("data-conv-abrir")); });
  });
  $$("#rmk-lista [data-rmk-status]").forEach(function(s){
    s.addEventListener("change", function(){ rmkMudarStatus(Number(s.getAttribute("data-rmk-status")), s.value); });
  });
  $$("#rmk-lista [data-rmk-nota]").forEach(function(b){
    b.addEventListener("click", function(){ rmkSalvarNota(Number(b.getAttribute("data-rmk-nota")), b); });
  });
  $$("#rmk-lista [data-rmk-wa-editar]").forEach(function(b){
    b.addEventListener("click", function(){ rmkWaEditar(Number(b.getAttribute("data-rmk-wa-editar"))); });
  });
  $$("#rmk-lista [data-rmk-wa-salvar]").forEach(function(b){
    b.addEventListener("click", function(){ rmkWaSalvar(Number(b.getAttribute("data-rmk-wa-salvar")), false); });
  });
  $$("#rmk-lista [data-rmk-wa-cancelar]").forEach(function(b){
    b.addEventListener("click", rmkWaFechar);
  });
  $$("#rmk-lista [data-rmk-wa-voltar]").forEach(function(b){
    b.addEventListener("click", function(){ rmkWaSalvar(Number(b.getAttribute("data-rmk-wa-voltar")), true); });
  });
  var waInp = rmk.waEditando != null ? $("#rmk-wa-inp-" + rmk.waEditando) : null;
  if(waInp){
    waInp.addEventListener("input", function(){ rmk.waRascunho = waInp.value; });
    waInp.addEventListener("keydown", function(e){
      if(e.key === "Enter"){ e.preventDefault(); rmkWaSalvar(rmk.waEditando, false); }
      else if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); rmkWaFechar(); }
    });
    if(rmk.waFocar){ rmk.waFocar = false; waInp.focus(); waInp.select(); }
  }
  $$("#rmk-lista [data-rmk-copiar]").forEach(function(b){
    b.addEventListener("click", function(){
      var n = b.getAttribute("data-rmk-copiar");
      if(navigator.clipboard) navigator.clipboard.writeText(fmtNumero(n)).then(function(){ b.textContent = "Copiado"; setTimeout(function(){ b.textContent = "Copiar telefone"; }, 1500); });
    });
  });
  $$("#rmk-lista [data-rmk-sel]").forEach(function(c){
    c.addEventListener("change", function(){
      var id = Number(c.getAttribute("data-rmk-sel"));
      if(c.checked) rmk.sel[id] = true; else delete rmk.sel[id];
      var lead = c.closest(".lead");
      if(lead) lead.classList.toggle("is-sel", c.checked);
      rmkSelAtualiza();
    });
  });
  $$("#rmk-lista [data-rmk-olho]").forEach(function(b){
    b.addEventListener("click", function(e){
      e.stopPropagation();
      var p = rmkAchar(Number(b.getAttribute("data-rmk-olho")));
      if(p) rmkOcultar([p.idconsultor], !p.oculto);
    });
  });
  var mais = $("#rmk-mais");
  if(mais) mais.addEventListener("click", function(){ rmk.mostrar += RMK_PAGINA; rmkRender(); });
}

function rmkLinha(p){
  var aberta = rmk.aberto === p.idconsultor, l = rmkComoLead(p);
  var conv = TEM_CONVERSA && !cvMotivo(l);
  var notas = rmk.notas[p.idconsultor] || [];
  var pode = rmkPodeFluxo(p);
  return '<div class="lead ' + (p.status === "novo" && p.categoria !== "renovou" ? "is-novo " : "") + (aberta ? "is-open " : "") + (p.oculto ? "is-oculto " : "") + (rmk.sel[p.idconsultor] ? "is-sel" : "") + '" data-rmk="' + p.idconsultor + '">' +
    '<div class="lead__linha">' +
    '<label class="lead__sel' + (pode ? "" : " is-off") + '" title="' + esc(pode ? "Selecionar para o fluxo em massa" : rmkPorQueNao(p)) + '">' +
      '<input type="checkbox" data-rmk-sel="' + p.idconsultor + '"' + (rmk.sel[p.idconsultor] ? " checked" : "") + (pode ? "" : " disabled") + ' aria-label="Selecionar ' + esc(rmkNome(p.nome)) + '"></label>' +
    '<button class="lead__head" type="button" aria-expanded="' + aberta + '">' +
      '<svg class="lead__chev" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M4 2.5L8 6l-4 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="lead__who"><strong>' + esc(rmkNome(p.nome)) + "</strong><span>" + esc(p.cidade || "—") + (p.uf ? " / " + esc(p.uf) : "") + " · " + esc(rmkQuemTrouxe(p)) + "</span>" +
        (TEM_CONVERSA ? cvSeloHtml(l) : "") + rmkSeloCamp(p) +
      "</span>" +
      rmkSeloCat(p) +
      (p.direto ? '<span class="pill pill--direto">Direto</span>' : '<span class="src">Nível ' + esc(p.nivel || "?") + "</span>") +
      (notas.length ? '<span class="src" title="Observações">' + notas.length + (notas.length === 1 ? " obs." : " obs.") + "</span>" : "") +
      '<span class="pill pill--' + (p.status === "voltou" ? "ganho" : p.status) + '">' + esc(RMK_STATUS[p.status] || p.status) + "</span>" +
    "</button>" +
    '<button class="rmk-olho" type="button" data-rmk-olho="' + p.idconsultor + '" aria-pressed="' + !!p.oculto + '" title="' + (p.oculto ? "Ocultado: toque para mostrar de novo" : "Ocultar (fica esmaecido e vai para o fim da lista)") + '" aria-label="' + (p.oculto ? "Mostrar " : "Ocultar ") + esc(rmkNome(p.nome)) + '">' + (p.oculto ? RMK_OLHO_FECHADO : RMK_OLHO) + "</button>" +
    (conv ? '<button class="btn btn--primary btn--sm lead__chamar" type="button" data-rmk-conv="' + p.idconsultor + '">Conversa</button>' : "") +
    "</div>" +
    (aberta ? rmkDetalhe(p) : "") +
  "</div>";
}

function rmkDetalhe(p){
  var l = rmkComoLead(p);
  var linha = (p.linha || []).map(function(x){ return rmkNome(x.nome) + (x.situacao && x.situacao !== "ativo" ? " (" + x.situacao + ")" : ""); });
  var caminho = ["Você"].concat(linha).concat([rmkPrimeiro(p.nome)]).join(" › ");
  var dias = rmkDias(p.validade);
  var notas = rmk.notas[p.idconsultor] || [];
  var d = function(k, v){ return '<div class="dl__r"><dt>' + k + "</dt><dd>" + esc(v == null || v === "" ? "—" : v) + "</dd></div>"; };
  return '<div class="detail">' +
    '<dl class="dl">' +
      '<div class="dl__r"><dt>WhatsApp</dt><dd>' + rmkWaCelula(p) + "</dd></div>" +
      d("Na rede", p.direto ? "Direto seu (nível 1)" : "Nível " + (p.nivel || "?") + ", cadastrado por " + rmkNome(p.patrocinador_nome || "?")) +
      d("Linha", caminho) +
      d("Licença", p.categoria === "vencida" ? "Venceu em " + fmtData(p.validade) + (dias != null ? " (há " + dias + (dias === 1 ? " dia)" : " dias)") : "")
        : p.categoria === "cancelada" ? "Cancelada no Escritório"
        : p.categoria === "nunca_ativou" ? "Cadastrado, mas a licença nunca foi ativada"
        : p.categoria === "renovou" ? "Renovou" + (p.renovou_em ? " (visto em " + fmtData(String(p.renovou_em).slice(0, 10)) + ")" : "")
        : "Inativo no Escritório" + (p.validade ? ", licença até " + fmtData(p.validade) : "")) +
      d("Cadastro", fmtData(p.cadastro)) +
      d("Ativação", fmtData(p.data_ativo)) +
      d("Graduação", p.graduacao) +
      d("Clientes ativos", String(p.clientes_ativos || 0)) +
      d("GP", String(p.gp || 0)) +
      d("Cidade", (p.cidade || "—") + (p.uf ? " / " + p.uf : "")) +
      d("ID Escritório", String(p.idconsultor)) +
      (p.fora_da_rede ? d("Atenção", "Não apareceu na última leitura da rede.") : "") +
    "</dl>" +
    '<div class="panelbox">' +
      '<div><h3>Status</h3><select class="inp" style="width:100%;margin-top:.4rem" data-rmk-status="' + p.idconsultor + '">' +
        Object.keys(RMK_STATUS).map(function(k){ return '<option value="' + k + '"' + (p.status === k ? " selected" : "") + ">" + RMK_STATUS[k] + "</option>"; }).join("") +
      "</select></div>" +
      '<div><h3>Observações</h3>' +
        '<textarea class="inp" style="margin-top:.4rem" id="rmk-nota-' + p.idconsultor + '" maxlength="5000" placeholder="O que conversaram, o que ficou combinado… (vai também para o contato no iGreen Turbo)"></textarea>' +
        '<div style="display:flex;gap:.5rem;align-items:center;margin-top:.5rem;flex-wrap:wrap"><button class="btn btn--sm" type="button" data-rmk-nota="' + p.idconsultor + '">Salvar observação</button><span class="dica" id="rmk-nota-msg-' + p.idconsultor + '"></span></div>' +
        (notas.length ? '<ul class="rmk-notas">' + notas.map(function(n){
          return "<li><p>" + esc(n.texto) + "</p><small>" + esc(new Date(n.criado_em).toLocaleString("pt-BR", {dateStyle: "short", timeStyle: "short"})) + " · " +
            (n.turbo_em ? "no iGreen Turbo" : '<span class="rmk-pend" title="' + esc(n.turbo_erro || "") + '">ainda não foi para o Turbo' + (n.turbo_erro ? ": " + esc(n.turbo_erro) : "") + "</span>") + "</small></li>";
        }).join("") + "</ul>" : "") +
      "</div>" +
      '<div class="acts">' +
        (TEM_CONVERSA && !cvMotivo(l) ? '<button class="btn btn--primary btn--sm" type="button" data-rmk-conv="' + p.idconsultor + '">Conversa</button>' : "") +
        (p.whatsapp_e164 ? '<button class="btn btn--sm" type="button" data-rmk-copiar="' + esc(p.whatsapp_e164) + '">Copiar telefone</button>' : "") +
      "</div>" +
    "</div>" +
  "</div>";
}

/* ---------- WhatsApp: trocar o número de quem mudou (db/39) ----------
   O número digitado vale por cima do Escritório (Conversa, fluxos, observações no Turbo) e a
   próxima atualização pelo Escritório não desfaz. "Voltar ao do Escritório" apaga a troca. */
function rmkWaCelula(p){
  var id = p.idconsultor;
  if(rmk.waEditando === id){
    var rasc = rmk.waRascunho != null ? rmk.waRascunho : (p.whatsapp_e164 ? fmtNumero(p.whatsapp_e164) : "");
    return '<div class="rmk-wa-ed">' +
        '<input class="inp" id="rmk-wa-inp-' + id + '" type="tel" inputmode="tel" autocomplete="off" maxlength="25" placeholder="(81) 98233-8123" aria-label="Novo WhatsApp" value="' + esc(rasc) + '"' + (rmk.waSalvando ? " disabled" : "") + ">" +
        '<button class="btn btn--primary btn--sm" type="button" data-rmk-wa-salvar="' + id + '"' + (rmk.waSalvando ? " disabled" : "") + ">" + (rmk.waSalvando ? "Salvando…" : "Salvar") + "</button>" +
        '<button class="btn btn--sm" type="button" data-rmk-wa-cancelar="' + id + '"' + (rmk.waSalvando ? " disabled" : "") + ">Cancelar</button>" +
      "</div>" +
      '<span class="rmk-wa-nota' + (rmk.waMsg ? " rmk-pend" : "") + '" id="rmk-wa-msg-' + id + '">' +
        esc(rmk.waMsg || "Com o DDD. Passa a valer na Conversa, nos fluxos e nas observações do Turbo.") + "</span>";
  }
  var h = p.whatsapp_e164
    ? '<span class="mono">' + esc(fmtNumero(p.whatsapp_e164)) + '</span> · <a href="https://wa.me/' + esc(p.whatsapp_e164) + '" target="_blank" rel="noopener" style="color:var(--credit)">abrir no WhatsApp</a>'
    : "Sem celular no Escritório";
  h += ' · <button class="rmk-link" type="button" data-rmk-wa-editar="' + id + '">' + (p.whatsapp_e164 ? "Trocar número" : "Pôr número") + "</button>";
  if(p.whatsapp_manual){
    var em = p.whatsapp_manual_em ? new Date(p.whatsapp_manual_em).toLocaleDateString("pt-BR", {timeZone: "America/Sao_Paulo"}) : "";
    h += '<span class="rmk-wa-nota">Número trocado por você' + (em ? " em " + esc(em) : "") + ". No Escritório: " +
      (p.whatsapp_escritorio ? '<span class="mono">' + esc(fmtNumero(p.whatsapp_escritorio)) + "</span>" : "sem celular") +
      ' · <button class="rmk-link" type="button" data-rmk-wa-voltar="' + id + '">Voltar ao do Escritório</button></span>';
  }
  if(rmk.waAviso && rmk.waAviso.id === id) h += '<span class="rmk-wa-nota rmk-pend">' + esc(rmk.waAviso.texto) + "</span>";
  return h;
}
function rmkWaEditar(id){
  if(rmk.waSalvando) return;
  rmk.waEditando = id; rmk.waRascunho = null; rmk.waMsg = ""; rmk.waAviso = null; rmk.waFocar = true;
  rmkRender();
}
function rmkWaFechar(){
  if(rmk.waSalvando) return;
  rmk.waEditando = null; rmk.waRascunho = null; rmk.waMsg = "";
  rmkRender();
}
/* voltar = true apaga a troca e volta ao número do Escritório */
function rmkWaSalvar(id, voltar){
  var p = rmkAchar(id);
  if(!p || rmk.waSalvando) return;
  var txt = "";
  if(!voltar){
    txt = String(rmk.waRascunho != null ? rmk.waRascunho : (($("#rmk-wa-inp-" + id) || {}).value || "")).trim();
    if(!txt && !p.whatsapp_manual){ rmk.waMsg = "Digite o número com o DDD."; rmkRender(); return; }
    var novo = txt ? convNumeroDigitado(txt) : null;
    if(txt && !novo){ rmk.waMsg = "Número inválido. Digite o DDD e o celular, como (81) 98233-8123."; rmkRender(); return; }
    if(novo && novo === p.whatsapp_e164){ rmkWaFechar(); return; }
  }
  rmk.waSalvando = true; rmk.waMsg = "";
  if(rmk.waEditando === id) rmkRender();
  fnRmk("whatsapp", {id: id, numero: txt}).then(function(r){
    rmk.waSalvando = false;
    if(r.error || !r.pessoa){
      var erro = r.error || "Não deu para salvar. Tente de novo.";
      if(rmk.waEditando === id){ rmk.waMsg = erro; if(vista === "remarketing") rmkRender(); } else alert(erro);
      return;
    }
    ["whatsapp_e164", "whatsapp_escritorio", "whatsapp_manual", "whatsapp_manual_em"].forEach(function(k){ p[k] = r.pessoa[k] == null ? null : r.pessoa[k]; });
    var outro = p.whatsapp_e164 && rmk.lista.filter(function(x){ return x.idconsultor !== id && x.whatsapp_e164 === p.whatsapp_e164; })[0];
    rmk.waAviso = outro ? {id: id, texto: "Atenção: este número também está na lista com " + rmkNome(outro.nome) + "."} : null;
    rmk.waEditando = null; rmk.waRascunho = null; rmk.waMsg = "";
    if(vista === "remarketing") rmkRender();
  });
}

/* ---------- status e observações ---------- */
function rmkMudarStatus(id, status){
  var p = rmkAchar(id);
  if(!p || p.status === status) return;
  var antes = p.status;
  p.status = status;
  if(vista === "remarketing") rmkRender();
  fnRmk("status", {id: id, status: status}).then(function(r){
    if(r.error){ p.status = antes; alert(r.error); if(vista === "remarketing") rmkRender(); }
  });
}
function rmkSalvarNota(id, b){
  var campo = $("#rmk-nota-" + id), msg = $("#rmk-nota-msg-" + id);
  var t = campo.value.trim();
  if(!t){ msg.textContent = "Escreva a observação."; return; }
  b.disabled = true; b.textContent = "Salvando…"; msg.textContent = "";
  fnRmk("nota", {id: id, texto: t}).then(function(r){
    b.disabled = false; b.textContent = "Salvar observação";
    if(r.error){ msg.textContent = r.error; return; }
    (rmk.notas[id] = rmk.notas[id] || []).unshift(r.nota);
    rmkRender();
    var m2 = $("#rmk-nota-msg-" + id);
    if(m2) m2.textContent = r.nota && r.nota.turbo_em ? "Salva aqui e no iGreen Turbo." : "Salva aqui. No Turbo ainda não: " + ((r.nota && r.nota.turbo_erro) || "tente de novo depois.");
  });
}
/* observações que não chegaram ao Turbo: tenta de novo ao abrir a tela (no máximo a cada 10 min) */
function rmkReenviarNotas(){
  var pend = 0;
  Object.keys(rmk.notas).forEach(function(k){ rmk.notas[k].forEach(function(n){ if(!n.turbo_em) pend++; }); });
  if(!pend || Date.now() - (rmkReenviarNotas.t || 0) < 600e3) return;
  rmkReenviarNotas.t = Date.now();
  fnRmk("notas_turbo").then(function(r){ if(r.enviadas){ rmkCarregar(); } });
}

/* ---------- favorito "Atualizar remarketing" ----------
   Roda dentro do Escritório: abre esta página (#escritorio), espera ela dizer que está pronta
   (com quem já foi lido, para pedir só o que falta), lê a rede com rmColetar e entrega a ela. */
function rmkFavoritoCorpo(){
  /* tudo aqui roda na página do Escritório: nada do painel existe lá */
  var DESTINO = "https://anovaprofissao.com.br";
  var GUARDA = "__rmk_conhecidos_v1";          /* localStorage do Escritório: id -> situação e datas (sem nome nem telefone) */
  if(location.hostname !== "escritorio.igreenenergy.com.br"){ alert("Abra o Escritório iGreen (escritorio.igreenenergy.com.br), entre na sua conta e clique de novo no favorito."); return; }
  if(window.__rmkRodando){ alert("A atualização do remarketing já está rodando nesta aba."); return; }
  /* o painel pode ter deixado nesta aba (window.name) quem já conhece; qualquer sobra "rmk" é apagada */
  var pedido = null;
  try {
    var nm = String(window.name || "");
    if(nm.indexOf('{"rmk":') === 0){
      window.name = "";
      var o = JSON.parse(nm);
      if(o && o.rmk === "rmk-pedido-v1" && o.conhecidos && Date.now() - (o.em || 0) < 6 * 3600000) pedido = o.conhecidos;
    }
  } catch (e0) { window.name = ""; }
  var conhecidosDaqui = function(){
    if(pedido) return pedido;
    try { return JSON.parse(localStorage.getItem(GUARDA) || "{}") || {}; } catch (e) { return {}; }
  };
  var guardar = function(dados){
    try {
      var g = {};
      (dados.pessoas || []).forEach(function(p){ g[p.id] = { situacao: p.situacao, lido: true, validade: p.validade, cadastro: p.cadastro, ativo: p.ativo }; });
      localStorage.setItem(GUARDA, JSON.stringify(g));
    } catch (e) {}
  };
  var caixa = document.createElement("div");
  caixa.setAttribute("style", "position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:320px;background:#0B1A13;color:#E8F2EC;border:1px solid #34DB8B;border-radius:10px;padding:14px 16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)");
  document.body.appendChild(caixa);
  var mostra = function(t, fim){
    caixa.innerHTML = "";
    var b = document.createElement("b"); b.textContent = "Remarketing"; b.style.display = "block"; b.style.marginBottom = "4px";
    var s = document.createElement("span"); s.textContent = t;
    caixa.appendChild(b); caixa.appendChild(s);
    if(fim){ setTimeout(function(){ if(caixa.parentNode) caixa.parentNode.removeChild(caixa); }, 15000); }
  };
  var ETAPAS = { rede: "Lendo a sua rede", licencas: "Lendo a validade das licenças", whatsapp: "Lendo os WhatsApps" };
  var passo = function(x){ return (ETAPAS[x.etapa] || "Lendo") + (x.total > 1 ? ": " + x.feitos + " de " + x.total : "…") + (x.pausa ? " (o Escritório pediu uma pausa, já volta)" : ""); };

  /* Na mesma aba: lê aqui, guarda a lista em window.name e troca esta aba pelo painel, que lê e apaga
     o window.name ao abrir. É o caminho do navegador do app do Claude, onde abrir outra aba troca esta
     (e a ligação entre as duas se perde), e o de reserva quando o navegador bloqueia a janela. */
  function naMesmaAba(){
    window.__rmkRodando = true;
    mostra("Lendo a sua rede…");
    rmColetar({ conhecidos: conhecidosDaqui(), progresso: function(x){
      mostra(passo(x) + ". Não feche esta aba: no fim ela vai sozinha para o painel.");
    } }).then(function(dados){
      guardar(dados);
      mostra("Levando a lista para o painel…");
      window.name = JSON.stringify({ rmk: "rmk-dados-v1", em: Date.now(), dados: dados });
      location.href = DESTINO + "/remarketing#escritorio-aba";
    }).catch(function(er){
      window.__rmkRodando = false;
      mostra(String(er && er.message || er), true);
    });
  }
  if(pedido || /\bClaude\/\d/.test(navigator.userAgent)){ naMesmaAba(); return; }

  var w = window.open(DESTINO + "/remarketing#escritorio", "anp_remarketing");
  if(!w){ naMesmaAba(); return; }
  window.__rmkRodando = true;
  mostra("Esperando o painel abrir (entre lá se ele pedir)…");
  var comecou = false;
  var desiste = setTimeout(function(){ if(!comecou){ window.__rmkRodando = false; mostra("O painel não respondeu. Entre no painel (anovaprofissao.com.br/remarketing) e clique no favorito de novo.", true); } }, 180000);
  window.addEventListener("message", function ouvir(e){
    if(e.origin !== DESTINO || e.source !== w) return;
    var d = e.data || {};
    if(d.tipo === "rmk-pronto" && !comecou){
      comecou = true; clearTimeout(desiste);
      rmColetar({ conhecidos: d.conhecidos || {}, progresso: function(x){
        var t = passo(x);
        mostra(t + ". Deixe esta aba e a do painel abertas.");
        try { w.postMessage({ tipo: "rmk-progresso", texto: t }, DESTINO); } catch (er) {}
      } }).then(function(dados){
        guardar(dados);
        mostra("Enviando para o painel…");
        w.postMessage({ tipo: "rmk-dados", dados: dados }, DESTINO);
      }).catch(function(er){
        window.__rmkRodando = false;
        var t = String(er && er.message || er);
        mostra(t, true);
        try { w.postMessage({ tipo: "rmk-erro", erro: t }, DESTINO); } catch (er2) {}
      });
    }
    if(d.tipo === "rmk-importado"){ window.__rmkRodando = false; window.removeEventListener("message", ouvir); mostra(d.texto || "Pronto.", true); }
    if(d.tipo === "rmk-falhou"){ window.__rmkRodando = false; window.removeEventListener("message", ouvir); mostra(d.texto || "O painel não conseguiu gravar.", true); }
  });
}
function rmkFavoritoHref(){
  if(typeof rmColetar !== "function") return "";
  return "javascript:" + encodeURIComponent("(function(){" + rmColetar.toString() + "(" + rmkFavoritoCorpo.toString() + ")();})()");
}

/* ---------- a página aberta pelo favorito (#escritorio) ---------- */
function rmkPonteAtiva(){ return location.hash === "#escritorio" && window.opener && !window.opener.closed; }
function rmkPonteMostra(t, tom){
  var el = $("#rmk-ponte");
  el.className = "aviso" + (tom ? " aviso--" + tom : "");
  el.textContent = t;
  el.classList.toggle("hidden", !t);
}
function rmkPonteAvisarPronto(){
  if(!rmkPonteAtiva() || rmk.ponte) return;
  rmk.ponte = "lendo";
  var conhecidos = {};
  (rmk.lista || []).forEach(function(p){
    /* o número do Escritório, não o trocado: o leitor devolve esse "wa" como se fosse de lá */
    conhecidos[p.idconsultor] = { situacao: p.situacao, lido: true, validade: p.validade, cadastro: p.cadastro, ativo: p.data_ativo,
      wa: p.whatsapp_escritorio !== undefined ? p.whatsapp_escritorio : p.whatsapp_e164 };
  });
  rmkPonteMostra("Lendo a sua rede no Escritório. Deixe as duas abas abertas até terminar.");
  window.opener.postMessage({ tipo: "rmk-pronto", conhecidos: conhecidos }, RMK_ESCRITORIO);
}
window.addEventListener("message", function(e){
  if(e.origin !== RMK_ESCRITORIO || !window.opener || e.source !== window.opener) return;
  var d = e.data || {};
  if(d.tipo === "rmk-progresso" && rmk.ponte === "lendo") rmkPonteMostra(String(d.texto || "Lendo…") + ". Deixe as duas abas abertas.");
  if(d.tipo === "rmk-erro"){ rmk.ponte = null; rmkPonteMostra("O Escritório parou: " + String(d.erro || "erro"), "erro"); }
  if(d.tipo === "rmk-dados" && rmk.ponte === "lendo"){
    rmk.ponte = "gravando";
    rmkPonteMostra("Gravando a lista…");
    rmkImportar(d.dados).then(function(res){
      var abre = window.opener && !window.opener.closed ? window.opener : null;
      rmk.ponte = res.ok ? "feito" : null;
      rmkPonteMostra(res.texto, res.ok ? "ok" : "erro");
      if(abre) abre.postMessage({ tipo: res.ok ? "rmk-importado" : "rmk-falhou", texto: res.ok ? res.texto : "O painel não gravou: " + res.erro }, RMK_ESCRITORIO);
      if(res.ok){ history.replaceState(null, "", location.pathname); rmkCarregar(); }
    });
  }
});
function rmkImportar(dados){
  return fnRmk("importar", { dados: dados }).then(function(r){
    if(r.error) return { ok: false, erro: r.error, texto: "Não gravou: " + r.error };
    var pc = r.por_categoria || {};
    var t = "Pronto: " + r.total + " pessoas sem licença ativa (" + (pc.vencida || 0) + " vencidas, " + (pc.cancelada || 0) + " canceladas, " + (pc.nunca_ativou || 0) + " nunca ativaram)" +
      (r.novos ? ", " + r.novos + " novas" : "") + (r.renovaram ? ", " + r.renovaram + " renovaram" : "") + ".";
    return { ok: true, texto: t };
  });
}
function rmkChegadaGravar(){
  var c = rmkChegada;
  if(!c || rmk.ponte === "gravando") return;
  rmkChegada = null;
  rmk.ponte = "gravando";
  rmkPonteMostra("Gravando a lista que veio do Escritório (" + c.dados.pessoas.length.toLocaleString("pt-BR") + " pessoas)…");
  rmkImportar(c.dados).then(function(res){
    rmk.ponte = res.ok ? "feito" : null;
    rmkPonteMostra(res.texto, res.ok ? "ok" : "erro");
    if(location.hash === "#escritorio-aba") history.replaceState(null, "", location.pathname);
    if(res.ok) rmkCarregar();
  });
}
function rmkChegadaTratar(){
  if(!rmkChegada || rmk.ponte === "gravando") return;
  if(rmkChegada.confiavel){ rmkChegadaGravar(); return; }
  var c = rmkChegada, el = $("#rmk-ponte");
  var quando = c.em ? " (lida em " + new Date(c.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + ")" : "";
  el.className = "aviso";
  el.innerHTML = "";
  el.appendChild(document.createTextNode("Chegou nesta aba uma lista do Escritório com " + c.dados.pessoas.length.toLocaleString("pt-BR") + " pessoas" + quando +
    ", mas esta página não foi aberta pelo Escritório. Só grave se foi você quem atualizou agora. "));
  var g = document.createElement("button"); g.type = "button"; g.className = "btn btn--sm btn--primary"; g.textContent = "Gravar a lista";
  g.addEventListener("click", rmkChegadaGravar);
  var x = document.createElement("button"); x.type = "button"; x.className = "btn btn--sm"; x.textContent = "Descartar";
  x.addEventListener("click", function(){ rmkChegada = null; rmkPonteMostra(""); if(location.hash === "#escritorio-aba") history.replaceState(null, "", location.pathname); });
  el.appendChild(g); el.appendChild(document.createTextNode(" ")); el.appendChild(x);
}

/* ---------- abrir a tela ---------- */
function rmkAbrir(){
  if(!rmk.lista) rmkCarregar(); else { rmkRender(); rmkPonteAvisarPronto(); rmkChegadaTratar(); rmkCampsSync(); }
  rmkCampsAgendar();
  rmkReenviarNotas();
  var a = $("#rmk-favorito");
  if(a && !a.getAttribute("data-pronto")){ a.setAttribute("href", rmkFavoritoHref()); a.setAttribute("data-pronto", "1"); }
}
try { if(lerLocal("anp_rmk_ver") != null) $("#rmk-ver").value = lerLocal("anp_rmk_ver"); } catch (e) {}
$("#rmk-ver").addEventListener("change", function(){ gravarLocal("anp_rmk_ver", $("#rmk-ver").value); });
["#rmk-busca", "#rmk-cat", "#rmk-quem", "#rmk-status", "#rmk-zap", "#rmk-ver", "#rmk-ordem"].forEach(function(s){
  $(s).addEventListener(s === "#rmk-busca" ? "input" : "change", function(){ rmk.mostrar = RMK_PAGINA; rmkRender(); });
});
$("#rmk-recarregar").addEventListener("click", function(){ rmkCarregar(); });
$("#rmk-favorito").addEventListener("click", function(e){
  e.preventDefault();
  alert('Este botão funciona na barra de favoritos: arraste-o até lá, entre no Escritório iGreen e clique nele por lá.');
});

/* ================= OCULTAR E FLUXOS EM MASSA (10/12/2026) =================
   Pedidos do Jimmy no mesmo dia:
   - "selecionar contatos em massa para disparar fluxos agendados, com intervalo de disparo entre
     um e outro aleatório pra não dar problemas com a Meta". Quem manda é o iGreen Turbo: a função
     "remarketing" cria lá uma campanha de fluxo (a da tela Campanhas do Turbo: uma pessoa por vez,
     espera sorteada entre o mínimo e o máximo, só nos dias e horas marcados), põe as pessoas na
     fila em lotes de 50 e dá a partida. O espelho fica em db/38; as regras em
     supabase/functions/_shared/campanha.mjs (camp*), coladas pelo build logo antes deste arquivo.
   - o olho: "não vai esconder, mas vai esmaecer", quem foi ocultado vai para o fim em todas as
     ordens, e o filtro Exibidos / Ocultados / Os dois. */

var TEM_CAMPANHA = typeof campConferir === "function";
var RMK_OLHO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.7"/></svg>';
var RMK_OLHO_FECHADO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var RK_NUMEROS = { pessoal: "Pessoal · (48) 99106-7007", carregador: "Carregador · (47) 98809-2413" };
var RK_STATUS = { preparando: ["Em preparo", "is-fila"], rodando: ["Rodando", "is-enviando"], pausada: ["Pausada", "is-pausado"],
                  concluida: ["Concluída", ""], cancelada: ["Cancelada", "is-falhou"] };

/* ---------- quem pode entrar ---------- */
function rmkPodeFluxo(p){ return !!(p && p.whatsapp_e164 && p.categoria !== "renovou"); }
function rmkPorQueNao(p){ return !p.whatsapp_e164 ? "Sem WhatsApp" : p.categoria === "renovou" ? "Renovou a licença" : ""; }
/* espera o fluxo de uma campanha que ainda não acabou */
function rmkEmCampanha(id){
  return (rmk.campPessoas[id] || []).some(function(l){
    var c = rmk.campPorId[l.campanha_id];
    return c && campAtiva(c.status) && (l.status === "pendente" || l.status === "na_fila");
  });
}
function rmkSeloCamp(p){
  if(!TEM_CAMPANHA) return "";
  var s = campSelo(rmk.campPessoas[p.idconsultor], rmk.campPorId, Date.now());
  if(!s) return "";
  var cls = { fila: "is-fila", agendada: "", pausada: "is-pausado", enviado: "is-enviando", falhou: "is-falhou" }[s.tipo] || "";
  return '<span class="pill pill--msg ' + cls + '" title="' + esc(s.titulo) + '">' + esc(s.curto) + "</span>";
}

/* ---------- ocultar ---------- */
function rmkOcultar(ids, oculto){
  var ps = ids.map(rmkAchar).filter(Boolean);
  if(!ps.length) return Promise.resolve({});
  var antes = ps.map(function(p){ return !!p.oculto; });
  ps.forEach(function(p){ p.oculto = oculto; });
  if(vista === "remarketing") rmkRender();
  return fnRmk("ocultar", { ids: ps.map(function(p){ return p.idconsultor; }), oculto: oculto }).then(function(r){
    if(r.error){
      ps.forEach(function(p, i){ p.oculto = antes[i]; });
      alert(/coluna|column|oculto/i.test(r.error) ? "Falta preparar o banco para ocultar (db/38)." : r.error);
      if(vista === "remarketing") rmkRender();
    }
    return r;
  });
}

/* ---------- seleção ---------- */
function rmkSelIds(){ return Object.keys(rmk.sel).map(Number); }
function rmkSelAtualiza(fs){
  if(!$("#rmk-selbar")) return;
  Object.keys(rmk.sel).forEach(function(k){ if(!rmkPodeFluxo(rmkAchar(Number(k)))) delete rmk.sel[k]; });
  var n = rmkSelIds().length;
  var lista = fs || (rmk.lista ? rmkFiltrados() : []);
  var soOcultos = $("#rmk-ver").value === "ocultados";
  var podem = lista.filter(function(p){ return rmkPodeFluxo(p) && (soOcultos || !p.oculto); });
  var temOcultos = !soOcultos && lista.some(function(p){ return p.oculto && rmkPodeFluxo(p); });
  var bt = $("#rmk-sel-todos");
  bt.textContent = "Selecionar " + (podem.length === 1 ? "o 1" : "os " + podem.length) + (temOcultos ? (podem.length === 1 ? " exibido" : " exibidos") : " da lista");
  bt.title = temOcultos ? "Os ocultados ficam de fora; marque um por um se quiser algum deles." : "";
  bt.disabled = !podem.some(function(p){ return !rmk.sel[p.idconsultor]; });
  $("#rmk-sel-limpar").classList.toggle("hidden", !n);
  var mostra = n > 0 && vista === "remarketing" && !rk;
  $("#rmk-selbar").classList.toggle("hidden", !mostra);
  document.body.classList.toggle("tem-rmksel", mostra);
  $("#rmk-selbar-n").innerHTML = "<b>" + n + "</b> " + (n === 1 ? "selecionado" : "selecionados");
  var todosOcultos = n > 0 && rmkSelIds().every(function(id){ var p = rmkAchar(id); return p && p.oculto; });
  $("#rmk-selbar-ocultar").textContent = todosOcultos ? "Mostrar" : "Ocultar";
  $("#rmk-selbar-ir").classList.toggle("hidden", !TEM_CAMPANHA);
}
function rmkSelLimpar(){ rmk.sel = {}; rmkRender(); }
$("#rmk-sel-todos").addEventListener("click", function(){
  var soOcultos = $("#rmk-ver").value === "ocultados";
  rmkFiltrados().forEach(function(p){ if(rmkPodeFluxo(p) && (soOcultos || !p.oculto)) rmk.sel[p.idconsultor] = true; });
  rmkRender();
});
$("#rmk-sel-limpar").addEventListener("click", rmkSelLimpar);
$("#rmk-selbar-x").addEventListener("click", rmkSelLimpar);
$("#rmk-selbar-ir").addEventListener("click", function(){ rkAbrir(); });
$("#rmk-selbar-ocultar").addEventListener("click", function(){
  var ids = rmkSelIds();
  var todos = ids.every(function(id){ var p = rmkAchar(id); return p && p.oculto; });
  rmk.sel = {};
  rmkOcultar(ids, !todos);
});

/* ---------- campanhas: leitura ---------- */
function rmkCarregarCamps(){
  if(DEMO || !TEM_CAMPANHA) return Promise.resolve();
  var acc = [];
  var pagina = function(de){
    return sb.from("remarketing_campanha_pessoas").select("campanha_id,idconsultor,status,enviado_em,erro")
      .order("campanha_id").order("idconsultor").range(de, de + 999).then(function(r){
        if(r.error) throw r.error;
        acc = acc.concat(r.data || []);
        return (r.data || []).length === 1000 && de < 200000 ? pagina(de + 1000) : acc;
      });
  };
  return Promise.all([
    sb.from("remarketing_campanhas").select("*").order("criado_em", {ascending: false}).limit(30),
    pagina(0)
  ]).then(function(rs){
    if(rs[0].error) throw rs[0].error;
    rmk.campsNovas = { camps: rs[0].data || [], pessoas: rs[1] };
    rmk.campsErro = null;
  }).catch(function(e){
    // sem db/38 a tela segue igual, só sem os fluxos em massa
    if(e && (e.code === "PGRST205" || e.code === "42P01")) rmk.campsSemBanco = true;
    else { console.error(e); rmk.campsErro = "Não consegui ler as campanhas agora."; }
  });
}
/* passa o que rmkCarregarCamps leu para o estado (depois que a lista de pessoas existe) */
function rmkCampsAplicar(){
  var n = rmk.campsNovas;
  if(!n) return;
  rmk.campsNovas = null;
  rmk.camps = n.camps;
  rmk.campPorId = {}; rmk.campPessoas = {}; rmk.campConta = {};
  n.camps.forEach(function(c){ rmk.campPorId[c.id] = c; rmk.campConta[c.id] = { pendente: 0, na_fila: 0, enviado: 0, falhou: 0, pulado: 0 }; });
  n.pessoas.forEach(function(l){
    (rmk.campPessoas[l.idconsultor] = rmk.campPessoas[l.idconsultor] || []).push(l);
    var k = rmk.campConta[l.campanha_id];
    if(k && k[l.status] != null) k[l.status]++;
    // a função passa de "novo" para "contatado" quem recebeu: aqui também, sem esperar recarregar
    if(l.status === "enviado"){ var p = rmkAchar(l.idconsultor); if(p && p.status === "novo") p.status = "contatado"; }
  });
}
function rmkCampsRecarregar(){
  return rmkCarregarCamps().then(function(){ rmkCampsAplicar(); if(vista === "remarketing") rmkRender(); });
}
/* lê no Turbo o andamento das que estão rodando ou pausadas (a função grava aqui) */
function rmkCampsSync(){
  if(!TEM_CAMPANHA || DEMO || rmk.sincronizando || document.hidden) return;
  if(!(rmk.camps || []).some(function(c){ return c.status === "rodando" || c.status === "pausada"; })) return;
  rmk.sincronizando = true;
  fnRmk("campanhas").then(function(r){
    if(r.error){ rmk.campsErro = r.error; rmk.sincronizando = false; rmkCampsRender(); return; }
    return rmkCampsRecarregar().then(function(){ rmk.sincronizando = false; });
  });
}
function rmkCampsAgendar(){
  clearTimeout(rmk.campTimer);
  rmk.campTimer = setTimeout(function(){
    if(vista !== "remarketing") return;   // volta a contar quando a tela abrir de novo
    rmkCampsSync();
    rmkCampsAgendar();
  }, 60e3);
}

/* ---------- campanhas: caixa "Fluxos em massa" ---------- */
function rmkCampsRender(){
  var box = $("#rmk-camps");
  if(!box) return;
  var cs = rmk.camps || [];
  box.classList.toggle("hidden", !TEM_CAMPANHA || (!cs.length && !rmk.campsErro));
  if(!cs.length && !rmk.campsErro){ $("#rmk-camps-lista").innerHTML = ""; return; }
  var ativas = cs.filter(function(c){ return campAtiva(c.status); });
  var outras = cs.filter(function(c){ return !campAtiva(c.status); });
  var mostrar = ativas.concat(rmk.campsTodas ? outras : outras.slice(0, ativas.length ? 2 : 3));
  $("#rmk-camps-lista").innerHTML = (rmk.campsErro ? '<p class="aviso aviso--erro">' + esc(rmk.campsErro) + "</p>" : "") +
    mostrar.map(rmkCampCard).join("") +
    (outras.length > mostrar.length - ativas.length || rmk.campsTodas
      ? '<button class="btn btn--sm rmk-mais" type="button" id="rmk-camps-todas">' + (rmk.campsTodas ? "Mostrar menos" : "Ver as anteriores (" + outras.length + ")") + "</button>" : "");
  $$("#rmk-camps-lista [data-camp]").forEach(function(b){
    b.addEventListener("click", function(){ rmkCampAcao(b.getAttribute("data-camp"), b.getAttribute("data-acao"), b); });
  });
  var t = $("#rmk-camps-todas");
  if(t) t.addEventListener("click", function(){ rmk.campsTodas = !rmk.campsTodas; rmkCampsRender(); });
}
function rmkCampCard(c){
  /* Conta pelas pessoas da campanha, mas nunca abaixo do que a campanha registrou: quem é
     apagado da lista (pedido de exclusão) some das pessoas e continua tendo recebido. */
  var kk = rmk.campConta[c.id] || { pendente: 0, na_fila: 0, enviado: 0, falhou: 0, pulado: 0 };
  var k = { pendente: kk.pendente, na_fila: kk.na_fila, enviado: Math.max(kk.enviado, c.enviados || 0),
            falhou: Math.max(kk.falhou, c.falhas || 0), pulado: Math.max(kk.pulado, c.pulados || 0) };
  var total = Math.max(k.pendente + k.na_fila + k.enviado + k.falhou + k.pulado, c.total || 0);
  var feitos = k.enviado + k.falhou;
  var st = RK_STATUS[c.status] || [c.status, ""];
  var prep = rmk.prep[c.id];
  var linhas = [];
  linhas.push(k.enviado + " de " + (total - k.pulado) + " receberam" + (k.na_fila ? " · " + k.na_fila + " na fila" : "") +
    (k.falhou ? " · " + k.falhou + (k.falhou === 1 ? " não saiu" : " não saíram") : "") + (k.pulado ? " · " + k.pulado + " ficaram de fora" : ""));
  linhas.push("Sai pelo " + (RK_NUMEROS[c.instancia] || c.instancia) + " · espera de " + campEspera(c.intervalo_min) + " a " + campEspera(c.intervalo_max) +
    " · " + campJanela(c.dias || [], c.hora_inicio, c.hora_fim));
  var quando = [];
  if(c.status === "rodando" && c.proximo_envio) quando.push("próximo envio por volta de " + campDiaHora(Date.parse(c.proximo_envio)));
  if(c.status === "rodando" && !c.proximo_envio && c.inicio_em && Date.parse(c.inicio_em) > Date.now()) quando.push("começa " + campDiaHora(Date.parse(c.inicio_em)));
  if(c.status === "preparando" && c.inicio_em) quando.push("marcada para " + campDiaHora(Date.parse(c.inicio_em)));
  quando.push("criada " + campDiaHora(Date.parse(c.criado_em)));
  if(c.concluida_em) quando.push((c.status === "cancelada" ? "cancelada " : "terminou ") + campDiaHora(Date.parse(c.concluida_em)));
  linhas.push(quando.join(" · "));
  var bts = [];
  if(c.status === "preparando" && !prep) bts.push(["preparar", "Continuar a preparação", true]);
  if(c.status === "rodando") bts.push(["pausada", "Pausar", false]);
  if(c.status === "pausada") bts.push(["rodando", "Retomar", true]);
  if(campAtiva(c.status) && !prep) bts.push(["cancelada", "Cancelar", false]);
  return '<div class="dsp">' +
    '<div class="dsp__top"><strong>' + esc(c.nome) + '</strong><span class="pill pill--msg ' + st[1] + '">' + esc(st[0]) + "</span>" +
      (c.fluxo_nome ? '<span class="src">Fluxo: ' + esc(c.fluxo_nome) + "</span>" : "") + "</div>" +
    '<div class="dsp__barra" aria-hidden="true"><i style="width:' + (total ? Math.round(100 * feitos / total) : 0) + '%"></i></div>' +
    '<div class="dsp__info">' + linhas.map(esc).join("<br>") + "</div>" +
    (c.status === "preparando" && !prep ? '<p class="aviso aviso--alerta">A preparação parou no meio: ' + k.pendente + (k.pendente === 1 ? " pessoa ainda não entrou" : " pessoas ainda não entraram") + " na fila do iGreen Turbo, e nada sai até ela terminar.</p>" : "") +
    (prep ? '<p class="dsp__info">' + esc(prep.texto) + "</p>" : "") +
    (c.erro && !prep ? '<p class="dsp__err">' + esc(c.erro) + "</p>" : "") +
    (bts.length ? '<div class="acts">' + bts.map(function(b){
      return '<button class="btn btn--sm' + (b[2] ? " btn--primary" : "") + '" type="button" data-camp="' + esc(c.id) + '" data-acao="' + b[0] + '">' + b[1] + "</button>";
    }).join("") + "</div>" : "") +
  "</div>";
}
function rmkCampAcao(id, acao, b){
  var c = rmk.campPorId[id];
  if(!c) return;
  if(acao === "preparar"){ rkPreparar(c); return; }
  if(acao === "cancelada" && !confirm('Cancelar a campanha "' + c.nome + '"? Quem ainda não recebeu fica sem o fluxo, e não dá para desfazer.')) return;
  b.disabled = true;
  fnRmk("campanha_status", { id: id, status: acao }).then(function(r){
    if(r.error){ b.disabled = false; alert(r.error); return; }
    rmkCampsRecarregar();
  });
}

/* ---------- preparar: põe as pessoas na fila do Turbo (50 por vez) e dá a partida ---------- */
function rkPreparar(c){
  if(rmk.prep[c.id]) return Promise.resolve();
  var k = rmk.campConta[c.id] || {};
  var total = (k.pendente || 0) + (k.na_fila || 0) + (k.pulado || 0) || c.total || 0;
  var prep = rmk.prep[c.id] = { texto: "Colocando na fila do iGreen Turbo…" };
  var mostra = function(feito){
    prep.texto = "Colocando na fila do iGreen Turbo: " + Math.min(feito, total) + " de " + total + "…";
    if(rk && rk.camp === c.id){
      $("#rk-prog").classList.remove("hidden");
      $("#rk-prog-t").textContent = prep.texto;
      $("#rk-prog-b").style.width = (total ? Math.round(100 * feito / total) : 0) + "%";
    }
    rmkCampsRender();
  };
  mostra(total - (k.pendente || total));
  var lote = function(){
    return fnRmk("campanha_lote", { id: c.id }).then(function(r){
      if(r.error) throw r.error;
      mostra(total - r.restam);
      return r.restam > 0 ? lote() : fnRmk("campanha_iniciar", { id: c.id });
    });
  };
  return lote().then(function(r){
    if(r && r.error) throw r.error;
    delete rmk.prep[c.id];
    var camp = r.campanha || {};
    var inicio = camp.inicio_em && Date.parse(camp.inicio_em) > Date.now() ? "começa " + campDiaHora(Date.parse(camp.inicio_em)) : "começa no próximo minuto dentro do horário marcado";
    var t = "Pronto: o fluxo " + inicio + ". " + (camp.na_fila || 0) + " na fila" + (camp.pulados ? ", " + camp.pulados + " ficaram de fora (sem WhatsApp ou recusados pelo Turbo)" : "") + ".";
    rkFim(c.id, t, "ok");
    return rmkCampsRecarregar();
  }).catch(function(e){
    delete rmk.prep[c.id];
    var msg = typeof e === "string" ? e : (e && e.message) || "Algo deu errado.";
    rkFim(c.id, "Parou no meio: " + msg + " O que já entrou fica guardado; toque em \"Continuar a preparação\" na caixa Fluxos em massa.", "erro");
    return rmkCampsRecarregar();
  });
}
function rkFim(id, texto, tipo){
  if(rk && rk.camp === id){
    rk.preparando = false;
    $("#rk-prog").classList.add("hidden");
    rkMsg(esc(texto), tipo);
    $("#rk-enviar").classList.add("hidden");
    $("#rk-cancelar").textContent = "Fechar";
  } else if(vista === "remarketing"){
    alert(texto);
  }
}

/* ---------- compositor ---------- */
var rk = null;
function rkMsg(html, tipo){ $("#rk-msg").innerHTML = html ? '<div class="aviso aviso--' + (tipo || "erro") + '">' + html + "</div>" : ""; }
function rkPrefs(){
  var d = {};
  try { d = JSON.parse(lerLocal("anp_rmk_fluxo") || "{}") || {}; } catch (e) {}
  return {
    fluxo_id: d.fluxo_id || "", instancia: CAMP_INSTANCIAS.indexOf(d.instancia) >= 0 ? d.instancia : CAMP_PADRAO.instancia,
    min: d.min > 0 ? d.min : CAMP_PADRAO.min_minutos, max: d.max > 0 ? d.max : CAMP_PADRAO.max_minutos,
    dias: Array.isArray(d.dias) && d.dias.length ? d.dias : CAMP_PADRAO.dias,
    hi: d.hi != null ? d.hi : CAMP_PADRAO.hora_inicio, hf: d.hf != null ? d.hf : CAMP_PADRAO.hora_fim
  };
}
function rkAbrir(){
  if(rk) return;
  if(!TEM_CAMPANHA){ alert("Este painel foi aberto sem passar pelo build (node build.js)."); return; }
  if(rmk.campsSemBanco){ alert("Falta preparar o banco para os fluxos em massa (db/38)."); return; }
  var ps = rmkSelIds().map(rmkAchar).filter(rmkPodeFluxo);
  var entram = ps.filter(function(p){ return !rmkEmCampanha(p.idconsultor); });
  if(!entram.length){ alert(ps.length ? "Todos da seleção já esperam o fluxo de outra campanha." : "Ninguém da seleção tem WhatsApp."); return; }
  var pr = rkPrefs();
  rk = { ids: entram.map(function(p){ return p.idconsultor; }), camp: null, preparando: false, nomeAuto: true, volta: document.activeElement, fluxos: [] };
  var n = rk.ids.length, fora = ps.length - n;
  $("#rk-tit").textContent = n === 1 ? "Fluxo para " + rmkNome(entram[0].nome) : "Fluxo para " + n + " pessoas";
  $("#rk-sub").textContent = "Uma pessoa por vez, pelo iGreen Turbo." + (fora ? " " + fora + (fora === 1 ? " da seleção já espera" : " da seleção já esperam") + " o fluxo de outra campanha e " + (fora === 1 ? "fica" : "ficam") + " de fora." : "");
  $("#rk-fluxo").innerHTML = '<option value="">Carregando os fluxos…</option>';
  $("#rk-fluxo").disabled = true;
  $("#rk-fluxo-dica").textContent = "";
  $("#rk-inst").innerHTML = CAMP_INSTANCIAS.map(function(i){ return '<option value="' + i + '"' + (i === pr.instancia ? " selected" : "") + ">" + esc(RK_NUMEROS[i] || i) + "</option>"; }).join("");
  $("#rk-nome").value = "Remarketing " + campDiaHora(Date.now()).split(" ")[0];
  $("#rk-min").value = pr.min; $("#rk-max").value = pr.max;
  $("#rk-dias").innerHTML = CAMP_DIAS.map(function(d, i){
    return '<button class="chip' + (pr.dias.indexOf(i) >= 0 ? " is-on" : "") + '" type="button" data-dia="' + i + '" aria-pressed="' + (pr.dias.indexOf(i) >= 0) + '">' + esc(d) + "</button>";
  }).join("");
  var horas = function(de, ate, sel){ var h = ""; for(var x = de; x <= ate; x++) h += '<option value="' + x + '"' + (x === sel ? " selected" : "") + ">" + x + "h</option>"; return h; };
  $("#rk-hi").innerHTML = horas(0, 23, pr.hi);
  $("#rk-hf").innerHTML = horas(1, 24, pr.hf);
  $("#rk-agora").checked = true;
  $("#rk-ag").classList.add("hidden");
  var amanha = Date.parse(diaBR(Date.now() + 864e5) + "T" + (pr.hi < 10 ? "0" : "") + pr.hi + ":00:00-03:00");
  $("#rk-data").value = diaBR(amanha);
  $("#rk-hora").value = horaBR(amanha);
  $("#rk-prog").classList.add("hidden");
  $("#rk-enviar").classList.remove("hidden");
  $("#rk-enviar").disabled = false;
  $("#rk-enviar").textContent = n === 1 ? "Disparar" : "Disparar para " + n + " pessoas";
  $("#rk-cancelar").textContent = "Cancelar";
  rkMsg("");
  $("#rk-comp").classList.remove("hidden");
  document.body.classList.add("modal-aberto");
  rmkSelAtualiza();
  rkAtualiza();
  fnConv("fluxos").then(function(r){
    if(!rk) return;
    var s = $("#rk-fluxo");
    if(r.error){ s.innerHTML = '<option value="">Sem fluxos</option>'; $("#rk-fluxo-dica").textContent = r.error; return; }
    var grupos = convGruposDeFluxos({ flows: r.flows || [], folders: r.folders || [] });
    rk.fluxos = [];
    grupos.forEach(function(g){ g.fluxos.forEach(function(f){ rk.fluxos.push(f); }); });
    if(!rk.fluxos.length){ s.innerHTML = '<option value="">Nenhum fluxo ativo no Turbo</option>'; return; }
    var tem = rk.fluxos.some(function(f){ return f.id === pr.fluxo_id; });
    s.innerHTML = (tem ? "" : '<option value="" selected>Escolha o fluxo</option>') + grupos.map(function(g){
      var ops = g.fluxos.map(function(f){ return '<option value="' + esc(f.id) + '"' + (f.id === pr.fluxo_id ? " selected" : "") + ">" + esc(f.name) + "</option>"; }).join("");
      return grupos.length > 1 ? '<optgroup label="' + esc(g.pasta ? g.pasta.name : "Sem pasta") + '">' + ops + "</optgroup>" : ops;
    }).join("");
    s.disabled = false;
    rkNomeDoFluxo();
    rkAtualiza();
  });
}
function rkFluxo(){ var id = $("#rk-fluxo").value; return (rk && rk.fluxos || []).find(function(f){ return f.id === id; }) || null; }
function rkNomeDoFluxo(){
  var f = rkFluxo();
  if(rk && rk.nomeAuto && f) $("#rk-nome").value = f.name + " · " + campDiaHora(Date.now()).split(" ")[0];
}
function rkLer(){
  var dias = $$("#rk-dias .chip.is-on").map(function(b){ return Number(b.getAttribute("data-dia")); });
  var min = parseFloat(String($("#rk-min").value).replace(",", ".")), max = parseFloat(String($("#rk-max").value).replace(",", "."));
  var f = rkFluxo();
  return {
    nome: $("#rk-nome").value, fluxo_id: $("#rk-fluxo").value, fluxo_nome: f ? f.name : null, instancia: $("#rk-inst").value,
    intervalo_min: isFinite(min) ? Math.round(min * 60) : null, intervalo_max: isFinite(max) ? Math.round(max * 60) : null,
    dias: dias, hora_inicio: Number($("#rk-hi").value), hora_fim: Number($("#rk-hf").value),
    inicio_em: $("#rk-depois").checked ? campInicioBR($("#rk-data").value, $("#rk-hora").value) : null,
    _min: min, _max: max
  };
}
function rkAtualiza(){
  if(!rk) return;
  var c = rkLer(), n = rk.ids.length;
  $("#rk-ag").classList.toggle("hidden", !$("#rk-depois").checked);
  // outra campanha andando pelo mesmo número: as duas saem ao mesmo tempo
  var outra = (rmk.camps || []).filter(function(x){ return x.instancia === c.instancia && (x.status === "rodando" || x.status === "preparando"); })[0];
  $("#rk-inst-dica").textContent = outra ? 'A campanha "' + outra.nome + '" também está andando por este número: as duas saem ao mesmo tempo, cada uma com a sua espera.' : "";
  $("#rk-inst-dica").classList.toggle("is-erro", !!outra);
  var avisos = [];
  var conf = campConferir(c, Date.now());
  if(conf.ok && n){
    var inicio = conf.dados.inicio_em ? Date.parse(conf.dados.inicio_em) : Date.now();
    var e = campEstimar(n, conf.dados.intervalo_min, conf.dados.intervalo_max, conf.dados.dias, conf.dados.hora_inicio, conf.dados.hora_fim, inicio);
    if(e) avisos.push(n === 1 ? "Sai " + campDiaHora(e.primeiro) + "." :
      (n > e.por_dia ? "Cerca de " + e.por_dia + " por dia. " : "") + "A primeira sai " + campDiaHora(e.primeiro) + " e a última por volta de " + campDiaHora(e.ultimo) + ".");
    if(conf.dados.intervalo_min < 60 && n > 20) avisos.push("Espera curta para tanta gente: de 2 a 5 minutos é o mais seguro com a Meta.");
  } else if(!conf.ok && c.fluxo_id){
    avisos.push(conf.erro);
  }
  if($("#rk-depois").checked && c.inicio_em && Date.parse(c.inicio_em) < Date.now() + 60e3) avisos.push("Esse horário já passou: escolha um daqui para a frente.");
  $("#rk-est").textContent = avisos.join(" ");
  $("#rk-enviar").disabled = rk.preparando || !conf.ok;
}
function rkFechar(){
  if(!rk) return;
  var volta = rk.volta;
  rk = null;
  $("#rk-comp").classList.add("hidden");
  document.body.classList.remove("modal-aberto");
  rmkSelAtualiza();
  if(volta && volta.focus) volta.focus();
}
function rkEnviar(){
  if(!rk || rk.preparando) return;
  var c = rkLer();
  var conf = campConferir(c, Date.now());
  if(!conf.ok){ rkMsg(esc(conf.erro)); return; }
  if($("#rk-depois").checked && !conf.dados.inicio_em){ rkMsg("Esse horário já passou: escolha um daqui para a frente."); return; }
  var n = rk.ids.length;
  if(!confirm('Disparar o fluxo "' + (c.fluxo_nome || "") + '" para ' + n + (n === 1 ? " pessoa" : " pessoas") + " pelo " + (RK_NUMEROS[c.instancia] || c.instancia) + "?")) return;
  gravarLocal("anp_rmk_fluxo", JSON.stringify({ fluxo_id: c.fluxo_id, instancia: c.instancia, min: c._min, max: c._max, dias: conf.dados.dias, hi: conf.dados.hora_inicio, hf: conf.dados.hora_fim }));
  rk.preparando = true;
  $("#rk-enviar").disabled = true;
  rkMsg("");
  $("#rk-prog").classList.remove("hidden");
  $("#rk-prog-t").textContent = "Criando a campanha no iGreen Turbo…";
  $("#rk-prog-b").style.width = "0";
  var pedido = Object.assign({}, conf.dados, { ids: rk.ids });
  var meu = rk;
  fnRmk("campanha_criar", pedido).then(function(r){
    if(r.error){
      if(rk === meu){ rk.preparando = false; $("#rk-prog").classList.add("hidden"); rkMsg(esc(r.error)); rkAtualiza(); }
      else alert(r.error);
      return;
    }
    rmk.sel = {};
    if(rk === meu) rk.camp = r.campanha.id;
    var fora = (r.sem_whatsapp || 0) + (r.renovaram || 0) + (r.ja_em_campanha || 0) + (r.nao_achados || 0);
    if(fora && rk === meu) $("#rk-sub").textContent = r.entram + " entram; " + fora + " ficaram de fora (sem WhatsApp, renovaram ou já estão em outra campanha).";
    return rmkCampsRecarregar().then(function(){
      var camp = rmk.campPorId[r.campanha.id] || r.campanha;
      return rkPreparar(camp);
    });
  });
}
$("#rk-enviar").addEventListener("click", rkEnviar);
$("#rk-cancelar").addEventListener("click", rkFechar);
$("#rk-fechar").addEventListener("click", rkFechar);
(function(){
  var noFundo = false;
  $("#rk-comp").addEventListener("mousedown", function(e){ noFundo = e.target === this; });
  $("#rk-comp").addEventListener("click", function(e){ if(noFundo && e.target === this) rkFechar(); noFundo = false; });
})();
document.addEventListener("keydown", function(e){ if(e.key === "Escape" && rk) rkFechar(); });
$("#rk-dias").addEventListener("click", function(e){
  var b = e.target.closest("[data-dia]");
  if(!b) return;
  b.classList.toggle("is-on");
  b.setAttribute("aria-pressed", b.classList.contains("is-on"));
  rkAtualiza();
});
$("#rk-fluxo").addEventListener("change", function(){ rkNomeDoFluxo(); rkAtualiza(); });
$("#rk-nome").addEventListener("input", function(){ if(rk) rk.nomeAuto = false; rkAtualiza(); });
["#rk-inst", "#rk-min", "#rk-max", "#rk-hi", "#rk-hf", "#rk-agora", "#rk-depois", "#rk-data", "#rk-hora"].forEach(function(s){
  $(s).addEventListener(/min|max/.test(s) ? "input" : "change", rkAtualiza);
});
$("#rmk-camps-atualizar").addEventListener("click", function(){
  var b = this;
  b.disabled = true;
  var fim = function(){ b.disabled = false; };
  if((rmk.camps || []).some(function(c){ return c.status === "rodando" || c.status === "pausada"; })){
    fnRmk("campanhas").then(function(r){ if(r.error) alert(r.error); return rmkCampsRecarregar(); }).then(fim, fim);
  } else rmkCampsRecarregar().then(fim, fim);
});
