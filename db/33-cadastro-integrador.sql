-- =========================================================
-- A NOVA PROFISSÃO — dados do cadastro de licenciado da iGreen em todos os leads
--
-- Pedido do Jimmy em 06/12/2026: todo ponto de captação (quiz da home e dos
-- espelhos, cadastro direto da home e do querovendercarregador, formulário de
-- integradores e /agendar nos dois domínios) pede o que a iGreen pede no
-- cadastro de licenciado (nome completo, CPF, e-mail, WhatsApp, CEP e endereço
-- completo), para o Jimmy (ou o licenciado do espelho) fazer o pré-cadastro da
-- pessoa se ela não fizer. O cadastro direto não leva mais ao site da iGreen.
--
--   cpf       só os 11 dígitos
--   cep       só os 8 dígitos
--   endereco  "Rua, número, complemento, bairro" (cidade e UF vão nas
--             colunas cidade e uf, que já existiam)
--
-- O site continua só GRAVANDO: o anon ganha insert nessas três colunas e
-- nenhum select. Quem lê é o /admin (login do Jimmy, grant da tabela inteira
-- para authenticated) e o painel dos licenciados (função painel, service role),
-- que mostra essas colunas só nos leads da página do próprio licenciado.
--
-- Pode ser executado mais de uma vez sem efeito colateral.
-- =========================================================

alter table public.leads add column if not exists cpf      text;
alter table public.leads add column if not exists cep      text;
alter table public.leads add column if not exists endereco text;

alter table public.leads drop constraint if exists leads_cadastro_ok;
alter table public.leads add constraint leads_cadastro_ok check (
  (cpf is null or cpf ~ '^[0-9]{11}$')
  and (cep is null or cep ~ '^[0-9]{8}$')
  and (endereco is null or length(trim(endereco)) between 5 and 300)
);

grant insert (cpf, cep, endereco) on public.leads to anon;

notify pgrst, 'reload schema';
