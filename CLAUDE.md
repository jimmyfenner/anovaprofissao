# A Nova Profissão — contexto do projeto

Site de recrutamento de licenciados iGreen Energy do **Jimmy Fenner**.
Domínio: **anovaprofissao.com.br**

Leia este arquivo antes de mexer em qualquer coisa. Ele existe para que
qualquer sessão futura do Claude continue o trabalho sem recomeçar do zero.

## Como o projeto funciona

- `home.html` e `admin.html` são os **fontes**. Contêm só o conteúdo do
  `<body>` (sem doctype/html/head) — o mesmo formato aceito pela ferramenta
  de Artifact, o que permite publicar prévia e site a partir do mesmo arquivo.
- `build.js` envolve cada fonte com o `<head>` completo (SEO, Open Graph,
  JSON-LD) e escreve `dist/`. O schema **FAQPage é extraído da própria
  página** por regex, então nunca fica dessincronizado do texto visível.
- `dist/` não vai pro Git. A Vercel roda `node build.js` a cada push.
- Deploy: push na branch `main` → Vercel publica sozinha.

Para alterar o site: edite `home.html`, rode `node build.js` para conferir,
`git commit` e `git push`. Republique também o Artifact de prévia
(mesmo caminho de arquivo mantém a mesma URL).

## Regras de conteúdo — inegociáveis

0. **O preço da licença está fixo no FAQ de `home.html`** (R$ 1.997 à vista
   ou 12x R$ 197,41, licença Connect Full), autorizado pelo Jimmy em set/2026.
   **A licença é anual: R$ 1.997 por ano, paga todos os anos** (confirmado
   pelo Jimmy em 19/10/2026). Ele não quer isso escancarado, mas o texto tem
   que dizer: "R$ 1.997 por ano" no FAQ e "licença anual" no quiz. Nunca
   escrever "investimento único" ou "custo de entrada único". A Connect Full
   dá acesso a energia, telecom, seguros e à **Conexão Mob** (vender
   eletropostos). O vídeo de integradores (tgoz7p85QIY) diz certo
   "R$ 1.997 por ano" aos 12:58; a legenda automática do YouTube escreve
   "R$997" porque come o "mil". Conferir pelo áudio, não pela legenda.
   Fica no código e não no painel de propósito: "quanto custa ser licenciado
   iGreen" é uma das buscas-alvo, e o número precisa estar no HTML servido
   para ranquear — além de entrar no FAQPage schema. Quando mudar, editar ali.
   Existe também uma licença de R$ 997 (telefone + seguros, sem energia) que
   o Jimmy optou por NÃO exibir no site.
1. **Nunca inventar dado comercial.** Valores de licença, percentuais de
   comissão, coberturas de seguro, nome de seguradora, regras do plano de
   carreira. Se não foi o Jimmy que forneceu, o texto diz que as condições
   vigentes são apresentadas na conversa.
2. **Nenhum depoimento fictício.** Os espaços de prova social ficam vazios e
   marcados como reservados até o Jimmy trazer pessoas reais e autorizadas.
3. **Nenhuma promessa de renda.** Sem "liberdade financeira", "mude sua
   vida", "últimas vagas", cronômetro ou escassez artificial.
4. **O aviso de site independente fica.** Jimmy é licenciado independente;
   este não é o site oficial da iGreen Energy. Aparece no hero e no rodapé.
5. Estética anti-MMN. O briefing inteiro do cliente é sobre isso.

## Fatos de produto (corrigidos pelo Jimmy)

- Produtos de **receita** do licenciado: Conexão Green, Conexão Livre,
  Conexão Placas, Telecom, Conexão Seguros (seguro veicular mensal).
- **iGreen Club NÃO é fonte de renda.** É um presente/cortesia para todo
  cliente de energia, telecom e seguros, para o cliente se sentir valorizado
  e melhorar a aceitação dos demais produtos. Existe a possibilidade de
  vender avulso a R$ 19,90/mês, mas é último recurso. Ele tem bloco próprio
  na página, separado da lista de produtos — não devolva ele para a lista.
- **O ganho vem das contas dos clientes, nunca do consumo do licenciado**
  (regra do Jimmy, 19/12/2026): "não pode dar a entender que o ganho virá de
  consumo dele" nem que "é um negócio em que ele tem que contratar". Desde o
  começo da página tem que ficar evidente que a comissão vem dos clientes do
  licenciado e dos clientes da **equipe comercial** que ele construir, por
  serviços que quase todos já consomem, só que de outros fornecedores. Evitar
  "você já paga por isso", "a sua conta" e qualquer frase em que o visitante
  seja o pagador. Nos quadros de recorrência o sujeito é o cliente ("1 cliente",
  "ele paga a conta de luz").
- **Gratuito para o cliente:** a assinatura de energia (não paga adesão, não faz
  obra, não instala nada) e o iGreen Club. Os dois levam a etiqueta "Gratuito
  para o cliente" na home.
- **Vantagens para o cliente** (a home mostra em "Por que o cliente escolhe"):
  Telecom = as cinco que o Jimmy passou (GB que acumulam, planos flexíveis,
  descontos em mais de 30 mil parceiros pelo Club, link de indicação para zerar
  a fatura, atendimento 24h pelo WhatsApp). Seguro = mensal sem fidelidade,
  qualquer pessoa habilitada pode dirigir, sem consulta a SPC e Serasa,
  mensalidade no boleto ou no cartão sem tomar o limite, assistência 24h
  conforme o plano; vieram da base das lives (`/Volumes/Sandisk/Claude/Conexao
  Seguros/README.md`, tabela "O que vale hoje"): se a regra mudar lá, muda aqui.
  Não citar seguradora concorrente.
- Qualificação do Jimmy na iGreen: **Acionista**. Licenciado desde 2022. Acionista é um dos níveis mais
  altos do plano de carreira, não o mais alto: acima ficam Royal, Embaixador e Fundador (Jimmy,
  21/12/2026). Na home aparece como "nível" do plano de carreira, com a frase de que não é compra de ações.
- WhatsApp que recebe os leads: **48 99106-7007**.

## Backend dos leads

Arquitetura simplificada (set/2026): o site grava **direto** no Supabase via
PostgREST, sem Edge Function no meio. Foi uma decisão deliberada — o Jimmy é
leigo e a função exigia passos demais. A segurança não mudou:

- `db/schema.sql` — tabela `leads` + RLS. O papel `anon` só tem INSERT, e só
  nas colunas do formulário (grant por coluna). Não lê, não altera status, não
  mexe em anotações. SELECT e UPDATE exigem `authenticated`, ou seja, login.
- URL e chave anon ficam em `home.html` e `admin.html`. A chave anon é pública
  por natureza; quem protege os dados é a RLS.
- `supabase/functions/whatsapp/` — avisos de lead novo por WhatsApp via
  Evolution API. Guarda a chave da Evolution nos Secrets do Supabase. Ações:
  connect (cria instância NOVA a cada conexão, nome `anovaprofissao-<data>`,
  apagando a anterior — o Jimmy não quer nome fixo nem acúmulo de instâncias),
  status, disconnect, notify e teste. Destinatários ficam na tabela
  `notificacao_destinatarios`, gerenciados pelo painel. Disparo: Database
  Webhook em INSERT na tabela leads.
- Escrita às cegas: supabase.co e o host da Evolution são bloqueados pela
  política de egresso em toda sessão do Claude. Só github.com passa. Por isso
  o envio de mensagem tenta o formato v2 e cai para o v1 — não deu para
  descobrir a versão do servidor. Qualquer ajuste depende do Jimmy testar e
  trazer o erro.
- E-mail no mesmo fluxo do WhatsApp, pelo **Forward Email** desde nov/2026
  (secret `FORWARDEMAIL_API_TOKEN`, o mesmo de Projects/monitor-hub-igreen/.env).
  Remetente conforme a página: "A Nova Profissão <no-reply@anovaprofissao.com.br>"
  (domínio adicionado pelo Jimmy no Forward Email em 03/11/2026, envio liberado
  no mesmo dia: MX, SPF, DKIM, Return-Path `fe-bounces` e DMARC na Cloudflare)
  ou "Quero Vender Carregador <no-reply@querovendercarregador.com.br>" para
  integradores (`FE_REMETENTES` na função). Se o Forward Email falhar, a mesma
  mensagem tenta o Resend. O MX do anovaprofissao.com.br aponta para o Forward
  Email: e-mail recebido em @anovaprofissao.com.br segue as regras de
  encaminhamento de lá. Um destinatário pode ter numero, email ou os dois
  (tabela notificacao_destinatarios).
- **E-mail de todo lead para o Jimmy** (pedido de 04/12/2026: "receba email a cada
  novo lead pra ter mais controle"). Os leads dele já iam para o contato@jimmyfenner.com.br
  (destinatário da aba Notificações). Os das páginas de licenciado iam só para o
  licenciado; agora levam uma cópia só por e-mail para o contato@ (assunto
  "[Página de Fulano] ...", primeira linha diz de quem é a página e que quem chama é o
  licenciado). Os e-mails do Jimmy terminam com "No painel:" e o /admin do site de onde
  o lead veio. Regras em `supabase/functions/_shared/aviso.mjs`, testes em
  `tests/aviso.test.mjs`. O teste do painel não leva cópia.
- `notificacoes_log` registra TODA tentativa, com o erro quando falha, e o
  painel mostra as 40 últimas na aba Notificações. Foi criada depois de um
  lead (Moacir) não gerar aviso e não haver como descobrir o motivo — sem o
  log, diagnosticar isso vira adivinhação.
- Cada lead no painel tem "Reenviar aviso", que chama a função com lead_id e
  refaz o envio. Serve para recuperar avisos perdidos.
- O GATILHO NÃO É UM DATABASE WEBHOOK. A tela de Webhooks do Supabase falha
  neste projeto com: schema "supabase_functions" does not exist — a
  infraestrutura que ela assume não está instalada. O disparo é um trigger
  próprio em public.leads chamando net.http_post (pg_net) para a Edge
  Function, com a service_role key guardada na tabela `private_config`
  (sem policy nenhuma: inalcançável pela API, só pelo banco por dentro).
  O trigger captura exceção e devolve NEW mesmo em erro — um aviso que falha
  jamais pode derrubar a gravação do lead.
- ATENÇÃO ao diagnosticar "não recebi o aviso": o botão "Enviar teste" NÃO
  passa pelo Database Webhook. Testar por ele e concluir que o fluxo está bom
  é o erro clássico — confirme sempre que o webhook existe em Database >
  Webhooks, tabela leads, evento Insert, tipo Supabase Edge Functions.

Limitação do ambiente: o domínio supabase.co é bloqueado pela política de
egresso tanto na nuvem quanto no VM do Mac. Não dá para testar a API do
Supabase a partir de nenhuma sessão do Claude — a verificação tem que ser
feita pelo Jimmy, usando o site publicado.

## Conteúdo editável pelo painel (aba "Conteúdo")

Tabelas `site_config` (chave/valor) e `depoimentos`, mais o bucket `publico`
do Storage para as fotos. O site lê essas duas tabelas em tempo de execução
com a chave anon (leitura liberada; escrita só com login).

O que é editável: os quatro vídeos (hero, pirâmide, resumo da apresentação e
apresentação completa), o WhatsApp de destino dos leads, e os depoimentos com
nome, cidade, tempo, texto e foto.

O que NÃO é editável e é proposital: FAQ, headlines e textos dos produtos
ficam no código. Esses textos precisam estar no HTML servido, senão o Google
não os lê na primeira passada — e o FAQPage schema é extraído deles no build.
Se algum dia forem para o banco, o build precisa buscá-los em tempo de build
(Vercel alcança o Supabase) e não em tempo de execução.

A seção de depoimentos nasce com `hidden` e só aparece quando existe pelo
menos um depoimento ativo — nunca mostrar espaço reservado a visitante real.
Vídeos usam fachada: miniatura + botão, e o iframe só carrega no clique, para
não pesar no Core Web Vitals.

## Pendências conhecidas

- Proteção anti-spam no formulário (honeypot + limite por IP). O endpoint de
  gravação é público; antes de apontar o domínio real, fechar isso.
- Avisos de lead novo (fase 2, ver acima).
- Domínio anovaprofissao.com.br ainda não apontado — o Jimmy mantém o domínio
  em outro destino até o site estar 100%.

## Sistema visual

**Desde 19/12/2026 a home, os espelhos dos licenciados e o /agendar da home usam o
visual "faróis"** (preto, luz fria de farol, verde só para dinheiro e para o botão do
WhatsApp). Está descrito em "Remodelagem 'faróis' da home". Não voltar a home ao kit
verde abaixo.

**A página de integradores e o /agendar dela continuam, desde 03/11/2026, no kit do
igreencel.com.br e do querocarregador.com.br** (pedido do Jimmy: "ficou feio
comparado aos demais sistemas"): verde-escuro `--ink #09110E` com fundo vivo
(`.aurora`, três manchas de luz que andam devagar, e `.grao`), malha `.grade` no
alto do hero, cabeçalho em pílula de vidro com `.brand__ico`, botões
arredondados (primário em degradê verde `#21CA70`, fantasma em vidro),
sobrancelha `.eyebrow` em pílula com ponto, caixas em vidro (raio 20 px,
degradê leve e filete claro), moldura com sombra verde no que é ação (vídeo,
avaliação, formulário), `.brilho` numa frase do H1 e entrada `.surgir`/`.reveal`
com `--ease-suave` e um leve desfoque. Fontes **Raleway** (títulos, 800) e
**Outfit** (texto e rótulos), servidas pelo próprio site; o body tem
`font-variant-numeric: lining-nums` porque a Raleway traz algarismos antigos.
As superfícies (`--surface`, `--line`) são translúcidas para o fundo aparecer.
A **linha de extrato** (`.stmt`) segue só no quadro numerado de `#piramide`: a seção
`#ja-paga` ("Extrato mensal") saiu em 19/12/2026, a pedido dele. Não voltar ao
grafite chapado nem aos cantos retos. Painel, transição e páginas jurídicas seguem com
o visual antigo (Archivo/Instrument Sans/Plex Mono). Na página de integradores, desde
19/12/2026, o botão fantasma é branco, o cinza dos textos é mais claro e três seções são
claras, em menta; o /agendar dela ganhou o mesmo cinza no mesmo dia: ver "Leitura mais
fácil" na seção da página.

## Roadmap combinado

Feito: home completa, quiz com captura de origem, painel de leads, backend.
Próximo: /blog em Markdown para os artigos de SEO, sitemap dinâmico,
dados estruturados de artigo. Depois: simulador (baixa prioridade, precisa
de revisão jurídica — simulador de ganhos em modelo tipo iGreen é
exatamente o que fiscalização olha primeiro).

## Páginas jurídicas

`legal/privacidade.html`, `legal/termos.html` e `legal/aviso-legal.html` trazem
só o miolo do texto. O `build.js` envolve cada uma no shell visual (`CSS_LEGAL`
+ `paginaLegal`) e publica em `/privacidade`, `/termos` e `/aviso-legal`.
A constante `ATUALIZADO` é a data de revisão dos textos e é **fixa de
propósito** — atualize à mão sempre que o conteúdo de `legal/` mudar, nunca
deixe ela seguir a data do build.

Os textos são redação padrão de mercado, escritos pelo Claude, não por
advogado. Se mudar a forma de coletar dados (novo campo no formulário, nova
ferramenta de medição, novo destino dos dados), a Política de Privacidade tem
que mudar junto — é ela que descreve o tratamento real.

## Cadastro direto

Quem já chega decidido não passa pelo quiz: clica em "quero me cadastrar" e deixa
os dados do cadastro de licenciado da iGreen num modal (`#cdmodal`). O lead entra com
`tipo = 'direto'` e recebe aviso com cabeçalho próprio no WhatsApp e no e-mail, além de
selo no painel.

**Desde 06/12/2026 o CPF é coletado, por decisão do Jimmy** ("quem se recusar a mandar
todos esses dados não me interessa"): ele quer poder fazer o pré-cadastro na iGreen de
todo mundo que se interessar. A regra antiga ("CPF não é coletado, de propósito") caiu.
O modal **não leva mais ao `LINK_CADASTRO`**: só mostra "Pronto…", quem vai chamar e o
botão "Quero chamar primeiro", e só depois que o banco gravou. Ver "Dados do cadastro em
todos os pontos de captação" mais abaixo.

Migração necessária: `db/02-cadastro-direto.sql` (colunas `email` e `tipo`) e `db/33`.

## Exclusão de lead

O painel exclui lead de verdade (DELETE), em dois toques: o primeiro arma o
botão, o segundo apaga, e ele desarma sozinho em 5s. Não é só limpeza de
teste — é o que atende pedido de exclusão previsto na LGPD e prometido na
Política de Privacidade. Exige `db/03-excluir-lead.sql` aplicado.

Os campos de identificação (nome, whatsapp, email, cidade, uf) são
editáveis no detalhe; ao mudar o whatsapp, o `whatsapp_e164` é recalculado
junto. As respostas do quiz continuam somente leitura de propósito — são a
declaração da pessoa, e é o que permite saber depois qual perfil converte.

## Foto do depoimento

O painel recorta antes de subir: canvas 320 de prévia com máscara circular,
arraste + zoom (slider e roda do mouse), e o que vai para o Storage é um
JPEG 480x480 já enquadrado (`cropBlob()` → `subirFoto(blob)`). O site exibe
a foto em círculo, então enquadrar no painel evita cabeça cortada e evita
guardar arquivo grande de celular. `subirFoto` recebe Blob, não File.

## Royalties x multinível (fato fornecido pelo Jimmy)

No multinível tradicional o plano limita até qual nível de profundidade se
recebe. Na iGreen a remuneração de estrutura é paga como **royalties sobre o
consumo dos clientes** e, enquanto houver royalties disponíveis, o licenciado
tem direito **independentemente do nível de profundidade** do cliente.

Isso está na FAQ como pergunta própria — não misture com a resposta sobre
pirâmide, que ganha força por responder uma coisa só (de onde vem o dinheiro).
E não escreva que é "melhor que multinível": o fato dito seco convence mais e
não convida à discussão. Percentuais e critérios nunca vão para o site.

## Exibição dos depoimentos

Duas chaves em `site_config`: `depo_modo` (`fixo` | `aleatorio`) e `depo_qtd`.
No modo fixo o site mostra todos os ativos na ordem da coluna `ordem`; no
aleatório sorteia `depo_qtd` entre os ativos a cada carregamento da página.
O painel ordena gravando a posição na lista (troca com o vizinho) e o botão
Ocultar alterna `ativo` — depoimento oculto continua cadastrado.

A home só busca os depoimentos **depois** de ler a config, senão o modo
chegaria tarde demais e o sorteio nunca aconteceria.

## Depoimento fixo

Coluna `fixo` em `depoimentos` (migração `db/04-depoimento-fixo.sql`). No modo
aleatório os fixos entram sempre, na ordem, e o sorteio preenche as vagas que
sobram até `depo_qtd`. Se os fixos já ocupam todas as vagas, não sobra sorteio
— é comportamento esperado, não bug.

## Depoimento em vídeo

Colunas `video_url` e `video_formato` em `depoimentos` (migração
`db/05-depoimento-video.sql`). Quando há vídeo, o card monta um `.vslot` e
chama o mesmo `montarVideo()` dos vídeos da página — miniatura automática,
9:16 quando vertical e player em tela cheia. O texto continua embaixo: vídeo
não substitui o depoimento escrito, porque nem todo visitante dá play.

## Meta Pixel

Chave `meta_pixel` em `site_config` (só números). Um pixel para o site todo —
duas audiências saem de dois eventos, não de dois pixels. Eventos padrão
disparados: `PageView` (toda visita), `Lead` (quiz_complete), `ViewContent`
(quiz_start) e `CompleteRegistration` (cadastro direto). Todo evento interno
continua indo como `trackCustom` também.

Sem ID configurado, nenhum script da Meta é carregado — o site não sai
chamando a Meta à toa. **A Política de Privacidade descreve esse tratamento
(item 8)**: se mudar o que é rastreado, ela muda junto, e a data de revisão
(`ATUALIZADO` no build.js) é atualizada à mão.

## Instagram no depoimento

Colunas `instagram` e `instagram_mostrar` (migração `db/06-depoimento-instagram.sql`).
O painel aceita `@usuario`, `usuario` ou a URL inteira; a home normaliza. O
ícone só aparece com o campo preenchido E a chave ligada — desligar guarda o
perfil sem exibir. O link sai com `rel="noopener nofollow"` e evento
`depoimento_instagram`, para dar para medir quanta gente sai por ali.

## Prova social no hero

**Saiu em 19/12/2026**, a pedido do Jimmy ("Aquela parte das 6900 pessoas que
conectaram clientes pode arrancar fora. Tá sobrando."). A linha `.hero__prova` (6.900
pessoas em julho de 2026, "até 7%") e o selo `.hero__vaga` não existem mais. Não trazer
de volta sem pedido dele. Também saiu do hero, no mesmo dia, a frase "Uma oportunidade
profissional desenvolvida através do modelo de licenciamento da iGreen Energy."

Continua valendo, para qualquer texto: o **desconto** é do cliente, a **comissão** é do
licenciado; não escrever de forma que pareça que a mesma pessoa recebe os dois.

## Filtro de investimento no quiz

A penúltima pergunta do quiz (`investimento`) declara o custo da licença
— licença anual de R$ 1.997 ou 12x de R$ 197,41 no cartão — antes de pedir o
contato. Motivo: evitar que alguém chegue ao WhatsApp achando que é
emprego e só ali descubra que há investimento.

Opções e o que cada uma faz:

| Resposta | Desfecho |
|---|---|
| Consigo à vista | resultado "Sim, é para você" + CTAs de licença |
| Consigo parcelado no cartão | idem |
| Quero entender melhor antes de decidir | idem |
| Hoje não consigo investir | resultado alternativo: oferta GRATUITA de economia na conta de luz, porta aberta para voltar |

Regras:

- A pergunta fica **no fim**, nunca no começo. Antes de saber o preço a
  pessoa precisa entender o que estaria comprando.
- Quem responde "Hoje não consigo investir" **não** dispara o evento
  `Lead` da Meta — dispara `quiz_complete_sem_investimento`. Misturar os
  dois contamina o público de conversão e piora a otimização dos anúncios.
- O desfecho de quem não pode investir é uma **oferta real** (desconto na
  conta de luz, sem custo), não um agradecimento educado. E diz
  explicitamente que a licença continua disponível quando fizer sentido.
- Os valores da licença vêm do plano da iGreen. Se mudarem, mudam aqui,
  no CLAUDE.md e na pergunta do quiz.
- Migração: `db/07-investimento.sql` (coluna `investimento` + grants).

### Pergunta condicional "momento"

Quem responde "Hoje não consigo investir" recebe **uma pergunta a mais**:
o "não" é de agora ou é definitivo? É a única pergunta condicional do quiz
— `so_se` no objeto da pergunta e `fluxo()` (PERGUNTAS filtrado) é o que o
`passo` indexa. Qualquer pergunta condicional nova segue esse padrão; nunca
indexar PERGUNTAS direto.

Desfechos:

- **"É só agora"** → economia gratuita + convite para o canal/grupo de
  espera (chave `link_grupo` no site_config, editável no painel) + a frase
  de porta aberta.
- **"Não é para mim"** → só a economia gratuita, sem convite e sem insistir.

Recomendação registrada: usar **canal** do WhatsApp, não grupo. Em grupo
todos os leads veem o número uns dos outros — exposição dos dados deles e
porta aberta para concorrente. O campo aceita os dois; o texto do site fala
em canal.

Migração: `db/08-momento.sql` (coluna `momento` + grants).

## Contador de visitas

Tabela `visitas` (migração `db/09-visitas.sql`), aba **Visitas** do painel.
Uma linha por sessão do navegador, gravada pela home com a chave anon (só
INSERT, por coluna). Sem IP e sem user agent: `vid` é um código aleatório no
`localStorage` (`anp_vid`) que só separa visita de visitante. `referrer` guarda
apenas o domínio, e a navegação interna não conta como origem.

O painel não lê as linhas: chama a função `resumo_visitas()`, que devolve tudo
somado (hoje, 7 e 30 dias, série diária, origens, aparelhos, leads em 30 dias
para a taxa de conversão), com os dias no horário de Brasília. `security
invoker`, então a RLS vale — e a carga do painel não cresce com o volume.

Não contam: robôs (`navigator.webdriver` e user agent), e o navegador do
Jimmy. Entrar no `/admin` grava `anp_admin` no `localStorage` do mesmo domínio,
e abrir o site com `?naocontar=1` faz o mesmo (serve para o celular dele).

A Política de Privacidade (item 8) descreve essa contagem. Se mudar o que é
gravado, ela muda junto, e `ATUALIZADO` no build.js também.

**Por página** (migração `db/11-visitas-por-pagina.sql`, out/2026): a mesma
tabela recebe a home e a página de integradores. `visita_pagina(landing)`
classifica (`integradores` se o landing tem querovendercarregador ou
`/integradores`, senão `home`) e `resumo_visitas(pagina)` aceita `null`, `home`
ou `integradores` — o filtro vale para números, gráfico, origens, aparelhos e
conversão (leads de integrador contra os demais). O quadro `paginas` vem
sempre com as duas, para comparar. A versão sem parâmetro foi removida: com as
duas, a chamada sem argumento ficaria ambígua. O `anp_admin` é por domínio:
no querovendercarregador é preciso abrir `?naocontar=1` lá também.

---

# Estado atual e pendências (atualizado em 30/set/2026)

Esta seção é o ponto de retomada. Quem abrir o projeto numa sessão nova
— inclusive no Claude Code, na máquina do Jimmy — começa por aqui.

## Onde as coisas moram

| O quê | Onde |
|---|---|
| Código | GitHub `jimmyfenner/anovaprofissao` (privado), branch `main` |
| Deploy | Vercel, automático a cada push em `main` (`node build.js` → `dist/`) |
| DNS | Cloudflare, CNAME para a Vercel |
| Banco / auth / storage | Supabase (projeto `buapklmgdjcoyzrmhhcd`) |
| Notificações | Supabase Edge Function `whatsapp` → Evolution API + Forward Email (Resend de reserva) |
| Painel de leads | `anovaprofissao.com.br/admin` (login Supabase do Jimmy) |
| Pixel da Meta | ID `1752542589367351`, chave `meta_pixel` no `site_config` |
| API de Conversões da Meta | Supabase Edge Function `conversao-meta`, só lead de integrador |
| Disparo de mensagens | Supabase Edge Function `disparos` + `pg_cron` (fila em `disparo_envios`) |
| Conversa com o lead | Supabase Edge Function `conversa` + API do iGreen Turbo (`TURBO_TOKEN`), db/31 |

## Segredos — o que nunca circula

- `service_role` do Supabase, API key da Evolution, API key do Resend e
  `META_CAPI_TOKEN` vivem **só** nos Secrets do Supabase. Nunca no repositório,
  nunca no chat, nem para o Jimmy. O token da Meta é ele quem gera, no
  Gerenciador de Eventos, e cola direto nos Secrets.
- A `anon key` do Supabase é pública por projeto — está no código do site
  de propósito e isso é seguro; quem protege os dados é a RLS + os grants
  por coluna.
- O PAT do GitHub usado nesta máquina está em `~/.git-credentials`. Numa
  máquina nova é preciso autenticar de novo (`gh auth login` ou PAT novo).
  Convém rotacionar o antigo.

## Migrações SQL pendentes (o Jimmy cola no SQL Editor)

40 (grupo `reunioes` das mensagens prontas) aplicada em 24/12/2026 com o "Sim, publicar" do Jimmy, antes da função
`reunioes` e do push do site (conferido: a checagem aceita o grupo e a pronta "Depois da reunião" está lá).
36 (data de nascimento no lead) aplicada em 10/12/2026 com o "Sim" do Jimmy, antes das funções `agenda`,
`whatsapp` e `painel` e do push do site (conferido: coluna `date`, anon só com INSERT, e a `agenda` recusa
agendamento sem a data). 35 (envio em sequência e listas de grupos) aplicada em 08/12/2026 com o "Sim, publicar" do Jimmy, antes
da função `grupos` nova (o `estado` lê `grupo_listas`). 34 (modelo de áudio dos grupos) aplicada em 08/12/2026 com o "Sim, publicar".
32 (orçamento de geração paga nos shorts do painel) aplicada em 19/nov/2026 com o "Sim, publicar" do
Jimmy, com a função `reunioes` publicada (`--remote=buapklmgdjcoyzrmhhcd --use-api --no-verify-jwt --yes`).
Conferido: coluna e checagens no banco; a função recusa orçamento vazio (400) antes de gravar.
27 (tarefas e lembretes repetidos do diário) aplicada em 12/nov/2026 com o "Aplique" do
Jimmy, com a função `reunioes` publicada; os 24 lembretes que existiam viraram `tipo = 'lembrete'`.
22 (link do Turbo no lead do diário) aplicada em 04/nov/2026 com o "Sim, publicar"
do Jimmy; a primeira versão da checagem usava `{1,500}` e o Postgres só aceita repetição até
255 (o erro só aparece ao gravar, não ao criar a checagem), corrigida na mesma noite.
21 (diário de reuniões) aplicada em 04/nov/2026 com o "pode aplicar" do
Jimmy, com a função `reunioes` publicada (`--no-verify-jwt`). Conferido: sem token e com a
chave anon dá 401, com o token do Mac dá 200; ver "Diário de reuniões" no fim.
20 (licenciados cadastrados pelo /admin) aplicada em 04/nov/2026 com o "sim"
do Jimmy: o modo automático barrou o `db query`, então o Jimmy rodou um script com a
migração, o upload da foto do Mario (`supabase storage cp ... ss:///licenciados/<arquivo>
--content-type image/jpeg --experimental`) e o `update` da coluna `foto`. Junto: deploy
hook `admin-licenciados` (id d6Q0rBCrRU, branch main) criado com `vercel deploy-hooks
create` e gravado como secret `VERCEL_DEPLOY_HOOK` sem passar pela tela, e a função
`painel` republicada (lic_* sem login dão 403). Conferido: `licenciados_publicos()`
devolve o Mario sem e-mail, a foto é pública, a tabela segue fechada para anon, e as 4
páginas do Mario geradas do banco são idênticas às do ar (fora o nome da foto e a versão).
19 (painel dos licenciados) aplicada em 04/nov/2026 com o "pode aplicar" do
Jimmy, com as funções `painel` (nova) e `whatsapp` publicadas pela CLI. Conferido no ar:
token falso dá 401, config sem login dá 403, número sem acesso não gera código, e o
código pedido para 5548991067007 saiu pela instância 1575 (`envio_ok`).
18 (disparo de mensagens) aplicada em 03/nov/2026 com o "pode aplicar" do
Jimmy: `pg_cron` instalado, fila criada e job `disparos-processar` rodando a cada
minuto (conferido: a função responde 200). Função `disparos` publicada com
`supabase functions deploy disparos --remote=buapklmgdjcoyzrmhhcd --use-api --no-verify-jwt --yes`
(a única daqui com `verify_jwt` desligado, ver "Disparo de mensagens pelo painel").
Teste real no mesmo dia: um disparo de 1 mensagem para o número do Jimmy, montado
direto no banco, saiu pela instância dos avisos em 2,4 s com "boa noite, Jimmy". A
CLI nova pede `--remote=<ref>` e `--yes` para gravar em produção.

17 (agendamento) aplicada em 03/nov/2026, com os secrets `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` (os mesmos do querocarregador) e
`FORWARDEMAIL_API_TOKEN` gravados pelo Jimmy (o Claude é barrado de copiar
credencial entre projetos) e as funções `agenda` (nova) e `whatsapp` publicadas
pela CLI. Teste real no mesmo dia: reunião marcada pela página, evento com Meet,
WhatsApp e e-mail (Forward Email, no-reply@anovaprofissao.com.br) chegaram, e o
evento e o lead de teste foram apagados. 16 (API de Conversões da Meta) aplicada em 30/out/2026, com a Edge Function
`conversao-meta` publicada na versão 1. 14 (vídeo assistido) e 15 (resultados)
aplicadas e testadas em 30/out/2026, com a Edge Function `whatsapp` publicada na versão 14. A CLI do Supabase desta máquina
alcança o projeto: `supabase db query --linked --project-ref buapklmgdjcoyzrmhhcd -f arquivo`
e `supabase functions deploy whatsapp --project-ref buapklmgdjcoyzrmhhcd --use-api`
(sem Docker; manter `verify_jwt`). Instale a CLI uma vez numa pasta: `npx --yes` a cada
chamada reinstala tudo e chamadas simultâneas falham com "Lock compromised". O modo
automático do Claude só aplica em produção com autorização do Jimmy.

13 (espelhos de licenciados) aplicada e testada em 23/out/2026.
12 (terceira página no contador, transição energética) aplicada e
testada em 19/out/2026. 10 (tipo integrador) e 11 (visitas por página) aplicadas em
17/out/2026, junto com o deploy da Edge Function com `corpoInteg`, e testadas.
07 e 08 foram aplicadas em 30/set/2026 (e a Edge Function
`whatsapp` publicada no mesmo dia já com `investimento` e `momento`); 09
(visitas) em 02/out/2026, testada de ponta a ponta: o site grava (201), anon
é barrado na tabela e no resumo (401), e a visita de teste foi apagada.

Verificar antes de qualquer coisa:
`select column_name from information_schema.columns where table_name='leads';`

## Outras pendências

- **Cadastro em etapas nos integradores** (nome e WhatsApp primeiro, rascunho, aviso
  único depois de 10 min parado, selo "Incompleto", como no igreencel): pedido e adiado
  em 30/out/2026 por falta de dado. As etapas só começaram a contar nesse dia, com
  `eventos_funil` em 0 linhas, ~17 visitas/dia e 8 leads no total. Reabrir com o
  "Onde as pessoas param" do painel, quando houver pelo menos 30 `form_inicio`: só vale
  mudar o formulário se muita gente começa e não envia.
- **Anúncios da Meta parados desde 14/10/2026** (as visitas caíram de
  ~350/dia para ~3). E de 11 a 13/10 vieram ~1.000 visitas de anúncio e
  nenhum lead — o quiz e a gravação foram testados e funcionam, então a
  conversa é público/oferta, não técnica.
- **Depoimentos reais** ainda não subiram — a seção segue vazia por regra.
- **Proteção anti-spam** no endpoint público de escrita: adiada de
  propósito pelo Jimmy.
- **`/blog`** em Markdown para o cluster de SEO: não começado.
- **Públicos da Meta** criados na conta `1403817359857284`: "Visitantes do
  site" e "Lead - completou o quiz", ambos 180 dias. Uso correto:
  incluir Visitantes e **excluir** Lead no conjunto de anúncios. Ainda sem
  volume — só faz sentido depois de rodar tráfego frio por algumas semanas.
- **Posse da conta de anúncios**: a `1403817359857284` ainda é "propriedade
  individual"; a transferência para a Fennergy esbarrou no limite de contas.

## Armadilhas já pagas (não repetir)

- **Clone do repositório**: manter fora de pastas sincronizadas/montadas.
  Dentro de mount o git falha em lock/unlink.
- **DELETE bloqueado por RLS volta 204**, não erro. Sempre usar `.select()`
  para confirmar que apagou de verdade.
- **Database Webhooks não existem neste projeto** (sem schema
  `supabase_functions`). A notificação sai por trigger com `pg_net`.
- **Secrets da Edge Function só valem no próximo deploy.** Mudou secret ou
  código, faz deploy — senão a versão antiga continua rodando.
- **O navegador do Jimmy bloqueia `fbevents.js`.** Testar pixel ali dá
  falso negativo; usar outro navegador/dispositivo.
- **"Recebido pela última vez" no Gerenciador de Eventos ignora o filtro de
  data.** Já gerou diagnóstico errado uma vez.
- **SQL Editor do Supabase pede confirmação** ("Potential issue detected")
  para qualquer `drop`, `revoke` ou `delete`, mesmo `drop policy if exists`
  numa tabela nova. É aviso genérico, não erro: ler o SQL e confirmar.
- **Colar código no editor do Supabase**: `pbcopy` sem `LANG=en_US.UTF-8`
  grava o texto como Mac Roman e os acentos viram "√ß√£o". Isso quebra
  comparações como `"Hoje não consigo investir"` sem dar erro nenhum.
  Antes de clicar em "Deploy updates", conferir se não há "√" no código.
  O botão fica embaixo do editor e só aparece depois que o código muda.
- **Montagem das mensagens de aviso**: linha opcional ausente é `null`,
  linha em branco é `""`. Filtrar com `Boolean` apaga as duas — foi assim
  que os avisos perderam o espaçamento sem ninguém notar.
- **Perguntas condicionais no quiz**: indexar sempre `fluxo()`, nunca
  `PERGUNTAS` direto.

## As portas de contato (e qual grava lead)

**Regra (27/12/2026, pedido do Jimmy): ninguém fala com o Jimmy pelo site sem antes deixar
o pré-cadastro.** Um lead chegou no WhatsApp dele "sem ter visto nada"; tinha vindo do botão
flutuante da home, que era um link `wa.me` puro (14 cliques em 30 dias, nenhum virou lead no
painel). Não criar botão, link ou atalho novo que abra o WhatsApp do Jimmy antes de o lead
estar gravado, em nenhuma página dele.

| Caminho | Grava em `leads`? | O WhatsApp abre quando |
|---|---|---|
| Quiz completo | sim | no resultado, depois de gravar |
| Cadastro direto ("Já decidi") | sim | na tela "Recebido" |
| Botão flutuante `#float-wa` (home) | sim, desde 27/12/2026 | na tela "Recebido" |
| "Perguntar a condição especial" `#wa-condicao` (home) | sim, desde 27/12/2026 | na tela "Recebido", com a pergunta pronta |
| Botão flutuante da página de transição energética | leva à home com `?falar=1` | idem |

Como funciona na home: os dois botões levam `data-contato` ("flutuante" ou "condicao") e
abrem a janela `#cdmodal` com a etapa `#cd-antes` na frente: botão para assistir à animação
de abertura (opcional, mesma decisão da janela de integradores em 21/12), o valor da licença
e a marca **obrigatória** "Sei que a licença custa R$ 1.997 por ano". Só depois aparecem os
campos. O lead sai como `tipo: "direto"` com `investimento` = "Ciente da licença de R$ 1.997
por ano · quer saber a condição especial" (ou "· pediu para conversar pelo botão do
WhatsApp"); a função `whatsapp` já mostra essa linha com "✅" no aviso, e `video_pct` diz o
quanto da animação a pessoa viu. O cabeçalho do aviso continua "CADASTRO DIRETO — pessoa
decidida" (a função não foi mexida): quem só quis conversar se reconhece pela linha "✅".
Os eventos `whatsapp_click` e `condicao_click` continuam contando o toque no botão;
`cadastro_direto_ciente` conta quem marcou a licença.

`?falar=1` na home abre essa janela sozinha (é o destino do botão da página de transição).
"Já decidi" e cadastronaigreen.com.br seguem direto para os campos, sem a etapa de antes.

**Espelhos de licenciado: não mudou.** O botão flutuante e o da licença continuam abrindo o
WhatsApp do próprio licenciado (o link do bloco `lic:condicao` é escrito pelo `build.js`), e
`msgFlutuante()` ainda acrescenta a linha `— vim de: <utm ou referrer> · <página> · <device>`.
A etapa `#cd-antes` existe no HTML do espelho, mas nunca abre (`if(!LIC)`).

Sobra conhecida: em `/agendar`, se não houver horário livre em 14 dias, aparece um link de
WhatsApp. A pessoa já preencheu os dados e marcou a licença nesse ponto, mas nada foi gravado.

## Quem chama o lead (31/out/2026)

Copiado do igreencel, onde o aviso "a Débora vai te chamar deste número"
melhorou muito a taxa de resposta. Depois do cadastro, a página diz **quem**
vai chamar e **de que número**, e manda desconsiderar qualquer outro contato.

- `home.html`: `QUEM_CHAMA` na configuração editável ({nome, curto, papel,
  numeros}); `avisoQuemChama()` monta o bloco `.quem` e entra nos dois
  resultados do quiz (apto e sem investimento), depois dos botões. Jimmy:
  só o (48) 99106-7007 desde 01/01/2027 ("quero receber tudo no final 7007";
  antes o (47) 98809-2413 aparecia como "também pode vir"). Nos
  espelhos (`ANP_LIC`, que agora leva `nome_completo`) o bloco nomeia o
  licenciado e só o número dele; os números do Jimmy ficam na linha
  `var QUEM_CHAMA_NUMEROS = [...]`, que o build esvazia no espelho (senão a
  trava `conferirEspelho` para o build). É fixo de propósito: **não** segue o
  `whatsapp_destino` do painel, porque esse campo diz quem recebe o lead, não
  quem chama.
- `integradores.html`: bloco estático `#ok-quem` dentro de `#form-ok`, mesmo
  texto e números do Jimmy. `hidden` quando o lead **não** foi gravado
  (`ok` falso): sem gravação não há quem chamar, e o título já pede para a
  pessoa chamar.
- Mesmo padrão no querocarregador (`src/components/QuemChama.tsx`) e no
  tinderdocarregador, também só com o 7007.

## Painel de resultados (30/out/2026)

Pedido do Jimmy, tomando o painel do igreencel.com.br como régua. No topo da
tela de leads do `/admin`, valendo para home, integradores, transição e espelhos:

- **Período** (Hoje, 7, 30, Tudo; padrão 30) e **página**. Valem para números e
  lista; a busca procura em todas as datas.
- **Fila:** "N leads esperando contato · o mais antigo há X", de qualquer data;
  o botão filtra status novo, mais antigos primeiro.
- **Seis números:** visitantes, leads, visita → lead, chamados, ganhos e mediana
  do 1º contato. Os de leads são somados na tela, para mudarem com o status.
- **Onde as pessoas param:** etapas por página (`ETAPAS`, `A_PARTE` em admin.html),
  com o selo "maior queda" (a partir de 5 pessoas na etapa anterior).
- **Por anúncio:** visitas e leads pela chave fonte + campanha + conjunto + anúncio.
- **Chamar** em cada lead: mensagem pronta (`linkChamar`) e, se o status é novo,
  passa para contatado e grava `contatado_em`. Sem isso o número de chamados não
  reflete o trabalho: em 30/out os 16 leads estavam todos como novo.
- Atualiza sozinho a cada minuto, menos com anotação em edição.

Banco: `db/15-resultados.sql` (`visitas.utm_term/utm_content`, tabela
`eventos_funil`, função `resumo_resultados`). Os sites marcam etapas por
`marcarFunil`, uma por sessão, só dos eventos em `ETAPAS_FUNIL`; o nome do evento
é a mesma coisa que o `track` usa. Sem a migração: a visita grava sem os campos
novos e o painel usa `resumo_visitas`, sem etapas nem anúncios. Aplicada em 30/out/2026:
os anúncios e as etapas só existem daí em diante.

Comparar com cuidado: chip grátis e licença de R$ 1.997 não convertem igual.
Linha de base de 30/out/2026: igreencel 260 visitas e 49 leads (18,8%);
integradores 251 e 8 (3,2%); home ~3.900 e 6 (0,15%, quase tudo anúncio frio).

## Apresentação completa na home (30/out/2026)

Pedido do Jimmy: a apresentação completa (Vimeo 1232661752, "Outubro de 2026",
38 min, 16:9) entrou na seção `#apresentacao` da home, ao lado do resumo de 5 min
que já estava lá (`video_apresentacao`, vertical). Chaves novas no `site_config`:
`video_completo` e `video_completo_formato`, editáveis na aba Conteúdo do painel
(campo "Vídeo da apresentação completa"). Se ele gravar uma versão nova por mês,
é só trocar o link no painel.

- **Duração automática:** `capaDoVimeo` passou a devolver também `duration` do
  oEmbed; `montarVideo` põe o selo `.vslot__dur` ("38 min") no cartão e preenche
  qualquer `[data-dur-for="<id do slot>"]` da página (as legendas da seção). Nada
  de duração escrita à mão no HTML: trocou o vídeo, troca o número. YouTube não
  informa duração pelo oEmbed, então o vídeo da pirâmide fica sem selo.
- **Mês da gravação:** a legenda da completa mostra "outubro de 2026 · 38 min",
  com o mês vindo de `upload_date` do oEmbed (`[data-mes-for]`, `mesLegivel`).
  Motivo: o vídeo é amarrado ao mês (campanhas de Conexão Green, Telecom e
  Seguros, "dia 20 de outubro", recuperar a licença em 10 dias) e traz simulações
  e promessas de ganho ("50 a 100 mil por mês", "mais de R$ 300 mil por mês").
  É conteúdo dele, falado em vídeo; **nenhum desses números vai para o texto do
  site**, e a legenda avisa que as condições vigentes são confirmadas na
  conversa. Transcrição com tempos feita em 30/10/2026 (mlx-whisper), roteiro
  na memória do Claude; o vídeo diz "R$ 1.997 por um ano" aos 27:57, igual ao FAQ.
- **Layout:** `.apres-grid` com a completa (16:9) à esquerda e o resumo (9:16) em
  24% à direita, alturas quase iguais a partir de 860px; empilhados no celular.
  `.apres-grid .vslot{width:100%}` é obrigatório: numa coluna flex, o
  `margin-inline:auto` do vertical encolhia o cartão a 2px.
- **Player:** o `embutir` passou a mandar `dnt=1` ao Vimeo (como integradores) e a
  só tratar como código de vídeo não listado o `vimeo.com/ID/CODIGO` ou `?h=`;
  antes, `?share=copy` do link copiado virava `h=share`. O CTA de cadastro dentro
  do player (`cta_video_*`) vale para o resumo e para a completa.
- **Menu:** ganhou "Apresentação" entre "Quem acompanha" e "Perguntas" (cabe a
  partir de 940px, onde os links aparecem).
- Política de Privacidade, item 8: parágrafo "Vídeos da página principal" (Vimeo com
  dnt, YouTube sem cookies, consulta pública de capa/duração ao abrir a página).
- Corrigido de passagem: o quiz dizia "Seis perguntas rápidas" e tem sete (oito
  para quem responde que não consegue investir).
- **19/12/2026:** o Jimmy pediu a completa de dezembro no lugar da de outubro:
  `https://youtu.be/CnqLnusmTvg` ("Apresentação oficial iGreen Energy · Dezembro
  2026"). A troca é no campo do painel (`video_completo`, formato 16:9). Como é
  YouTube, `montarVideo` lê o **mês no título** pelo oEmbed do YouTube
  (`mês + ano`, com ou sem "de") e preenche `[data-mes-for]`; sem mês no título, a
  legenda fica sem mês. O YouTube não informa duração: o selo de minutos some.
  Vídeo do Vimeo segue como antes (mês de `upload_date`, duração no selo).

## Como retomar no Claude Code

```
git clone https://github.com/jimmyfenner/anovaprofissao.git
cd anovaprofissao && npm i -g @anthropic-ai/claude-code   # se ainda não tiver
claude
```

O `CLAUDE.md` é lido automaticamente. Primeira mensagem útil: pedir para
ler este arquivo inteiro e listar as pendências acima antes de propor
qualquer coisa.

## Remodelagem "faróis" da home (19/12/2026)

Pedido do Jimmy: quem chega viu **o carro dele na rua** (um Volvo com "A Nova
Profissão") e quer saber que profissão é essa. A home antiga "entrava com tudo antes
da hora" e não gerava curiosidade. A nova abre no escuro e só explica depois do play.

**Ordem da página:** hero (faróis) → `#pergunta` (quatro quadros) → `#video` ("Dê o
play.") → `#ecossistema` (abre com o cartão grande da recarga) → `#mobilidade` → `#lideranca` → `#piramide` →
`#jimmy` (com `#ferramentas`) → `#licenca` → `#apresentacao` → `#avaliacao` (quiz +
"para quem não é indicada") → `#depoimentos` → `#perguntas` → fechamento → rodapé.
Saíram as seções `#atividade`, `#formas`, `#clientes` e `#depois` e a prova das 6.900
pessoas. Em 19/12/2026 saiu também `#ja-paga` (o extrato mensal que virava de lado):
ele achou que a ideia já fica subentendida nos quadros de recorrência, "mais bonitos". O botão do menu é "Valor da licença".

- **Hero:** letreiro "A NOVA PROFISSÃO" em Hepta Slab espaçada (alusão ao letreiro da
  Volvo, sem usar marca nem logo dela) sobre fundo preto, com os faróis "martelo de
  Thor" quase apagados. O trilho `#trilho` tem altura extra e a cena `#cena` fica
  presa; a rolagem escreve as variáveis `--m`, `--f1`, `--f2` e a opacidade das três
  camadas (`farol-on`, `farol-alto`, `farol-luz`, com versões `-m` para celular):
  primeiro acendem os faróis, depois aparece o carro e entram "Todo mundo já faz," e
  "mas você AINDA não ganha nada com isso." Sem JS ou com movimento reduzido, a cena
  já nasce acesa. O carro é ilustração gerada (frente inspirada no EX60), e o rodapé
  diz que o veículo e a chave não são produto da iGreen nem indicam vínculo com
  montadora. O aviso de site independente continua no hero (`<!--lic:ctx-->`) e no
  rodapé.
- **Convite a rolar (`#role`, 2ª versão em 19/12/2026):** era o texto "Role para
  acender" no pé da cena e o Jimmy mandou um print do iPhone com ele escondido atrás
  da barra de endereço; pediu "algo mais intuitivo, tão elegante quanto e que deixe
  claro que é pra rolar", e mais para cima. Agora fica logo abaixo dos faróis (a
  posição sai de `--carro-top` e `--carro-w`): no toque, um anel de luz sobe por um fio
  e o texto diz "Deslize para cima / para acender"; com mouse
  (`hover:hover` + `pointer:fine`), vira a rodinha no pé da tela e diz "Role a
  página". É um `<button>`: tocar nele rola a cena sozinha até as duas frases, e
  qualquer gesto da pessoa interrompe. Some quando a rolagem começa (classe `.rolou`).
  **Nada importante no pé da cena em celular:** medido no print (iPhone de 440 × 956),
  o Safari novo dá `100svh` igual à tela inteira, a página começa 61 px abaixo, e a
  barra de endereço flutua por cima de uns 145 px do pé da cena até a pessoa rolar.
  Por isso as duas frases também sobem em celular alto (`min-height:740px`).
- **Pergunta:** "E se você recebesse comissão quando pessoas e empresas pagam a
  conta de" + quatro quadros numerados: energia, celular, recarga de carro elétrico,
  e seguro? Imagens em `media/home/`: `energia.webp`, `celular.webp` (a tela mostra
  um print do canal dele no YouTube; `celular-neutro.webp` para os espelhos),
  `recarga.webp` (eletroposto oficial montado sobre cenário gerado) e `seguro.webp`
  (chave de carro na mão, pedido dele).
- **Vídeo de abertura:** a animação desenhada (`video_hero`). A página mede quanto
  foi assistido (só Vimeo): guarda no aparelho os segundos que tocaram
  (`localStorage anp_abertura_visto`, só números), marca no funil `video_play`,
  `video_25`, `video_50`, `video_75`, `video_90` e `video_fim`, manda
  `leads.video_pct` junto com a avaliação e com o cadastro, e acrescenta "assistiu
  X% do vídeo de abertura" no rodapé das mensagens de WhatsApp. Pular para a frente
  não conta. Perto do fim (80%) aparece no player o botão "Ver quanto custa a
  licença" (`video_ver_licenca`). No /admin › Resultados, a tabela `#r-video`
  ("Vídeo de abertura": pessoas, % das visitas e % de quem deu play) e a linha
  "Vídeo de abertura" no cartão do lead. Política de Privacidade atualizada.
- **Nomes dos produtos na comunicação** (pedido dele): "Assinatura de energia mais
  barata" (Conexão Green), "iGreen Telecom (operadora móvel)", "Seguro automotivo
  mensal" (Conexão Seguros), "Mercado Livre de Energia" (Conexão Livre) e "Venda de
  energia solar" (Conexão Placas). O card de solar deixa claro que tudo antes dele é
  cadastro com benefício na conta do cliente, e que ali é a venda do sistema físico
  no telhado, única sem recorrência. Os nomes oficiais ficam só no FAQ, por causa da
  busca. As opções do quiz não mudaram (são gravadas em `leads`).
- **Licença (`#licenca`):** R$ 1.997 por ano à vista ou 12 parcelas de R$ 197,41 no
  cartão (Connect Full), nunca "investimento único". Abaixo, o convite: "pergunte
  qual é a condição especial que eu tenho" (evento `condicao_click`). Desde
  27/12/2026 o botão não abre mais o WhatsApp: abre o pré-cadastro, e a pergunta
  pronta só vai no WhatsApp depois dele (ver "As portas de contato"). A condição em
  si não é escrita no site: ele diz na conversa.
- **Ferramentas (`#ferramentas`):** "Ferramentas que eu mesmo criei para facilitar o
  seu dia a dia", com oito itens reais (página com o nome do licenciado, painel de
  contatos, apresentação pronta, biblioteca e aulas, mapa de captação, regras por
  distribuidora, sala de apresentação online, captação de clientes de energia). São
  da equipe, não vêm com a licença e não são sistemas oficiais da iGreen: a nota
  embaixo diz isso. Só entra ferramenta que existe.
- **Sistema visual:** `--ink #050607`; luz fria `--luz #EAF3FF`, `--luz-2 #BCD8FF`;
  verde `--credit #21CA70` só em dinheiro e no botão do WhatsApp; botão principal em
  pílula clara. Fontes Hepta Slab (`--marca`), Archivo Largo (`--display`, esticada) e
  Outfit (`--body`), declaradas e pré-carregadas no próprio `home.html`
  (`FONTES_HOME` no build tira a Raleway). Caixas em vidro por um seletor único
  (`.stmt,.card,...,.num,.ganho`), separadores `.rule` em linha de luz, entrada
  `.reveal`/`.armed`.
- **/agendar da home:** mesma pele, por um `<style>` dentro de `<!--so:home-->` em
  `agendar.html`. O da página de integradores não leva essa pele: tem o próprio bloco
  `<!--so:integ-->` (leitura mais fácil), que começa na mesma linha em que o da home fecha.
- **Imagem de compartilhamento:** `media/og/home.jpg` refeita no mesmo visual
  (carro + "Todo mundo já faz,").
- **De onde vieram as imagens:** 17 imagens geradas na Higgsfield (Nano Banana, 2K;
  12,75 créditos no total). O que tem produto real é montagem por script, em
  `/Volumes/Sandisk/Claude/anovaprofissao-remodelagem/`: `tela_celular.py` (print na
  tela do celular), `recarga.py`, `mobilidade.py` e `og/og.html`. Os brutos estão em
  `bruto/` e os finais em `web/`.
- **De quem são as contas (19/12/2026):** a pergunta de abertura virou "toda vez que
  os **seus clientes** pagam a conta de…" e, sob os quatro quadros, a frase `.ese__de`
  ("A comissão não vem do que você consome…"). `#ecossistema` abre com três caixas
  (`.papeis`): quem paga (o cliente), o que você faz (apresenta, cadastra e acompanha)
  e quem recebe (você, pelos seus clientes e pelos da equipe comercial), mais a linha
  "A sua comissão não depende do seu consumo". Celular e seguro têm a lista `.porque`
  ("Por que o cliente escolhe"). Duas perguntas novas no FAQ: "Preciso contratar os
  serviços para ganhar comissão?" e "O cliente paga alguma coisa para ter o desconto
  na conta de luz?". A frase do hero ("Todo mundo já faz…") é dele e ficou. A
  animação de abertura foi conferida pela transcrição
  (`studio/projetos/Animação/transcricao/transcript.md`) e já fala de clientes e de
  equipe, sem consumo próprio.
- **Recarga em destaque (`.prod--recarga`, 19/12/2026):** ele não viu a recarga entre
  as receitas e pediu "um destaque bem grande, porque esse produto é muito importante,
  tem sido destaque na empresa". É o **primeiro cartão** de `#ecossistema`, de ponta a
  ponta, com a foto oficial do eletroposto (`/media/home/recarga.webp`), o selo "Em
  destaque", o título "Você vende o eletroposto uma vez. A comissão volta a cada
  recarga." e o quadro grande (`.rc--grande`): contagem enorme em verde e 24 raios que
  acendem, cada um uma recarga paga no eletroposto vendido pelo licenciado. O cartão
  leva a `#mobilidade` (evento `eco_mobilidade`), onde ficam os percentuais. Não
  rebaixar a recarga para um cartão comum nem tirá-la do topo da lista.
- **Quadro de recorrência (`.rc`, 19/12/2026, pedido dele: "animações mostrando ter
  renda recorrente em todos os produtos", "com exceção da venda de placa solar"):** no
  pé de cada produto de `#ecossistema` que tem recorrência (energia, celular, seguro,
  mercado livre), no cartão grande da recarga e na caixa "Em cada recarga" de
  `#mobilidade`. "1 cadastro → comissão todo mês": doze pontos (J a D) acendem um a
  um, cada um é uma conta paga pelo cliente, e a contagem verde de comissões sobe até
  12; depois apaga e recomeça. Na recarga os pontos não têm mês (`.rc--semmes`); o
  quadro grande usa `data-passo` para o ritmo. **A venda de energia solar não tem
  quadro**: é a exceção, e o cartão segue com a etiqueta "Venda única: a
  comissão não se repete". A caixa "Na venda do eletroposto" (10%, uma vez) e o iGreen Club (não é
  fonte de renda) também ficam sem. Não desenhar animação de "comissão uma vez": existiu
  por minutos e saiu. **Nada de percentual nem de R$ no quadro**, só a palavra
  "comissão"; a nota da seção diz que é ilustração, não promessa de ganho. Sem
  JavaScript ou com "reduzir movimento" fica o quadro final (tudo aceso). Roda só
  com o quadro na tela. O fio antigo da mobilidade (`.rec`) saiu.
- **Liderança (`#lideranca`, 19/12/2026):** pedido dele: "Destaque a liderança,
  deixando claro que é possível ser líder de uma equipe comercial própria com ganhos
  ilimitados." Seção própria entre `#mobilidade` e `#piramide` (antes da objeção), com
  link "Liderança" no menu e no rodapé. Título "Você pode liderar a sua própria equipe
  comercial."; desenho **em órbitas** (`#orb`, nunca de cima para baixo em triângulo):
  VOCÊ no centro, 1ª órbita os seus clientes, 2ª os licenciados da equipe comercial
  (cada um com os próprios clientes girando em volta), 3ª a equipe deles, que some no
  escuro ("sem limite de profundidade"). Cada conta paga solta uma ficha verde que vai
  ao centro; se o cliente é de alguém da equipe, a ficha passa antes pelo licenciado
  dele, que também recebe. A contagem "comissões chegando até você" **não zera**: é a
  ideia de sem teto. Depois vem a caixa verde `.teto` ("Sem teto / Ganhos ilimitados")
  e três passos (atender os clientes → formar a equipe comercial → liderar).
  **"Ganhos ilimitados" é expressão pedida por ele e aparece sempre como "sem teto"**
  (sem limite de clientes, de pessoas na equipe nem de profundidade), nunca com R$,
  percentual, nome de qualificação ou prazo; a nota da seção e o FAQ dizem que
  ilimitado não é garantido e que liderar é opcional, o que mantém a regra 3 (nenhuma
  promessa de renda). GP, GI e royalties não são citados aqui: linguagem de leigo, os
  royalties seguem só na pergunta própria do FAQ. Duas perguntas novas: "Posso ter a
  minha própria equipe comercial?" e "Existe limite para os ganhos?" (FAQ com 20).
  Sem JavaScript ou com "reduzir movimento" fica o desenho parado, com as três órbitas
  à mostra e sem a contagem. Roda só com o desenho na tela. Com sete links, o menu do
  topo só abre a partir de 1100 px (antes 1040) e fica mais junto até 1180.
- **Como editar daqui para a frente:** `home.html` do repositório é a fonte. O
  `montar.py` daquela pasta montou a página a partir da home de 18/12 (commit
  `649a44f`) e só serve para refazer do zero; editar o `home.html` direto.

## Para quem chega pelo carro sem dinheiro nem emprego (21/12/2026)

O Jimmy pediu uma leitura do site como uma pessoa que viu o carro, quer muito trabalhar e não
tem oportunidade. Das sugestões, ele aprovou estas (o resto ficou de fora de propósito):

- **Dados do cadastro continuam todos no teste.** Decisão dele: precisa de tudo para o
  pré-cadastro na iGreen. O último passo só ganhou a explicação `por` ("Peço tudo de uma vez
  porque são os dados que a iGreen Energy exige…", o kit vai para o endereço, nada é cobrado
  ali). Não tirar campos dali.
- **Canal abaixo do preço** (`#lic-espera`): "Ainda não dá para começar?" com o canal do
  WhatsApp (`link_grupo` do painel; no espelho, o da ficha do licenciado). Nasce `hidden` e
  `mostrarCanal()` abre só se houver link https. Evento `grupo_espera_click_licenca`.
- **Conta de exemplo da energia** (`#conta-exemplo`, dentro de `#licenca`): conta de R$ 300 →
  R$ 12/mês (GP 4%, PRO) ou R$ 6 (2%, sem PRO); 14 clientes (ou 28) pagam a licença
  (R$ 1.997 / 12 = R$ 166,42); a comissão começa no primeiro boleto pago pelo cliente, e o PRO
  pode receber metade antes (recorrência garantida). Explica PRO em uma linha. Números do
  Manual vigente, os mesmos de `/apresentacao`; é a segunda exceção, pedida por ele, à regra de
  não pôr percentual na home. Mudou manual ou preço, refazer a conta (o comentário no HTML tem
  o cálculo).
- **Opção "Estou sem trabalho e preciso de renda"** na pergunta do objetivo. Antes de seguir, a
  pessoa lê o aviso "isto não é um emprego" (`aviso` na pergunta, `renderAviso`, evento
  `quiz_aviso_emprego`) e escolhe entre continuar e trocar de opção. O resultado usa
  `fraseObjetivo()` ("você quer construir uma renda própria") e ganha a frase "na conversa eu te
  mostro por onde começar para os primeiros ganhos virem o quanto antes". **Nada de dizer que a
  renda demora a começar** (Jimmy: "Tem formas de fazer ótimos ganhos desde o primeiro mês"); o
  aviso fala só de não ter salário nem valor garantido. Gravada como está em `leads.objetivo`
  (texto livre, sem migração).
- **Contagem do teste:** só as seis perguntas fixas contam ("Pergunta 1 de 6"); a condicional
  aparece como "Mais uma pergunta" e o formulário como "Último passo". O texto diz "Seis
  perguntas rápidas e, no fim, os seus dados".
- **Pix ou cartão de crédito** (só esses, a iGreen não aceita boleto): sob o preço, no FAQ
  "Quanto custa começar?", na pergunta do investimento e no /agendar.
- **/agendar:** o passo 1 diz que a reunião é por vídeo no Google Meet, que abre no celular ou no
  computador. **Não existe reunião por chamada no WhatsApp** (Jimmy: "Tudo é Google Meet na minha
  agenda. No WhatsApp é mensagem de texto normal"): não oferecer.
- **Palavras de quem está de fora** (pedido dele): o menu e a sobrancelha dizem "Serviços" em vez
  de "Ecossistema" (o `id` continua `#ecossistema`); "licenciado" é explicado no lede da seção
  ("trabalhar por conta própria, levando estes serviços a clientes") e no FAQ "O que faz um
  licenciado"; eletroposto = "ponto de recarga de carro elétrico"; Mercado Livre de Energia "não é
  o site de compras"; "prospectar" virou "procurar clientes", "carteira" virou "clientes" ou
  "clientela", "qualificação" virou "nível no plano de carreira" ou "metas do mês"; "vira
  recorrência" virou "gera comissão que se repete"; royalties ganharam a explicação no FAQ; Vibra
  = "a antiga BR Distribuidora". As letras miúdas e a nota legal seguem com o vocabulário formal.
  Texto novo segue a mesma linha.
- O depoimento do Pedro Mendonça (com erros de digitação) mora na tabela `depoimentos`: a
  correção é no /admin, não no código.

## Mobilidade elétrica na home

Desde 19/12/2026 a mobilidade tem **seção própria** (`#mobilidade`, logo depois de
`#ecossistema`) e é um dos quatro quadros da pergunta de abertura ("recarga de carro
elétrico", antes de "e seguro?"). Pedido do Jimmy: "Coloque a parte de mobilidade
elétrica em evidência. Traga números e destaque a recorrência que isso pode gerar." e
"a recarga de carro elétrico também gera recorrência". O card `.prod--destaque` do
ecossistema saiu.

O que a seção mostra, e de onde vem cada número (todos já estavam nas apresentações
dele; conferir antes de atualizar):

- **Mercado (atualizado em 19/12/2026, a pedido dele: "fala de agosto, a gente já está
  em dezembro"):** **+492 mil** eletrificados leves emplacados de janeiro a novembro de
  2026 (492.889; mais que o dobro de 2025 inteiro, 223.912) e **21,6%** das vendas de
  carros novos em novembro/2026 (9,3% um ano antes). Fonte: nota da ABVE de dezembro/2026
  ("Produção nacionalizada… chega a 41% do total em novembro"), ABVE Data + Fenabrave,
  sem micro-híbridos (com eles a imprensa publica 559 mil e "1 em cada 5": não misturar).
  Dezembro só sai em janeiro/2027; a ABVE projeta cerca de 537 mil no ano. Quando sair,
  trocar pelo ano fechado. **+500 pontos de recarga** comercializados pela iGreen Mob,
  entre ativos e em instalação: número que ele passou em 19/12/2026 (antes eram os 339
  eletropostos do painel da live de 20/11). A fonte fica escrita embaixo. Os decks
  (`apresentacao/` e `apresentacao-integradores/`) ainda trazem os números antigos.
- **Duas formas de ganhar, lado a lado:** "Uma vez" (10% na venda do eletroposto) e
  "Todo mês" (2% + 2% em cada recarga: 2% do eletroposto que você vendeu e 2% do
  motorista que você conectou), com o exemplo "recarga de R$ 100 = R$ 2 para você".
  Os percentuais são do Manual de Negócio vigente e entraram **por pedido dele**; é
  a exceção à regra antiga de não pôr percentual no site. Mudou o manual, corrige
  aqui. A nota embaixo diz: licenciado PRO, ao menos 1 eletroposto ativo como direto,
  "não é promessa de ganho".
- **Modelos:** Mob 7 kW (até 5 carros por dia), Mob Fast 7 + 40 kW (até 30), Mob
  Ultra Fast 80 kW (até 43). A capacidade é o limite do equipamento, e a nota diz
  isso. **Preço de cada modelo e a divisão da receita da recarga (82/10/8) ficam
  fora da home.**
- **Foto:** `media/home/mobilidade.webp`, montagem com as fotos oficiais dos três
  modelos (script `mobilidade.py`). IA nunca desenha o eletroposto, o cabo ou o
  conector: só o cenário é gerado.

Nenhuma marca de carregador e nenhum concorrente. Para quem já trabalha com energia,
o link `eco_integradores` leva ao querovendercarregador.com.br.

Aparece também: quadro 03 da abertura, lista do fechamento, opção do quiz
(`solucao`) e FAQ.

## Vídeos do canal na home (28/12/2026)

Pedido do Jimmy: "embeddar os últimos vídeos relevantes do meu canal", aqui com os
"focados em licenciamento". Seção `#videos`, entre os depoimentos e as perguntas.

- **Lista escolhida, em `dados/videos.json`**, montada no build (`listaDoCanal`): a home
  mostra os cinco primeiros já no ar, um grande e quatro em linhas. Capas em
  `media/canal/<chave>.webp` (960 px) e `<chave>-m.webp` (352 px). Vídeo novo entra em
  cima com `studio/tools/video_no_site.py anovaprofissao …`; `desde` segura o vídeo
  programado no YouTube (vai escondido no HTML e o script solta na hora). Não apagar os
  antigos: o /admin usa os títulos.
- **O que não entra:** valor de ganho no título, no resumo ou na capa (a capa de
  `vendareal` teve a caixa da comissão retirada), treinamento interno com conversa de
  bastidor, concorrente, CredMiner/LQX e cripto. A "Apresentação completa" (56 min) já
  tem lugar próprio na seção `#apresentacao`.
- **Toca no `#vmodal`** da página. Depois de um minuto assistido aparece "Ver quanto
  custa a licença". A contagem conversa com o player por mensagens, sem baixar código do
  youtube.com, para o modo sem cookies da Política continuar valendo.
- **Medição:** `canal_play_<chave>`, `canal_viu_<chave>` (metade) e `canal_ver_licenca`,
  em /admin › Resultados › À parte. Os títulos entram no painel pelo marcador
  `/*@@CANAL@@*/[]`.
- **Espelhos dos licenciados:** a seção e o atalho do rodapé saem (`lic:canal` e
  `lic:canal-rodape`), porque os vídeos chamam para os links do Jimmy.

## A nota da Vibra na S&P (29/12/2026)

Pedido do Jimmy: nos três sites (anovaprofissao, querovendercarregador e querocarregador) tem que
constar a nota da Vibra na S&P e a lista das empresas brasileiras com a mesma nota ou maior.

- **Fonte:** PDF que ele mandou, "S&P Global Ratings Latin America Global Scale Ratings List", de
  27/12/2026. No trecho do Brasil há 58 empresas e 20 instituições financeiras (78); 11 têm BBB- ou mais.
- **A nota da Vibra é BBB-, com o sinal de menos.** Ele falou "BBB"; o site mostra BBB- e diz "dentro da
  faixa BBB". Não escrever só "BBB" como se fosse a nota: a S&P separa BBB de BBB-.
- **Onde aparece:** `#nota-vibra`, logo depois da caixa que mostra a Comerc e a Vibra, em `#piramide` da
  home (e nos espelhos) e em `#quem` da página de integradores.
- **Como atualizar:** `dados/notas-sp.json` (lista inteira e data). O build (`colarNotaSP`) preenche os
  marcadores `<!--sp:...-->` das duas páginas e para se faltar algo. Testes em `tests/notas-sp.test.mjs`.
  O querocarregador tem a mesma lista em `src/data/notasSP.ts`: mudar nos dois.
- **A nota é da Vibra**, não da iGreen Energy, e o texto embaixo da lista diz isso. Não tirar.
- **Página de integradores:** o bloco foi escrito sem investimento, crédito, juros, dívida, ações e B3,
  por causa do Google Ads (ver "Termos com cara de serviço financeiro"). Mesmo assim, nota de agência
  tem cara de serviço financeiro: se um anúncio voltar a ser limitado por isso, este é o primeiro
  bloco a olhar.
- O Aviso Legal cita a nota em "Informações de terceiros".

## Página de integradores — querovendercarregador.com.br (out/2026)

Fonte `integradores.html` (mesmo formato da home: só o corpo, `<title>` e
fontes no topo). O `build.js` publica em `dist/integradores/` e o
`vercel.json` reescreve `/` para `/integradores` quando o host é
`querovendercarregador.com.br` (com ou sem www). Para isso funcionar a home
**não** pode existir como `dist/index.html`: na Vercel o arquivo tem
precedência sobre os rewrites, e o domínio novo mostrava a home (aconteceu
em 16/10/2026). O build gera a home em `dist/home/`, e o `vercel.json` faz
`/` virar `/integradores` nesse host e `/home` nos demais; `/home` acessado
direto redireciona para `/`. O DNS do domínio está na Cloudflare (A para
216.198.79.1 e CNAME `www`, ambos sem proxy), verificado na Vercel por TXT
`_vercel`, porque o domínio já tinha sido ligado a outra conta Vercel. O canônico é esse domínio,
porque é o que vai nos anúncios do Google; `anovaprofissao.com.br/integradores`
continua funcionando como espelho.

Público: integradores solares, instaladores, eletricistas. Assunto: a
**Conexão Mob** (eletropostos, lançamento oficial 20/10/2026, 20h) como
produto novo para a carteira de quem já trabalha com energia. O selo do hero
troca sozinho de "Lançamento oficial" para "lançada em 20/10/2026" depois da
data (`LANCAMENTO` no script).

Regras de conteúdo (as mesmas da home, mais estas):

- Modelos e capacidades (Mob 7 kW / Mob Fast 7+40 kW / Mob Ultra Fast 80 kW; até
  5 / 30 / 43 carros por dia) vêm do material de lançamento e do simulador
  oficial. Os nomes são os do site oficial igreenmob.com.br, decididos pelo
  Jimmy em 19/10/2026 para todos os sites (aqui, transição e QueroCarregador);
  "Lento / DUO / Ultra rápido" do simulador não se usa mais.
  **Preço de cada modelo e percentuais de comissão não vão para a
  página** — ainda "a confirmar" e, no caso da Licença Mob, vender
  participação em SCP com projeção de retorno chama atenção da CVM.
- Nenhuma marca de carregador (nem a que o Jimmy representa) e nenhum
  concorrente.
- O vídeo embutido, desde 22/10/2026, é "Como ganhar com eletroposto sem ter
  carregador" (Vimeo 1238447338, 9:35), com capa e player que só carrega no
  clique (`dnt=1`). Se trocar o vídeo, ajustar também o título da seção e a
  duração na legenda. O antigo (YouTube `tgoz7p85QIY`, 15:47) citava médias
  de ganho por nível e saiu da página.

Termos com cara de serviço financeiro ficam fora desta página (crédito, juros,
investimento, B3/código de ação, relações com investidores, "como ganhar",
"carteira recorrente"): em out/2026 o Google Ads limitou um anúncio por
"Verificação de serviços financeiros", e ele lê texto e destino.

Três momentos (19/10/2026, pedido do Jimmy): a página fala com quem quer
**somar** um produto ao que já vende, com quem viu **as vendas caírem** e com
quem pensa em **mudar de ramo** — nunca "quebrado" ou "desesperado". O bloco
"Em que momento você está?" (`#momento`) leva cada um à sua parte (`#papel`,
`#orcamentos`, `#transicao`) e marca a resposta no formulário. A dor vai com
fatos (Fio B da Lei 14.300, inversão de fluxo, kit a preço de custo), sem
política: nada de governo ou partido, nem em anúncio. A pergunta do formulário
grava na coluna `momento` (já existia, migração 08); o painel mostra, a
mensagem pronta do WhatsApp leva, e o aviso `corpoInteg` mostra a linha.

Corte do Carlos Evangelista (fundador da ABGD, sócio da Vértice) liberado
pelo Jimmy para esta página em 19/10/2026: seção `#carlos`, logo depois da
dor, com o mesmo arquivo da transição (`/media/transicao/te-34-fundador-abgd.mp4`)
e a nota de correção das datas (ele diz "15 de novembro").

Apresentação assistida (28/10/2026, pedido do Jimmy): a página mede quantos
segundos da apresentação do Vimeo a pessoa realmente tocou (pulos não contam;
`player.js` do Vimeo carregado só no clique) e grava a porcentagem em
`leads.video_pct` junto com o formulário (migração `db/14-video-assistido.sql`).
90% ou mais = "assistiu completo": selo "Viu o vídeo" na lista do painel, linha
"Apresentação" no detalhe e no aviso `corpoInteg`. Os segundos vistos ficam no localStorage (`qvc_video_<id>`),
então quem assistiu num dia e preenche no outro continua contando no mesmo
navegador. Sem a API (bloqueador), `video_pct` vai null, nunca 0. Marcos
25/50/75/90 viram eventos `video_NN` do Pixel. Se trocar o vídeo, atualizar
`data-vimeo`, `data-duracao` e a capa. Política de Privacidade: itens 2 e 8.

Sem botão flutuante de WhatsApp (30/10/2026, pedido do Jimmy; a home ganhou a mesma regra em 27/12/2026, ver "As portas de contato"): nesta página todo
contato passa pelo formulário, e o WhatsApp só abre na tela final. A home mantém o dela.

Leads: mesma tabela `leads`, `tipo = 'integrador'` (migração
`db/10-integradores.sql`). Mapeamento das respostas: `experiencia` = o que
faz hoje, `perfil` = quantos clientes já atendeu, `objetivo` = interesse,
`solucao` = "Eletroposto (Conexão Mob) — página de integradores". Se a
migração ainda não rodou, o banco recusa o tipo e a página grava de novo sem
ele; o painel e o aviso reconhecem esses leads pelo texto de `solucao`.
O painel mostra o selo "Integrador" e tem o filtro "Todos os tipos" (quiz,
cadastro direto, integradores) ao lado do de status; a Edge Function `whatsapp` tem o aviso
próprio (`corpoInteg`), publicado em 17/10/2026.

A página só grava no banco a partir dos domínios reais (querovendercarregador,
anovaprofissao, *.vercel.app). Em prévia local ou Artifact o formulário
funciona inteiro, mas não cria lead. Conversão do Google Ads (conta
210-448-8503, "Minerando o Sol"): ação **"Lead integrador
(querovendercarregador)"**, categoria Enviar formulário de lead, primária,
contagem "Uma", criada em 18/10/2026. Tag `AW-10947392047`, rótulo
`mVgkCO79kKEdEK_kj-Qo` (com a letra O). Ficam em `GADS_ID`/`GADS_LABEL` no
script; a tag só carrega nos domínios reais e a conversão só dispara depois que
o banco confirma a gravação do lead. A Política de Privacidade (item 8) descreve
a tag; `ATUALIZADO` foi para 18/10/2026.

**Cadastro direto (20/11/2026).** Pedido do Jimmy: a página tinha muito para ler e os botões
de destaque eram todos de conversa. O botão principal virou **"Quero me cadastrar"** (menu
fixo, topo, depois do vídeo, junto do preço em "Próximo passo" e no fechamento); o formulário
segue em "Me conta o seu momento" (abaixo do topo) e "Quero conversar antes" (fechamento), e a
agenda continua em "Agendar uma conversa". O botão abre a mesma janela da home (nome, e-mail,
WhatsApp, com o preço da licença) e leva ao `LINK_CADASTRO` (o mesmo da home; o painel troca
pela chave `link_cadastro`). O lead grava `tipo` "direto" e `solucao` citando a página de
integradores: o painel mostra "Cadastro direto" e "Integrador", conta na página de integradores
(etapas "Abriram o cadastro direto" e "Foram ao cadastro oficial") e o aviso da função
`whatsapp` diz "integrador decidido". A ida para a iGreen não espera o banco (2,5 s no máximo).
Dispara a conversão do Google Ads "Lead integrador" (depois que o banco grava) e o "Lead" do pixel; a API de Conversões da
Meta continua só para `tipo` "integrador".

**Cadastro direto com os dados da iGreen (06/12/2026).** Primeiro pedido do Jimmy (no mesmo dia
estendido a todos os pontos de captação, ver "Dados do cadastro em todos os pontos de
captação"): a janela do querovendercarregador pede tudo o que o cadastro de licenciado da iGreen pede (nome completo,
CPF, e-mail, WhatsApp, CEP e endereço: rua, número, complemento, bairro, cidade, UF), para ele
fazer o pré-cadastro se a pessoa não fizer. **Não leva mais à iGreen** (o `LINK_CADASTRO` saiu
desta página; a home e os espelhos seguiram no mesmo dia): depois que o banco grava, a janela mostra "Pronto…", quem
vai chamar (Jimmy, (48) 99106-7007, o (47) como alternativo e o alerta de golpe) e o botão
"Quero chamar primeiro" (wa.me com mensagem pronta, evento `cadastro_direto_whatsapp`). Se o
banco recusar, a pessoa vê o erro e tenta de novo; nada vai para o localStorage.
- **Banco (db/33):** colunas `cpf` (11 dígitos), `cep` (8 dígitos) e `endereco` ("rua, número,
  complemento, bairro"); cidade e UF vão em `cidade`/`uf`. O anon só grava; quem lê é o /admin.
  O painel dos licenciados passou a ver essas colunas no mesmo dia, só nos leads da página dele.
- **CEP:** a página consulta o ViaCEP (só o CEP vai para lá) e preenche rua, bairro, cidade e
  UF; se falhar, a pessoa digita. CPF validado pelos dígitos verificadores.
- **Aviso (função `whatsapp`):** quando o lead "direto" tem `cpf`, o aviso é `corpoPreCadastro`,
  com CPF, endereço, cidade/UF e CEP, e o assunto diz "deixou os dados para o cadastro".
- **/admin:** o detalhe mostra CPF, Endereço e CEP e o botão "Copiar dados do cadastro" (bloco
  pronto para colar no cadastro da iGreen); o CSV ganhou e-mail, CPF, CEP e endereço. Em
  Resultados, "Enviaram os dados do cadastro" e "Chamaram você depois do cadastro".
- **Política de privacidade:** cita o CPF, o endereço e o ViaCEP em todos os pontos de coleta
  (`ATUALIZADO` foi para 6/12/2026).

**Leitura mais fácil (19/12/2026).** Pedido do Jimmy: "as mesmas melhorias visuais do
querocarregador.com.br" (os três ajustes do /anuncio de lá, commit `ae0e5f8` daquele repositório,
feitos comparando com o tinderdocarregador.com.br). Primeiro só em `integradores.html`; no
mesmo dia ("Sim, aplicar") o cinza foi também para o `/agendar` de integradores (ver o último
item). O `/agendar` da home não mudou.
- **Cinza mais claro:** `--muted` #B6C3BC (era #9CABA2, 8:1 → 10,5:1) e `--muted-dim` #A3B2A9 (era
  #6F8077, 4,6:1 → 8,6:1). O exemplo dentro dos campos (placeholder) ficou no cinza antigo, para
  não parecer preenchido. Os textos miúdos em frase passaram a 13 px; os rótulos em caixa alta
  continuam com 11 px, como a sobrancelha do querocarregador.
- **Seções em menta:** `.secao-clara` em `#vantagem`, `#mob` e `#como-vender`, alternando com o
  escuro. As variáveis mudam só ali dentro (título hsl(158 100% 6%), apoio hsl(158 57% 22%), verde
  hsl(163 100% 21%), caixas brancas). Não pôr duas seções em menta coladas.
- **Botão secundário claro:** `.btn--ghost` ("Agendar uma conversa") é branco com texto escuro e
  ícone verde; o primário continua o verde do cadastro.
- **Cabeçalho mais opaco** (.96/.92): mais transparente, ele fica cinza sobre a menta.
- Conferido com o axe, fundos achatados no tom mais claro do fundo vivo: nenhum texto abaixo do
  mínimo (307 textos medidos no celular, 312 no computador e a janela do cadastro).
- **Agenda de integradores** (`agendar.html`, bloco `<!--so:integ--><style>` que começa na mesma
  linha em que fecha o `<style>` da home: assim a agenda da home sai byte a byte igual): o mesmo
  `--muted`/`--muted-dim`, o exemplo dentro dos campos no cinza antigo e os miúdos de frase a 13 px
  (passos do topo, dicas dos campos, aviso do CEP, rodapé e o "Voltar ao site" do celular). O botão
  "SOU LICENCIADO" (`parciais/sou-licenciado.js`, só nas duas páginas do querovendercarregador) foi
  junto: texto e link "Não sou licenciado" no cinza novo, o "Conferir" a 13 px e o erro em #F1977E
  (o #F08A6C dava 4,4:1 sobre a caixa). Conferido com o axe em todas as etapas (vídeo, as quatro
  situações do SOU LICENCIADO, dados vazios, com erro e preenchidos, horário escolhido e
  confirmação), no Chromium e no WebKit, celular e computador: 2.020 medidas, nenhuma abaixo do
  mínimo (antes, 104 de 906 no Chromium).

**Confirmação da licença antes do lead (21/12/2026).** Pedido do Jimmy: "pelo menos a confirmação
do valor [...] antes do lead chegar no meu email, ou pelo menos que ele tenha visto o vídeo de
animação". Nos 30 dias anteriores, os 7 leads da página vieram todos da janela "Quero me cadastrar",
com `video_pct` 0: os botões abriam a janela direto nos campos.
- **Janela em duas etapas:** `#cd-antes` mostra a animação da iGreen (a mesma do vídeo de abertura da
  home, Vimeo 1237776863 em `data-vimeo`; a página troca sozinha pelo `video_hero` do painel quando ele
  é do Vimeo), o valor da licença e a marca `#cd-ciente`; só com ela o "Continuar" abre `#cd-dados` (os
  campos de antes, com a linha "Você confirmou a licença Connect Full"). **A marca é obrigatória, a
  animação não**, por decisão do Jimmy em 21/12/2026 ("Deixar opcional"): não oferecer de novo
  tornar a animação obrigatória; só mudar se ele pedir.
- **Formulário** (`#form`): marca `#f-ciente` antes do "SOU LICENCIADO"; sem ela, não envia.
- **/agendar de integradores:** a mesma caixa da licença da agenda da home, no fim da etapa 1; o
  "Continuar" espera vídeo, atuação e a marca, e o pedido `book` leva `ciente_investimento` nas duas
  agendas. **A função `agenda` (versão 10, publicada em 21/12/2026 com o "Pode publicar" do Jimmy)
  recusa sem a marca também na origem integradores** ("Para agendar, marque que você sabe o valor da
  licença: R$ 1.997 por ano.", sem a palavra "investimento") e grava em `agenda_aceite` "Assistiu ao
  vídeo de apresentação (no site | declarou) · Ciente de que a licença de licenciado custa R$ 1.997 por
  ano"; a descrição do evento ganhou a mesma linha da licença que a da home já tinha.
- **No lead:** `leads.investimento` = "Ciente da licença de R$ 1.997 por ano" e, na janela, mais
  " · assistiu à animação da iGreen (N%)" (90% ou mais), " · assistiu a N% da animação da iGreen" ou
  " · não assistiu à animação da iGreen" (`textoCiente`). Sem a API do Vimeo, só a confirmação, nunca
  "0%". Os segundos vistos ficam em `qvc_video_<id>`, como o vídeo da página; pulos não contam.
  Funil: `animacao_play`, `animacao_50`, `animacao_90`, `animacao_fim` e `cadastro_direto_ciente`
  (três deles no /admin › Resultados).
- **No aviso por e-mail e WhatsApp** (função `whatsapp` versão 30, 21/12/2026): `linhaLicenca`
  (`_shared/aviso.mjs`, testes em `tests/aviso.test.mjs`) põe no aviso do cadastro direto e do
  formulário de integradores, logo antes da linha da apresentação, "✅ Ciente da licença de R$ 1.997 por
  ano" (com a animação, quando veio da janela). Lead da página sem a marca (página antiga ainda aberta ou
  envio fora do site) leva "⚠️ Não confirmou o valor da licença". Os avisos da home e o assunto do e-mail
  não mudaram; a reunião mostra a confirmação na linha "Confirmou" (`agenda_aceite`).
- **Antes de publicar estas funções:** as duas estão com `verify_jwt` ligado no ar (conferido em
  21/12/2026): publicar sem `--no-verify-jwt`. Em 21/12 o código no ar era igual ao do repositório
  (`supabase functions download <nome> --use-api --workdir <pasta de rascunho>` e `diff`); conferir de
  novo antes da próxima publicação, para não desfazer mudança feita por outra sessão.
- **Sem as palavras proibidas desta página:** o texto é "Sei que a licença para atuar como licenciado
  custa R$ 1.997 por ano" (sem "investimento" e sem "cartão de crédito"), e o nome da coluna é montado
  no código (`COL_CIENTE`). `tests/investimento.test.mjs` falha se a palavra aparecer na página ou na
  agenda de integradores (fora o campo `ciente_investimento` da API).
- Política de Privacidade (item 2 e "Apresentação em vídeo") e `ATUALIZADO` = 21/12/2026.

## Dados do cadastro em todos os pontos de captação (06/12/2026)

Pedido do Jimmy: "os outros sistemas lá no anovaprofissão.com.br também [...] que eu consigo
fazer o pré-cadastro de todo mundo que se interessar na iGreen. E quem se recusar a mandar
todos esses dados não me interessa." Todo lugar que grava lead pede **nome completo, WhatsApp,
e-mail, CPF, data de nascimento (desde 10/12/2026), CEP e endereço** (rua, número, complemento opcional, bairro, cidade, UF), sem
campo opcional além do complemento:

| Ponto | Onde | Observação |
|---|---|---|
| Quiz (avaliação) | home e espelhos, última etapa | o resultado só aparece depois que o banco grava; se falhar, erro e "tente de novo" |
| Cadastro direto | home, espelhos e querovendercarregador | não vai mais à iGreen; sucesso com `avisoQuemChama` + "Quero chamar primeiro" |
| Formulário de integradores | querovendercarregador | e-mail virou obrigatório |
| /agendar | os dois domínios | a função `agenda` confere de novo e grava os dados no lead; **nunca** na descrição do evento (o convidado vê) |

- **Regras numa fonte só**: `supabase/functions/_shared/cadastro.mjs` (ES5: `cpfValido`, máscaras,
  `nomeCompleto`, `conferirCadastro`, `UFS`) + `parciais/cadastro-campos.js` (`ligar`: máscaras e
  ViaCEP; `ler`). O build cola os dois como `var DadosCadastro` no lugar de `/*@@CADASTRO@@*/` em
  home.html, integradores.html e agendar.html (`colarCadastro`, exige exatamente um marcador). A
  função `agenda` importa o mesmo `.mjs`. Testes: `tests/cadastro.test.mjs`.
- **Nada no navegador**: o quiz deixou de gravar `anp_ultimo_lead` no localStorage (levaria o CPF).
- **Avisos** (função `whatsapp`): `linhasCadastro` (CPF, endereço, cidade/UF — CEP) entram no aviso
  do quiz, de integrador, de reunião e do cadastro direto (`corpoPreCadastro`, que diz quem a página
  disse que chama: o Jimmy pelo (48) 99106-7007 ou o licenciado). Lead antigo sem CPF: linhas somem.
- **Painéis**: /admin mostra CPF, Endereço, CEP e "Copiar dados do cadastro" em qualquer lead com CPF;
  o painel dos licenciados (`painel`, `COLUNAS_LEAD` com cpf/cep/endereco) também, só para os leads
  da página do licenciado. Resultados da home: "Enviaram os dados do cadastro" e "Chamaram você
  depois do cadastro".
- **Botão do vídeo** (`cta_video_*`): sem `cta_video_url` própria no painel, ele fecha o vídeo e abre
  a janela do cadastro direto (`abrirCadastroDireto`) em vez de levar à iGreen. O link "Já entendi o
  modelo — quero fazer meu cadastro" do resultado do quiz continua indo à iGreen: a pessoa já deixou
  os dados.
- **Data de nascimento (10/12/2026, db/36)**: pedido do Jimmy, "Pra o cadastro vou precisar de Nome
  completo, CPF, data de nascimento, whatsapp, email, CEP e endereço completo pra envio do kit". Campo
  `nascimento` (`date`) ao lado do CPF em todos os pontos acima; `mascaraData` (digita só números, vira
  dd/mm/aaaa) e `conferirNascimento` (data que existe, 18 a 110 anos; menor de 18 é recusado com "O
  cadastro de licenciado é só para maiores de 18 anos.") em `_shared/cadastro.mjs`; `conferirCadastro`
  exige a data e devolve `dados.nascimento` em "aaaa-mm-dd". Aparece no aviso (linha "Nascimento"), no
  /admin (detalhe, "Copiar dados do cadastro", CSV) e no painel dos licenciados (`COLUNAS_LEAD`). Nunca vai
  para a agenda, a Meta ou o Google.
- **Meta e Google**: nada muda. A API de Conversões continua só para `tipo = 'integrador'` e nunca
  manda CPF, data de nascimento nem endereço.
- **Política de Privacidade** reescrita no item 2 (todos os pontos pedem os dados; ViaCEP; o evento
  da agenda não leva CPF nem endereço), 3 e 5; `ATUALIZADO` = 6/12/2026.

## Botão "SOU LICENCIADO" na página de integradores (13/dez/2026)

Pedido do Jimmy em 13/12/2026, junto com o querocarregador.com.br. Trocou a caixa "Confirmo que
não sou licenciado iGreen" do dia anterior (nunca publicada): todo ponto que cadastra alguém
no querovendercarregador.com.br mostra o botão **"SOU LICENCIADO"**. Quem toca informa o ID
iGreen e a página confere se o ID está na equipe do Jimmy.

- **Da equipe**: aparece "ID conferido: você é da equipe do Jimmy Fenner. Pode continuar." e
  o formulário segue normalmente.
- **Fora da equipe** (ID desconhecido ou cancelado): caixa grande com o texto que o Jimmy
  ditou, **"PROCURE SUA LIDERANÇA NA IGREEN. ESTE MATERIAL É APENAS PARA A EQUIPE DE VENDAS DO
  ACIONISTA JIMMY FENNER."**, e o envio trava. "Digitou o ID errado? Conferir de novo" volta
  para o campo do ID, e dali só se volta para o aviso.
- **Quem não toca no botão** segue como antes: é declaração de quem preenche.
- **Onde**: formulário da página (`#f-licenciado`; o `submit` chama `SouLicenciado.trava()`
  depois dos dados do cadastro e o `#form-go` fica desabilitado com o aviso na tela), janela
  "Quero me cadastrar" (`#cd-licenciado`, conferido no clique do `#cd-go`) e `/agendar` de
  integradores (`#ag-licenciado`, entra no `ok1`: o "Continuar" da etapa 1 só libera com
  vídeo, atuação e sem bloqueio). As três caixas dividem a mesma situação na página.
- **Código**: `parciais/sou-licenciado.js` (`var SouLicenciado`, com o CSS dentro), colado
  pelo build no marcador `/*@@LICENCIADO@@*/` (`colarLicenciado`). Na agenda o marcador fica
  num `<script>` próprio dentro de `<!--so:integ-->`, então a agenda da home e os espelhos
  não recebem o botão. Teste: `tests/licenciado.test.mjs`.
- **Conferência**: `GET https://sistemaigreen.com.br/api/public/rede/verificar?id=` (a mesma
  rota do "Quem apresenta" do deck; CORS já liberado para este site). Resposta 200 com
  `ok:false` = fora da equipe; erro da rota ou excesso de consultas (40 a cada 10 minutos por
  IP) vira "Não consegui conferir o ID agora", nunca o aviso grande. O nome que a rota
  devolve não é mostrado nem guardado.
- **O aparelho lembra** o resultado no cookie `anp_licenciado` (`equipe` por 30 dias, `fora`
  por um ano). **Nada é gravado no lead nem enviado à função** (sem migração e sem mudança
  em função). A Política de Privacidade descreve isso (item 2; `ATUALIZADO` 13/12/2026).
- **Fora**: a home do anovaprofissao.com.br (quiz, cadastro direto e `/agendar` da home) e os
  espelhos de licenciado não têm o botão; o Jimmy pediu só os dois sites de carregador.
- Os textos são os mesmos de `src/lib/licenciado.ts` do querocarregador; mudar lá e cá. Lá a
  conferência passa pela função `conferir-licenciado` do Supabase do querocarregador, porque a
  rota não aceita chamadas do navegador vindas de querocarregador.com.br.

## API de Conversões da Meta — lead de integrador (30/out/2026)

Pedido do Jimmy, tomando o igreencel.com.br como régua: o lead chega à Meta mesmo
quando o navegador bloqueia o pixel. Vale só para `tipo = 'integrador'`; quiz e
cadastro direto da home continuam só no pixel.

- **Sem contar em dobro:** a página gera o id do lead (`novoId`) e manda o mesmo id
  ao banco e ao pixel (`eventID`). A função usa esse id como `event_id`.
- **Caminho:** gatilho `envia_conversao_meta` em `leads` (`db/16-conversao-meta.sql`)
  → `net.http_post` → função `conversao-meta`, como no aviso de lead. Se o lead foi
  gravado, a conversão sai; se o envio falha, o lead fica. A página não chama a função
  e o gatilho captura qualquer erro.
- **Dados enviados:** WhatsApp, e-mail, nome, cidade e estado em SHA-256; `fbp` e `fbc`
  como vêm (`leads.meta_fbp`, `meta_fbc`; sem cookie `_fbc`, a página monta o valor com
  o `fbclid` guardado em `qvc_fbc`); IP e navegador lidos dos cabeçalhos da gravação
  (`cf-connecting-ip`, conferido em produção com o IP real), sem ficar em coluna nenhuma.
- **Pixel:** a função lê `meta_pixel` do `site_config`, então trocar no painel troca os
  dois. O token só envia eventos: ler o pixel com ele dá "Missing Permission", é normal.
- **Registro:** toda tentativa vira linha em `notificacoes_log`, canal `meta`, e aparece
  na aba Notificações (o detalhe, só quando falha). `leads.meta_conversao_enviada`:
  vazio = não tentou, `false` = falhou, `true` = enviado. Só a função escreve nessa
  coluna, e ela não reenvia lead já `true`.
- **Quem pode chamar:** a verificação de JWT da plataforma também aceita a chave anon,
  que é pública. Por isso a função compara o `Authorization` com a `service_key` de
  `private_config`. Essa chave é `sb_secret`, não um JWT: conferir o papel nela barrava
  o próprio gatilho, o que só apareceu no primeiro teste real. Chamadas sem chave e com a
  chave anon voltam 401 (conferido em produção). Esse 401 vem antes do registro e não
  vira linha no log: lead de integrador com `meta_conversao_enviada` vazio é chamada que
  não chegou a rodar.
- **Reenviar um lead que falhou** (sem IP e navegador, que não ficam guardados):
  `select net.http_post(url := 'https://buapklmgdjcoyzrmhhcd.supabase.co/functions/v1/conversao-meta', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select valor from private_config where chave='service_key')), body := jsonb_build_object('lead_id','<id>'));`
- **Testar sem sujar:** o mesmo comando com `body` `{"action":"teste","test_event_code":"<código>"}`,
  usando o código da aba **Testar eventos** com ela aberta. Código de sessão fechada é
  processado como conversão real. Lead fictício, sem linha em `leads`. Em 30/out/2026 a
  Meta respondeu 200 com o token atual, o Jimmy viu o evento na aba e o log ficou com `ok`; o caminho com lead real
  (gatilho → função → Meta) só se confirma no primeiro lead depois dessa data.
- **Testar a gravação:** `begin; set local role anon; insert ...; rollback`. O rollback
  também desfaz a chamada do `pg_net`, então não sai aviso nem conversão. Formulário no
  ar: abrir com `?naocontar=1` e substituir `fetch`, `fbq` e `gtag` antes de enviar, ou
  sai conversão falsa no Google Ads e na Meta.
- Se o banco recusar as colunas novas, a página grava de novo sem `id`, `meta_fbp` e
  `meta_fbc`. A Política de Privacidade descreve o envio nos itens 2, 5 e 8.

## Página "Transição energética" — transicaoenergetica.com.br (out/2026)

Fonte `transicao-energetica.html`, publicada em `dist/transicao-energetica/` e,
pelo rewrite por host do `vercel.json`, na raiz de `transicaoenergetica.com.br`
(canônico; o nome do domínio é o ativo). `anovaprofissao.com.br/transicao-energetica`
é espelho e `/transicaoenergetica` redireciona para ele. Domínio na Vercel desde
19/10/2026 (verificado sem TXT). DNS na Cloudflare, como o querovendercarregador
(A `@` → 216.198.79.1 e CNAME `www` → cname.vercel-dns.com, ambos sem proxy); a
troca de servidores no Registro.br foi publicada no .br em 19/10/2026 às 17:31.

Conteúdo: a transição em números, os quatro movimentos (fonte, quem gera, quem
escolhe, o que consome), o cronograma da abertura do mercado, as perguntas do
consumidor, quem paga e quem recebe (o mesmo trio da home), a **recarga de carro
elétrico em destaque**, a **órbita das 5 frentes** (assinatura de energia mais
barata, Mercado Livre de Energia, venda de energia solar, ter um eletroposto e
recarga de carro elétrico = vender eletropostos e conectar motoristas) e a seção `#videos`: o **episódio
completo do podcast** com **Carlos Evangelista** (fundador e ex-presidente da ABGD, licenciado iGreen, sócio da
Vértice) e **Evandro Martinez**, mais 12 cortes, usados com autorização. Não tem formulário: os botões levam à avaliação da home com
`utm_source=transicaoenergetica`, e é por essa origem que o lead é atribuído à
página no painel (`lead_pagina()`, migração `db/12-visitas-transicao.sql`).

Visual e mensagem da home ("faróis") desde 27/12/2026: mesmas fontes, tokens, pílula
do topo, papéis, quadro de recorrência (`.rc`, CSS e JS copiados da home) e FAQ. Mudou
um desses na home, mude aqui também. A cena dos faróis é só da home. Valem as regras da
home: o ganho vem das contas dos clientes, nunca do consumo do licenciado; nomes de
produto simples, com os oficiais (Conexão Green, Livre, Placas, Mob e Licença Mob) só
na pergunta própria do FAQ; a venda de energia solar é a única sem quadro de
recorrência. A imagem de compartilhamento (`media/og/transicao.jpg`) sai de
`anovaprofissao-remodelagem/og/og-transicao.html`, com números que não envelhecem
("+10 milhões").

Regras específicas:

- **Licença Mob sem retorno**: a página fala só da existência da solução.
  Nenhuma estimativa de faturamento, payback ou rentabilidade (CVM: é
  participação em SCP). Decisão do Jimmy em 19/10/2026.
- **Números só em `dados/transicao.json`**, nunca no HTML. O build troca os
  marcadores `{{id.campo}}` e monta a lista de fontes do rodapé; marcador sem
  dado **trava o build**. Só fonte primária oficial (EPE, ANEEL, MME, CCEE,
  Planalto, ABSOLAR, ABVE), arredondando só para baixo. Fonte que é empresa
  concorrente (ex.: rede de recarga) não aparece nem como crédito.
- **Revisão quinzenal automática** (tarefa agendada `revisar-dados-transicao`,
  dias 1 e 16, 9h): pesquisa as fontes, atualiza o JSON quando houver dado
  oficial mais novo, roda o build, publica e avisa o Jimmy. **Nunca chegou a
  atualizar nada** (visto em 27/12/2026): as 5 execuções pararam no primeiro
  comando, provavelmente esperando uma permissão. Por isso o FAQ diz só a data da
  última revisão, sem prometer a quinzena. Os números de 27/12/2026 foram postos à
  mão: GD no painel Power BI da ANEEL e veículos na nota da ABVE de 04/12/2026.
- **Datas oficiais da abertura**: 25/11/2027 (industriais e comerciais) e
  25/11/2028 (demais consumidores), Decreto nº 13.097/2026, com base na Lei
  nº 15.269/2025 (conversão da MP 1.304, não da 1.300). No corte 34 o Carlos
  diz "15 de novembro": a página tem uma nota de correção embaixo do vídeo.
  O corte 42 ("nunca vi setor crescer") foi refeito em 29/12/2026 e termina antes
  de "pessoas que estão mudando a sua vida", que continua fora.
- **Seção `#videos` (29/12/2026)**: fala com quem já trabalha com energia, pelo respeito
  ao Carlos. O episódio vem primeiro, com capítulos clicáveis; depois, três assuntos com
  quatro cortes cada: quem é e por que entrou, para onde o setor vai, o que isso abre para
  quem já é do setor. No fim, um convite só, para a avaliação. O texto embaixo do corte 17
  (Comerc) e do 35 (barreiras de entrada) existe para ninguém entender errado: a barreira é
  para empresa nova que tentasse copiar a iGreen, não para licenciado.
- **Episódio no Cloudflare R2**, não no repositório:
  `midia.sistemaigreen.com.br/transicao/episodio-evangelista-martinez-1080.mp4` e `-720.mp4`
  (celular e economia de dados). O navegador guarda por 1 ano: **versão nova = nome novo**.
  Cada arquivo tem de ficar **abaixo de 512 MB**: acima disso o Cloudflare não guarda e às
  vezes devolve o arquivo inteiro quando o navegador pede um pedaço, o que trava o iPhone.
  Termina antes do cartão final do original, que manda ao v3energia.com.br.
- Cortes em `media/transicao/` (720p, 4 a 16 MB cada, capa .jpg sem legenda), copiados
  para `dist/media/` pelo build e tocados com `<video>` só no toque.
- Como os vídeos são feitos: `/Volumes/Sandisk/Claude/Podcast/site-transicao/` (trechos em
  `cortes.json`, legendas revisadas, `renderizar.sh`, `web.sh`, `enviar.mjs`).
- Cada vídeo grava uma etapa `video_*` no funil: vídeo novo entra também em `ETAPAS_FUNIL`.

## cadastronaigreen.com.br — o link do cadastro (10/12/2026)

O domínio aparece em vídeos do Jimmy (tela e descrição) como "o link do cadastro de
licenciado". Até ~24/11/2026 redirecionava direto para `expansao.igreenenergy.com.br/?id=1971`
(o DNS dns-parking da Hostinger parou de responder). Em 10/12/2026, a pedido dele, passou a
ser servido por este projeto, sem site próprio: domínio `cadastronaigreen.com.br` na Vercel
(o `www` redireciona 308 para ele), sem rewrite (a raiz cai no `/` → `/home` padrão).
Na home, `NO_CADASTRONAIGREEN` (host termina em cadastronaigreen.com.br e sem `LIC`) abre
a janela do cadastro direto sozinha, sem foco no campo (o teclado do celular cobriria o
título), com o título "Cadastro de licenciado iGreen com <QUEM_CHAMA.nome>" e o botão
"Prefiro conhecer a oportunidade primeiro" (fecha a janela; evento `cadastronaigreen_conhecer`),
e põe `utm_source=cadastronaigreen` / `utm_medium=dominio` na origem quando não veio UTM:
é por aí que visita e lead aparecem no painel. Ninguém vai direto à iGreen sem deixar os
dados (regra de 06/12/2026). DNS na Cloudflare, sem proxy (nuvem cinza): A `@` → 216.150.1.1 e
216.150.16.1 (o que a Vercel recomendou para este domínio em 10/12/2026; os domínios
antigos usam 216.198.79.1, também da Vercel) e CNAME `www` → cname.vercel-dns.com; a troca
de servidores no Registro.br é com o Jimmy.

## SEO e Google (out/2026)

- **Search Console**: propriedades de domínio para os três domínios na conta
  do Jimmy (up.novos.cadastros@gmail.com), criadas em 19/10/2026. Verificação
  por TXT `google-site-verification=...` na Cloudflare de cada domínio (não
  apagar esses TXT: sem eles a verificação cai). Verificadas, sitemaps
  enviados e processados (4, 1 e 1 páginas) e indexação das três páginas
  principais solicitada em 19/10/2026. Nesse dia a home e o querovender já
  constavam como indexados; a transição ainda não.
- **robots.txt e sitemap.xml por domínio**: o build gera
  `dist/seo/<dominio>/robots.txt|sitemap.xml` e o `vercel.json` entrega por
  host (na raiz do dist eles ganhariam dos rewrites). `lastmod` = data do
  último commit da página (`git log -1 --format=%cs`), não a do build.
- **Imagem de compartilhamento** por página em `media/og/` (1200x630): fundo
  gerado no Higgsfield (Nano Banana 2, 2k, 2 créditos cada, sem texto, sem
  marca) e título composto por cima com HTML + Chrome headless. O build passa
  `og`/`ogAlt` por página; legal e admin usam a da home.
- **Fontes próprias** em `fonts/` (woff2, só latino; Archivo e Instrument Sans
  variáveis). O build tira o `<link>` do Google Fonts de todas as páginas e
  injeta preload + `@font-face`. Antes, a fonte travava a primeira pintura em
  ~2 s no celular (LCP 4,2 s na home e 6,0 s em integradores). Cache longo em
  `/fonts/*` pelo `vercel.json`.
- **Endereço principal**: `anovaprofissao.com.br` sem www (é o que o canônico,
  o sitemap e as imagens usam). O www redireciona para ele desde 19/10/2026
  (antes era o contrário e contradizia o canônico). Trocado pelo Jimmy no
  painel da Vercel. Conferir que o redirecionamento do www é **308
  (permanente)**, não 307.
- O FAQPage schema continua, mas o Google só mostra FAQ expandido para sites de
  governo e saúde desde 2023: serve para entender a página, não para destaque.

## Busca "vender carregador carro elétrico" — querovendercarregador (14/dez/2026)

Pedido do Jimmy: o querovendercarregador.com.br tem de aparecer **com destaque** para
"vender carregador carro elétrico". Medido nesse dia no Google (pt-BR, Brasil): **6º** para
"vender carregador carro elétrico", **7º** para "como vender carregador de carro elétrico",
fora da primeira página para "revender carregador veicular". Na frente: NeoCharge, Power2Go,
um vídeo do YouTube, Reddit e Exame. Search Console, 28 dias: 116 exibições e 12 cliques.
O que foi feito na página de integradores (não desfazer sem medir de novo):

- `<title>` "Como vender carregador de carro elétrico | Conexão Mob iGreen" e descrição com a
  expressão; o nome do site vai pelo JSON-LD `WebSite` próprio (`extras` do `documento`),
  já que a página usa `comSite: false`.
- A sobrancelha do topo mora **dentro do `<h1>`** (`.eyebrow--h1`): "Para integradores: como
  vender carregador de carro elétrico". A frase de impacto continua igual.
- Seção `#como-vender` (lista ordenada de 4 passos, antes de "Quem está por trás") e 4
  perguntas novas no FAQ com a expressão. Só repetem fatos que a página já afirmava.
- `VideoObject` do vídeo da apresentação (`videoInteg` no build, lê o botão `#vid`).
  **Ao trocar o vídeo, incluir a data de envio em `VIDEO_INTEG_ENVIO`**, senão o bloco some.
- Âncoras com a expressão: card Mob da home daqui e rodapé do querocarregador.com.br.
- Valem as regras de conteúdo da página: nada de "lucro", "ganhar dinheiro", "investimento",
  preço de modelo ou percentual, mesmo que o Google sugira essas perguntas.

## Links para os outros sites do Jimmy

- Card Mob da home → querovendercarregador.com.br (`eco_integradores`); Frente 4 da transição → querocarregador.com.br/eletroposto (`orbita_querocarregador`).
- Desde 08/12/2026, a pedido dele (ajudar o descontoporassinatura.com.br no Google): card Conexão Green da home → `descontoporassinatura.com.br/?utm_source=anovaprofissao&utm_medium=site` (`eco_desconto`) e Frente 1 da transição → `descontoporassinatura.com.br/energia-por-assinatura` (`orbita_descontoporassinatura`). Os espelhos herdam o link da home.

## Espelhos para licenciados — anovaprofissao.com.br/<slug> (out/2026)

Pedido do Jimmy em 23/10/2026: licenciados podem usar o site com os próprios
contatos. Primeiro espelho: **/mariogomes** (Mario Henrique Gomes da Silva,
Santos/SP, licenciado desde dez/2025, qualificação Sênior, ID iGreen 114882).

- **Ficha**: desde 04/11/2026 fica na tabela `licenciados` do Supabase e a
  foto no bucket público `licenciados` (ver "Cadastro de licenciados pelo
  /admin" abaixo). `dados/licenciados.json` e `media/licenciados/` saíram do
  repositório. O e-mail fica só no banco (recebe os avisos), nunca no site.
- **Build**: gera `dist/<slug>/` a partir da home, trocando os blocos
  marcados `<!--lic:ctx|pessoa|redes|dono|cidade-->` e alguns trechos exatos
  ("Jimmy, isso é pirâmide?", "Falar com Jimmy"), troca a configuração do
  script e injeta `window.ANP_LIC`. Gera também as três páginas jurídicas do
  licenciado em `/<slug>/privacidade|termos|aviso-legal` (responsável pelos
  dados = o licenciado; Jimmy aparece como operador técnico; contato público
  = WhatsApp; foro = cidade dele). O build **para** se sobrar no espelho nome
  visível, WhatsApp, ID de cadastro ou rede social do Jimmy. Ao editar a home,
  qualquer bloco novo que fale do Jimmy precisa de marcador, senão o build
  trava (é a intenção). Desde 19/12/2026 há mais dois marcadores:
  `<!--lic:ferramentas-->` (no espelho vira "Ferramentas próprias da equipe", sem
  "criei" nem "sou especialista") e `<!--lic:condicao-->` (no espelho o convite é
  "tire as suas dúvidas sobre o valor", sem "condição especial", que é oferta só
  do Jimmy). O espelho também troca `celular.webp` por `celular-neutro.webp` (a
  tela do celular na home mostra o canal dele no YouTube) e o aviso do hero fica
  só "Esta página é de <nome>, licenciado independente da iGreen Energy em
  <cidade>". **CSS conta como texto visível na checagem**: não escrever "Jimmy" nem
  em comentário de estilo.
- **Na home**, `LIC = window.ANP_LIC`: com ele, nada do painel (`site_config`)
  sobrepõe WhatsApp, link de cadastro, canal ou Pixel; o Pixel do Jimmy não
  carrega (usa o do licenciado, se houver); depoimentos não aparecem; o lead
  sai com `licenciado = <slug>`. Vídeos: os mesmos da home (decisão padrão,
  o Jimmy não se opôs).
- **noindex** em todos os espelhos: são quase iguais à home e não podem
  disputar a busca com ela. Slugs reservados no build (`RESERVADOS`).
- **Banco** (`db/13-licenciados.sql`, aplicada e testada em 23/10/2026):
  `leads.licenciado` com chave estrangeira para `licenciados(slug)` (slug
  inventado é recusado), `licenciados` só legível com login,
  `visita_pagina` e `lead_pagina` classificam como `licenciados`.
- **Aviso**: a Edge Function `whatsapp` manda o lead do espelho para o
  WhatsApp/e-mail do licenciado (linha "Via a sua pagina ..."), não para os
  destinatários do Jimmy. Licenciado inativo ou sem cadastro: cai para o Jimmy.
  O WhatsApp sai pela instância conectada do Jimmy.
- **Painel**: selo "Via <nome>", filtro "Espelhos de licenciados" em tipos,
  opção na aba Visitas e linha "Espelho" no detalhe do lead.

## Publicador do YouTube — anovaprofissao.com.br/publicador (out/2026)

Três páginas públicas exigidas pelo Google para o app OAuth "Publicador Jimmy
Fenner" (projeto Google Cloud `publicador-youtube-jimmy`, script
`studio/tools/publicar_youtube_api.py`) e conferidas na auditoria da API do
YouTube: `/publicador` (página inicial do app), `/publicador/privacidade` e
`/publicador/termos`. Fontes só com o miolo em `publicador/`, no shell das
páginas jurídicas (`paginaPublicador` no build.js), em português e inglês,
`noindex` (não têm nada a ver com o recrutamento). Data de revisão própria:
`ATUALIZADO_PUBLICADOR`. `publicador` está nos slugs reservados.

A política descreve o tratamento real do script: lê nome e estatísticas do
canal (`channels.list`), envia vídeos (`videos.insert`) e muda status/horário
(`videos.update`); token e registro das publicações só no Mac do Jimmy. Se o
script passar a usar outra chamada da API ou guardar dados de outro jeito, a
política muda junto, antes, e a data também. Nada de script, pixel ou
contador nessas páginas: a política diz que não há cookies.

## Apresentação para integradores — querovendercarregador.com.br/apresentacao (nov/2026)

Pedido do Jimmy em 23/11/2026. Deck HTML animado de 21 slides (20 até 29/12/2026, quando entrou o slide 5 com a nota da Vibra na S&P; etapas, lista com G,
`?static`), gerado em `/Volumes/Sandisk/Claude/apresentacao-integradores/` (`build.py` +
`gerar_pdf.sh`; LEIA-ME de lá manda). Aqui ficam só as cópias em
`apresentacao-integradores/` (index.html = `dist/integradores.html`, integradores.pdf);
o build publica em `dist/apresentacao-integradores/` com OG + LOUSA e `<title>`/description de SEO ("vender carregador de carro elétrico"), e o
`vercel.json` reescreve `/apresentacao` → `/apresentacao-integradores` e redireciona
`/apresentacao.pdf` para o PDF só nos hosts do querovendercarregador (nos outros domínios
`/apresentacao` continua sendo o Plano de Negócios, que por isso o build gera em `dist/apresentacao-plano/` e o `vercel.json` reescreve `/apresentacao` e `/apresentacao/*` para lá; se ficasse em `dist/apresentacao/`, o arquivo ganharia do rewrite de host). **Exceção às regras da página de
integradores, como na /apresentacao do anovaprofissao:** o deck mostra preços dos modelos e
percentuais de comissão, sem projeção de retorno. **Indexada e no sitemap desde 25/11/2026**
(pedido do Jimmy: "a palavra-chave VENDER CARREGADOR me interessa demais! Não tem promessa de
retornos, pode liberar"). Continua fora dos anúncios: não usar como destino de anúncio do Google
(verificação de serviços financeiros lê o destino). **Desde 25/11/2026 a página de integradores linka o deck** (pedido do Jimmy): botão de texto "Ver a apresentação em slides: como vender carregador de carro elétrico" abaixo do vídeo da seção `#apresentacao`, URL absoluta do querovendercarregador (no espelho anovaprofissao.com.br/integradores o `/apresentacao` relativo abriria o Plano de Negócios), aba nova, evento `apresentacao_slides`. Preços e percentuais continuam só no deck, nunca na página. Atualizar = copiar os dois
arquivos de novo e dar push.

## Apresentação do Plano de Negócios — anovaprofissao.com.br/apresentacao (out/2026)

Deck HTML animado (48 slides desde 01/01/2027, 16:9, setas/passador) que o Jimmy usa ao vivo
e manda por link. Pedido dele em 27/10/2026. A fonte **não é deste repo**: o
original fica em `/Volumes/Sandisk/Claude/apresentacao-igreen-2026/` (HTML de
arquivo único, com fonte Montserrat e imagens embutidas, e o PDF gerado por
Chrome headless). `apresentacao/index.html` e `apresentacao/iGreen-2026-apresentacao.pdf`
são cópias idênticas; para atualizar, copiar os dois de novo e dar push.

- O build copia a pasta como está (`APRES` no build.js) e só injeta `noindex`
  + Open Graph + canonical no HTML. Não entra no sitemap. `apresentacao` está
  nos slugs reservados.
- **Exceção consciente às regras de conteúdo deste site**: o deck traz
  percentuais de comissão, simulações de ganho ("simulação ilustrativa, não
  constitui promessa de ganho" em todas), preços dos modelos Mob e a divisão
  da recarga (82% investidor / 10% software / 8% comercial). É material de
  apresentação fechada, por isso `noindex`. **Desde 28/10/2026 a home tem
  link para ele**, pedido do Jimmy: botão "Ver a apresentação em slides"
  logo abaixo do vídeo da seção `#apresentacao` (abre em aba nova, evento
  `apresentacao_slides`). Continua fora do Google e do sitemap. Os espelhos
  de licenciados herdam o botão: o deck não pode ganhar WhatsApp, link de
  cadastro ou rede social do Jimmy, senão o visitante do espelho cai no
  contato dele (o `conferirEspelho` do build não olha o deck). Linkar das
  outras páginas (integradores, transição) segue sendo decisão a reabrir com
  o Jimmy (CVM/SCP na Licença Mob, ver "Transição energética").
- A capa traz o aviso de licenciado independente, como a home.
- **Numeração desde 21/11/2026**: entrou o slide 5 "à prova de raio" e tudo do antigo 5 em diante andou uma casa
  (Club 10, Cashback 11, mapa 12, Bônus Extra 14, Na prática 21, simulação 22, carreira 23, campanhas 26).
  As anotações datadas abaixo usam a numeração da época.
- **Slide 5 "Uma fonte de renda é vulnerável. Sete são à prova de raio." (21/11/2026, pedido do Jimmy)**:
  volta a ideia do deck original. Esquerda: uma fonte só, o raio cai e a renda zera; direita: as 7 conexões
  (Green, Telecom, Seguros, Livre, Placas · Solar, Mob, Expansão), o raio cai numa sorteada a cada vez que o
  slide abre e ela apaga com ✕; no `?static`/PDF fica em Placas · Solar. Rodapé: Thomas C. Corley (Rich Habits),
  65% dos milionários que fizeram a própria fortuna tinham 3+ fontes de renda (o "7 fontes em média" do deck
  original não tem fonte séria e ficou de fora). Fonte: `fontes/patch_2026-11-21-raio.py`.
- **Slide 23 "Suba de nível" (21/11/2026, pedido do Jimmy)**: prêmios Diretor = Cartagena · COL e Acionista =
  Eurotrip. Cada degrau mostra os royalties Elite de Green, Seguros e Telecom; passando o mouse (ou tocando) num
  nível abre a tabela Base · Elite de todas as soluções (Green A/B e C/D, Telecom, Seguros, Mob venda e recargas,
  Livre, Placas, Expansão Full, iGreen Pay). Fonte: backup do Academy de 13/11/2026, conferido com a newsletter
  de novembro; dados em `apresentacao-igreen-2026/fontes/royalties-academy-2026-11-13.json`, aplicados por
  `fontes/patch_2026-11-21-carreira.py`. Expansão Plus fica fora (o deck não mostra a Connect PLUS) e Club
  também (o Academy não diz sobre o que incide). Livre, Placas e Pay só têm valor até Acionista/Embaixador no
  Academy: o resto aparece como "—". `?demo=carreira&nv=Diretor` abre a tabela de um nível (teste e print).
- **Slides por etapas (22/11/2026, pedido do Jimmy)**: em 5 slides o passo (→, espaço, PageDown, Enter, clique no
  slide, botão ›, deslize ou passador) avança uma etapa dentro do slide antes de trocar; ← volta uma etapa. Vindo do
  slide seguinte (←) o slide abre completo; `?static`/PDF e "reduzir movimento" mostram o quadro final, sem etapas.
  Pontinhos ao lado do contador ("06 / 29 ●●○○") mostram a etapa. Slide 5: o raio cai na fonte única (1) e numa das
  7 conexões (2). Slide 6: foguete pela linha do tempo, para em cada ano (2021 → 2026) e sai mostrando o "+1 milhão"
  (6 etapas). Slide 9: órbita em camadas (VOCÊ → clientes/GP → licenciados/GI → equipe/royalties → equiparação + PRO);
  clique em GP/GI/Royalties continua isolando sem avançar. Slide 22: simulação empilhando Green → +Telecom → +Seguros →
  linha de 20 (R$ 39.565) → curva da equipe. Slide 23: o "VOCÊ" sobe um degrau por passo (Sênior → Fundador, prêmio a
  cada degrau, imóvel dourado no fim); clique num degrau já alcançado fixa os royalties sem avançar. Mecânica no script
  principal: `passo(d)` consulta `slide._passo(d)` (true = consumiu), `window.deck.etapas(sec, n, ir, op)` e
  `deck.marcaEtapa()`. Fontes em `apresentacao-igreen-2026/fontes/etapas/` (`aplicar.sh` aplica em cadeia foguete →
  base → raio → órbita → simulação → escada sobre `deck-antes-das-etapas.html`; patch de um slide que mude depois
  precisa ser refeito sobre o deck atual, não sobre essa cópia).
- **Escolher slide (23/11/2026, pedido do Jimmy)**: o contador "06 / 29" da barra é um botão (ícone de grade) que abre
  um painel com os 29 slides (número, chamada `.k` e título h1/h2; o Manifesto usa as três frases); clique vai direto.
  Tecla G abre/fecha; no painel, setas escolhem, Enter vai, Esc fecha. Com o painel fechado, número + Enter vai direto
  (como no PowerPoint), Esc cancela. Os pontinhos da barra têm o título no hover. Indo por aqui, slide com etapas começa
  do início (`go(i, 1)` força a direção). Fonte: `apresentacao-igreen-2026/fontes/patch_2026-11-23-navegador.py`.
- **Slide 19 "Bônus Extra Turbinado." (01/01/2027, pedido do Jimmy: "Após o slide 18 faça um apenas com os bônus extra turbinados,
  junte com a informação dos bônus trimestrais e faça pra um só, já que vale pras mesmas concessionárias")**: tabela única de 8 faixas
  com bônus do mês (Academy), extra do trimestre (só na live de 30/12/2026) e total em 3 meses, mais as 6 distribuidoras. O desafio
  trimestral ficou **só com a Telecom**, no mesmo desenho (`section.dt-sl`: `.dt-tb` Green, `.dt-te` Telecom), no slide 45.
  **Tudo do antigo 19 em diante andou uma casa**; nos itens abaixo, escritos antes, some 1 a partir do 19. **Numeração atual (48)**:
  Bônus Extra 18, Turbinado 19, Aqua 20/21, Telecom 22/23, MultiRede 24, Seguros 25/26, Proteção 27/28, Livre 29/30, BESS 31/32,
  Placas 33/34, Solar 35, Mob 36–39 (Simular), simulação 40, carreira 41, licenças 42, início rápido 43, campanhas 44, trimestre
  Telecom 45, FAQ 46, rota 47, CTA 48. Fonte: `fontes/patch_2027-01-01-slide-turbinado.py`; deck anterior em
  `fontes/deck-antes-do-slide-turbinado.html`. O `gerar_pdf.sh` agora usa um navegador só (`render_slides.mjs`): 45 s em vez de 6 min.
- **Campanhas de janeiro/2027 (31/12/2026, pedido do Jimmy: "Baseado na live CONNECT que foi feita ontem")**: fonte = regulamentos
  de janeiro no Academy (publicados em 30 e 31/12; cópia em `apresentacao-igreen-2026/fontes/academy-promocoes-2027-01/`) e a live
  iGreen Connect de 30/12/2026. Onde os dois falam, vale o Academy. **Só da live, sem regulamento em 31/12**: o desafio trimestral
  da Green e o "cartão: pontos em dobro + 5% no próximo boleto" (o rodapé diz isso; conferir quando sair).
  - **Slide novo 44 "Três meses na meta. Um extra no fim."** (`section.dt-sl`): bônus dos três meses + extra do trimestre, Green
    (6 distribuidoras do Turbinado, até R$ 180 mil) e Telecom (até R$ 108 mil). Só FAQ 45, rota 46 e CTA 47 andaram. Vence em 31/03/2027
    (a Bonificação Progressiva da Telecom vale o ano todo, por trimestre).
  - Telecom (22): bônus por portabilidade virou valor fechado por faixa (R$ 30 a R$ 65 por linha, de 10 a 300; voucher e MultiRede
    contam para a faixa e não pagam). MultiRede (23): 1 ativação = PRO Telecom; equiparação até R$ 0,60 (antes dizia R$ 2, a soma dos níveis).
  - Seguros e Proteção (24 a 27) somam na mesma faixa de 50% a 300%; no cartão ou Pix Automático, 180 Green Points e pontos em triplo.
    O slide 27 trocou o cartão "Plano de carreira" pela escada do Bônus Extra Proteção.
  - Livre (28, 29): saíram Green Points em dobro e 70% adiantado (não estão no texto de janeiro); entrou 2 reuniões = PRO + R$ 300.
    Mob (37): 5ª etapa com a migração, R$ 10 por kW. Início Rápido (42): "Qualifique-se Sênior" e licença de volta só com Green, 20
    MultiRede ou 10 seguros/proteções. Campanhas (43): saíram Natal e Green Friday.
  - **Club+ agora se chama iGreen+** (Academy, 30/12/2026): trocado nos slides 5, 9, 13 e 14. O iGreen Club grátis segue com o mesmo nome.
  - Fonte: `fontes/patch_2026-12-31-campanhas-janeiro.py`; deck anterior em `fontes/deck-antes-das-campanhas-de-janeiro.html`.
    O `gerar_pdf.sh` passou a renderizar 4 slides por vez.
- **Campanhas de dezembro/2026 (04/12/2026, pedido do Jimmy; trocadas pelas de janeiro em 31/12/2026)**: fonte = regulamentos de dezembro no Academy (Promoções do Mês ›
  Promoções para licenciados; a API `/api/conteudos/by-path/newsletter-e-promocoes/promocoes-para-licenciados/<slug>` é pública,
  cópia em `apresentacao-igreen-2026/fontes/academy-promocoes-2026-12/`); a newsletter publicada ainda era a de novembro.
  Mudou: Cashback "na hora" de Seguros virou "até R$ 300 de um boleto de luz por seguro no link especial" (Cashback Especial);
  Bônus Extra Green com as mesmas faixas e distribuidoras, só a Copel PR com troca de titularidade (mapa: `BONUS` no
  `patch_mapa.py`); pílulas Turbinado (R$ 100/cliente em CEMIG, Coelba, Enel CE, Equatorial GO, Energisa MT e Neoenergia PE,
  até R$ 30 mil), Presente de Natal (300 clientes de 15/11 a 24/12 = +R$ 30 mil em 25/12), Green Friday R$ 50 no Pix e cartão
  recorrente; Livre "Bônus imediato" + antecipação de até 70%; Início Rápido ganhou a faixa "só com o Green" (Investimento de
  Volta Turbo: 10/20/30 clientes em 10 dias); slide 26 trocou Executor/Top Executor (sem regulamento em dezembro) por
  Turbinado e Presente de Natal. Fonte: `fontes/patch_2026-12-04-campanhas-dezembro.py`.
- **Nota da Vibra na S&P (29/12/2026, pedido do Jimmy)**: slide novo 7, logo depois do foguete: nota BBB-, as 11 empresas
  brasileiras com essa nota ou mais e o Brasil (BB) abaixo da linha do grau de investimento. **Tudo do antigo 7 em diante
  andou uma casa** (mapa 15, Bônus Extra 18). O mesmo slide está no deck dos integradores (slide 5, sem termos financeiros)
  e em querocarregador.com.br/apresentacao (slide 7). Lista nova da S&P: trocar `dados/notas-sp.json` e refazer os três
  slides; `tests/notas-sp.test.mjs` e o `notaVibraDeck.test.ts` do querocarregador acusam se um ficar para trás. Fonte:
  `apresentacao-igreen-2026/fontes/patch_2026-12-29-nota-vibra.py`.
- **Quem apresenta (04/12/2026, pedido do Jimmy: "que todos possam usar estes slides para recrutamento")**: na abertura o deck
  pergunta "Quem vai apresentar?": Jimmy Fenner (ID 1971) ou outro licenciado. Outro digita o ID; o deck consulta
  `https://sistemaigreen.com.br/api/public/rede/verificar?id=` (rota do imparaveisigreen, lê `rede_licenciados`; CORS para
  anovaprofissao/querovender/localhost; devolve só ok + nome e sobrenome) e, sendo da rede, troca o ID do link de cadastro
  (expansao.igreenenergy.com.br/?id=…), o nome no selo e nos cartões do último slide e o "Fale com…". O link da Licença
  Mob usa o código do consultor (ref UUID, não o ID): o licenciado pode colar o dele; sem isso o cartão abre o site oficial
  sem indicação. O botão PDF some para outro licenciado (o PDF tem os links do Jimmy). Link para convidados:
  `/apresentacao?l=ID` (+ `&m=ref`), abre sem a pergunta, conferindo de novo; `?l=1971` = Jimmy. A escolha fica no aparelho
  (localStorage `apresentador`); o selo com o nome na barra troca. `?static/clean/medir/demo/pop` não perguntam.
  O botão da home aponta para `/apresentacao?l=1971`. **Cada espelho tem a sua apresentação em `/<slug>/apresentacao`**
  (pedido do Jimmy, 04/12/2026): o build (`deckDoLicenciado`) grava a cópia do deck em `dist/<slug>/apresentacao/` com
  `window.ANP_APRESENTADOR={id, nome, url}` no `<head>` (ID tirado do `link_cadastro` da ficha, nome da ficha); o deck abre
  sem a pergunta, já com o licenciado no fim, e confere na rede. O botão do espelho leva para lá (`conferirEspelho` barra
  `apresentacao?l=1971` no espelho). Ficha sem ID no link de cadastro = sem página de apresentação (o botão vai a `/apresentacao`). Rede desatualizada = ID novo recusado: atualizar a
  cópia (memória do sistemaigreen "aprovação pela rede"). Fonte: `apresentacao-igreen-2026/fontes/patch_2026-12-04-apresentador.py`.
- **Simular no slide dos eletropostos** (pedido do Jimmy, 04/12/2026): botão "Simular" em cada modelo do slide 25 (Mob · investidor)
  e na barra de baixo nos slides 25 a 28 (Conexão Mob; tecla S). Abre `querocarregador.com.br/simulador?embed=1&modelo=…`
  numa janela (iframe) por cima do slide: o mesmo simulador do querocarregador, só a tela da simulação, sem enquete, envio
  nem contagem de visita. Mexeu na conta lá (`Conexao Mob/apresentacao-investidor` → `gerar-copia-site.py`), muda aqui.
  A janela trava o deck; Esc/✕/clique fora fecham; reabrir mantém os números. No `?static`/PDF os botões não existem.
  Fonte: `apresentacao-igreen-2026/fontes/patch_2026-12-04-simulador-mob.py`.
- **"Quanto fica com você?" depois de cada produto** (pedido do Jimmy, 05/12/2026: "ser mais lúdicos... a lógica de exibir o
  valor de comissão em todas as soluções"): 7 slides `section.cx` (13 Green, 17 Telecom, 19 Seguros, 21 Livre, 23 Placas,
  24 Solar, 27 Mob), 36 no total. À esquerda o documento do produto com o logo iGreen (conta de R$ 1.000, fatura START,
  boleto R$ 350, boleto iGreen do Livre, proposta R$ 20 mil, mensalidade Solar R$ 1.000, pedido Mob Fast); à direita GP · GI ·
  Royalties com % e R$, um por passo (carimbo, moedas voando, contagem; no GP os meses acendem: recorrente). Telecom, Seguros,
  Livre e Mob têm passos extras com a campanha de dezembro (voucher 30 dias e escada até 300% no Telecom, escada 300% no
  Seguros, bônus imediato no Livre, recargas no Mob). Selo "Energia por assinatura" também no slide 12. Fonte:
  `apresentacao-igreen-2026/fontes/patch_2026-12-05-comissao-etapas.py` (dados no próprio arquivo; os da campanha vencem 31/12).
- **Conexão Aqua (08/12/2026, pedido do Jimmy)**: dois slides logo depois do bloco Green (depois do 15 Bônus Extra):
  16 "Na conta de água, até o ar é cobrado." (3 etapas: o ar gira o hidrômetro → o iGreen Aqua bloqueia o ar → só a
  água é cobrada; cano animado com bolhas de ar que estouram no Aqua; foto gerada na Higgsfield com o produto real
  como referência) e 17 "Quanto fica com você?" do kit (pedido R$ 1.499, GP R$ 500 por kit = R$ 50 por unidade
  revendida, GI R$ 50, Royalties até R$ 150, EQ R$ 50 por upgrade da rede). Slide de licenças (33) virou "Três formas
  de entrar": Connect FULL R$ 1.997, **Connect + Aqua R$ 2.997** (FULL + kit 10 iGreen Aqua + hidrômetro de brinde no
  lote de lançamento) e Licença Mob. Fonte: Academy › Conexões iGreen › Conexão Aqua (só páginas públicas, cópia em
  `apresentacao-igreen-2026/fontes/aqua/academy-conexao-aqua.txt`); patch `fontes/patch_2026-12-08-aqua.py`, deck
  anterior em `fontes/deck-antes-do-aqua.html`. **Numeração desde 08/12/2026**: Telecom 18/19, Seguros 20/21, Livre
  22/23, Placas 24/25, Solar 26, Mob 27–30 (Simular), simulação 31, carreira 32, licenças 33, início rápido 34,
  campanhas 35, FAQ 36, rota 37, CTA 38. Os slides 5 e 8 ainda falam em "7 conexões" sem o Aqua.
- **Simulador mais leve e ligado à Lousa (10/12/2026, relato do Jimmy no iPad: sem zoom, Pencil não desenha, "muito pesado")**:
  a janela do Simular não desfoca mais o slide (sem `backdrop-filter`); com ela aberta, `body.sim-aberto` esconde o `#stage` e
  pausa as animações do deck. No querocarregador o `?embed` mostra só o slide do simulador, sem o fundo animado e sem o carro
  3D girando sozinho. A ponte da Lousa ganhou o repasse de página dentro de página: o simulador fala com a ponte do deck, que
  manda a Pencil e a pinça para a lousa com a posição convertida. Fonte: `apresentacao-igreen-2026/fontes/patch_2026-12-10-simulador-leve.py`.
- **Novidades da Celebration 5 anos (22/12/2026, pedido do Jimmy: "iGreen Proteção Veicular e a possibilidade da Multi Rede no
  Telecom o plano de 25GB por R$99,90 (este não acumula dados)")**. Telecom (18): MULTIREDE entra como 6º plano (25 GB,
  R$ 99,90, "4 redes · não acumula"), "GB que acumulam nos tradicionais" e nota "preços com portabilidade (número novo: + R$ 5
  nos tradicionais)". Slide novo 20 "Um chip. Quatro redes. Ele escolhe a melhor." (4 antenas brancas, a de melhor sinal acende
  em azul e a linha vai ao celular "iGreen" a cada 2,6 s; ganho igual ao da Telecom + R$ 10 por chip físico ativado).
  **Regras de comunicação do Academy para o MultiRede**: "4 redes parceiras"/"redes das principais operadoras do país", nunca
  nome nem logo de operadora, antenas delas nunca em verde, não é rede de reserva/contingência, sem promessa de sinal onde não
  há cobertura. O "não acumula" veio do Jimmy (o Academy só diz "25 GB por ciclo"). Proteção Veicular: slides novos 23
  "Proteção pelo valor do carro. Sem olhar idade, CEP ou SPC." (seguro BP/SUSEP **ou** proteção mutualista no mesmo link da
  Conexão Seguros; FIPE, sem SPC/Serasa, leilão/táxi/PCD/remarcado, coberturas, teto R$ 200 mil leves / R$ 300 mil
  utilitários) e 24 "Uma proteção de R$ 350 por mês. Quanto fica com você?" (mesma comissão do Seguros: GP 5% PRO / 2,5%
  Base, GI 1%, royalties até 5% com 5 associados próprios; extras PRO Proteção = 2 proteções e 10.500 pontos com 30 adesões
  + 60 Green Points). **Vocabulário obrigatório**: proteção mutualista, "não é seguro"; Termo de Adesão, mensalidade, evento,
  cota de participação, associado (nunca apólice, prêmio, sinistro, franquia, segurado). Sem campanha de Proteção em dez/26
  (o Bônus Extra Seguros não foi estendido a ela). Slide 5: "Seguros · Proteção"; 8: Telecom "Novo: MultiRede", Seguros
  "+ Proteção"; 9 (PRO): Telecom = **2 portabilidades pagas** (Regras Licenciado PRO, 17/12; antes dizia 5) e
  "Proteção · 2 proteções". Fonte: `apresentacao-igreen-2026/fontes/patch_2026-12-22-celebration.py`, textos do Academy em
  `fontes/celebration/academy-protecao-multirede-2026-12-22.txt`, deck anterior em `fontes/deck-antes-da-celebration.html`.
  **Numeração desde 22/12/2026**: Telecom 18/19, MultiRede 20, Seguros 21/22, Proteção 23/24, Livre 25/26, Placas 27/28,
  Solar 29, Mob 30–33 (Simular), simulação 34, carreira 35, licenças 36, início rápido 37, campanhas 38, FAQ 39, rota 40,
  CTA 41. BESS e Club+ entraram no mesmo dia (item seguinte), e os números andaram de novo.
- **Club+ e BESS (22/12/2026, pedido do Jimmy: "Pode incluir, principalmente o Club+. Pode fazer um slide só pra ele com os
  planos e coberturas")**. Slide 12 "Médico no celular, 24 horas. Por menos de R$ 1 por dia.": celular com conversa de
  telemedicina animada (4 mensagens em 15 s; ?static mostra todas) e tabela dos 3 planos (iGreen Club+ R$ 19,90 · 1 pessoa;
  Duo R$ 29,90 · casal, 2 CPFs; Total R$ 49,90 · titular, cônjuge e filhos < 18, "Mais completo") × coberturas (chat 24 h,
  vídeo ou voz, agendamento seg–sex 8h–17h, 30 mil+ marcas, R$ 50 de cashback no Pix em remédios acima de R$ 50 só no Total).
  Slide 13 "Um Club+ Total de R$ 49,90. Quanto fica com você?": GP 60% na hora (R$ 29,94, até 80% em campanha), GP 20% todo
  mês (R$ 9,98, ticks J–D, "= R$ 139,72 no 1º ano"), GI 10% (+5%/mês), royalties até 10% (+ até 5%/mês); EQ 2% só no rodapé.
  Prêmios do Club+ da live (iPhone, ouro, BYD) ficaram de fora: não há regulamento. Slide 29 BESS "Um power bank gigante.
  Carrega barato, usa na ponta.": gráfico de um dia (cursor percorre 24 h em 10 s, bateria carrega 0–5h, guarda, descarrega na
  faixa PONTA 18–21h; ?static para às 19h30), 3 usos (ponta, demanda/peak shaving, backup em milissegundos), quem compra
  (Grupo A, ≥ 2.000 kWh na ponta), seu papel e "5% do contrato". Slide 30 "Um contrato de R$ 1 milhão. Quanto fica com você?"
  (exemplo do Academy: GP 5% R$ 50.000, GI 1%, royalties até 2%, EQ 0,5% = 8,5%). **Regras do BESS**: sem nome, modelo ou logo
  de fabricante; nunca prometer economia, retorno, autonomia, prazo, preço nem aprovação da locação; "locação", nunca
  "comodato"; não há case instalado. Slide 5: "Dez são à prova de raio." (10 conexões: Green, Aqua, Telecom, Seguros ·
  Proteção, Club+, Livre, BESS, Placas · Solar, Mob, Expansão; grade 4 × 3). Slide 8: "10 fontes de renda" em 5 colunas
  (Aqua "R$ 50 por unidade", BESS "5% do contrato", Club+ "até 80% + 20% ao mês" no lugar do "+ Club"). Fonte:
  `apresentacao-igreen-2026/fontes/patch_2026-12-22-clubplus-bess.py`, textos do Academy em
  `fontes/celebration/academy-clubplus-bess-2026-12-22.txt`, deck anterior em `fontes/deck-antes-do-club-bess.html`.
  **Numeração desde 22/12/2026 (45)**: Club 10, Cashback 11, Club+ 12/13, mapa 14, Green 15, Carteira 16, Bônus Extra 17,
  Aqua 18/19, Telecom 20/21, MultiRede 22, Seguros 23/24, Proteção 25/26, Livre 27/28, BESS 29/30, Placas 31/32, Solar 33,
  Mob 34–37 (Simular), simulação 38, carreira 39, licenças 40, início rápido 41, campanhas 42, FAQ 43, rota 44, CTA 45.
- Slides de campanha (numeração de 01/01/2027: 12 Cashback "Na hora", 15 legenda ⚡ do mapa, 18 Bônus Extra, 19 Turbinado, 23 Telecom,
  25 e 26 Seguros, 28 Proteção, 29 e 30 Livre, 38 migração no Mob, 43 Início Rápido, 44 Campanhas do mês e 45 trimestre Telecom)
  vencem em 31/01/2027 (o extra do trimestre do 19 e o 45, em 31/03/2027). Desde 03/11/2026 a fonte é a newsletter do mês
  (`~/Downloads/Newsletter_<Mês>-2026.pdf`, a de novembro tem 81 páginas);
  o Academy completa os regulamentos. Os valores de GP são de licenciado PRO
  (regra por vertical). Pendências e histórico do deck: memória
  `apresentacao-plano-negocios-igreen` do Claude.
- **Mapa de cobertura (slide 12)**: SVG dos 27 estados (malha do IBGE, a mesma
  de `mapa-conexao-green/componente/geometria-ufs.js`) com as distribuidoras
  por estado vindas de `mapa-conexao-green/regras.json` (gerado do backup do
  Academy) mais as exceções que o Jimmy passou em 27/10/2026: sem cobertura em
  AC, AM, AP, DF, RO e RR; em SP não atende Enel SP e CPFL Piratininga. A
  EDP São Paulo voltou em novembro/2026 (newsletter: reabertura a partir de
  350 kWh, 2 boletos, energia limitada) e aparece com a etiqueta "Reaberta";
  a Light (RJ) passou a ser atendida em 19/11/2026 (etiqueta "Novo", a partir
  de 300 kWh) e o RJ ficou todo verde. Equatorial Pará: mínimo de 100 kWh +
  custo de disponibilidade (nota na dica). Dica ao passar o mouse/tocar; clique
  fixa. **Marcadores ⚡ (âmbar)** = distribuidoras da campanha Bônus Extra
  Green do mês (tabela `BONUS` no `patch_mapa.py`, tirada do regulamento no
  export do Academy; `2` = só com troca de titularidade). É o padrão visual
  combinado em 28/10/2026 para mostrar onde uma campanha vale: marcador no
  mapa + chip na dica + legenda. **Zoom só no mapa**: roda do mouse aproxima
  no ponto do cursor (até 7×), arrasto move, pinça no toque, duplo clique ou
  o botão "Brasil inteiro" volta; a página não dá zoom. Para atualizar:
  regerar `regras.json` com o backup novo, ajustar `BONUS`/`BONUS_VIGENCIA`
  e rodar `patch_mapa.py` (idempotente: refaz só o slide do mapa (`id="slide-green"`), o CSS e o JS do
  mapa).
- **Teste do estado final dos números**: `?static&pop#N` renderiza o slide
  com a classe `pop` (fim da contagem) aplicada. Em 28/10/2026 o pulso do
  número virava o `.big` em `inline-block` e ele subia para a linha da
  etiqueta, empurrando o texto para fora da caixa (slide Seguros); o render
  estático comum não mostra isso porque não conta. Hoje só `span.pop` vira
  inline-block, e o cartão do 300% tem coluna de texto que encolhe e pílulas
  que quebram linha — as métricas de fonte variam um pouco entre navegadores
  (no Chromium do app sobravam 45 px para fora), então nada ali é `nowrap`
  rígido.
- **Slide 20 "Na prática"**: os exemplos do treinamento da Conexão Mob
  (Manual de Negócio + Academy: Gestor Base vendendo um Mob Fast, liberação
  por etapa, royalty pela diferença, requisito das recargas, fidelidade de 90
  dias, troca de bandeira e carteira). A projeção de retorno do investidor
  fica de fora de propósito (CVM/SCP); ela mora na apresentação do investidor
  em querocarregador.com.br/apresentacao e /simulador.
- **Descontos e bônus na dica do mapa (02/11/2026)**: cada estado mostra, por
  distribuidora, os descontos com o bônus (A 4%, B 2%, C 1%, D 0,4%, GP de
  licenciado PRO) e, quando a faixa exige, o consumo mínimo ("1.000+ kWh").
  Distribuidoras com as mesmas faixas ficam agrupadas. **Desde 03/11/2026 o
  hub de pós-venda da Gabi prevalece** (decisão do Jimmy): as faixas vêm da
  tabela `pvRawData` de gaabiislva.github.io/index (pública no código da
  página), copiada em `apresentacao-igreen-2026/fontes/hub-gabi-pv.json`, via
  `faixas()` no `patch_mapa.py`. Distribuidora do Academy que não está no hub
  sai do mapa. **Em 17/11/2026 o hub tirou a tabela de descontos** e ficou só
  com o consumo mínimo por pós-venda (`minKwhData`); a lista do pós-venda
  iGreen está em `fontes/hub-gabi-minimos-igreen-2026-11-19.json`. Os
  descontos seguem da cópia de 02/11, e quem não está nela (Light, Celesc PR,
  Copel SC, EDP SP) tem as faixas em `FAIXAS_FIXAS`: regra padrão do pós-venda
  iGreen, 8% A e 10% B desde o mínimo, 12% C e 14% D desde 1.000 kWh. Nome de
  fornecedora nunca entra nesses dados.
- **Botão PDF (19/11/2026)**: na barra de controles, ao lado da tela cheia,
  baixa o PDF fechado (uma imagem por slide). Link curto para mandar no
  WhatsApp: `anovaprofissao.com.br/apresentacao.pdf` (redirect temporário no
  `vercel.json` para `/apresentacao/iGreen-2026-apresentacao.pdf`). O PDF só
  muda quando o `gerar_pdf.sh` roda e os dois arquivos são copiados de novo.
  Desde nov/2026 o Chrome headless sai com erro ao fechar mesmo gravando o
  arquivo; o script confere o arquivo em vez do código de saída.
- **Teste de boot obrigatório**: `verificar_boot.sh` (junto do deck) abre o
  HTML sem `?static`, como o público vê, e falha se o slide 1 não ativar; o
  `gerar_pdf.sh` roda esse teste antes de tudo. Motivo: em 28/10/2026 o deck
  foi ao ar em branco porque a caixa dos avisos push tinha sido removida junto
  com o último slide e o script parava num erro antes de ativar o slide 1 —
  os testes com `?static` não pegam isso, porque nesse modo os avisos nem
  iniciam. Toda publicação do deck passa por esse teste.
- Avisos estilo push (canto superior direito, aleatórios, rotulados
  "exemplo"): tecla N liga/desliga; `?semavisos` abre sem eles.
- **Mudanças de 11/11/2026 (pedidos do Jimmy)**, feitas por
  `apresentacao-igreen-2026/fontes/patch_2026-11-11.py` sobre a versão anterior:
  slide 7 na ordem Green, Telecom, Seguros, Livre, Placas/Solar, Mob (+ Expansão
  e Club); **9 "iGreen Club"** (o app do cliente + clube com 30 mil+ empresas,
  descontos de até 90%, 16 logos de farmácias, cinemas e lojas em
  `fontes/club-logos/`, os mesmos do vídeo da Telecom); **10 "Cashback"** (o
  cliente indica pelo link do Club e recebe 50% do GP do licenciado na fatura:
  energia 2%, telefonia R$ 3,50 por linha, seguros 2,5%; "na hora" = campanhas
  de novembro: R$ 20 por conexão Green, R$ 20 por portabilidade, R$ 100 por
  seguro; fonte: Academy de 08/11); Telecom com 5 benefícios (GB que acumulam,
  planos flexíveis, descontos nos 30 mil parceiros, link de indicação para zerar
  a fatura, atendimento 24h no WhatsApp); Livre com o logo da Comerc Energia
  (SVG oficial branco do comerc.com.br, `fontes/comerc-logo-white.svg`; a
  Conexão Livre é com clientes e Executivos Comerc); Placas com "Único sem
  recorrência". **Simulação (slide 21)**: 6 cenários (10 e 20 de cada por mês;
  Green, + Telecom, + Seguros), ganho no mês 60 e acumulado, churn de 5% ao ano
  (retenção mensal 0,95^(1/12), ~530 de 600 ativos no mês 60), só GP de
  licenciado PRO (Green R$ 12,80 = 4% de R$ 320; Telecom R$ 7; Seguros R$ 17,50
  = 5% de R$ 350), sem royalties, porque pelo manual novo a graduação depende da
  estrutura da rede. Saíram os cenários com rede (B1/B2); o Jimmy vai criar
  outro. A caixa "Com equipe, o ganho é exponencial" fica embaixo.
- **Slide 8 "Como você ganha" em órbita (11/11/2026, pedido do Jimmy)**: SVG
  animado no lugar dos 4 cartões GP/GI/RO/EQ. Você no centro; 1ª órbita = seus
  clientes (GP, verde); 2ª = seus licenciados diretos com os clientes deles em
  volta (GI, branco); 3ª = a equipe deles e a 4ª pontilhada "sem limite"
  (Royalties, âmbar). Cada conta paga solta uma ficha que viaja até o centro; o
  licenciado dono do cliente ganha o selo "GP". **Formato orbital de propósito:
  nada de distribuição de cima para baixo em triângulo** (não pode parecer
  pirâmide). Equiparação só em texto (Executivo em diante, até o 5º nível) e o
  cartão PRO continua no slide. A equipe balança ±8° em vez de girar, para os
  nós nunca cobrirem os rótulos das órbitas. Clique em GP, GI ou Royalties isola
  o fluxo. `?static` (PDF) mostra um quadro fixo com uma ficha de cada tipo.
  Fonte: `apresentacao-igreen-2026/fontes/orbita/` (slide.html, orbita.css,
  orbita.js) aplicada por `fontes/patch_2026-11-11-orbita.py` (idempotente).
- **Último slide = chamada com dois caminhos** (pedido de 28/10/2026): "Como
  você quer começar?" → Licença Mob (igreenmob.com.br com o `ref` do Jimmy) ou
  Connect FULL (expansao.igreenenergy.com.br, `id=1971&checkout=true&tipolicenca=CONNECT`),
  com o selo "Ao clicar, você se cadastra com o licenciado Jimmy Fenner · ID
  1971". Os dois cartões são `<a target="_blank">`; no PDF viram anotações de
  link (o `gerar_pdf.sh` do deck mede os cartões com `?medir` e sobrepõe `<a>`
  nas páginas antes do `--print-to-pdf`). Se os links mudarem, trocar no HTML
  do deck e regerar o PDF com o script; nunca editar só o `index.html` daqui.

## Agendamento de reunião — /agendar (nov/2026)

Pedido do Jimmy em 03/11/2026: o mesmo agendamento do querocarregador.com.br/agendamento
nos dois sites deste repo.

- **anovaprofissao.com.br/agendar** — apresentação da iGreen Energy. Antes do
  horário, a pessoa precisa marcar "Sei que, para ser licenciado, existe um
  investimento de R$ 1.997 por ano" (exigência dele; a caixa mostra também 12x
  de R$ 197,41). Sem a marca, nem o site nem a função aceitam.
- **querovendercarregador.com.br/agendar** — Conexão Mob para integradores.
  Exige o vídeo de apresentação (o mesmo Vimeo da página, lido do
  `data-vimeo`/`data-duracao` de integradores.html no build). "Já assisti" pede
  a confirmação numa caixa; "Ainda não" abre o vídeo ali e só libera com 90% dos
  segundos realmente tocados (mesma contagem e mesma chave `qvc_video_<id>` da
  página, então quem já assistiu lá passa direto). Sem a API do Vimeo, a caixa
  de confirmação aparece depois do tempo do vídeo. Pergunta também "O que você
  faz hoje?" (mesmas opções do formulário). Desde 21/12/2026 pede também a marca da licença
  anual, como a da home, e a função recusa sem ela (ver "Confirmação da licença antes do lead" na
  seção da página).
- **Fonte única** `agendar.html`; blocos `<!--so:home-->` e `<!--so:integ-->` e
  `window.AGENDA` injetado no build. A da home é gerada em `dist/home-agendar`
  (o arquivo ganharia dos rewrites em /agendar) e o `vercel.json` faz `/agendar`
  virar uma ou outra por domínio; `/agendamento`, `/agenda` e `/home-agendar`
  redirecionam para `/agendar`. Ambas `noindex`. Fora dos domínios reais a
  marcação é **simulada** (prévia local não cria reunião).
- **Função `agenda`** (`supabase/functions/agenda`, verify_jwt ligado: o site
  chama com a chave anon): `slots`, `book` e `excluir` (este só com o login do
  painel). Regras iguais às do querocarregador: 30 min, seg 9–19, **ter 9–16**,
  qua–sex 9–19, aviso mínimo de 4 h, 14 dias à frente, ocupado lido do Google
  `freeBusy`. **A agenda é a mesma** (primary de contato@jimmyfenner.com.br, com
  os mesmos secrets `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e
  `GOOGLE_REFRESH_TOKEN` do querocarregador): uma reunião marcada num site some
  do outro. Cria o evento com Meet e convite (`sendUpdates=all`) **antes** de
  gravar o lead; se o lead não grava, apaga o evento. Uma reunião futura por
  WhatsApp/e-mail. Campo-isca `site` contra robô.
- **Banco** (`db/17-agendamento.sql`): o agendamento é um lead `tipo =
  'agendamento'` com `agenda_inicio`, `agenda_fim`, `agenda_meet`,
  `agenda_evento` e `agenda_aceite`; índice único no horário; o anon não tem
  grant nessas colunas e um lead 'agendamento' sem horário é recusado. O de
  integradores leva "página de integradores" na `solucao`, então conta como de lá
  no painel e no contador.
- **Aviso**: sai pelo gatilho de sempre (`avisa_lead_novo` → função `whatsapp`),
  que só dispara quando o lead é gravado, ou seja, com a reunião já criada.
  Mensagem própria (`corpoAgenda`: quando, Meet, o que confirmou, atuação, vídeo
  medido), e o e-mail vai **sempre também para contato@jimmyfenner.com.br**
  (pedido dele), pelo Forward Email, de no-reply@anovaprofissao.com.br (apresentação)
  ou no-reply@querovendercarregador.com.br (integradores). A pessoa recebe o
  convite do próprio Google.
- **Painel**: selo "Reunião dd/mm às hh:mm", filtro "Reuniões agendadas",
  linhas Reunião/Confirmou/Veio por no detalhe, botão "Abrir o Meet", Chamar
  com mensagem da reunião, e **Excluir chama a função `agenda`**, que apaga o
  evento (com cancelamento ao convidado se ainda não aconteceu) e o lead.
- **Botões**: home (seção Apresentação, fechamento e resultado do quiz) e
  integradores (hero, abaixo do vídeo e fechamento; `data-agendar` troca o link
  para `/agendar` no domínio deles). **Nos espelhos de licenciado não há
  agenda** (é a do Jimmy): bloco `<!--lic:agenda-->` some, o do quiz depende do
  `LIC`, e o build trava se sobrar `href="/agendar"` no espelho.
- Política de Privacidade atualizada (itens 2, 3 e 5; `ATUALIZADO` 3/11/2026).

## Disparo de mensagens pelo painel (nov/2026)

Pedido do Jimmy em 03/11/2026 (primeiro uso: convidar os leads para a live do
dia): mandar WhatsApp pelo painel para um lead ou para vários, com variáveis e
espera aleatória entre uma mensagem e a próxima. Vale para todos os leads deste
painel (home, integradores do querovendercarregador, transição, reuniões). O
querocarregador.com.br/admin ganhou o mesmo recurso, com a mesma especificação e
os mesmos testes do renderizador.

- **Onde está no painel:** caixa no começo de cada linha de lead; "Selecionar os
  N da lista" e "Limpar seleção" junto dos filtros; barra fixa no rodapé "N
  selecionados · Escrever mensagem"; botão "Enviar mensagem" no detalhe; e a
  tela **Disparos** no topo (instância padrão, número de teste e o
  acompanhamento, com Pausar, Retomar, Cancelar e a lista de cada pessoa, que se
  atualiza a cada 5 s enquanto houver disparo ativo).
- **Selo "mensagem agendada"** (pedido de 03/11/2026): quem está na fila de um
  disparo ativo ou pausado ganha um pill na linha, embaixo do nome e da cidade
  (dentro de `.lead__who`: entre 561 e ~880 px a linha não quebra, e no meio dos
  outros pills ele apagava o nome) ("Agendada hoje 18:00", "A
  partir de amanhã 09:30", "Na fila", "Pausada" ou "Enviando", com o texto
  completo no `title`) e a linha "Mensagem" no detalhe com "Ver em Disparos",
  lido com o login do painel em `disparos`/`disparo_envios` pelo `whatsapp_e164`
  ao abrir, a cada minuto, ao voltar para a lista e logo depois de criar,
  pausar, retomar ou cancelar, e some quando a mensagem sai; o cálculo é a
  função pura `painel/selo.mjs` (ES5, colada pelo build no lugar de
  `/*@@SELO@@*/`, testes em `tests/selo.test.mjs`).
- **Compositor** (modal próprio, fecha com Esc e no fundo): instância (lista da
  Evolution com perfil, número e nome, só as conectadas podem ser escolhidas; a
  escolhida pode virar padrão em `disparo_config`; sem padrão, vem a dos avisos,
  `whatsapp_config.instancia`), mensagem com botões de variável, aviso de
  variável desconhecida e de "N pessoas sem cidade", prévia por pessoa ‹ 1/N ›,
  intervalo (só com 2+ pessoas; padrão 40 a 90 s; 5 ≤ X ≤ Y ≤ 3600; estimativa de
  término), início agora ou agendado (horário de Brasília), "marcar como
  contatado" e "Mandar teste para mim". Rascunho e intervalo ficam no
  localStorage (`anp_disp_rascunho`, `anp_disp_min`, `anp_disp_max`). Enquanto
  o pedido está entrando na fila, o compositor não fecha (Esc, fundo e ✕ só
  avisam para esperar). Cada compositor gera uma `chave` que vai no "criar"
  (coluna única em `disparos`): se a resposta se perde e ele manda de novo, a
  função devolve o mesmo disparo ("já estava na fila") em vez de criar outro.
- **Variáveis:** `{primeiro_nome}`, `{nome}`, `{cidade}`, `{uf}` (ou `{estado}`)
  e `{saudacao}` (bom dia 5h–11h59, boa tarde 12h–17h59, boa noite 18h–4h59, na
  hora em que cada mensagem sai). Plano B `{cidade|sua cidade}`; variação
  `{Oi|Olá|E aí}` sorteada por mensagem. Nome todo em maiúsculas ou todo em
  minúsculas vira "João da Silva"; valor que abre frase ganha maiúscula.
  **Renderizador único** em `supabase/functions/_shared/mensagem.mjs`, ES5 de
  propósito: a função importa o arquivo e o `build.js` cola o mesmo conteúdo,
  sem as palavras de exportação, no script do painel, no lugar de
  `/*@@MENSAGEM@@*/` (o build para se o marcador sumir). Mexeu no renderizador,
  mexe no do querocarregador junto e roda `node --test tests/` (inclui um teste
  que roda o build e confere o painel).
- **Regras:**
  - **Espelho de licenciado fica fora.** A página disse ao lead que quem chama é
    o licenciado e para desconsiderar qualquer outro contato: caixa e botão
    desligados com o motivo, e a função confere no banco (`leads.licenciado`) e
    recusa com "lead de licenciado".
  - **Intervalo:** sorteado no servidor para cada pessoa (inteiro entre X e Y) e
    contado do fim do envio anterior. Uma mensagem por vez por instância, mesmo
    com dois disparos nela. Na Evolution, "digitando" de 1,2 a 3 s.
  - **Teste para mim:** vai na hora, fora da fila, para o número de teste (padrão
    5548991067007, editável na tela Disparos), com os dados da pessoa da prévia.
  - Número repetido na seleção sai uma vez só e marca todos os leads dele.
    Máximo 500 pessoas por disparo.
  - **Contatado:** se ligado, o servidor passa de "novo" para "contatado" (e grava
    `contatado_em` se estava vazio) só depois que a mensagem daquela pessoa sai.
  - **LGPD:** excluir lead apaga antes as linhas de `disparo_envios` daquele
    número e as que apontam para o lead em `refs` (pega o número antigo, se o
    WhatsApp foi corrigido no detalhe), nos dois caminhos (comum e reunião); se
    não conseguir, não apaga nada. Apagar no meio de um disparo não trava a fila:
    o gatilho `disparo_envios_apagado` tira a pessoa do total e agenda a próxima
    (ou conclui o disparo que ficou vazio).
- **Fila e pg_cron** (`db/18-disparos.sql`): tabelas `disparo_config`,
  `disparos` e `disparo_envios`; o painel só lê e apaga, quem grava é a função
  (service role), e as funções SQL (`disparo_reservar`, `disparo_concluir`,
  `disparo_devolver`, `disparo_pausar`, `disparo_retomar`, `disparo_cancelar`,
  `disparo_proximo`, `disparo_painel`) só rodam com a service role. A migração
  **instala o `pg_cron`** (não estava instalado neste banco) e agenda
  `disparos-processar`, a cada minuto, chamando a função com
  `{"action":"processar"}` por `net.http_post`. Cada chamada anda a fila por até
  55 s. Sem resposta da Evolution em 75 s, ou "enviando" há mais de 4 min, vira
  "Sem confirmação" (pode ter saído) e a fila segue. Número sem WhatsApp vira
  "Não enviado" e segue. Instância caída, inexistente ou sem permissão **pausa o
  disparo** com o motivo e devolve a pessoa para a fila sem perder a vez: conectar
  o número e tocar em Retomar.
- **Função `disparos`** (`supabase/functions/disparos`): ações `instancias`,
  `config`, `criar`, `teste`, `lista`, `pausar`, `retomar`, `cancelar` (todas com
  o login do painel) e `processar` (pública e inofensiva: só envia o que já está
  na fila e no horário). Por isso é a única daqui com **`verify_jwt` desligado**.
  Usa os mesmos secrets da `whatsapp` (`EVOLUTION_URL`, `EVOLUTION_APIKEY`); o
  token das instâncias nunca sai da função. Publicar:
  `supabase functions deploy disparos --project-ref buapklmgdjcoyzrmhhcd --use-api --no-verify-jwt`.
  O limite de parede vale para o worker, que o Supabase reaproveita entre
  chamadas (Free: encerrado aos 150 s, sem chamada nova depois dos 75 s; pagos:
  400 s e 200 s). Nenhum envio espera a Evolution além do fim do worker: perto
  dele a espera encolhe até 15 s e o que passar vira "Sem confirmação". A função
  supõe 150 s e passa a 400 s quando recebe chamada num worker com mais de 80 s.
  Parar de reservar cedo foi descartado: deixava a fila parada quase um minuto
  a cada dois.
- **Modo demonstração:** instâncias falsas e fila simulada (anda um por consulta,
  de vez em quando um número "sem WhatsApp"), para ver as telas sem login.
- **Testado em 03/11/2026, sem tocar em produção:** renderizador e build
  (`node --test tests/`), SQL em PGlite (migração rodada duas vezes, fila,
  espera, pausa, retomada, cancelamento, recuperação de "enviando", contatado só
  de "novo", uma instância sem dois envios, acesso por papel), função no Deno
  contra Evolution e banco falsos, e as telas em jsdom no modo demonstração.
  Falta: aplicar a 18, publicar a função e mandar o primeiro teste para o
  número dele antes do primeiro disparo real.

## Painel dos licenciados — anovaprofissao.com.br/painel (nov/2026)

Pedido do Jimmy em 04/11/2026: os licenciados com espelho (hoje o Mario) e os
próximos que ele criar entram num painel próprio, com login por código no
WhatsApp, como o /painel do igreencel.com.br.

- **Login**: a pessoa digita o WhatsApp cadastrado na tabela `licenciados`
  (com ou sem o 9, com ou sem 55), recebe um código de 6 números e entra. O
  código fica só como hash (`acessos_painel`), vale 10 min e 5 tentativas,
  no máximo 3 pedidos por número a cada 15 min; a resposta é a mesma para
  qualquer número. A sessão é um token aleatório de 30 dias no localStorage
  (`anp_painel`), e o banco guarda só o hash (`sessoes_painel`); "Sair" encerra.
- **O número que manda os códigos** é configurável no /admin (botão
  **Licenciados**, lista vinda da Evolution pela função `disparos`) e fica em
  `painel_config.instancia_codigos`. Começa em `1575` (o número do Jimmy final
  1575, pedido dele); sem escolha, usa a instância dos avisos de lead.
  "Mandar teste para mim" manda uma mensagem por ela para (48) 99106-7007. A
  tela mostra também os últimos códigos pedidos (enviado, não saiu, entrou).
- **O que o licenciado vê**: visitas da página dele (30 dias), leads (30 dias),
  quantos esperam contato, e a lista dos leads da página dele (um por linha),
  com detalhe, status, anotações e "Chamar" (marca como contatado). Não apaga
  lead: pedido de exclusão passa pelo Jimmy.
- **O Jimmy** (5548991067007, fixo em `ADMINS` na função) entra no mesmo
  painel e escolhe de qual licenciado ver.
- **Acesso por licenciado**: coluna `licenciados.painel_ativo`, ligada por
  padrão; o /admin liga e desliga, e desligar tira a pessoa na hora (a função
  confere a cada pedido). `ultimo_acesso_painel` aparece no /admin.
- **Função `painel`** (verify_jwt ligado): ações codigo, entrar, dados, lead e
  sair com o token no corpo; config, config_salvar e config_teste com o login
  do /admin. Migração `db/19-painel-licenciados.sql`. Página `painel.html`
  (`noindex`, `painel` nos slugs reservados). O aviso de lead do espelho
  termina com "Seus leads: anovaprofissao.com.br/painel".
- **Para dar acesso a um licenciado novo**: basta a linha dele em
  `licenciados` com o WhatsApp certo (o mesmo cadastro do espelho).

## Cadastro de licenciados pelo /admin (nov/2026)

Pedido do Jimmy em 04/11/2026: ele mesmo cria e edita os licenciados, sem
pedir ao Claude. /admin > **Licenciados** > **Novo licenciado** (ou Editar).

- **Formulário**: nome completo, nome na página, como é chamado, tratamento
  (licenciado/licenciada), endereço (`/<slug>`, não muda depois de criado),
  WhatsApp, e-mail, cidade, UF, região, link de cadastro da iGreen ou só o ID
  (com só o ID sai `?id=<ID>&checkout=true&tipolicenca=CONNECT`, igual ao
  dele), desde (mês), qualificação, apresentação (vazia = texto modelo),
  Instagram, YouTube, grupo, Pixel e a foto. A foto é recortada no navegador
  em 4:5 (arrasta e aproxima) e sai JPEG 760x950. "Testar link" abre o link
  de cadastro para ele conferir se o ID é mesmo da pessoa.
- **Função `painel`**, ações com o login do /admin: `lic_salvar` valida tudo
  (a mesma trava do build: nada de Jimmy/Fenner, do número, do ID 1971 nem das
  redes dele; WhatsApp único entre licenciados; endereço livre e fora de
  `RESERVADOS`, que precisa ficar igual ao do build.js), sobe a foto no bucket
  (`<slug>-<ms>.jpg`, apaga a antiga), grava a ficha e chama o deploy hook;
  `lic_ativo` põe/tira a página do ar (coluna `ativo`, que também decide para
  quem vão os leads); `lic_publicar` só publica de novo.
- **Publicação**: deploy hook da Vercel `admin-licenciados` (branch main), no
  segredo `VERCEL_DEPLOY_HOOK` da função. O build roda `tools/licenciados.mjs`,
  que lê `licenciados_publicos()` com a chave anon (só ativos com ficha
  completa, sem e-mail), baixa as fotos para `dist/media/licenciados/` (nome
  com data: o /media tem cache de 30 dias) e devolve as fichas. Se o Supabase
  falhar, o build para e a versão anterior fica no ar (de propósito: publicar
  sem um licenciado apagaria a página dele).
- **Acompanhamento**: a página leva `versao` em `window.ANP_LIC`; o /admin
  consulta `/<slug>` a cada 10 s até ver a versão nova (ou o 404, ao tirar do
  ar) e avisa "No ar"; em 6 min sem mudança, avisa que a versão anterior
  continua no ar e manda tocar em "Publicar de novo".
- **Build local sem banco**: `LICENCIADOS_TESTE=tests/fixtures/licenciados node build.js`
  (os testes usam isso). Sem a variável, o build lê o banco de produção.
- **Gênero**: `feminino` troca "licenciado/estabelecido" por "licenciada/
  estabelecida" no topo, nos selos, no rodapé e nas páginas jurídicas.
  "Licenciado desde" e "Qualificação" somem quando vazios.
- Migração `db/20-licenciados-no-admin.sql` (colunas da ficha, bucket,
  `licenciados_publicos()`, índice único do WhatsApp e a ficha do Mario).

## Cadastrar o lead no iGreen Mob, pelo favorito (27/12/2026)

Botão "Cadastrar no iGreen Mob" no detalhe do lead do /admin (não aparece no lead do espelho
de licenciado). Abre `igreenmob.com.br/pre-cadastro` no link do Jimmy, em aba nova, e o favorito
"Cadastrar no Mob", tocado nessa aba, pede o lead por `postMessage` e preenche os campos. O
favorito é o do querocarregador (`querocarregador.com.br/favorito-mob.js`; instalação em
`/favorito-mob.html`; detalhes no README de lá). O painel só responde à origem da iGreen Mob e à
aba que ele abriu (`cadastrarNoMob` no `admin.html`, `tests/favorito-mob.test.mjs`); nada vai no
endereço. Ele não envia sozinho e deixa a autorização de contato desmarcada: a Política de
Privacidade daqui cobre o cadastro de licenciado na iGreen Energy, não o da Mob, então o pré-cadastro
depende do sim da pessoa. Página com "Pré-cadastro feito" vira uma linha nas anotações do lead.

## Diário de reuniões — anovaprofissao.com.br/reunioes (nov/2026)

Pedido do Jimmy em 04/11/2026: acompanhar os leads das chamadas do Meet (status das
reuniões, temperatura, lembretes) e mexer em tudo num lugar só. Botão **Reuniões** no topo
do /admin; mesmo login (Supabase auth, mesma sessão do navegador).

- **Quem preenche** é o assistente do Mac (`/Volumes/Sandisk/Claude/Reunioes/_ferramentas/assistente`,
  LEIA-ME manda): a rotina horária lê as anotações do Gemini no Drive e grava reuniões e
  lembretes; o ciclo do launchd (2 min) manda os lembretes e lê as respostas do Jimmy no
  WhatsApp (instância 1575). O que ele muda no painel vale para o WhatsApp e vice-versa.
- **Página** `reunioes.html` (só o corpo, `noindex`, `reunioes` nos slugs reservados aqui e
  na função `painel`). Abas Leads, Lembretes e Reuniões: situação e temperatura do lead,
  editar, remover, status de cada reunião, comentários, criar/adiar/apagar lembrete e
  **Mandar mensagem** ao lead (escolhe a instância; a 1575 fica de fora, é a do assistente).
  `?demo` mostra a tela com dados falsos, sem login.
- **Banco** (`db/21-reunioes.sql`): `reunioes_leads`, `reunioes`, `reunioes_lembretes`,
  `reunioes_comentarios`, `reunioes_envios` e `reunioes_config`. RLS ligada **sem policy** e
  nada para anon/authenticated: tudo passa pela função. Os leads daqui são separados da
  tabela `leads` do site (gente da agenda e do Turbo, não do formulário).
- **Função `reunioes`** (`--no-verify-jwt`): o Mac entra com o cabeçalho `x-assistente-token`
  (o banco guarda só o sha256 em `reunioes_config`; o token fica em `.token` no Mac, nunca no
  repositório), o painel com o login. Ações do Mac: estado, gravar, lembrete_criar,
  lembrete_patch, reuniao_patch. Do painel: estado, lead_salvar/remover, reuniao_salvar/remover,
  lembrete_criar/salvar, comentar, comentario_remover, instancias, enviar (Evolution, com
  registro em `reunioes_envios`). Temperatura do lead e status da reunião que o Jimmy muda à
  mão (`temperatura_por` / `status_por = 'jimmy'`) não são sobrescritos pela próxima leitura
  da transcrição.
- Publicar: `supabase functions deploy reunioes --project-ref buapklmgdjcoyzrmhhcd --use-api --no-verify-jwt`.
  A função `painel` foi republicada no mesmo dia (versão 4, `verify_jwt` ligado) só para
  reservar o endereço `reunioes`; conferido: sem chave 401, chave anon 403.
- **Telefone e Turbo no lead** (migração 22, coluna `turbo_url`): no lugar do "sem telefone", os
  botões **+ Telefone** e **+ Turbo** abrem um formulário no próprio cartão; com link, aparece
  **Turbo ↗**. A função só aceita `https://igreenturbo.com.br/...` (tira o www, recusa a raiz).
  O assistente do Mac preenche sozinho pelo evento da agenda: o Turbo põe o link da conversa
  (`/app/inbox?contact=<id>`) e o telefone na descrição dos eventos que cria
  (`node assistente.mjs completar` refaz para os leads que já estão no banco).
- **Link e WhatsApp pelo próprio Turbo** (22/12/2026, pedido do Jimmy: "boa parte das reuniões que eu agendo
  foram agendadas no turbo"): o botão "Agendar reunião" da Inbox do Turbo cria o evento **sem descrição** (o
  cliente é convidado e leria), então o caminho acima não achava nada. O Turbo guarda o id do evento junto do
  contato (`appointments.external_event_id`), e a função pergunta por ele na rota só de leitura
  `igreenturbo.com.br/api/public/extension/appointments` (eventos e telefones, até 200 de cada). Roda no fim de
  todo `gravar` do Mac, para **todos** os leads incompletos (se o Turbo falhar, a gravação seguinte completa), e na
  ação do Mac `turbo_completar`. Regras em `supabase/functions/_shared/turbo-lead.mjs`, testes em
  `tests/turbo-lead.test.mjs`: só preenche campo vazio; o evento mais novo vale; sem evento do Turbo, a conversa sai
  pelo telefone do lead; o número não vai para lead "convidado de/trazido por" nem se repete em dois leads (a função
  acha o lead pelo telefone antes do nome, e os dois se misturariam). Nunca por nome.
- **WhatsApp em todo lead** (22/12/2026, pedido do Jimmy: "Preciso que todas as origens de agendamento me tragam estas
  informações"). Conferido nesse dia (eventos de 25/10/2026 a 20/01/2027): Turbo, querocarregador, `/agendar` e
  a agenda de reservas do Google sempre trazem um número (o da reserva é de quem reservou). Ficam sem o **Meet aberto na
  hora** (13 dos 23 leads sem número), o evento criado à mão e o convidado de outra pessoa. Para esses:
  - **Sugestão pelo nome** (`supabase/functions/_shared/fone-lead.mjs`, testes em `tests/fone-lead.test.mjs`): a função
    pergunta ao Turbo pelo primeiro nome (campo `names` da mesma rota `extension/appointments`) e devolve até 3 contatos.
    **Nome nunca preenche sozinho**: o Jimmy escolhe. Número que já é de outro lead aparece com o nome do dono e sem o botão.
  - **Painel**: botão "📵 N sem WhatsApp" na aba Leads (filtra) e, em **+ Telefone**, os contatos sugeridos com
    "Ver conversa" e "Usar este" (ação `fone_sugestoes`).
  - **1575**: depois da reunião, o assistente do Mac pergunta uma vez pelo número do lead que ficou sem
    (`lib/fone.mjs` de lá; chave `perguntarWhatsApp.ativo` no `config.json`) e grava pela ação `lead_fone`, que só entra em
    lead vazio e recusa número de outro lead. A agenda da manhã marca "📵 sem WhatsApp" (ação `turbo_eventos`).
- **Conversa no cartão do lead** (23/12/2026, pedido do Jimmy: "puxar as conversas num botão de mensagem como já temos em
  outras aplicações"): o botão verde **Conversa** abre a mesma janela do /admin (ver "Conversa pelo iGreen Turbo"), com os
  mesmos arquivos e a mesma função `conversa`. Tomou o lugar do botão WhatsApp, que ficou no topo da janela; número
  que não é celular do Brasil continua com o WhatsApp, e o **Turbo ↗** continua. "Mandar mensagem" e o "✉️ Agendar msg" do lembrete
  abrem a Conversa (o lembrete já no dia e na hora dele); o formulário antigo ficou para quem só tem o link do
  Turbo e para o **Pedir autorização** do short. Embaixo do nome, o selo da conversa ("Respondeu há 2 h").
  - **Lembretes acompanham:** depois de enviar, agendar ou cancelar, a página chama a ação `conversa_feita` da função
    `reunioes` (mesma regra do `enviar`/`agendar` daqui, `_shared/encaminhar.mjs`). A mensagem já saiu quando ela é
    chamada: se falhar, a página só avisa que os lembretes não acompanharam. `agendados` passou a ler também os
    contatos de `conversa_agendadas`, porque a agendada pela Conversa pode estar no contato do outro número.
  - **O que é daqui** fica em `CV_PAGINA` e `cvDoLead` no `reunioes.html`. Mensagens prontas: grupo `reunioes`
    (db/40, primeira pronta "Depois da reunião") + "todos"; as de `agendamento` só com reunião marcada.
  - Remover o lead apaga o resumo da conversa dele; as agendadas no Turbo não são canceladas.
- **Follow-up agendado no iGreen Turbo** (nov/2026): Mandar mensagem › **Agendar follow-up** cria
  a mensagem em `scheduled_messages` do Turbo, no contato do lead, pela rota
  `igreenturbo.com.br/api/public/extension/schedule` (Turbo versão `c13c6c77`, commit `d4033658`).
  Ela aparece no contato lá e sai pelo envio de agendadas do próprio Turbo, do número daquela
  conversa; "não mandar se o lead responder antes" é o `cancel_on_inbound` de lá. Sem link do
  Turbo, a função acha a conversa pelo telefone (a mais recente, ou a da instância do lead) e
  guarda o link. O painel lista as agendadas de todos os leads com link numa chamada
  (`agendados`) e cancela (`agendado_cancelar`); lembrete com lead tem o atalho "✉️ Agendar msg".
  Segredo `TURBO_TOKEN` (token gerado pelo Jimmy no Turbo, Configurações › Extensão do navegador;
  no Turbo fica só o hash em `extension_api_tokens`). Sem ele, o resto do painel funciona e o
  agendar responde "Falta ligar o Turbo". Gravou o segredo: publicar a função de novo.
- **Marcar e remarcar reunião no Google Agenda** (06/11/2026): "+ Marcar reunião" no título
  Reuniões do lead e "🔁 Remarcar" nas que já passaram (ação `reuniao_marcar`). Cria o evento com
  Meet na mesma agenda do /agendar (contato@, segredos `GOOGLE_*` do projeto), com o título da
  reunião anterior ("Reunião com X - instância") e a descrição no formato dos eventos do Turbo
  ("Lead: Nome (55…)" e "Conversa no Turbo: link"), para o assistente do Mac ler. Convida quem
  estava no evento anterior (lido no Google) e os e-mails extras; sem convidado, `sendUpdates=none`.
  Horário ocupado (`freeBusy`) volta `conflito` e o painel pergunta antes (`forcar`). Grava a
  reunião `evt:<id>` como `agendada` com `status_por = 'painel'` (não `jimmy`, para a rotina poder
  trocar para realizada/sem gravação quando a transcrição chegar, juntando pelo `event_id`) e, na
  remarcação, `remarcada_para` na antiga, sem mudar o status dela. Não cria agendamento no Turbo
  (sem os lembretes automáticos de lá).
- **Tarefas e lembretes que se repetem** (12/11/2026, migração 27): `reunioes_lembretes.tipo`
  (`lembrete` sempre com hora; `tarefa` com prazo opcional), `avisar` (tarefa só manda mensagem na
  hora se tiver hora e pedir; senão aparece na agenda das 06:30 e no comando *tarefas*) e `repetir`
  (`{tipo: diario|uteis|semanal|mensal, hora, dias?, dia?}`). A regra e a próxima data ficam em
  `supabase/functions/_shared/repeticao.mjs` (testes em `tests/repeticao.test.mjs`): repetido criado
  sem `quando` começa na próxima vez da regra; `lembrete_enviado` (o Mac chama depois de mandar)
  leva o repetido para a próxima vez e deixa os outros como "enviado"; `lembrete_pular` pula a
  próxima. No painel: aba **Lembretes e tarefas**, tipo e repetição na criação, prazo opcional,
  filtro, **Pular a próxima** e **Parar** no repetido. Os comandos de WhatsApp ficam no assistente
  do Mac (*tarefa …*, *lembrar todo dia 9h …*, *pular*, *parar*, *tarefas*, *lembretes*).
- **Trechos para short e autorização** (12/11/2026, migração 28): a rotina do diário marca em cada
  reunião com lead os trechos bons para short em `reunioes.momentos` (null = ainda não olhou,
  `[]` = nada; até 8 itens `{ini, fim, quem, tipo, fala, porque, cuidado, forca, fonte, usado}`,
  regras em `supabase/functions/_shared/momentos.mjs`, testes em `tests/momentos.test.mjs`) e o
  vídeo da gravação em `gravacao_id`. O `gravar` só preenche quando ainda é null (não desfaz o que o
  Jimmy ou a sessão dos shorts mexeram) e devolve `momentos_descartados`; o `reuniao_patch` e o
  `reuniao_salvar` aceitam a lista inteira e recusam item inválido. Lead: `short_ok`
  (null/pedido/sim/nao) e `short_ok_em`. Painel: bloco **🎬 Trechos para short** na reunião
  (Usado/Desmarcar/Tirar, link da gravação), pílula 🎬 no cartão, seletor de autorização,
  **Pedir autorização** (abre a mensagem pronta; depois de mandar, marca "pedido") e o filtro
  Short na aba Leads. O Mac gera `Reunioes/Momentos para shorts.md` (separado por autorização) e
  `dados/momentos-para-shorts.json`; é daí que a sessão dos shorts parte.
- **Gerar short pelo painel** (12/11/2026, migração 29): aba **🎬 Shorts** do /reunioes. O Jimmy
  escolhe trechos (**＋ Short** na aba ou no bloco de trechos da reunião; a escolha fica no
  `localStorage`, com ordem, título de abertura e recado) e aperta **Gerar short** → `short_criar`
  grava em `reunioes_shorts` uma CÓPIA dos trechos (regras em `supabase/functions/_shared/shorts.mjs`,
  testes em `tests/shorts.test.mjs`; trecho sem `gravacao_id` não entra). Status: fila → montando →
  pronto → aprovado → publicando → publicado; pronto → ajustar → montando; montando/publicando →
  erro (**Tentar de novo** volta para aprovado/ajustar/fila); descartado apaga a prévia. Quem monta
  e publica é a rotina **shorts-do-painel** do Mac (`studio/tools/shorts-painel`, LEIA-ME lá), com
  o token do assistente: `shorts_fila`, `short_upload` (link assinado para subir a prévia no bucket
  privado `reunioes-shorts`, `<id>/v<N>.mp4`, até 50 MB), `short_marcar` (passos permitidos em
  `macPode`; "pronto" exige o arquivo no bucket; "publicando" confere de novo que nenhum lead dos
  trechos recusou (`short_ok = nao`); "publicado" marca os trechos como `usado: "painel dd/mm"` na reunião)
  e `short_avisado`. No painel, o pronto mostra a prévia (link assinado de 2 h no `estado`, de todos os shorts com vídeo numa chamada só, `linksVideos`; até 04/12/2026 só os 12 mais novos ganhavam link e os prontos mais velhos ficavam "Prévia indisponível"; o `estado` traz os 60 pedidos mais novos e mais todo pedido aberto, `shortsDoEstado`), quem
  aparece com a autorização, destinos (YouTube Shorts @jimmyfenner; Reels @minerandoosol com até 3 colaboradores, campo "Colaboradores do
  Reels" desde 08/12/2026: `publicacao.colaboradores` null = padrão do tema (@querocarregador; licenciado sem ninguém),
  lista = escolhida, regras em `normalizarColaboradores`; o Mac grava o resultado do convite em `publicado.colaboradores`/
  `colaborador_erro` e a ação do Mac `short_colaboradores` só preenche a lista vazia) e o texto proposto pelo Mac (`short_salvar`); **Aprovar e publicar**
  (`short_aprovar`) não espera autorização (ordem do Jimmy de 14/11/2026, "produza-os sempre"):
  só quem recusou (`short_ok = nao`) fica de fora, no pedido (`montarTrechos`), na aprovação e na
  publicação (`recusaram`). O "Pedir autorização" continua como cortesia. Aviso no WhatsApp (pronto, erro, publicado): ciclo do
  assistente do Mac (`lib/shorts.mjs`), uma vez por mudança (`avisado`). Link direto:
  `/reunioes?aba=shorts`.
- **Shorts automáticos e Stories** (17/11/2026, "gere todos os shorts, os que eu não gostar eu
  removo"): ação do Mac `shorts_auto` (o `fila` do shorts-painel chama antes de listar) cria um pedido
  por reunião com `gravacao_id` e trechos que nunca entrou em pedido nenhum, nem descartado
  (`pedidosAutomaticos` em `_shared/shorts.mjs`: trechos não usados, mais fortes até 105 s brutos, o
  mais forte abre e o resto na ordem da conversa). Destino novo `stories` (Stories do @minerandoosol,
  desligado por padrão, `DESTINOS_PADRAO`); `publicado.stories = true` quando sai.
- **Ajuste criativo com custo aprovado** (19/11/2026, migração 32, pedido do Jimmy: "é usado o /remotion-best-practices
  com liberdade pra usar o higgsfield pra geração de imagem e o elevenlabs pra geração de audio?" → "Sim, custo aprovado"):
  no ajuste ou no recado ele pode pedir animação, gráfico, imagem, música, efeito ou voz. O que é Remotion sai de graça
  (`extras/Extras.tsx` do pedido, manual em `studio/tools/shorts-painel/LEIA-ME.md`). O que precisa ser gerado
  (Higgsfield: imagem/vídeo; ElevenLabs: música/efeito/voz) para antes: o Mac grava `reunioes_shorts.orcamento`
  (`{itens: [{plataforma, o_que, modelo, creditos, usd}], higgsfield, elevenlabs, usd, saldo, nota, pedido_em, decisao,
  decidido_em, gasto, gasto_antes}`) e o status **`orcamento`** ("💳 custo para aprovar"); o painel mostra o que quer
  gerar e quanto custa, com **Gerar por N créditos** e **Fazer sem gerar** (`short_orcamento`, decisão aprovado/recusado;
  volta para `ajustar` ou `fila` por `voltaDoOrcamento`) e **Mudar o pedido** (`short_ajustar` também a partir de
  `orcamento`, que descarta a proposta e guarda o já gasto em `gasto_antes`). O Mac não passa do aprovado (`gastar` no
  painel.mjs) e grava o gasto real ao marcar "pronto" (`gasto`); o card pronto mostra "Geração aprovada: até X · gastou Y".
  Créditos de cada plataforma são moedas diferentes: totais separados, `usd` só como referência. Regras puras em
  `_shared/shorts.mjs` (`normalizarOrcamento`, `normalizarGasto`, `somarGasto`, `voltaDoOrcamento`, `macPode`
  montando → orcamento), testes em `tests/shorts.test.mjs`. Aviso no WhatsApp pelo assistente do Mac (`orcamento:<pedido_em>`).
- **Lembrete encaminhado** (12/11/2026, migração 30, "agendei mensagem para o Danilo e ele continua no
  topo dos lembretes"): `reunioes_lembretes.encaminhado` = `{como: agendada|enviada|manual, em, para,
  agendada_id, texto}`. O `agendar` (Turbo) e o `enviar` do painel marcam sozinhos os lembretes abertos
  do lead que vencem até o fim do dia da mensagem, mais o lembrete de onde partiu o **✉️ Agendar msg**
  (`lembrete_id`); nunca os repetidos nem tarefa sem prazo (regra em `_shared/encaminhar.mjs`, testes em
  `tests/encaminhar.test.mjs`); o pedido de autorização de short vai com `encaminhar: false`. Botões
  **✓ Já encaminhei** e **↩︎ Voltar para a fila** (`lembrete_salvar` com `encaminhado`). Volta para a
  fila sozinho ao adiar, reabrir ou cancelar a mensagem agendada (`agendado_cancelar` limpa pelo
  `agendada_id`). No painel ficam numa seção "✉️ Encaminhados · esperando resposta", fora dos números
  de "Lembretes hoje" e da aba. No Mac: não saem no WhatsApp na hora, não entram na agenda das 06:30
  (só a contagem), vão para uma lista à parte no *pendentes* e no Diário.

## Conversa pelo iGreen Turbo (nov/2026)

Pedido do Jimmy em 17/11/2026: no querovendercarregador.com.br/admin (o mesmo painel deste
projeto) a mesma Conversa do igreencel e do querocarregador. O botão **Conversa** substitui o
Chamar (o espelho de licenciado continua com o Chamar, porque a página disse que quem chama é o
licenciado) e abre a janela com o que já foi trocado nos dois números do Jimmy no Turbo
(`pessoal` 7007, o principal daqui, e `carregador` 2413), relida a cada 6 s.

- **O que manda, pelo número escolhido em "Sai pelo"** (sem escolha, o da última mensagem que ele
  mandou): texto, áudio gravado, vídeo redondo (grava até 60 s ou converte um vídeo anexado com
  `mediabunny` 1.56.2, carregado do jsDelivr só quando precisa), foto, vídeo, documento e fluxo
  ativo do Turbo, inteiro ou a partir de uma etapa. Os gravadores são os do igreencel: onda ao
  vivo, aviso de microfone mudo ou cortado, prévia com Descartar/Gravar de novo/Enviar. Arquivo
  sobe do navegador direto para o Turbo (URL assinada). Enviar marca "Novo" como "Contatado".
- **Agendar** (relógio): só texto, pela rota `schedule` do Turbo (a mesma do diário de reuniões),
  com "Não mandar se a pessoa responder antes" ligado por padrão; o contato é criado antes no
  número escolhido (`lead-contact`). As agendadas do número aparecem na janela com Cancelar e
  entram no selo "Agendada" da lista (o mesmo do disparo: vale o mais próximo; `selosTurbo` e
  `seloMaisProximo` em `painel/selo.mjs`). A cada 5 min a função relê no Turbo as agendadas dos
  contatos conhecidos (pega também as criadas pela Inbox de lá).
- **Mensagens prontas** (`mensagens_prontas`, editáveis na própria janela: nome do botão, para
  quem aparece e texto com as variáveis do disparo e `{reuniao}`). O toque só preenche a caixa;
  a saudação acompanha a hora de saída (muda se ele agendar) e as variações ficam fixas enquanto a
  pronta está na caixa. As quatro primeiras são os textos do antigo Chamar. Variável digitada à
  mão também vira texto na hora do envio.
- **Selo da conversa** embaixo do nome ("Você ainda não mandou mensagem", "Respondeu há 2 h"...),
  filtro "Todas as conversas" pela situação e a ordem "Última conversa no WhatsApp". O painel lê
  os resumos guardados (`conversa_resumo`) e pede ao Turbo, pela função, os de mais de 10 min:
  os 50 do topo, ou todos com o filtro ou a ordem da conversa ligados (25 por pedido).
- **Função `conversa`** (`supabase/functions/conversa`, verify_jwt ligado, login do painel):
  ler, enviar, upload, fluxos, etapas, fluxo, resumos, agendar, agendadas, cancelar_agendada.
  Usa o segredo `TURBO_TOKEN` (o mesmo da `reunioes`, workspace do Jimmy). Recusa espelho de
  licenciado. Contas puras em `supabase/functions/_shared/conversa.mjs` (ES5, coladas no painel
  pelo marcador da conversa; testes em `tests/conversa.test.mjs`); a janela é
  `painel/conversa-ui.js`, colada pelo marcador da janela (prefixo `cv`). Os gravadores de áudio e
  de vídeo redondo, os ícones (`cvIc`) e o `CV_GIRA` saíram dela em 14/12/2026 para
  `painel/gravadores.js` (marcador `/*@@GRAVADORES@@*/`, colado antes da janela), porque o painel de
  grupos usa os mesmos. O `op` aceita `rotulo` (botão de mandar) e `nota` (embaixo do vídeo).
- **Banco** (`db/31-conversa.sql`): `conversa_resumo` (só contagens e datas, sem texto, e o
  contato do lead em cada número do Turbo), `conversa_agendadas` (o painel lê e apaga; quem grava
  é a função) e `mensagens_prontas`.
- **LGPD:** Excluir cancela no Turbo as agendadas pendentes do número e apaga o resumo e as
  agendadas antes de apagar o lead; se não conseguir cancelar, nada é apagado.
- **A mesma janela no /reunioes** (23/12/2026): o HTML e o estilo saíram do `admin.html` para `painel/conversa.html` e
  `painel/conversa.css` (marcadores `<!--@@CONVERSA_HTML@@-->` e `/*@@CONVERSA_CSS@@*/`), e o build cola tudo nas
  duas páginas. Mexer na janela muda as duas. O que é diferente lá vem de `CV_PAGINA`, que a página define antes
  do `conversa-ui.js`; no /admin ela não existe. `tests/build.test.mjs` confere as duas.
- **Microfone e câmera:** o `vercel.json` bloqueia os dois no site todo e libera só em `/admin`, `/reunioes`,
  `/meet`, `/grupos` e na raiz de grupos.anovaprofissao.com.br (`Permissions-Policy`).
- **Testar sem banco:** a cópia de demonstração (`url` vazio no `CFG`) tem conversas, fluxos,
  agendadas e prontas falsas. O navegador do app bloqueia microfone e câmera; para ver os
  gravadores, troque `navigator.mediaDevices.getUserMedia` por um tom e um canvas na página.

## Remarketing de licenciados — anovaprofissao.com.br/remarketing (10/12/2026)

Pedido do Jimmy: quem está cadastrado na rede dele no Escritório iGreen e não está com a licença
ativa (vencida, cancelada, nunca ativada), com o nível, se é direto dele ou de quem, a linha de
patrocínio e o WhatsApp do balão do Escritório; só para ele, com mensagens e fluxos pelo iGreen
Turbo e observações que também ficam no Turbo.

- **Página:** `/remarketing` é o `admin.html` com `window.ANP_VISTA="remarketing"` (build.js), mesmo
  login; no /admin, o botão **Remarketing**. Tela em `painel/remarketing-ui.js` (marcador
  `/*@@REMARKETING_UI@@*/`). A **Conversa** é a mesma janela dos leads (`cvAbrir` com um objeto
  `tipo:"remarketing"`, `remarketing:<idconsultor>`); mandar algo marca "contatado"; mensagens prontas
  `para='remarketing'` aparecem só ali (as "todos" são de leads e não aparecem).
- **Dados:** nunca do servidor. O leitor `painel/remarketing-coletor.js` (`rmColetar`, marcador
  `/*@@RMK_COLETOR@@*/`) roda no Escritório já logado: `network-map/data` (rede inteira, nível,
  patrocinador) → `network-map/<id>/detalhe` de quem não está ativo (`perfil.validadeLicenca`) →
  `network-map/<id>/contato` só se o celular do mapa não for celular BR (o `wa` do balão é 55 +
  celular). A API do Escritório dá 429 depois de ~300 pedidos seguidos: 4 pedidos/s, pausa de 15 s no
  429. Primeira leitura ~8 min (1.896 pessoas); as seguintes só leem quem mudou de situação.
- **Sessão do Escritório** (mudou entre 22 e 24/12/2026): todo pedido à `api-vo` leva a sessão de identidade
  (`vo_identity_token`) no cabeçalho `X-Identity-Session`; sem ela vem 401 mesmo com ele logado. O token
  (`vo_session_token`) vale 15 minutos. O leitor troca o token vencido ou recusado por `POST /auth/identity-session`,
  como a página faz, e guarda só na memória. **Favorito instalado antes de 24/12/2026 não funciona mais:** o código
  fica dentro dele, então é preciso apagar o antigo da barra e arrastar o botão de novo.
- **Favorito "Atualizar remarketing"** (montado na página a partir de `rmColetar.toString()`): clicado no
  Escritório, abre `/remarketing#escritorio`; a página manda `rmk-pronto` com quem já conhece, recebe
  `rmk-dados` por postMessage (só da origem do Escritório e do `window.opener`) e grava pela função.
- **Navegador do app do Claude** (UA com `Claude/`): lá o `window.open` não abre aba nova, troca a do
  Escritório e chega sem `window.opener` (a primeira carga, em 10/12/2026, travou nisso). O favorito então
  lê na própria aba e leva a lista em `window.name` (`{"rmk":"rmk-dados-v1",...}`) para
  `/remarketing#escritorio-aba`; a página lê e apaga o `window.name` ao abrir e só grava sozinha se
  `document.referrer` for o Escritório (senão pede "Gravar a lista"). O mesmo caminho vale quando a janela
  é bloqueada. Para não reler as licenças, o favorito guarda no localStorage do Escritório
  `__rmk_conhecidos_v1` (id, situação e datas; sem nome nem telefone) e aceita um pedido
  `rmk-pedido-v1` com os conhecidos em `window.name`. Sem barra de favoritos no app, o Claude roda o
  código de `node tools/remarketing-favorito.mjs` na aba do Escritório. Testes: `tests/remarketing.test.mjs`.
- **Limite de 1.000 linhas:** o PostgREST do Supabase devolve no máximo 1.000 linhas por pedido. A primeira
  versão do `importar` lia "quem já estava na lista" de uma vez e só conhecia 1.000 das 1.896 (o "novas"
  saía errado e quem passava da linha 1.000 nunca virava "renovou" nem "fora da rede"). Corrigido em
  10/12/2026 (lê em páginas de 1.000); a tela também lê a lista em páginas. Toda leitura nova de tabela
  grande tem que paginar.
- **Função `remarketing`** (verify_jwt; só quem está em `painel_admins`): `importar` (categoria
  calculada aqui: cancelada, vencida, nunca_ativou, inativa; quem aparece ativo vira `renovou`, quem
  some do mapa fica `fora_da_rede`), `status`, `nota` e `notas_turbo`. As observações vão ao Turbo por
  `POST /api/public/extension/note` (número `pessoal`), como observação humana do card OBSERVAÇÕES, que a
  tela Identificar Oportunidades lê; a que não foi fica com `turbo_erro` e é reenviada ao abrir a tela.
- **db/37-remarketing.sql:** `painel_admins` + `eh_admin()` (o cadastro de contas do Supabase deste
  projeto está aberto: "authenticated" não basta para dados da rede), `remarketing_licenciados`,
  `remarketing_notas`, `remarketing_importacoes`, e `mensagens_prontas.para` aceita `remarketing`.
  Aplicada em 10/12/2026.
- **Fluxos em massa** (10/12/2026, pedido: "selecionar contatos em massa para disparar fluxos agendados,
  com intervalo de disparo entre um e outro aleatório pra não dar problemas com a Meta"). Caixa em cada
  linha, "Selecionar os N exibidos" e barra fixa "Disparar fluxo". Janela `#rk-comp`: fluxo ativo do
  Turbo (por pasta), número (`pessoal` 7007 ou `carregador` 2413), nome, espera sorteada em minutos
  (padrão 2 a 5), dias (seg–sáb) e horas (9h–19h, Brasília), começar agora ou agendar, estimativa de
  primeira/última. **Quem envia é a campanha do próprio Turbo** (`bulk_campaigns`, a mesma da tela
  Campanhas de lá: um por vez, espera sorteada, só na janela), criada pela rota
  `POST /api/public/extension/campaign` (create, add em lotes de 50, start, list, recipients, status).
  A função `remarketing` (ações `campanha_criar`, `campanha_lote`, `campanha_iniciar`, `campanha_status`,
  `campanhas`) deixa de fora quem não tem WhatsApp, quem renovou e quem já está numa campanha ativa;
  a tela põe na fila em lotes (`rkPreparar`, dá para fechar a janela) e dá a partida. A caixa
  "Fluxos em massa" relê o Turbo a cada 60 s com a tela aberta (Pausar, Retomar, Cancelar); cada pessoa
  ganha o selo "Fluxo na fila / enviado / não saiu"; quem recebe passa de Novo para Contatado.
  **A rota grava o nome da pessoa no contato do Turbo e trava** (`applyFormContactName`), como o disparo
  de fluxo pelo telefone. Regras puras em `supabase/functions/_shared/campanha.mjs` (ES5, coladas pelo
  marcador `/*@@CAMPANHA@@*/`; testes em `tests/campanha.test.mjs`). Banco: `db/38-remarketing-campanhas.sql`
  (`remarketing_campanhas`, `remarketing_campanha_pessoas`; o painel só lê com `eh_admin()`).
- **Olho para ocultar** (10/12/2026): ocultado fica esmaecido e vai para o fim de qualquer ordem;
  filtro "Exibidos e ocultados / Só os exibidos / Só os ocultados" (localStorage `anp_rmk_ver`); a barra
  de seleção tem Ocultar/Mostrar em massa; "Selecionar os N exibidos" deixa os ocultados de fora (marcar
  à mão funciona). Colunas `oculto`/`oculto_em` (db/38), ação `ocultar`; o `importar` não manda `oculto`,
  então atualizar pelo Escritório não desfaz.
- **No ar em 10/12/2026** com o "Sim, publicar": Turbo versão `92254a1c` (deploy74, commit `083df4cf`; para
  voltar: `dad8fedc`), db/38 aplicada, função `remarketing` publicada, site nos commits e64d46d e 1654ed5.
  Teste real: 1 pessoa de teste com o número dele, fluxo "Voltando pra iGreen" pelo Carregador: imagem
  17:03:02 e texto 17:03:20 entregues, o painel mostrou "1 de 1 receberam" e "Concluída" às 17:08; a pessoa
  de teste foi apagada e a campanha ficou como histórico (aqui e na tela Campanhas do Turbo). **Há uma
  pessoa real na rede (nível 2) com o 48 99106-7007 no balão do Escritório**: não confundir com teste.
- **Trocar o WhatsApp de quem mudou de número** (11/12/2026, pedido: "Preciso conseguir editar o whatsapp de
  quem trocou de número"). No detalhe, "Trocar número" (ou "Pôr número" para quem não tem): aceita o número
  de qualquer jeito (`convNumeroDigitado` em `_shared/conversa.mjs`), Enter salva, Esc cancela; mostra "Número
  trocado por você em …. No Escritório: …" com **Voltar ao do Escritório**, e avisa se o número já está com
  outra pessoa da lista. Banco (`db/39-remarketing-whatsapp.sql`): `whatsapp_escritorio` (só o `importar`
  grava), `whatsapp_manual`/`whatsapp_manual_em` (só a ação `whatsapp` da função grava) e o gatilho
  `remarketing_whatsapp_vale`, que faz `whatsapp_e164 = manual, senão Escritório`. Tudo o que já lia
  `whatsapp_e164` (Conversa, fluxos, observações no Turbo, busca, Copiar telefone) passa a usar o trocado, e
  atualizar pelo Escritório não desfaz. Quem está `pendente` num fluxo em massa vai com o número novo (quem já
  entrou na fila do Turbo foi com o antigo). O favorito recebe nos "conhecidos" o número do Escritório, nunca o
  trocado. No ar em 11/12/2026 com o "Sim, publicar": db/39 aplicada (gatilho testado numa pessoa falsa dentro
  de transação desfeita), função `remarketing` publicada, site no commit 8a83e73; teste pela tela numa pessoa de
  teste ocultada (trocar e voltar), apagada em seguida.

## Instância do WhatsApp: `pessoal`, a mesma do iGreen Turbo (04/11/2026)

Avisos (`whatsapp_config.instancia`) e disparos (`disparo_config.instancia`) saem
pela instância **`pessoal`** da Evolution, a do iGreen Turbo. A antiga
`anovaprofissao-20260912-153444` foi desconectada: duas sessões do mesmo número
no mesmo servidor travaram o recebimento das duas em 04/11/2026 (a `pessoal`
ficou "open", enviando, mas sem receber nada, duas vezes no mesmo dia).

- **Nunca criar outra sessão do 48 99106-7007.** O botão Conectar do painel cria
  uma instância nova (`anovaprofissao-<data>`) e, ao escanear o QR, ela vira uma
  segunda sessão do mesmo número. Se um dia precisar, desligar antes a outra.
- A função `whatsapp` só faz logout/delete de instância `anovaprofissao-*`
  (`criadaPeloSite`); Conectar e Desconectar com a `pessoal` configurada só
  deixam de usá-la. Assim o painel nunca derruba o Turbo.
- O código de acesso do /painel dos licenciados segue pela `1575` (outro número).
- O querocarregador fez o mesmo: envia pela `carregador` e o `evolution-manager`
  recusa desconectar `pessoal` e `carregador`.

## Grupos do WhatsApp — grupos.anovaprofissao.com.br (nov/2026)

Pedido do Jimmy em 04/11/2026: ler os grupos de WhatsApp dele (só a instância `pessoal`),
resumir o dia, avisar quando aparece instrução nova da empresa (ele alimenta o material de
apoio) ou quando alguém fala com ele, responder perguntas sobre o que foi dito e mandar
mensagens programadas (únicas ou repetidas) com "mencionar todos". Mora neste projeto e
neste banco por decisão dele ("pra não termos que criar novos bancos de dados").

- **Página** `grupos.html` → `dist/grupos/`; o `vercel.json` faz a raiz de
  `grupos.anovaprofissao.com.br` abrir `/grupos` (e `anovaprofissao.com.br/grupos` também
  funciona). `noindex`; `grupos` está nos slugs reservados aqui e na função `painel`.
  Abas: Hoje, Instruções, Para você, Perguntar, Envios, Grupos. `?demo` mostra tudo com
  dados falsos, sem login. Classes com prefixo `gp-` (a extensão do Chrome dele quebra
  nomes genéricos como `.modal`).
- **Login**: o mesmo código no WhatsApp do /painel (função `painel`, ações codigo/entrar,
  código pela 1575); a página guarda o token em `anp_grupos` e a função `grupos` só aceita
  sessão do 5548991067007.
- **Função `grupos`** (`--no-verify-jwt`): `processar` é pública e só anda o que já está na
  fila; o job `grupos-processar` chama a cada 2 min. Lê as mensagens dos grupos ligados com
  `findMessages` por `messageTimestamp` em ISO (com número a busca volta vazia), relê as
  últimas 26 h uma vez por hora (pega o que a Evolution recebeu atrasado), não mexe no
  webhook da `pessoal` (é do iGreen Turbo). Menção ou resposta ao Jimmy (pelo telefone e
  pelo LID dele em `grupos_config.meus_jids`) vira "Precisa de você" sem IA. Envios
  programados saem pela `pessoal` com `mentionsEveryOne`, de 4 a 9 s entre grupos; teste
  vai para o WhatsApp dele pela 1575. Ao ligar um grupo, traz os últimos 3 dias já
  marcados como lidos (sem aviso).
- **IA** (toda chamada em `ai_usage` com tokens e custo): modelo por tarefa em `grupos_config`.
  `claude-*` vai direto à API da Anthropic (`ANTHROPIC_API_KEY`, SDK oficial), o resto à
  OpenRouter (`OPENROUTER_API_KEY`). O sufixo `@low|medium|high|xhigh|max` escolhe o esforço.
  Triagem e resumo: `claude-haiku-5-5@high` (`modelo_triagem`, `modelo_resumo`). Áudio:
  `google/gemini-3.8-flash` pela OpenRouter (`modelo_audio`, constante `MODELO_AUDIO`; o
  `google/gemini-2.5-flash` saiu da OpenRouter em 01/12/2026 e todo áudio ficou sem texto até 08/12,
  `db/34`). A transcrição relê os áudios dos últimos 8 dias, até 3 tentativas cada. O pedido vai com
  `reasoning: {effort: "minimal", exclude: true}`: o 3.8 Flash pensa por padrão e o raciocínio, cobrado
  como saída, triplicava o custo do áudio. **Perguntar: `claude-sonnet-5-5@high`**
  (constante `MODELO_PERGUNTA`, ou a coluna `modelo_pergunta` se um dia for criada). Em 05/11/2026 o
  Jimmy pediu "uma mais inteligente" que o Haiku e achou caro o Opus (US$ 0,15 na pergunta de teste,
  dois terços disso só de leitura); na mesma pergunta o Sonnet respondeu quase igual ao Opus, e ele
  escolheu o Sonnet. **O contexto da pergunta tem teto**: mensagens pela busca do banco até 24 mil
  caracteres, e só as instruções (8 mil) e as linhas de resumo (10 mil) que têm as palavras da
  pergunta. Antes ia tudo do período e o custo cresceria com os dias de resumo guardados (30 dias
  passariam de 100 mil tokens). Com o teto: 17,6 mil tokens, US$ 0,054, 14 s. A resposta diz qual
  modelo respondeu.
  Teste sem login: ação `teste_pergunta` com a chave de uso único de `teste_hash` (como `comparar`);
  `teste_audio` aceita `modelo` para provar outro modelo de áudio antes de trocar.
- **Triagem parada de 14/11 a 08/12/2026**: uma resposta citava um texto que, cortado em 160 caracteres,
  partiu um emoji ao meio. A metade solta (`\ud83d`) vira JSON inválido e a Anthropic recusava o pedido
  inteiro (400 "unexpected end of hex escape"); como a triagem andava os grupos em sequência e parava no
  primeiro erro, nenhum grupo foi triado e 6.708 mensagens ficaram na fila. Hoje: todo corte de texto usa
  `corta()` (não parte emoji) e o `ia()` tira qualquer metade solta antes de mandar; a fila de cada grupo
  é lida separada (um grupo com erro não segura os outros, e o erro diz qual grupo); com fila atrasada a
  triagem roda a cada chamada em vez de a cada 10 min; e o aviso no WhatsApp só sai de item com mensagem
  das últimas 6 h (fila atrasada entra no painel sem enxurrada de aviso velho).
- **Imagem ou vídeo nos envios** (`db/26-grupos-midia.sql`): o painel converte a imagem para JPEG
  e só aceita vídeo MP4; sobe direto no bucket público `grupos-midia` (`envios/<uuid>.jpg|mp4`,
  até 10 MB a imagem e 50 MB o vídeo) por link assinado da ação `midia_link`. A mensagem vira
  legenda e o "mencionar todos" vale junto (`/message/sendMedia`). Um vídeo para muitos grupos não
  cabe numa chamada: `pendentes` guarda os grupos que faltam na vez atual e a próxima chamada
  continua dali. Arquivo sem envio há mais de 1 dia é apagado na sincronização diária.
- **Envio em sequência e listas de grupos** (08/12/2026, `db/35-grupos-envios-sequencia.sql`, pedido do
  Jimmy: "colocar mais de um item [...] com um botão de +, pra mandar em sequência vídeo e/ou imagem e/ou
  áudio, como um fluxo" e "lista de grupos, pra reaproveitar"). O envio é uma lista `grupo_envios.itens`
  (1 a 10: texto, imagem, vídeo ou áudio; imagem e vídeo com legenda opcional; áudio sai como áudio de voz
  por `/message/sendWhatsAppAudio` com `encoding: true`, sem legenda). Em cada grupo os itens saem na ordem,
  com 1,5 a 3 s entre eles, e o grupo seguinte só começa depois do último item. `item_pos` guarda onde a vez
  parou dentro do grupo (sequência de vídeos não cabe numa chamada); o registro tem uma linha por item
  (`grupo_envios_log.item`) e o painel junta as linhas do mesmo grupo ("3 itens"). "Mencionar todos" vai no
  primeiro item com texto (o áudio não leva). Envio antigo (texto + `midia_*`) continua valendo: `itensDe()`
  na função e no painel monta a sequência dele. O bucket aceita áudio (MP3, OGG/Opus, M4A, AAC, WAV, WebM,
  até 16 MB); `midia_link` recebe `ext` no áudio. Listas: tabela `grupo_listas` (nome único, até 50 grupos),
  ações `lista_salvar` (mesmo nome troca os grupos) e `lista_remover`; no compositor, pílulas acima da busca
  ("↺ Últimos grupos" = os do envio mais recente, cada lista, Limpar) e "Salvar estes N grupos como lista"
  embaixo. Cada envio tem **Enviar de novo** (abre um envio novo com a mesma sequência e os mesmos grupos,
  "Agora" marcado). Arquivo em uso por qualquer item não é apagado (`pathsEmUso`).
- **Gravar áudio e vídeo redondo no envio** (14/12/2026, pedido do Jimmy: "consigo aqui neste local de envio
  também gravar o PTV e áudios como faço nas outras plataformas?"). Botões **Gravar áudio** e **Gravar vídeo
  redondo** no compositor, com os mesmos gravadores da Conversa do /admin (`painel/gravadores.js` e as contas
  da onda de `_shared/conversa.mjs`, colados pelo build nos marcadores `/*@@CONVERSA@@*/` e
  `/*@@GRAVADORES@@*/` do `grupos.html`; sem o build os botões somem). "Pôr no envio" sobe a gravação como
  item novo, ou no lugar do item em **Gravar de novo**. Vídeo já escolhido ganha **Mandar redondo** (converte
  no navegador: centro em quadrado 480x480, até 60 s; a legenda vira um texto logo depois). Item novo
  `ptv` ("vídeo redondo", sem texto, MP4 em `envios/<uuid>.mp4`, até 16 MB): a função manda por
  `/message/sendPtv` com o vídeo **em base64**, porque com link a Evolution procura um arquivo local com
  esse nome (o mesmo defeito que o iGreen Turbo contorna); o último vídeo lido fica em memória para os
  outros grupos. Fechar a folha solta câmera e microfone (`limparFolha`).
- **Banco**: `db/23-grupos.sql` (grupos, grupo_mensagens, grupo_itens, grupo_resumos,
  grupo_envios, grupo_envios_log, grupos_config, ai_usage, função `grupos_buscar`, job).
  RLS sem policy; tudo pela função. A lista inicial dos 284 grupos (com papel, movimento e
  a sugestão de tipo) foi carregada à parte, fora do repositório; "Atualizar lista" no
  painel relê nomes e tamanhos da Evolution (`fetchAllGroups`, ~50 s).
- Publicar: `supabase functions deploy grupos --project-ref buapklmgdjcoyzrmhhcd --use-api --no-verify-jwt`.

## Abrir o site dentro da lousa — ipad.anovaprofissao.com.br (nov/2026)

Pedido do Jimmy em 10/11/2026: a lousa dele (projeto Vercel `lousa`, pasta
`/Volumes/Sandisk/Claude/lousa`) abre sites por baixo do desenho, num iframe.
Este site recusava com `X-Frame-Options: SAMEORIGIN`. No `vercel.json` esse
cabeçalho deu lugar a `Content-Security-Policy: frame-ancestors 'self'
https://ipad.anovaprofissao.com.br`: o próprio site e a lousa podem enquadrar,
qualquer outro endereço continua barrado. Vale para todos os domínios do
projeto. Não voltar o `X-Frame-Options`: ele não aceita lista de endereços.

### Ponte com a lousa (11/nov/2026)

Toda página gerada pelo `build.js` (inclusive `/apresentacao`) leva no `<head>`
a constante `LOUSA`: um trecho de uma linha que, **só quando a página está
dentro de outra** (`window.parent !== window`), baixa
`https://ipad.anovaprofissao.com.br/ponte.js`. A ponte só age depois que a
lousa responde, e só fala com ela: manda a posição da Apple Pencil, a rolagem
e os gestos de dois ou mais dedos. Com isso, na lousa, a Pencil desenha por
cima do site e o dedo continua usando o site, sem trocar de modo. O visitante
comum não baixa nada. O arquivo `ponte.js` é gerado no projeto da lousa
(`/Volumes/Sandisk/Claude/lousa/build.js`), não aqui.

## Palco em /meet (nov/2026)

Pedido do Jimmy em 18/11/2026: o Palco (estúdio de lives tipo StreamYard, repositório
próprio `jimmyfenner/palco`, projeto Vercel `palco`) aparece em
**anovaprofissao.com.br/meet**. Este site só repassa: o `vercel.json` reescreve `/meet` e
`/meet/:path*` (só no host `anovaprofissao.com.br`) para `https://palco-tau.vercel.app/meet…`,
e libera câmera, microfone e captura de tela só em `/meet` (`Permissions-Policy`), como
já faz em `/admin`. Código, variáveis e deploy do Palco ficam no projeto dele; aqui não
há nada do Palco além dessas regras. O Palco é servido com `basePath: "/meet"`.
