-- A NOVA PROFISSÃO — db/37: Remarketing de licenciados (10/12/2026)
--
-- Pedido do Jimmy: anovaprofissao.com.br/remarketing, só para ele (login do
-- /admin), com quem está cadastrado na rede dele no Escritório iGreen mas não
-- está ativo — licença vencida, cancelada ou nunca ativada —, em que nível
-- está, se é direto dele ou de quem é, e o WhatsApp do balão do Escritório.
-- Dali ele conversa pelo iGreen Turbo (função "conversa"), muda o status e
-- escreve observações, que também vão para o contato no Turbo.
--
--   painel_admins            quem é administrador do painel (as contas do
--                            Supabase deste projeto). As tabelas novas só
--                            abrem para quem está aqui: o cadastro de contas
--                            do Supabase está aberto, e "authenticated" sozinho
--                            não basta para dados da rede.
--   remarketing_licenciados  uma linha por pessoa da rede que não está ativa
--                            (idconsultor do Escritório). Quem renova continua,
--                            com categoria "renovou". A função "remarketing"
--                            grava; o painel só lê.
--   remarketing_notas        observações do Jimmy; turbo_em diz quando entrou
--                            no contato do Turbo (observação do card da conversa,
--                            que a tela Identificar Oportunidades lê).
--   remarketing_importacoes  cada atualização vinda do Escritório, com os totais.
--
-- Também abre a mensagem pronta "remarketing" na Conversa.
-- Pode rodar de novo sem estrago.

create table if not exists public.painel_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  criado_em  timestamptz not null default now()
);
-- Em 10/12/2026 o projeto tinha uma conta só, a do Jimmy: ela vira a administradora.
insert into public.painel_admins (user_id)
select id from auth.users where (select count(*) from auth.users) = 1
on conflict do nothing;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.painel_admins where user_id = auth.uid())
$$;
revoke all on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated, service_role;

create table if not exists public.remarketing_licenciados (
  idconsultor        integer primary key,
  nome               text not null,
  whatsapp_e164      text check (whatsapp_e164 is null or whatsapp_e164 ~ '^55[0-9]{10,11}$'),
  celular            text,
  cidade             text,
  uf                 text,
  nivel              smallint,                -- 1 = direto do Jimmy
  direto             boolean not null default false,
  patrocinador_id    integer,
  patrocinador_nome  text,
  -- do Jimmy até o patrocinador: [{"id", "nome", "nivel", "situacao"}]
  linha              jsonb not null default '[]'::jsonb,
  situacao           text not null,           -- como está no Escritório: inativo | cancelado | ativo
  categoria          text not null check (categoria in ('vencida', 'cancelada', 'nunca_ativou', 'inativa', 'renovou')),
  cadastro           date,
  data_ativo         date,
  validade           date,                    -- validade da licença (perfil.validadeLicenca)
  graduacao          text,
  gp                 numeric not null default 0,
  clientes_ativos    integer not null default 0,
  status             text not null default 'novo'
                     check (status in ('novo', 'contatado', 'em_conversa', 'voltou', 'sem_retorno', 'descartado')),
  status_em          timestamptz,
  renovou_em         timestamptz,             -- quando apareceu ativo numa atualização
  fora_da_rede       boolean not null default false,   -- sumiu do mapa da rede
  primeira_vez       timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
create index if not exists remarketing_licenciados_categoria on public.remarketing_licenciados (categoria, validade desc);
create index if not exists remarketing_licenciados_numero    on public.remarketing_licenciados (whatsapp_e164);

create table if not exists public.remarketing_notas (
  id           uuid primary key default gen_random_uuid(),
  idconsultor  integer not null references public.remarketing_licenciados(idconsultor) on delete cascade,
  texto        text not null check (length(btrim(texto)) between 1 and 5000),
  criado_em    timestamptz not null default now(),
  turbo_em     timestamptz,                   -- gravada no contato do Turbo
  turbo_erro   text                           -- por que ainda não foi (tenta de novo ao abrir)
);
create index if not exists remarketing_notas_pessoa on public.remarketing_notas (idconsultor, criado_em desc);

create table if not exists public.remarketing_importacoes (
  id             bigserial primary key,
  feito_em       timestamptz not null default now(),
  mes            text,
  rede_total     int,
  pessoas        int,
  novos          int,
  renovaram      int,
  fora_da_rede   int,
  por_categoria  jsonb
);

alter table public.painel_admins           enable row level security;
alter table public.remarketing_licenciados enable row level security;
alter table public.remarketing_notas       enable row level security;
alter table public.remarketing_importacoes enable row level security;

drop policy if exists "admin le painel_admins"           on public.painel_admins;
drop policy if exists "admin le remarketing_licenciados" on public.remarketing_licenciados;
drop policy if exists "admin le remarketing_notas"       on public.remarketing_notas;
drop policy if exists "admin le remarketing_importacoes" on public.remarketing_importacoes;
create policy "admin le painel_admins"           on public.painel_admins           for select to authenticated using (user_id = auth.uid());
create policy "admin le remarketing_licenciados" on public.remarketing_licenciados for select to authenticated using (public.eh_admin());
create policy "admin le remarketing_notas"       on public.remarketing_notas       for select to authenticated using (public.eh_admin());
create policy "admin le remarketing_importacoes" on public.remarketing_importacoes for select to authenticated using (public.eh_admin());

revoke all on public.painel_admins, public.remarketing_licenciados, public.remarketing_notas, public.remarketing_importacoes from anon, authenticated;
grant select on public.painel_admins, public.remarketing_licenciados, public.remarketing_notas, public.remarketing_importacoes to authenticated;
grant all on public.painel_admins, public.remarketing_licenciados, public.remarketing_notas, public.remarketing_importacoes to service_role;
grant usage, select on sequence public.remarketing_importacoes_id_seq to service_role;

-- Mensagens prontas da Conversa: "remarketing" aparece só para essa lista.
alter table public.mensagens_prontas drop constraint if exists mensagens_prontas_para_check;
alter table public.mensagens_prontas add constraint mensagens_prontas_para_check
  check (para in ('todos', 'integrador', 'quiz', 'direto', 'agendamento', 'remarketing'));
insert into public.mensagens_prontas (titulo, texto, para, ordem)
select 'Retomar contato',
       'Oi {primeiro_nome}, tudo bem? Aqui é o Jimmy, da iGreen. Lembrei de você aqui na rede e quis saber como estão as coisas por aí.',
       'remarketing', 10
where not exists (select 1 from public.mensagens_prontas where para = 'remarketing');
