/* ============================================================
   Build do anovaprofissao.com.br
   Lê os fontes (home.html / admin.html), envolve com o <head>
   completo e escreve tudo em dist/, que é o que a Vercel serve.

   Rodar:  node build.js
   ============================================================ */
const fs = require('fs');
const path = require('path');

const SITE = {
  url: 'https://anovaprofissao.com.br',
  nome: 'A Nova Profissão',
  title: 'A Nova Profissão | Licenciamento iGreen Energy',
  desc: 'Conheça uma nova forma de atuar comercialmente com energia, telecom, seguros e outras soluções recorrentes, através do modelo de licenciamento da iGreen Energy.',
  autor: 'Jimmy Fenner',
  locale: 'pt_BR',
  theme: '#0A0D0C',
};

/* Data de revisão dos textos jurídicos. É fixa de propósito: ela diz quando o
   texto mudou, não quando o site foi publicado. Atualize ao alterar legal/*. */
const ATUALIZADO = '29 de dezembro de 2026';
/* Idem para as páginas do Publicador (publicador/*). */
const ATUALIZADO_PUBLICADOR = '25 de outubro de 2026';

const out = (...p) => path.join(__dirname, 'dist', ...p);
const mkdir = d => fs.mkdirSync(d, { recursive: true });

/* ---- favicon: raio em verde elétrico ---- */
const FAVICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
  '<rect width="32" height="32" rx="7" fill="#0A0D0C"/>' +
  '<path d="M18.5 4L9 18h5.5L13 28l10-14.5h-5.5z" fill="#34DB8B"/></svg>';

/* ---- extrai o FAQ da própria página para gerar o schema ----
   assim os dados estruturados nunca ficam fora de sincronia com o texto */
function faqSchema(html) {
  const itens = [];
  const re = /<details><summary>([\s\S]*?)<\/summary><div>([\s\S]*?)<\/div><\/details>/g;
  let m;
  while ((m = re.exec(html))) {
    itens.push({
      '@type': 'Question',
      name: limpa(m[1]),
      acceptedAnswer: { '@type': 'Answer', text: limpa(m[2]) },
    });
  }
  return itens.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: itens } : null;
}
// <br> vira espaço antes de tirar as tags, senão "seguros.<br><br>A Licença" gruda
const limpa = s => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ').trim();

function schemas(html, comSite = true, extras = []) {
  const pessoa = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Jimmy Fenner',
    jobTitle: 'Licenciado iGreen Energy',
    url: SITE.url,
    sameAs: [
      'https://youtube.com/@jimmyfenner',
      'https://instagram.com/minerandoosol',
    ],
    address: { '@type': 'PostalAddress', addressLocality: 'Balneário Camboriú', addressRegion: 'SC', addressCountry: 'BR' },
  };
  const site = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.nome,
    url: SITE.url,
    inLanguage: 'pt-BR',
    publisher: { '@type': 'Person', name: 'Jimmy Fenner' },
  };
  return [comSite && site, ...extras, pessoa, faqSchema(html)].filter(Boolean)
    .map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n');
}

/* O fonte é escrito no formato do Artifact (só o corpo), mas traz <title> e
   os <link> de fonte no topo. Aqui a gente separa: o que é de <head> sobe
   para o <head> — fontes descobertas mais cedo melhoram o LCP — e o <title>
   duplicado sai do corpo. */
function separaCabeca(src) {
  const links = [];
  let body = src
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    // fontes do Google saem: o site serve as próprias (ver FONTES abaixo)
    .replace(/<link\b[^>]*>\s*/gi, m => { if (!/fonts\.(googleapis|gstatic)\.com/.test(m)) links.push(m.trim()); return ''; });
  return { body: body.trimStart(), links: links.join('\n') };
}

/* Fontes hospedadas no próprio site (out/2026). O <link> do Google Fonts
   travava a primeira pintura em ~2 s no celular (Lighthouse: "render-blocking")
   e mandava o IP do visitante ao Google. Agora: dois preloads das fontes do
   texto e do título, e o @font-face direto no <head>. Só o subconjunto latino,
   que cobre o português; todas variáveis (um arquivo para todos os pesos),
   menos a IBM Plex Mono. Para trocar de fonte, baixar os .woff2 para fonts/.
   Desde nov/2026 a home e a página de integradores usam Raleway + Outfit (o
   kit do igreencel e do querocarregador): só elas têm preload. Archivo,
   Instrument Sans e Plex Mono continuam para painel, transição e jurídicas. */
const UR_LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
/* Lousa Infinita (ipad.anovaprofissao.com.br): quando uma página do site é aberta dentro da lousa do Jimmy, este
   trecho baixa a ponte e, a partir daí, a Apple Pencil desenha por cima e o dedo continua usando o site.
   Fora da lousa não baixa nada: a condição é a página estar dentro de outra. A ponte só fala com a lousa. */
const LOUSA = `<script>(function(){if(window.parent===window)return;var s=document.createElement('script');s.src='https://ipad.anovaprofissao.com.br/ponte.js';s.async=true;document.head.appendChild(s);})();</script>`;
const FONTES = `<link rel="preload" href="/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/raleway.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:'Outfit';font-style:normal;font-weight:300 700;font-display:swap;src:url(/fonts/outfit.woff2) format('woff2');unicode-range:${UR_LATIN}}
@font-face{font-family:'Raleway';font-style:normal;font-weight:600 800;font-display:swap;src:url(/fonts/raleway.woff2) format('woff2');unicode-range:${UR_LATIN}}
@font-face{font-family:'Archivo';font-style:normal;font-weight:500 800;font-display:swap;src:url(/fonts/archivo.woff2) format('woff2');unicode-range:${UR_LATIN}}
@font-face{font-family:'Instrument Sans';font-style:normal;font-weight:400 600;font-display:swap;src:url(/fonts/instrument-sans.woff2) format('woff2');unicode-range:${UR_LATIN}}
@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/ibm-plex-mono-400.woff2) format('woff2');unicode-range:${UR_LATIN}}
@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:500;font-display:swap;src:url(/fonts/ibm-plex-mono-500.woff2) format('woff2');unicode-range:${UR_LATIN}}
</style>`;
/* A home e os espelhos dos licenciados (visual "faróis", 19/12/2026) usam Hepta Slab e
   Archivo Largo, declaradas e pré-carregadas no próprio home.html. Raleway não entra mais
   nelas: sem este corte, o navegador baixaria a fonte à toa. */
const FONTES_HOME = FONTES.replace(/<link rel="preload" href="\/fonts\/raleway\.woff2"[^>]*>\n/, '');

/* Imagem de compartilhamento (WhatsApp, Facebook, LinkedIn): uma por página,
   1200x630, em media/og/. Fundo gerado no Higgsfield (sem texto) e título
   composto por cima com as fontes e cores do site. Endereço absoluto no
   domínio canônico da própria página. */
function documento({ body, title, desc, canonical, noindex, links = '', siteNome = SITE.nome, comSite = true, extras = [],
                     autor = SITE.autor, og = SITE.url + '/media/og/home.jpg', ogAlt = 'A Nova Profissão. Todo mundo já faz, mas você ainda não ganha nada com isso.',
                     fontes = FONTES }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="${SITE.theme}">
<meta name="author" content="${autor}">
${noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<link rel="canonical" href="${canonical}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(FAVICON)}">
${fontes}
${links}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${siteNome}">
<meta property="og:locale" content="${SITE.locale}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${ogAlt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${og}">
${noindex ? '' : schemas(body, comSite, extras)}
<style>
  html{color-scheme:dark}
  body{margin:0}
  img{max-width:100%}
  [hidden]{display:none!important}
</style>
${LOUSA}
</head>
<body>
${body}
</body>
</html>`;
}


/* ---------------- páginas jurídicas ----------------
   Fontes em legal/*.html trazem só o miolo do texto. Aqui cada uma ganha o
   mesmo sistema visual da home, num shell enxuto e autossuficiente. */
const LEGAIS = [
  { slug:'privacidade', arq:'privacidade.html',
    title:'Política de Privacidade | ' + SITE.nome,
    desc:'Quais dados o site coleta, para que servem, com quem são compartilhados e como pedir a exclusão.' },
  { slug:'termos', arq:'termos.html',
    title:'Termos de Uso | ' + SITE.nome,
    desc:'As condições de uso do site: o que ele é, o que não é, e as regras que valem para quem navega.' },
  { slug:'aviso-legal', arq:'aviso-legal.html',
    title:'Aviso Legal | ' + SITE.nome,
    desc:'Site independente, ausência de garantia de renda, exemplos ilustrativos e demais ressalvas.' },
];

const CSS_LEGAL = `
:root{--ink:#0A0D0C;--surface:#111614;--line:#232E29;--line-soft:#1A211E;--text:#EAF2ED;--muted:#8FA39A;--muted-dim:#61736B;--credit:#34DB8B;
--display:"Archivo","Helvetica Neue",Arial,sans-serif;--body:"Instrument Sans","Helvetica Neue",Arial,sans-serif;--mono:"IBM Plex Mono",ui-monospace,Menlo,monospace}
*{box-sizing:border-box}
body{margin:0;background:var(--ink);color:var(--text);font-family:var(--body);font-size:1rem;line-height:1.62;-webkit-font-smoothing:antialiased}
.wrap{max-width:720px;margin-inline:auto;padding-inline:clamp(20px,5vw,40px)}
.topo{border-bottom:1px solid var(--line-soft);position:sticky;top:0;background:rgba(10,13,12,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.topo .wrap{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;padding-block:.95rem}
.marca{font-family:var(--display);font-weight:800;font-size:1.02rem;letter-spacing:-.02em;color:var(--text);text-decoration:none}
.marca b{color:var(--credit);font-weight:800}
.voltar{font-size:.9rem;color:var(--muted);text-decoration:none}
.voltar:hover{color:var(--credit)}
main{padding-block:clamp(48px,8vw,84px)}
h1{font-family:var(--display);font-weight:700;font-size:clamp(1.9rem,5vw,2.8rem);letter-spacing:-.03em;line-height:1.05;margin:0 0 1.3rem;text-wrap:balance}
h2{font-family:var(--display);font-weight:600;font-size:clamp(1.12rem,2.6vw,1.32rem);letter-spacing:-.02em;line-height:1.2;margin:2.9rem 0 .9rem;text-wrap:balance}
p{margin:0 0 1.05rem;color:var(--muted)}
.lead{color:var(--text);font-size:clamp(1.02rem,2vw,1.14rem);border-left:2px solid var(--credit);padding-left:1.1rem;margin-bottom:2.4rem}
strong{color:var(--text);font-weight:600}
ul{margin:0 0 1.05rem;padding-left:1.15rem;color:var(--muted)}
li{margin-bottom:.5rem}
a{color:var(--credit);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
a:hover{color:#4BEA9C}
.selo{margin-top:3.4rem;padding-top:1.5rem;border-top:1px solid var(--line-soft);font-family:var(--mono);font-size:.76rem;letter-spacing:.06em;color:var(--muted-dim);text-transform:uppercase}
.rodape{border-top:1px solid var(--line-soft);padding-block:2.2rem;margin-top:3rem}
.rodape .wrap{display:flex;flex-wrap:wrap;gap:1.4rem;font-size:.88rem}
.rodape a{color:var(--muted);text-decoration:none}
.rodape a:hover{color:var(--credit)}
.aviso{color:var(--muted-dim);font-size:.82rem;line-height:1.55;margin-top:1.4rem}
`;

function paginaLegal(p, lic = null) {
  let miolo = fs.readFileSync(path.join(__dirname, 'legal', p.arq), 'utf8');
  if (lic) miolo = legalDoLicenciado(miolo, lic);
  const base = lic ? '/' + lic.slug : '';
  const outros = LEGAIS.filter(x => x.slug !== p.slug);
  const contato = lic
    ? `<a href="https://wa.me/${lic.whatsapp}" target="_blank" rel="noopener">WhatsApp ${lic.whatsapp_exibir}</a>`
    : '<a href="mailto:contato@jimmyfenner.com.br">contato@jimmyfenner.com.br</a>';
  const dono = lic ? lic.nome_completo : 'Jimmy Fenner';
  return `<style>${CSS_LEGAL}</style>
<header class="topo"><div class="wrap">
  <a class="marca" href="${base || '/'}">A Nova <b>Profissão</b></a>
  <a class="voltar" href="${base || '/'}">← Voltar ao site</a>
</div></header>
<main><div class="wrap">
${miolo}
<p class="selo">Última atualização: ${ATUALIZADO}</p>
</div></main>
<footer class="rodape"><div class="wrap">
  <a href="${base || '/'}">Início</a>
  ${outros.map(o => `<a href="${base}/${o.slug}">${o.title.split(' | ')[0]}</a>`).join('\n  ')}
  ${contato}
</div>
<div class="wrap"><p class="aviso">Site mantido por ${dono}, ${lic && lic.feminino ? 'licenciada' : 'licenciado'} independente da iGreen Energy. Não é o site oficial da iGreen Energy e não representa a empresa.</p></div>
</footer>`;
}

/* ---------------- build ---------------- */
mkdir(out());
mkdir(out('admin'));

/* A home NÃO fica em dist/index.html, de propósito. Na Vercel o arquivo
   ganha dos rewrites: com index.html na raiz, o rewrite por host do
   vercel.json nunca roda e querovendercarregador.com.br mostrava a home.
   Sem arquivo em "/", o vercel.json decide: integradores no domínio deles,
   /home (servida como "/") em todos os outros. /home direto redireciona. */
/* ---- dados do cadastro da iGreen (06/12/2026) ----
   Todo ponto de captação (avaliação, cadastro direto, agendamento, formulário de
   integradores, espelhos incluídos) pede nome completo, CPF, e-mail, WhatsApp, CEP e
   endereço. As regras moram em supabase/functions/_shared/cadastro.mjs (a função
   "agenda" importa o mesmo arquivo) e a parte do navegador (máscaras e busca do CEP) em
   parciais/cadastro-campos.js. O build cola os dois, sem "export", como
   var DadosCadastro, no lugar do marcador @@CADASTRO@@ de cada página. */
const CADASTRO_REGRAS = fs.readFileSync(path.join(__dirname, 'supabase', 'functions', '_shared', 'cadastro.mjs'), 'utf8');
const CADASTRO_NOMES = [...CADASTRO_REGRAS.matchAll(/^export\s+(?:var|function)\s+(\w+)/gm)].map(m => m[1]).concat(['ligar', 'ler']);
const CADASTRO_JS = 'var DadosCadastro = (function(){\n' + CADASTRO_REGRAS.replace(/^export\s+/gm, '') + '\n' +
  fs.readFileSync(path.join(__dirname, 'parciais', 'cadastro-campos.js'), 'utf8') +
  '\nreturn { ' + CADASTRO_NOMES.map(n => n + ': ' + n).join(', ') + ' };\n})();';
if (/\bexport\s/.test(CADASTRO_JS) || CADASTRO_JS.includes('@@')) {
  console.error('ERRO: cadastro.mjs ou cadastro-campos.js tem "export" fora do começo da linha ou "@@" (a forma dos marcadores do build).');
  process.exit(1);
}
/* ---- botão "SOU LICENCIADO" (13/12/2026) ----
   A página de integradores e a agenda de integradores mostram o botão; quem informa um ID
   iGreen fora da equipe do Jimmy vê o aviso grande e não envia. O código mora em
   parciais/sou-licenciado.js e entra no lugar do marcador @@LICENCIADO@@ de cada página. */
const LICENCIADO_JS = fs.readFileSync(path.join(__dirname, 'parciais', 'sou-licenciado.js'), 'utf8');
if (LICENCIADO_JS.includes('@@') || /<\/script|<!--/i.test(LICENCIADO_JS)) {
  console.error('ERRO: parciais/sou-licenciado.js tem "@@" (a forma dos marcadores do build), "</script" ou "<!--".');
  process.exit(1);
}
function colarLicenciado(body, arquivo) {
  if (body.split('/*@@LICENCIADO@@*/').length !== 2) {
    console.error(`ERRO: ${arquivo} precisa ter o marcador /*@@LICENCIADO@@*/ uma vez só (é onde entra o botão "SOU LICENCIADO").`);
    process.exit(1);
  }
  return body.replace('/*@@LICENCIADO@@*/', () => LICENCIADO_JS);
}
function colarCadastro(body, arquivo) {
  if (body.split('/*@@CADASTRO@@*/').length !== 2) {
    console.error(`ERRO: ${arquivo} precisa ter o marcador /*@@CADASTRO@@*/ uma vez só, dentro do <script> principal (é onde entram as regras do cadastro da iGreen).`);
    process.exit(1);
  }
  return body.replace('/*@@CADASTRO@@*/', () => CADASTRO_JS);
}

const home = separaCabeca(fs.readFileSync(path.join(__dirname, 'home.html'), 'utf8'));
home.body = colarCadastro(home.body, 'home.html');

const escHtml = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------- Vídeos do canal na home (28/12/2026) ----------------
   dados/videos.json: vídeos do YouTube escolhidos para quem pensa em ser licenciado, o mais
   novo em cima. A página mostra os 5 primeiros já no ar. "desde" (ISO com fuso) segura o vídeo
   programado no YouTube: ele vai no HTML escondido e o script da página o solta na hora. Quem
   sai da vista continua no arquivo, porque o /admin usa os títulos daqui. Capas em
   media/canal/<chave>.webp (960 px) e <chave>-m.webp (352 px). Vídeo novo:
   studio/tools/video_no_site.py. */
const CANAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'videos.json'), 'utf8'));
const CANAL_MAX = 5;
const CANAL_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function listaDoCanal(videos, agora = Date.now()) {
  const chaves = new Set();
  let noAr = 0;
  const itens = [];
  for (const v of videos) {
    const erro = !/^[a-z0-9_]{2,28}$/.test(v.chave || '') || chaves.has(v.chave) ? 'chave inválida ou repetida'
      : !/^[\w-]{11}$/.test(v.youtubeId || '') ? 'youtubeId inválido'
      : !v.titulo || !v.resumo || !/^(\d+:)?\d{1,2}:\d{2}$/.test(v.duracao || '') || !/^\d{4}-\d{2}-\d{2}$/.test(v.publicado || '') ? 'falta título, resumo, duração ou data'
      : v.desde && isNaN(Date.parse(v.desde)) ? 'data "desde" inválida'
      : ['', '-m'].some(s => !fs.existsSync(path.join(__dirname, 'media', 'canal', `${v.chave}${s}.webp`))) ? 'falta a capa em media/canal/' : '';
    if (erro) { console.error(`ERRO em dados/videos.json (${v.chave || v.youtubeId}): ${erro}`); process.exit(1); }
    chaves.add(v.chave);
    if (noAr >= CANAL_MAX) continue;
    const futuro = !!v.desde && Date.parse(v.desde) > agora;
    const destaque = !futuro && !noAr;
    if (!futuro) noAr++;
    const mes = `${CANAL_MESES[+v.publicado.slice(5, 7) - 1]} de ${v.publicado.slice(0, 4)}`;
    itens.push(`<li class="canal__item${destaque ? ' canal__item--dest' : ''}" data-chave="${v.chave}" data-yt="${v.youtubeId}"${v.desde ? ` data-desde="${escHtml(v.desde)}"` : ''}${futuro ? ' hidden' : ''}>
        <button class="canal__btn" type="button" aria-label="Assistir: ${escHtml(v.titulo)}">
          <span class="canal__capa"><img src="/media/canal/${v.chave}-m.webp" srcset="/media/canal/${v.chave}-m.webp 352w, /media/canal/${v.chave}.webp 960w" sizes="${destaque || futuro ? '(min-width:960px) 640px, 92vw' : '176px'}" alt="" width="960" height="540" loading="lazy" decoding="async"><span class="canal__play"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.5v9l8-4.5-8-4.5z"/></svg></span></span>
          <span class="canal__txt"><span class="canal__t">${escHtml(v.titulo)}</span><span class="canal__r">${escHtml(v.resumo)}</span><span class="canal__m">${v.duracao} · ${mes}</span></span>
        </button>
      </li>`);
  }
  return itens.join('\n      ');
}
if (!home.body.includes('<!--canal:lista-->')) { console.error('ERRO: marcador <!--canal:lista--> não encontrado na home.html'); process.exit(1); }
home.body = home.body.replace('<!--canal:lista-->', () => '\n      ' + listaDoCanal(CANAL) + '\n    ');
/* ---------------- A nota da Vibra na S&P (29/12/2026) ----------------
   dados/notas-sp.json: as empresas brasileiras com BBB- ou mais na lista pública da S&P Global
   Ratings (escala global). Preenche os marcadores <!--sp:...--> da home (#piramide, vale também
   para os espelhos) e da página de integradores (#quem). A nota sai sempre como a S&P publica:
   a da Vibra é BBB-, com o sinal de menos. Lista nova da S&P: trocar o JSON inteiro, com a data. */
const NOTAS_SP = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'notas-sp.json'), 'utf8'));
const DEGRAUS_SP = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-', 'BBB+', 'BBB', 'BBB-'];
function colarNotaSP(html, arquivo) {
  const { empresas, data, avaliadas, brasil, perspectivaVibra } = NOTAS_SP;
  const vibra = empresas.find(e => e.nome === 'Vibra Energia');
  const erro = !vibra ? 'falta a Vibra Energia'
    : empresas.some(e => !e.nome || !DEGRAUS_SP.includes(e.nota)) ? 'empresa sem nome ou com nota abaixo de BBB-'
    : !/^\d{4}-\d{2}-\d{2}$/.test(data || '') || !(avaliadas > empresas.length) || !brasil || !perspectivaVibra ? 'falta data, total de avaliadas, nota do Brasil ou perspectiva' : '';
  if (erro) { console.error('ERRO em dados/notas-sp.json: ' + erro); process.exit(1); }
  const nota = n => `<span class="sp__n">${n}</span>`;
  const lista = DEGRAUS_SP.filter(d => empresas.some(e => e.nota === d)).map(d => `<div class="sp__linha"><dt>${d}</dt>${
    empresas.filter(e => e.nota === d).map(e => `<dd${e === vibra ? ' class="sp__vibra"' : ''}>${escHtml(e.nome)}</dd>`).join('')}</div>`).join('\n          ');
  const valores = {
    lista, nota: nota(vibra.nota), perspectiva: perspectivaVibra, brasil: nota(brasil),
    avaliadas: String(avaliadas), total: String(empresas.length), data: data.split('-').reverse().join('/'),
  };
  const usados = new Set();
  const pronto = html.replace(/<!--sp:(\w+)-->/g, (m, k) => { usados.add(k); return valores[k] ?? m; });
  const falta = Object.keys(valores).filter(k => !usados.has(k));
  if (falta.length || pronto.includes('<!--sp:')) { console.error(`ERRO: marcadores <!--sp:...--> de ${arquivo} não batem com o build (faltou: ${falta.join(', ') || 'nenhum'})`); process.exit(1); }
  return pronto;
}
home.body = colarNotaSP(home.body, 'home.html');
mkdir(out('home'));
fs.writeFileSync(out('home', 'index.html'), documento({
  body: home.body, links: home.links, fontes: FONTES_HOME,
  title: SITE.title, desc: SITE.desc, canonical: SITE.url + '/',
}));

const admin = separaCabeca(fs.readFileSync(path.join(__dirname, 'admin.html'), 'utf8'));
/* Código ES5 colado no script do painel, cada um no lugar do seu marcador e
   sem as palavras de exportação (os arquivos são ES5 de propósito para isso):
   - o renderizador das mensagens do disparo (nov/2026), o mesmo arquivo que a
     Edge Function "disparos" importa;
   - o selo "mensagem agendada" da lista de leads (nov/2026), só do painel. */
const COLAGENS = [
  { marca: '/*@@MENSAGEM@@*/', arquivo: 'supabase/functions/_shared/mensagem.mjs', o_que: 'o renderizador das mensagens do disparo' },
  { marca: '/*@@SELO@@*/', arquivo: 'painel/selo.mjs', o_que: 'o selo de mensagem agendada da lista de leads' },
  // Conversa pelo iGreen Turbo (17/11/2026): as contas (as mesmas da função "conversa") e a janela
  { marca: '/*@@CONVERSA@@*/', arquivo: 'supabase/functions/_shared/conversa.mjs', o_que: 'as contas da conversa pelo iGreen Turbo' },
  // Gravadores de áudio e vídeo redondo (14/12/2026): os mesmos na Conversa e no painel de grupos
  { marca: '/*@@GRAVADORES@@*/', arquivo: 'painel/gravadores.js', o_que: 'os gravadores de áudio e de vídeo redondo' },
  { marca: '/*@@CONVERSA_UI@@*/', arquivo: 'painel/conversa-ui.js', o_que: 'a janela da conversa pelo iGreen Turbo' },
  // O estilo e o HTML da mesma janela (23/12/2026): saíram do admin.html para o /reunioes usar os mesmos
  { marca: '/*@@CONVERSA_CSS@@*/', arquivo: 'painel/conversa.css', o_que: 'o estilo da janela da conversa' },
  { marca: '<!--@@CONVERSA_HTML@@-->', arquivo: 'painel/conversa.html', o_que: 'a janela da conversa' },
  // Remarketing de licenciados (10/12/2026): o leitor do Escritório (vai no favorito) e a tela
  { marca: '/*@@RMK_COLETOR@@*/', arquivo: 'painel/remarketing-coletor.js', o_que: 'o leitor da rede no Escritório iGreen' },
  // Fluxos em massa no remarketing (10/12/2026): as regras, as mesmas que a função "remarketing" importa
  { marca: '/*@@CAMPANHA@@*/', arquivo: 'supabase/functions/_shared/campanha.mjs', o_que: 'as regras dos fluxos em massa do remarketing' },
  { marca: '/*@@REMARKETING_UI@@*/', arquivo: 'painel/remarketing-ui.js', o_que: 'a tela do remarketing de licenciados' },
];
for (const c of COLAGENS) {
  const js = fs.readFileSync(path.join(__dirname, ...c.arquivo.split('/')), 'utf8').replace(/^export\s+/gm, '');
  if (admin.body.split(c.marca).length !== 2) {
    console.error(`ERRO: admin.html precisa ter o marcador ${c.marca} uma vez só (é onde entra ${c.o_que}).`);
    process.exit(1);
  }
  if (/\bexport\s/.test(js)) {
    console.error(`ERRO: ${c.arquivo} ainda tem "export" fora do começo da linha; o painel não roda módulo.`);
    process.exit(1);
  }
  if (js.includes('@@')) {
    console.error(`ERRO: ${c.arquivo} não pode ter "@@" (é a forma dos marcadores do build).`);
    process.exit(1);
  }
  admin.body = admin.body.replace(c.marca, () => js);
}
// títulos dos vídeos do canal, para a tabela "À parte" de Resultados
if (admin.body.split('/*@@CANAL@@*/[]').length !== 2) { console.error('ERRO: admin.html precisa ter /*@@CANAL@@*/[] uma vez só'); process.exit(1); }
admin.body = admin.body.replace('/*@@CANAL@@*/[]', () => JSON.stringify(CANAL.map(v => [v.chave, v.titulo])).replace(/</g, '\\u003c'));
fs.writeFileSync(out('admin', 'index.html'), documento({
  body: admin.body, links: admin.links,
  title: 'Painel de Leads | ' + SITE.nome,
  desc: 'Área restrita.', canonical: SITE.url + '/admin/', noindex: true,
}));
/* Remarketing de licenciados (10/12/2026): anovaprofissao.com.br/remarketing é o mesmo
   painel, com o mesmo login, aberto direto na tela do remarketing (window.ANP_VISTA).
   O favorito "Atualizar remarketing" abre este endereço a partir do Escritório. */
mkdir(out('remarketing'));
fs.writeFileSync(out('remarketing', 'index.html'), documento({
  body: '<script>window.ANP_VISTA="remarketing";</script>\n' + admin.body, links: admin.links,
  title: 'Remarketing de licenciados | ' + SITE.nome,
  desc: 'Área restrita.', canonical: SITE.url + '/remarketing', noindex: true,
}));

/* Página de integradores (eletropostos). Servida em /integradores e, pelo
   rewrite por host do vercel.json, na raiz de querovendercarregador.com.br —
   que é o endereço canônico, porque é o domínio que vai nos anúncios. */
const QVC = 'https://querovendercarregador.com.br';
/* Dados do vídeo da apresentação para o Google (VideoObject). Sai do próprio
   botão #vid da página, para nunca descrever um vídeo que já foi trocado; a
   data de envio é a do Vimeo e precisa ser atualizada junto com o vídeo. */
const VIDEO_INTEG_ENVIO = { '1238447338': '2026-10-22T12:13:55-03:00' };
function videoInteg(html) {
  const tag = (html.match(/<button[^>]*id="vid"[^>]*>/) || [])[0] || '';
  const pega = n => (tag.match(new RegExp('data-' + n + '="([^"]+)"')) || [])[1];
  const id = pega('vimeo'), seg = Number(pega('duracao')), capa = pega('capa');
  if (!id || !seg || !capa || !VIDEO_INTEG_ENVIO[id]) return null;
  return {
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: 'Vender carregador de carro elétrico: apresentação da Conexão Mob para quem trabalha com energia',
    description: 'Jimmy Fenner explica como integradores, instaladores e eletricistas participam dos eletropostos da iGreen Energy sem ter um carregador próprio e onde cada um entra na Conexão Mob.',
    thumbnailUrl: capa.replace(/&amp;/g, '&'),
    uploadDate: VIDEO_INTEG_ENVIO[id],
    duration: 'PT' + Math.floor(seg / 60) + 'M' + (seg % 60) + 'S',
    embedUrl: 'https://player.vimeo.com/video/' + id,
    inLanguage: 'pt-BR',
  };
}
const integ = separaCabeca(fs.readFileSync(path.join(__dirname, 'integradores.html'), 'utf8'));
integ.body = colarLicenciado(colarCadastro(integ.body, 'integradores.html'), 'integradores.html');
integ.body = colarNotaSP(integ.body, 'integradores.html');
mkdir(out('integradores'));
fs.writeFileSync(out('integradores', 'index.html'), documento({
  body: integ.body, links: integ.links,
  // Título e descrição abrem com a busca que o Jimmy quer ganhar no Google
  // ("vender carregador carro elétrico", pedido de 14/12/2026). O nome do site
  // aparece no resultado pelo WebSite abaixo, por isso não repete no título.
  title: 'Como vender carregador de carro elétrico | Conexão Mob iGreen',
  desc: 'Integrador ou eletricista: veja como vender carregador de carro elétrico com a iGreen. Eletroposto de 7 a 80 kW com instalação inclusa, sem estoque.',
  canonical: QVC + '/', siteNome: 'Quero Vender Carregador', comSite: false,
  extras: [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Quero Vender Carregador',
      alternateName: 'querovendercarregador.com.br', url: QVC + '/', inLanguage: 'pt-BR',
      publisher: { '@type': 'Person', name: 'Jimmy Fenner' } },
    videoInteg(integ.body),
  ].filter(Boolean),
  og: QVC + '/media/og/integradores.jpg',
  ogAlt: 'Quem instala usina vende uma vez. Quem conecta eletroposto participa de cada recarga.',
}));

/* Agendamento de reunião (nov/2026). agendar.html vira duas páginas: a da home
   (apresentação da iGreen Energy, exige ciência da licença de R$ 1.997 por ano) e
   a de integradores (Conexão Mob, exige o vídeo de apresentação). Os blocos
   <!--so:home--> e <!--so:integ--> só entram na página deles, e window.AGENDA diz
   qual é qual. Como o arquivo ganha dos rewrites na Vercel (ver a home), nenhuma
   das duas fica em dist/agendar: a da home vai para /home-agendar e o vercel.json
   faz /agendar virar uma ou outra conforme o domínio. O vídeo e a duração vêm da
   própria página de integradores, para a exigência nunca apontar para um vídeo
   que saiu de lá. */
const agendarSrc = colarLicenciado(colarCadastro(fs.readFileSync(path.join(__dirname, 'agendar.html'), 'utf8'), 'agendar.html'), 'agendar.html');
const vimeoInteg = (integ.body.match(/data-vimeo="(\d+)"/) || [])[1];
const duracaoInteg = Number((integ.body.match(/data-duracao="(\d+)"/) || [])[1]) || 0;
if (!vimeoInteg || !duracaoInteg) { console.error('ERRO: não achei data-vimeo/data-duracao em integradores.html (o agendamento de integradores depende deles).'); process.exit(1); }
function agendarVariante(fica, cfg) {
  const fora = fica === 'home' ? 'integ' : 'home';
  const h = agendarSrc
    .replace(new RegExp(`<!--so:${fora}-->[\\s\\S]*?<!--/so:${fora}-->`, 'g'), '')
    .replace(new RegExp(`<!--/?so:${fica}-->`, 'g'), '');
  if (/<!--\/?so:/.test(h)) { console.error('ERRO: marcador <!--so:...--> sem par em agendar.html'); process.exit(1); }
  const p = separaCabeca(h);
  return { body: `<script>window.AGENDA=${JSON.stringify(cfg)};</script>\n` + p.body, links: p.links };
}
const agHome = agendarVariante('home', { origem: 'home' });
mkdir(out('home-agendar'));
fs.writeFileSync(out('home-agendar', 'index.html'), documento({
  body: agHome.body, links: agHome.links,
  title: 'Agende uma apresentação | ' + SITE.nome,
  desc: 'Reunião de 30 minutos pelo Google Meet com Jimmy Fenner para conhecer a iGreen Energy e o modelo de licenciamento.',
  canonical: SITE.url + '/agendar', noindex: true,
}));
const agInteg = agendarVariante('integ', { origem: 'integradores', vimeo: vimeoInteg, duracao: duracaoInteg });
mkdir(out('integradores', 'agendar'));
fs.writeFileSync(out('integradores', 'agendar', 'index.html'), documento({
  body: agInteg.body, links: agInteg.links,
  title: 'Agende uma conversa | Quero Vender Carregador',
  desc: 'Reunião de 30 minutos pelo Google Meet com Jimmy Fenner sobre a Conexão Mob, para quem já trabalha com energia.',
  canonical: QVC + '/agendar', noindex: true, siteNome: 'Quero Vender Carregador', comSite: false,
  og: QVC + '/media/og/integradores.jpg',
  ogAlt: 'Quem instala usina vende uma vez. Quem conecta eletroposto participa de cada recarga.',
}));

/* Painel dos licenciados (nov/2026): anovaprofissao.com.br/painel. Login por código no
   WhatsApp e os leads da página de cada licenciado, tudo pela função "painel". */
const painel = separaCabeca(fs.readFileSync(path.join(__dirname, 'painel.html'), 'utf8'));
mkdir(out('painel'));
fs.writeFileSync(out('painel', 'index.html'), documento({
  body: painel.body, links: painel.links,
  title: 'Painel do licenciado | ' + SITE.nome,
  desc: 'Área dos licenciados com página no A Nova Profissão.', canonical: SITE.url + '/painel', noindex: true,
}));

/* Diário de reuniões (nov/2026): anovaprofissao.com.br/reunioes. Leads das chamadas do
   Meet, status, lembretes, comentários e mensagem ao lead, com o login do /admin e tudo
   pela função "reunioes" (db/21-reunioes.sql). Quem preenche é o assistente do Mac. */
const reunioes = separaCabeca(fs.readFileSync(path.join(__dirname, 'reunioes.html'), 'utf8'));
/* Conversa com o lead (23/12/2026): a mesma janela do /admin, com os mesmos arquivos. O que muda
   nesta página fica em CV_PAGINA, no reunioes.html. */
for (const marca of ['/*@@CONVERSA_CSS@@*/', '<!--@@CONVERSA_HTML@@-->', '/*@@MENSAGEM@@*/', '/*@@CONVERSA@@*/', '/*@@GRAVADORES@@*/', '/*@@CONVERSA_UI@@*/']) {
  const c = COLAGENS.find(c => c.marca === marca);
  if (reunioes.body.split(marca).length !== 2) {
    console.error(`ERRO: reunioes.html precisa ter o marcador ${marca} uma vez só (é onde entra ${c.o_que}).`);
    process.exit(1);
  }
  const txt = fs.readFileSync(path.join(__dirname, ...c.arquivo.split('/')), 'utf8').replace(/^export\s+/gm, '');
  reunioes.body = reunioes.body.replace(marca, () => txt);
}
mkdir(out('reunioes'));
fs.writeFileSync(out('reunioes', 'index.html'), documento({
  body: reunioes.body, links: reunioes.links,
  title: 'Diário de reuniões | ' + SITE.nome,
  desc: 'Diário de reuniões do Jimmy.', canonical: SITE.url + '/reunioes', noindex: true,
}));

/* Grupos do WhatsApp do Jimmy (nov/2026): grupos.anovaprofissao.com.br (rewrite por host
   no vercel.json) e anovaprofissao.com.br/grupos. Login por código no WhatsApp (função
   "painel", só o número dele) e tudo pela função "grupos" (db/23-grupos.sql). */
const gruposPg = separaCabeca(fs.readFileSync(path.join(__dirname, 'grupos.html'), 'utf8'));
/* Gravar áudio e vídeo redondo no compositor de envios (14/12/2026): as contas da onda
   (conversa.mjs) e os gravadores (painel/gravadores.js), os mesmos da Conversa do /admin. */
for (const c of COLAGENS.filter(c => c.marca === '/*@@CONVERSA@@*/' || c.marca === '/*@@GRAVADORES@@*/')) {
  if (gruposPg.body.split(c.marca).length !== 2) {
    console.error(`ERRO: grupos.html precisa ter o marcador ${c.marca} uma vez só, dentro do <script> (é onde entra ${c.o_que}).`);
    process.exit(1);
  }
  const js = fs.readFileSync(path.join(__dirname, ...c.arquivo.split('/')), 'utf8').replace(/^export\s+/gm, '');
  gruposPg.body = gruposPg.body.replace(c.marca, () => js);
}
mkdir(out('grupos'));
fs.writeFileSync(out('grupos', 'index.html'), documento({
  body: gruposPg.body, links: gruposPg.links,
  title: 'Grupos do WhatsApp | ' + SITE.nome,
  desc: 'Painel dos grupos de WhatsApp do Jimmy.', canonical: 'https://grupos.anovaprofissao.com.br', noindex: true,
}));

/* Página "Transição energética". Servida em /transicao-energetica e, pelo
   rewrite por host do vercel.json, na raiz de transicaoenergetica.com.br — o
   endereço canônico, porque o nome do domínio é o ativo.
   Os números do setor vêm de dados/transicao.json: cada marcador {{id.campo}}
   do HTML é trocado aqui, e {{fontes}} vira a lista de fontes do rodapé. Se
   sobrar marcador sem dado, o build PARA — é a trava contra uma atualização
   quinzenal que apague ou renomeie um campo e publique a página com buraco. */
const TE = 'https://transicaoenergetica.com.br';
const teDados = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'transicao.json'), 'utf8'));
const dataBR = iso => iso.split('-').reverse().join('/');
function renderTransicao(src) {
  const itens = teDados.itens;
  const fontes = [];
  const vistos = new Set();
  Object.values(itens).forEach(d => {
    const chave = d.fonte + '|' + d.url;
    if (!d.url || vistos.has(chave)) return;
    vistos.add(chave);
    fontes.push(`<li><a href="${escHtml(d.url)}" target="_blank" rel="noopener nofollow">${escHtml(d.fonte)}</a>${d.referencia ? ' · ' + escHtml(d.referencia) : ''}</li>`);
  });
  let html = src
    .replace(/\{\{atualizado\}\}/g, dataBR(teDados.atualizado_em))
    .replace(/\{\{fontes\}\}/g, '<ol>' + fontes.join('') + '</ol>')
    .replace(/\{\{([a-z0-9_]+)\.([a-z_]+)\}\}/g, (m, id, campo) =>
      itens[id] && itens[id][campo] != null && itens[id][campo] !== '' ? escHtml(itens[id][campo]) : m);
  const sobra = html.match(/\{\{[^}]+\}\}/g);
  if (sobra) {
    console.error('ERRO: transicao-energetica.html tem marcadores sem dado em dados/transicao.json:', [...new Set(sobra)].join(', '));
    process.exit(1);
  }
  return html;
}
const te = separaCabeca(renderTransicao(fs.readFileSync(path.join(__dirname, 'transicao-energetica.html'), 'utf8')));
mkdir(out('transicao-energetica'));
fs.writeFileSync(out('transicao-energetica', 'index.html'), documento({
  body: te.body, links: te.links,
  title: 'Transição energética no Brasil: o que muda e como empreender',
  desc: 'Abertura do mercado livre, geração distribuída e carros elétricos: entenda a transição energética no Brasil e as frentes para empreender nela com o ecossistema da iGreen Energy.',
  canonical: TE + '/', siteNome: 'Transição Energética', comSite: false,
  og: TE + '/media/og/transicao.jpg',
  ogAlt: 'A energia do Brasil está mudando de forma. E essa mudança precisa de gente.',
}));

/* vídeos e capas da página da transição: arquivos estáticos, copiados como estão */
const MEDIA = path.join(__dirname, 'media');
// fontes próprias (ver FONTES)
mkdir(out('fonts'));
fs.readdirSync(path.join(__dirname, 'fonts')).forEach(f => fs.copyFileSync(path.join(__dirname, 'fonts', f), out('fonts', f)));
(function copia(dir, rel) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const de = path.join(dir, e.name), para = out('media', rel, e.name);
    if (e.isDirectory()) return copia(de, path.join(rel, e.name));
    mkdir(path.dirname(para));
    fs.copyFileSync(de, para);
  });
})(MEDIA, '');

LEGAIS.forEach(p => {
  mkdir(out(p.slug));
  fs.writeFileSync(out(p.slug, 'index.html'), documento({
    body: paginaLegal(p), title: p.title, desc: p.desc,
    canonical: SITE.url + '/' + p.slug,
  }));
});

/* ---------------- Publicador do YouTube ----------------
   Páginas públicas que o Google exige para o app OAuth "Publicador Jimmy
   Fenner" (projeto publicador-youtube-jimmy, studio/tools/publicar_youtube_api.py)
   e que a auditoria da API do YouTube confere: página inicial, privacidade e
   termos. Fontes só com o miolo em publicador/, no shell das páginas
   jurídicas. noindex: não têm nada a ver com o recrutamento. */
const PUBLICADOR = [
  { slug:'', arq:'index.html', nome:'Início',
    title:'Publicador Jimmy Fenner',
    desc:'Ferramenta pessoal que publica e agenda os vídeos do canal de YouTube do Jimmy Fenner.' },
  { slug:'privacidade', arq:'privacidade.html', nome:'Política de Privacidade',
    title:'Política de Privacidade | Publicador Jimmy Fenner',
    desc:'Quais dados do YouTube o Publicador acessa, onde eles ficam e como revogar o acesso.' },
  { slug:'termos', arq:'termos.html', nome:'Termos de Uso',
    title:'Termos de Uso | Publicador Jimmy Fenner',
    desc:'As condições de uso do Publicador, a ferramenta pessoal de publicação no YouTube do Jimmy Fenner.' },
];

function paginaPublicador(p) {
  const miolo = fs.readFileSync(path.join(__dirname, 'publicador', p.arq), 'utf8');
  return `<style>${CSS_LEGAL}</style>
<header class="topo"><div class="wrap">
  <a class="marca" href="/publicador">Publicador <b>Jimmy Fenner</b></a>
  <a class="voltar" href="https://www.youtube.com/@jimmyfenner" target="_blank" rel="noopener">Canal no YouTube →</a>
</div></header>
<main><div class="wrap">
${miolo}
<p class="selo">Última atualização: ${ATUALIZADO_PUBLICADOR}</p>
</div></main>
<footer class="rodape"><div class="wrap">
  ${PUBLICADOR.map(o => `<a href="/publicador${o.slug && '/' + o.slug}">${o.nome}</a>`).join('\n  ')}
  <a href="mailto:contato@jimmyfenner.com.br">contato@jimmyfenner.com.br</a>
</div>
<div class="wrap"><p class="aviso">Ferramenta pessoal de Jimmy Fenner. Usa os Serviços de API do YouTube.</p></div>
</footer>`;
}

PUBLICADOR.forEach(p => {
  const dir = p.slug ? ['publicador', p.slug] : ['publicador'];
  mkdir(out(...dir));
  fs.writeFileSync(out(...dir, 'index.html'), documento({
    body: paginaPublicador(p), title: p.title, desc: p.desc,
    canonical: SITE.url + '/' + dir.join('/'), noindex: true, autor: 'Jimmy Fenner',
  }));
});

/* ---------------- espelhos para licenciados ----------------
   anovaprofissao.com.br/<slug>: a home com o contato, o link de cadastro, a
   apresentação e as páginas jurídicas do licenciado (ficha no banco, lida por
   tools/licenciados.mjs).
   Os blocos que pertencem ao Jimmy estão marcados na home.html com
   <!--lic:nome-->...<!--/lic:nome-->; o resto é igual para todos.
   noindex: o espelho é quase idêntico à home e não pode disputar a busca com
   ela. Ao final, o build PARA se sobrar no espelho qualquer coisa do Jimmy
   (nome visível, WhatsApp, ID de cadastro) — é a trava contra uma edição da
   home que esqueça de marcar um bloco novo.
   Desde nov/2026 as fichas vêm do Supabase (tabela licenciados, cadastro pelo
   /admin): tools/licenciados.mjs lê licenciados_publicos() e baixa as fotos.
   Se o Supabase não responder, o build para (a versão anterior fica no ar). */
const RESERVADOS = new Set(['admin', 'home', 'integradores', 'transicao-energetica', 'transicaoenergetica',
  'privacidade', 'termos', 'aviso-legal', 'media', 'fonts', 'seo', 'dados', 'og', 'api', 'blog', 'publicador', 'apresentacao', 'apresentacao-integradores', 'apresentacao-plano',
  'agendar', 'agendamento', 'home-agendar', 'painel', 'reunioes', 'grupos', 'remarketing']);
const LICS = JSON.parse(require('child_process').execFileSync(process.execPath,
  [path.join(__dirname, 'tools', 'licenciados.mjs'), out('media', 'licenciados')],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 120000 }));
const esc = escHtml;

function trocaBloco(html, nome, novo) {
  const re = new RegExp(`<!--lic:${nome}-->[\\s\\S]*?<!--\\/lic:${nome}-->`, 'g');
  if (!re.test(html)) { console.error(`ERRO: bloco <!--lic:${nome}--> não encontrado na home.html`); process.exit(1); }
  return html.replace(re, novo);
}
function trocaExato(html, de, para) {
  if (!html.includes(de)) { console.error(`ERRO: trecho esperado não encontrado na home.html: ${de.slice(0, 60)}`); process.exit(1); }
  return html.split(de).join(para);
}
function legalDoLicenciado(miolo, lic) {
  const lo = lic.feminino ? 'licenciada' : 'licenciado', est = lic.feminino ? 'estabelecida' : 'estabelecido';
  const zap = `<a href="https://wa.me/${lic.whatsapp}" target="_blank" rel="noopener">${lic.whatsapp_exibir}</a>`;
  const operador = ` A página é hospedada e operada tecnicamente por Jimmy Fenner, também licenciado independente da iGreen Energy, que atua como operador: armazena os dados em nome do responsável, apenas para viabilizar o funcionamento do site e o aviso de novos contatos.`;
  return miolo
    .replace(/<strong>Jimmy Fenner<\/strong>, licenciado independente da iGreen Energy, estabelecido em Balneário Camboriú, Santa Catarina\./,
      `<strong>${esc(lic.nome_completo)}</strong>, ${lo} independente da iGreen Energy, ${est} em ${esc(lic.cidade)}, ${esc(lic.estado)}.${operador}`)
    .replace(/use o e-mail <a href="mailto:contato@jimmyfenner\.com\.br">contato@jimmyfenner\.com\.br<\/a> ou o WhatsApp <a[^>]*>[^<]*<\/a>/,
      `use o WhatsApp ${zap}`)
    .replace(/basta escrever para <a href="mailto:contato@jimmyfenner\.com\.br">contato@jimmyfenner\.com\.br<\/a>/,
      `basta mandar mensagem para o WhatsApp ${zap}`)
    .replace(/Dúvidas sobre estes termos: <a href="mailto:contato@jimmyfenner\.com\.br">contato@jimmyfenner\.com\.br<\/a>/,
      `Dúvidas sobre estes termos: WhatsApp ${zap}`)
    .replace(/comarca de Balneário Camboriú, Santa Catarina/, `comarca de ${esc(lic.cidade)}, ${esc(lic.estado)}`)
    // "Jimmy Fenner, licenciado independente" (termos, aviso legal): o gênero acompanha o dono
    .replace(/(Jimmy Fenner(?:<\/strong>)?), licenciado independente/g, `$1, ${lo} independente`)
    .replace(/Jimmy Fenner(?!, também licenciado)/g, esc(lic.nome_completo));
}
function homeDoLicenciado(src, lic) {
  const n = esc(lic.nome), nc = esc(lic.nome_curto);
  const lo = lic.feminino ? 'licenciada' : 'licenciado', Lo = lic.feminino ? 'Licenciada' : 'Licenciado';
  const zapMsg = encodeURIComponent(`Olá ${lic.nome_curto}! Vi a sua página A Nova Profissão e quero entender melhor a oportunidade.`);
  const redes = [
    lic.instagram && `<a href="https://instagram.com/${esc(lic.instagram.replace(/^@/, ''))}" target="_blank" rel="noopener" data-ev="instagram_rodape">Instagram</a>`,
    lic.youtube && `<a href="${esc(lic.youtube)}" target="_blank" rel="noopener" data-ev="youtube_rodape">YouTube</a>`,
  ].filter(Boolean).join('\n          ');
  const pessoa = `<div class="person">
      <div class="person__photo reveal">
        <img src="${esc(lic.foto)}" alt="${esc(lic.foto_alt)}" width="760" height="950" decoding="async" loading="lazy">
      </div>
      <div class="reveal">
        <h3 style="font-size:clamp(1.35rem,3vw,1.9rem);font-weight:700">${esc(lic.nome_completo)}</h3>
        <div class="creds">
          ${lic.desde_curto ? `<span class="chip">${Lo} desde ${esc(lic.desde_curto)}</span>` : ''}
          ${lic.qualificacao ? `<span class="chip">Qualificação ${esc(lic.qualificacao)}</span>` : ''}
          <span class="chip">${esc(lic.cidade)}, ${esc(lic.uf)}${lic.regiao ? ' · ' + esc(lic.regiao) : ''}</span>
        </div>
        <div class="prose" style="margin-top:1.6rem">
          ${lic.bio.map(t => `<p>${esc(t)}</p>`).join('\n          ')}
          <div class="verme">
            <p>Se preferir conversar antes de fazer a avaliação, me chame no WhatsApp.</p>
            <div class="btn-row">
              <a class="btn btn--ghost" href="https://wa.me/${lic.whatsapp}?text=${zapMsg}" target="_blank" rel="noopener" data-ev="whatsapp_licenciado">WhatsApp ${esc(lic.whatsapp_exibir)}</a>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  let h = src;
  h = trocaBloco(h, 'ctx', `<p class="hero__ctx">Esta página é de <a href="#jimmy" style="color:var(--muted);font-weight:500;text-decoration:none;border-bottom:1px solid var(--line)">${n}</a>, ${lo} independente da iGreen Energy em ${esc(lic.cidade)}/${esc(lic.uf)}.</p>`);
  h = trocaBloco(h, 'pessoa', pessoa);
  h = trocaBloco(h, 'redes', redes);
  /* Blocos que na home falam do Jimmy em primeira pessoa (19/12/2026): a abertura das
     ferramentas ("que eu mesmo criei") e o convite a perguntar a condição especial dele.
     No espelho as ferramentas continuam, porque a equipe é a mesma, e o botão verde vira
     um convite a conversar com o licenciado (a mensagem do WhatsApp vem do script, pelo LIC). */
  h = trocaBloco(h, 'ferramentas', `<div class="ferr__head reveal">
        <p class="eyebrow">Só na nossa equipe</p>
        <h2>Ferramentas próprias da equipe, para facilitar o seu dia a dia.</h2>
        <p class="lede">Quem entra para a equipe recebe sistemas criados dentro dela para organizar a rotina do licenciado. Elas não vêm com a licença: são da equipe.</p>
      </div>`);
  // o quadro do celular mostra o canal do Jimmy no YouTube: no espelho entra a mesma foto com a tela lisa
  h = trocaExato(h, '/media/home/celular.webp', '/media/home/celular-neutro.webp');
  h = trocaBloco(h, 'condicao', `<div class="lic__cond">
        <p class="lic__cond-t">Antes de decidir, me chame no WhatsApp e tire as suas dúvidas sobre o valor.</p>
        <a class="btn btn--wa btn--grande" id="wa-condicao" href="https://wa.me/${lic.whatsapp}?text=${zapMsg}" target="_blank" rel="noopener" data-ev="condicao_click">Falar com ${nc} no WhatsApp</a>
      </div>`);
  // o marcador some na troca do bloco: o gênero do aviso do rodapé vem antes
  if (lic.feminino) h = trocaExato(h, '<!--/lic:dono-->, licenciado independente', '<!--/lic:dono-->, licenciada independente');
  h = trocaBloco(h, 'dono', esc(lic.nome_completo));
  h = trocaBloco(h, 'cidade', `${esc(lic.cidade)}, ${esc(lic.uf)}`);
  // agenda é a do Jimmy: no espelho, os botões de agendar somem (o do resultado do quiz já some pelo LIC)
  h = trocaBloco(h, 'agenda', '');
  // os vídeos do canal chamam para os links do Jimmy: a seção e o atalho do rodapé somem no espelho
  h = trocaBloco(h, 'canal', '');
  h = trocaBloco(h, 'canal-rodape', '');
  h = trocaExato(h, '"Jimmy, isso é pirâmide?"', `"${nc}, isso é pirâmide?"`);
  h = trocaExato(h, '<span>Falar com Jimmy</span>', `<span>Falar com ${nc}</span>`);
  h = h.replace(/vídeo do Jimmy/g, `vídeo do ${nc}`);
  // a âncora aparece na barra de endereço de quem clica em "Quem acompanha"
  h = h.replace(/href="#jimmy"/g, 'href="#quem-acompanha"').replace('<section id="jimmy">', '<section id="quem-acompanha">')
       .replace('<!-- JIMMY -->', '<!-- QUEM ACOMPANHA -->');
  // configuração do script: nem o número nem o ID do Jimmy ficam no espelho
  h = h.replace(/var WHATSAPP = "\d+";/, `var WHATSAPP = "${lic.whatsapp}";`)
       .replace(/var NOME {5}= "Jimmy";/, `var NOME     = "${lic.nome_curto}";`)
       .replace(/var LINK_CADASTRO = "[^"]*";/, `var LINK_CADASTRO = "${lic.link_cadastro}";`)
       // quem chama o lead no espelho é o licenciado (ANP_LIC); os números do Jimmy saem
       .replace(/var QUEM_CHAMA_NUMEROS = \[[^\]]*\];/, 'var QUEM_CHAMA_NUMEROS = [];');
  // a apresentação abre na página dele (/<slug>/apresentacao, gerada abaixo), já com o licenciado no fim (04/12/2026)
  const idLic = idDoLicenciado(lic);
  h = trocaExato(h, 'href="/apresentacao?l=1971"', idLic ? `href="/${lic.slug}/apresentacao"` : 'href="/apresentacao"');
  // páginas jurídicas do próprio licenciado
  h = h.replace(/href="\/(privacidade|termos|aviso-legal)"/g, `href="/${lic.slug}/$1"`);
  const dados = { slug: lic.slug, nome: lic.nome, nome_curto: lic.nome_curto, nome_completo: lic.nome_completo,
                  whatsapp: lic.whatsapp, link_cadastro: lic.link_cadastro, link_grupo: lic.link_grupo || '', meta_pixel: lic.meta_pixel || '',
                  versao: lic.versao || '' };   // o /admin confere esta versão para saber que a página nova entrou no ar
  return `<script>window.ANP_LIC=${JSON.stringify(dados)};</script>\n` + h;
}
// ID iGreen do licenciado, tirado do link de cadastro da ficha (expansao.igreenenergy.com.br/?id=…)
function idDoLicenciado(lic) { return (String(lic.link_cadastro || '').match(/[?&]id=(\d+)/) || [])[1] || null; }
// /<slug>/apresentacao: os mesmos slides do /apresentacao, com window.ANP_APRESENTADOR = licenciado. O deck abre sem a
// pergunta "Quem vai apresentar?", troca o ID do cadastro, o nome no fim e o "Fale com…", e confere na rede do Jimmy.
function deckDoLicenciado(lic, id) {
  const deck = path.join(__dirname, 'apresentacao', 'index.html');
  if (!fs.existsSync(deck)) return false;
  const url = `${SITE.url}/${lic.slug}/apresentacao`;
  const cfg = JSON.stringify({ id: +id, nome: lic.nome, url }).replace(/</g, '\\u003c');
  const html = fs.readFileSync(deck, 'utf8').replace('<head>', `<head>
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Plano de Negócios iGreen 2026 — apresentação de ${esc(lic.nome)}">
<meta property="og:description" content="Energia, telecom, seguros e eletropostos: como funciona o licenciamento iGreen, produto a produto.">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<link rel="canonical" href="${url}">
<script>window.ANP_APRESENTADOR=${cfg};</script>
${LOUSA}`);
  if (!html.includes('window.ANP_APRESENTADOR=')) { console.error(`ERRO: não consegui marcar a apresentação de /${lic.slug}`); process.exit(1); }
  mkdir(out(lic.slug, 'apresentacao'));
  fs.writeFileSync(out(lic.slug, 'apresentacao', 'index.html'), html);
  return true;
}
function conferirEspelho(html, slug) {
  const visivel = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
  const restos = [];
  if (/Jimmy|Fenner/.test(visivel)) restos.push('nome do Jimmy no texto: ' + (visivel.match(/.{0,40}(Jimmy|Fenner).{0,40}/) || [''])[0].trim());
  if (/5548991067007|99106-7007/.test(html)) restos.push('WhatsApp do Jimmy');
  if (/[?&]id=1971\b/.test(html)) restos.push('ID de cadastro do Jimmy');
  if (/apresentacao\?l=1971\b/.test(html)) restos.push('apresentação no ID do Jimmy');
  if (/jimmyfenner|minerandoosol/.test(html)) restos.push('rede social do Jimmy');
  if (/href="\/agendar"/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) restos.push('botão da agenda do Jimmy');
  if (restos.length) { console.error(`ERRO: o espelho /${slug} ainda tem coisas do Jimmy: ` + restos.join(' | ')); process.exit(1); }
}

const espelhos = [];
Object.entries(LICS).forEach(([slug, l]) => {
  if (!l.ativo) return;
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || RESERVADOS.has(slug)) {
    console.error(`ERRO: "${slug}" não pode ser endereço de licenciado (formato inválido ou nome reservado).`); process.exit(1);
  }
  const lic = Object.assign({ slug }, l);
  const corpo = homeDoLicenciado(home.body, lic);
  conferirEspelho(corpo, slug);
  mkdir(out(slug));
  fs.writeFileSync(out(slug, 'index.html'), documento({
    body: corpo, links: home.links, fontes: FONTES_HOME,
    title: `${lic.nome} · A Nova Profissão | Licenciamento iGreen Energy`,
    desc: SITE.desc, canonical: SITE.url + '/' + slug, noindex: true, autor: lic.nome_completo,
    ogAlt: `Todo mundo já faz, mas você ainda não ganha nada com isso. ${lic.nome}, ${lic.feminino ? 'licenciada' : 'licenciado'} independente iGreen Energy.`,
  }));
  LEGAIS.forEach(p => {
    const corpoLegal = paginaLegal(p, lic);
    const sobra = corpoLegal.replace(/operada tecnicamente por Jimmy Fenner/, '').split(lic.cidade).join('')
      .match(/Jimmy|jimmyfenner|99106-7007|5548991067007|Balneário Camboriú/);
    if (sobra) { console.error(`ERRO: /${slug}/${p.slug} ainda cita o Jimmy (${sobra[0]}).`); process.exit(1); }
    mkdir(out(slug, p.slug));
    fs.writeFileSync(out(slug, p.slug, 'index.html'), documento({
      body: corpoLegal, title: p.title.replace(SITE.nome, `${SITE.nome} · ${lic.nome}`), desc: p.desc,
      canonical: SITE.url + '/' + slug + '/' + p.slug, noindex: true, autor: lic.nome_completo,
    }));
  });
  if (idDoLicenciado(lic)) deckDoLicenciado(lic, idDoLicenciado(lic));
  espelhos.push(slug);
});

/* ---------------- /apresentacao: deck do Plano de Negócios ----------------
   Arquivo único já com <head> (fonte e imagens embutidas), copiado como está
   de apresentacao/. Só ganha noindex — é material de apoio compartilhado por
   link, não página de recrutamento — e Open Graph para a prévia no WhatsApp.
   O PDF ao lado é servido no mesmo caminho.
   Sai em dist/apresentacao-plano/ (não em dist/apresentacao/): na Vercel o arquivo
   ganha dos rewrites, e /apresentacao precisa abrir o deck de integradores no host
   do querovendercarregador. O vercel.json leva /apresentacao e /apresentacao/* para cá
   nos demais domínios. */
const APRES = path.join(__dirname, 'apresentacao');
if (fs.existsSync(APRES)) {
  mkdir(out('apresentacao-plano'));
  fs.readdirSync(APRES).forEach(f => {
    if (f === 'index.html') {
      const html = fs.readFileSync(path.join(APRES, f), 'utf8').replace('<head>', `<head>
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Plano de Negócios iGreen 2026 — apresentação">
<meta property="og:description" content="Energia, telecom, seguros e eletropostos: como funciona o licenciamento iGreen, produto a produto.">
<meta property="og:url" content="${SITE.url}/apresentacao">
<meta property="og:type" content="website">
<link rel="canonical" href="${SITE.url}/apresentacao">
${LOUSA}`);
      fs.writeFileSync(out('apresentacao-plano', 'index.html'), html);
    } else if (!f.startsWith('.')) {
      fs.copyFileSync(path.join(APRES, f), out('apresentacao-plano', f));
    }
  });
}

/* ---------------- /apresentacao do querovendercarregador: deck para integradores ----------------
   Mesmo esquema do Plano de Negócios: arquivo único gerado em
   /Volumes/Sandisk/Claude/apresentacao-integradores (build.py), copiado como está
   de apresentacao-integradores/. Servido em querovendercarregador.com.br/apresentacao
   por rewrite de host no vercel.json. Indexada e no sitemap desde 25/11/2026
   (pedido do Jimmy: a busca "vender carregador" interessa); o <title> e a
   description do arquivo são trocados aqui pelos de SEO. */
const APRES_INT = path.join(__dirname, 'apresentacao-integradores');
if (fs.existsSync(APRES_INT)) {
  mkdir(out('apresentacao-integradores'));
  fs.readdirSync(APRES_INT).forEach(f => {
    if (f === 'index.html') {
      const html = fs.readFileSync(path.join(APRES_INT, f), 'utf8')
        .replace(/<title>[^<]*<\/title>/, '<title>Vender carregador de carro elétrico: apresentação para integradores | Quero Vender Carregador</title>')
        .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Como vender carregador de carro elétrico com a iGreen Mob: modelos de 7 a 80 kW, ganho na venda e em cada recarga, troca de bandeira e o que o integrador solar já tem a favor.">')
        .replace('<head>', `<head>
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:image" content="${QVC}/media/og/integradores.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:title" content="Vender carregador de carro elétrico: apresentação para integradores">
<meta property="og:description" content="Eletropostos iGreen Mob para quem já trabalha com energia: ganho na venda, em cada recarga e na carteira.">
<meta property="og:url" content="https://querovendercarregador.com.br/apresentacao">
<meta property="og:type" content="website">
<link rel="canonical" href="https://querovendercarregador.com.br/apresentacao">
${LOUSA}`);
      fs.writeFileSync(out('apresentacao-integradores', 'index.html'), html);
    } else if (!f.startsWith('.')) {
      fs.copyFileSync(path.join(APRES_INT, f), out('apresentacao-integradores', f));
    }
  });
}

/* ---------------- robots.txt e sitemap.xml por domínio ----------------
   São três domínios no mesmo projeto, e cada um tem o próprio canônico. O
   Google lê o robots.txt e o sitemap de cada host: por isso os arquivos ficam
   em dist/seo/<dominio>/ e o vercel.json os entrega por host (na raiz eles
   ganhariam dos rewrites, como aconteceu com a home).
   lastmod = data do último commit que mexeu na página (ou nos dados dela);
   sem histórico do git disponível, cai para a data do build. */
const { execSync } = require('child_process');
const hoje = new Date().toISOString().slice(0, 10);
function ultimaMudanca(...arquivos) {
  try {
    const d = execSync(`git log -1 --format=%cs -- ${arquivos.map(a => JSON.stringify(a)).join(' ')}`,
      { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : hoje;
  } catch (e) { return hoje; }
}
const DOMINIOS = {
  'anovaprofissao.com.br': [
    { loc: SITE.url + '/', mod: ultimaMudanca('home.html'), freq: 'weekly', pri: '1.0' },
    ...LEGAIS.map(p => ({ loc: SITE.url + '/' + p.slug, mod: ultimaMudanca('legal/' + p.slug + '.html'), freq: 'yearly', pri: '0.3' })),
  ],
  'querovendercarregador.com.br': [
    { loc: QVC + '/', mod: ultimaMudanca('integradores.html'), freq: 'weekly', pri: '1.0' },
    { loc: QVC + '/apresentacao', mod: ultimaMudanca('apresentacao-integradores/index.html'), freq: 'monthly', pri: '0.8' },
  ],
  'transicaoenergetica.com.br': [
    { loc: TE + '/', mod: ultimaMudanca('transicao-energetica.html', 'dados/transicao.json'), freq: 'weekly', pri: '1.0' },
  ],
};
Object.entries(DOMINIOS).forEach(([dom, urls]) => {
  mkdir(out('seo', dom));
  fs.writeFileSync(out('seo', dom, 'robots.txt'),
`User-agent: *
Allow: /
Disallow: /admin/

Sitemap: https://${dom}/sitemap.xml
`);
  fs.writeFileSync(out('seo', dom, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.mod}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`).join('\n')}
</urlset>
`);
});

const faq = faqSchema(home.body);
const n = faq ? faq.mainEntity.length : 0;
console.log('dist/home/index.html ', (fs.statSync(out('home', 'index.html')).size / 1024).toFixed(0) + ' KB');
console.log('dist/admin/index.html', (fs.statSync(out('admin', 'index.html')).size / 1024).toFixed(0) + ' KB');
const faqInteg = faqSchema(integ.body);
console.log('dist/home-agendar e dist/integradores/agendar: agendamento (vídeo ' + vimeoInteg + ', ' + duracaoInteg + ' s)');
console.log('dist/integradores/index.html', (fs.statSync(out('integradores', 'index.html')).size / 1024).toFixed(0) + ' KB · FAQ: ' + (faqInteg ? faqInteg.mainEntity.length : 0) + ' perguntas');
const faqTe = faqSchema(te.body);
console.log('dist/transicao-energetica/index.html', (fs.statSync(out('transicao-energetica', 'index.html')).size / 1024).toFixed(0) + ' KB · FAQ: ' + (faqTe ? faqTe.mainEntity.length : 0) + ' perguntas · dados de ' + dataBR(teDados.atualizado_em));
LEGAIS.forEach(p => console.log('dist/' + p.slug + '/index.html'));
console.log('espelhos de licenciados: ' + (espelhos.length ? espelhos.map(s => '/' + s).join(', ') : 'nenhum'));
console.log('dist/seo/<dominio>/robots.txt e sitemap.xml: ' + Object.keys(DOMINIOS).join(', '));
if (fs.existsSync(APRES)) console.log('dist/apresentacao: deck do Plano de Negócios (noindex)');
console.log('FAQPage schema: ' + n + ' perguntas extraídas da própria página');
