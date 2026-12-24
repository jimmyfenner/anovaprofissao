/* ================= REMARKETING: COLETA NO ESCRITÓRIO (10/12/2026) =================
   Roda DENTRO do Escritório iGreen (escritorio.igreenenergy.com.br), com o Jimmy logado,
   pelo favorito "Atualizar remarketing" do /remarketing (ou colado pelo Claude no
   navegador do app). Usa a sessão que já está aberta; não digita senha nem mexe no login.

   Sessão do Escritório (mudou em dezembro/2026): todo pedido leva a sessão de identidade
   (vo_identity_token) no cabeçalho X-Identity-Session, e o token (vo_session_token) vale 15 minutos.
   A leitura completa pode passar disso: com o token vencido ou recusado, pede outro do mesmo jeito
   que a página (POST /auth/identity-session) e usa só na memória, sem gravar na sessão da página.

   O que lê, na API do próprio Escritório (api-vo.igreenenergy.com.br/v1):
   1. network-map/data?month=AAAA-MM  — a rede inteira (nome, nível, patrocinador,
      situação, cidade, UF, graduação...). Daqui sai a linha de patrocínio de cada um.
   2. network-map/<id>/detalhe        — só de quem NÃO está ativo: data do cadastro,
      data de ativação e validade da licença (perfil.validadeLicenca).
   3. network-map/<id>/contato        — o número do balão "Abrir no WhatsApp" ({wa}). Conferido em
      10/12/2026: o wa é sempre 55 + o celular do mapa. Por isso só é pedido quando o celular do
      mapa não é um celular brasileiro de 10 ou 11 dígitos.
   A API tem limite de pedidos (NestJS Throttler: depois de ~300 seguidos responde 429 por alguns
   segundos). Os pedidos saem em fila, no máximo RITMO por segundo; no 429 a fila para 15 s e o
   ritmo cai. "cache" guarda o que já foi lido: rodar de novo continua de onde parou.

   Devolve {fonte, mes, gerado_em, rede_total, pessoas:[...]}. "conhecidos" (id -> {situacao,
   validade, cadastro, ativo, wa}) vem do /remarketing: quem já foi lido e continua na mesma
   situação não é pedido de novo (só os novos inativos custam pedidos ao Escritório). No
   navegador do app do Claude o favorito usa o que guardou da última leitura no localStorage do
   próprio Escritório (__rmk_conhecidos_v1: id, situação e datas, sem nome nem telefone).
   tools/remarketing-favorito.mjs imprime o código do favorito para rodar sem a barra de favoritos.
   Sem dependências; o build cola este arquivo no favorito e no /remarketing. */
async function rmColetar(op) {
  op = op || {};
  var conhecidos = op.conhecidos || {};
  var avisar = typeof op.progresso === "function" ? op.progresso : function () {};
  var API = "https://api-vo.igreenenergy.com.br/v1";
  var JIMMY = 1971;
  var cache = op.cache || {};
  cache.det = cache.det || {};
  cache.zap = cache.zap || {};
  var ritmo = op.ritmo || 4;                        // pedidos por segundo
  var guardado = function (k) { return localStorage.getItem(k) || sessionStorage.getItem(k); };
  var identidade = guardado("vo_identity_token");
  if (!identidade && !guardado("vo_session_token")) throw new Error("Entre no Escritório primeiro (não achei a sessão aberta).");
  var VENCEU = "A sessão do Escritório venceu. Entre de novo e repita (o que já foi lido fica guardado).";
  var recusados = {}, renovado = null, renovando = null;

  function cabecalhos(token) {
    var h = { Accept: "application/json" };
    if (token) h.Authorization = "Bearer " + token;
    if (identidade) h["X-Identity-Session"] = identidade;
    return h;
  }
  function venceEm(token) {
    try { return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000 || 0; } catch (e) { return 0; }
  }
  function tokenEmDia() {
    var daPagina = guardado("vo_session_token");
    if (!identidade) return daPagina;               // jeito antigo, sem sessão de identidade
    return [renovado, daPagina].filter(function (x) { return x && !recusados[x] && venceEm(x) - Date.now() > 30000; })[0] || null;
  }
  // um pedido de token por vez, mesmo com três leituras em paralelo; null = tente de novo daqui a pouco
  function renovar() {
    if (!renovando) {
      renovando = (async function () {
        var r = await fetch(API + "/auth/identity-session", { method: "POST", headers: cabecalhos(guardado("vo_session_token")) });
        if (r.status === 401 || r.status === 403) throw new Error(VENCEU);
        var j = r.ok ? await r.json().catch(function () { return null; }) : null;
        renovado = (j && j.data && j.data.token) || null;
        return renovado;
      })();
      var solta = function () { renovando = null; };
      renovando.then(solta, solta);
    }
    return renovando;
  }

  var espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var proximo = 0;                                  // hora em que o próximo pedido pode sair
  async function vez() {
    var agora = Date.now(), minha = Math.max(agora, proximo);
    proximo = minha + 1000 / ritmo;
    if (minha > agora) await espera(minha - agora);
  }
  async function pedir(caminho) {
    var trocou = false;                             // token recusado: troca uma vez por pedido
    for (var tentativa = 0; tentativa < 8; tentativa++) {
      await vez();
      var r, token;
      try {
        token = tokenEmDia() || await renovar();
        r = token ? await fetch(API + caminho, { headers: cabecalhos(token) }) : null;
      } catch (e) {
        if (e && e.message === VENCEU) throw e;
        r = null;
      }
      if (!r) { await espera(2000 * (tentativa + 1)); continue; }
      if (r.status === 401 && identidade && !trocou) { trocou = true; recusados[token] = true; continue; }
      if (r.status === 401 || r.status === 403) throw new Error(VENCEU);
      if (r.status === 404) return null;
      if (r.status === 429) {                       // limite da API: para a fila toda e diminui o ritmo
        ritmo = Math.max(1, ritmo * 0.75);
        proximo = Math.max(proximo, Date.now() + 15000);
        avisar({ etapa: op.etapaAtual, pausa: true, ritmo: ritmo });
        continue;
      }
      if (r.status >= 500) { await espera(3000 * (tentativa + 1)); continue; }
      if (!r.ok) throw new Error("O Escritório respondeu " + r.status + " em " + caminho.split("?")[0]);
      return r.json().catch(function () { return null; });
    }
    throw new Error("O Escritório não respondeu (" + caminho.split("?")[0] + "). O que já foi lido fica guardado: tente de novo daqui a pouco.");
  }
  async function emLotes(lista, fazer) {
    var i = 0, feitos = 0;
    async function trabalhador() {
      while (i < lista.length) {
        var item = lista[i++];
        await fazer(item);
        feitos++;
        if (feitos % 10 === 0 || feitos === lista.length) avisar({ etapa: op.etapaAtual, feitos: feitos, total: lista.length, ritmo: ritmo });
      }
    }
    var ts = [];
    for (var k = 0; k < 3; k++) ts.push(trabalhador());   // a fila de vez() é quem segura o ritmo
    await Promise.all(ts);
  }
  var dia = function (v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) && !/^1970-01-01/.test(v) ? v.slice(0, 10) : null; };
  var numero = function (v) { var d = String(v == null ? "" : v).replace(/\D/g, ""); return d || null; };

  var mes = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
  op.etapaAtual = "rede";
  avisar({ etapa: "rede", feitos: 0, total: 1 });
  var mapa = await pedir("/network-map/data?month=" + mes);
  var rede = (mapa && Array.isArray(mapa.data)) ? mapa.data : [];
  if (rede.length < 100) throw new Error("O mapa da rede veio com " + rede.length + " pessoas; não parece a rede inteira.");
  var porId = {};
  rede.forEach(function (p) { porId[p.idconsultor] = p; });

  // linha de patrocínio: do Jimmy até o patrocinador direto (sem o Jimmy e sem a própria pessoa)
  function linha(p) {
    var l = [], atual = porId[p.patrocinador], guarda = 0;
    while (atual && atual.idconsultor !== JIMMY && guarda++ < 40) {
      l.unshift({ id: atual.idconsultor, nome: atual.nome, nivel: atual.nivel, situacao: atual.situacao });
      atual = porId[atual.patrocinador];
    }
    return l;
  }

  var alvo = rede.filter(function (p) { return p.situacao !== "ativo" && p.idconsultor !== JIMMY; });
  var det = cache.det, zap = cache.zap;
  var celularBR = function (p) { var c = numero(p.celular); return c && /^[1-9][0-9](9[0-9]{8}|[2-9][0-9]{7})$/.test(c) ? c : null; };
  var pedirDetalhe = alvo.filter(function (p) {
    var c = conhecidos[p.idconsultor];
    return !det[p.idconsultor] && !(c && c.situacao === p.situacao && c.lido);
  });
  op.etapaAtual = "licencas";
  await emLotes(pedirDetalhe, async function (p) {
    var d = await pedir("/network-map/" + p.idconsultor + "/detalhe");
    var perfil = (d && d.data && d.data.perfil) || {};
    det[p.idconsultor] = { cadastro: dia(perfil.cadastro), ativo: dia(perfil.dataAtivo), validade: dia(perfil.validadeLicenca) };
  });

  // o balão do Escritório monta o wa como 55 + celular; só pergunta quando o celular foge disso
  alvo.forEach(function (p) { var c = celularBR(p); if (c && zap[p.idconsultor] === undefined) zap[p.idconsultor] = "55" + c; });
  var pedirContato = alvo.filter(function (p) { var c = conhecidos[p.idconsultor]; return zap[p.idconsultor] === undefined && !(c && c.wa); });
  op.etapaAtual = "whatsapp";
  await emLotes(pedirContato, async function (p) {
    var d = await pedir("/network-map/" + p.idconsultor + "/contato");
    var dd = d && (d.data || d);
    zap[p.idconsultor] = numero(dd && dd.wa);
  });

  var pessoas = alvo.map(function (p) {
    var c = conhecidos[p.idconsultor] || {};
    var d = det[p.idconsultor] || { cadastro: c.cadastro || null, ativo: c.ativo || null, validade: c.validade || null };
    return {
      id: p.idconsultor, nome: p.nome, situacao: p.situacao, nivel: p.nivel, patrocinador: p.patrocinador,
      linha: linha(p), celular: numero(p.celular), wa: zap[p.idconsultor] !== undefined ? zap[p.idconsultor] : (c.wa || null),
      cidade: p.cidade || null, uf: p.uf || null, graduacao: p.graduacao || null,
      gp: Number(p.gp) || 0, clientes_ativos: Number(p.clientesAtivos) || 0,
      cadastro: d.cadastro, ativo: d.ativo, validade: d.validade,
      lido: true
    };
  });
  return {
    fonte: "escritorio-igreen", mes: mes, gerado_em: new Date().toISOString(), rede_total: rede.length,
    pedidos: { detalhe: pedirDetalhe.length, contato: pedirContato.length },
    // quem está ativo agora (só o id): quem estava na lista e aparece aqui renovou a licença
    ativos: rede.filter(function (p) { return p.situacao === "ativo"; }).map(function (p) { return p.idconsultor; }),
    pessoas: pessoas
  };
}
