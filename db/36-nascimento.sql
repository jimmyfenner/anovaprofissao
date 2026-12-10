-- =========================================================
-- A NOVA PROFISSÃO — data de nascimento no cadastro de licenciado
--
-- Pedido do Jimmy em 10/12/2026: "Pra o cadastro vou precisar de Nome completo,
-- CPF, data de nascimento, whatsapp, email, CEP e endereço completo pra envio do
-- kit." Todo ponto de captação (avaliação, cadastro direto, integradores e
-- /agendar, nos dois domínios e nos espelhos) passa a pedir a data de nascimento,
-- conferida pelas regras de supabase/functions/_shared/cadastro.mjs (data que
-- existe, de 18 a 110 anos).
--
--   nascimento  date (o site manda "aaaa-mm-dd")
--
-- Como na db/33: o anon só ganha INSERT nesta coluna, nenhum select. O /admin lê
-- pelo grant da tabela inteira para authenticated; o painel dos licenciados, pela
-- função painel (service role).
--
-- Pode ser executado mais de uma vez sem efeito colateral.
-- =========================================================

alter table public.leads add column if not exists nascimento date;

alter table public.leads drop constraint if exists leads_nascimento_ok;
alter table public.leads add constraint leads_nascimento_ok check (
  nascimento is null or nascimento >= date '1900-01-01'
);

grant insert (nascimento) on public.leads to anon;

notify pgrst, 'reload schema';
