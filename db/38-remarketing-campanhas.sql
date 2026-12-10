-- A NOVA PROFISSÃO — db/38: fluxos em massa no /remarketing (10/12/2026)
--
-- Pedido do Jimmy: "selecionar contatos em massa para disparar fluxos agendados,
-- com intervalo de disparo entre um e outro aleatório pra não dar problemas com
-- a Meta". Quem envia é o iGreen Turbo: a função "remarketing" cria lá uma
-- campanha de fluxo (a mesma da tela Campanhas do Turbo, que manda uma pessoa por
-- vez, com a espera sorteada entre o mínimo e o máximo e só nos dias e horas
-- marcados) pela rota /api/public/extension/campaign. Aqui fica o espelho, para a
-- tela mostrar o andamento e quem já recebeu.
--
--   remarketing_campanhas         uma linha por campanha (turbo_id = a do Turbo).
--                                 preparando = os contatos ainda estão entrando na
--                                 fila do Turbo (em lotes de 50, pela tela);
--                                 rodando, pausada, concluida, cancelada = como lá.
--   remarketing_campanha_pessoas  quem está em cada campanha. pendente = ainda não
--                                 entrou na fila do Turbo; na_fila = entrou;
--                                 enviado, falhou = o que o Turbo fez; pulado = não
--                                 entrou (sem WhatsApp, recusado) ou foi cancelado.
--
-- O painel só lê (eh_admin, db/37); quem grava é a função. Pode rodar de novo sem estrago.

create table if not exists public.remarketing_campanhas (
  id             uuid primary key default gen_random_uuid(),
  turbo_id       uuid unique,
  nome           text not null check (length(btrim(nome)) between 1 and 200),
  fluxo_id       uuid not null,
  fluxo_nome     text,
  instancia      text not null check (instancia in ('pessoal', 'carregador')),
  intervalo_min  int not null check (intervalo_min between 20 and 7200),
  intervalo_max  int not null check (intervalo_max between 20 and 7200 and intervalo_max >= intervalo_min),
  dias           int[] not null,                -- 0 = domingo … 6 = sábado
  hora_inicio    int not null check (hora_inicio between 0 and 23),
  hora_fim       int not null check (hora_fim between 1 and 24 and hora_fim > hora_inicio),
  inicio_em      timestamptz,                   -- null = assim que ficar pronta
  status         text not null default 'preparando'
                 check (status in ('preparando', 'rodando', 'pausada', 'concluida', 'cancelada')),
  total          int not null default 0,
  na_fila        int not null default 0,
  enviados       int not null default 0,
  falhas         int not null default 0,
  pulados        int not null default 0,
  proximo_envio  timestamptz,                   -- next_send_at do Turbo, na última leitura
  erro           text,
  criado_em      timestamptz not null default now(),
  iniciada_em    timestamptz,
  concluida_em   timestamptz,
  sincronizado_em timestamptz
);
create index if not exists remarketing_campanhas_status on public.remarketing_campanhas (status, criado_em desc);

create table if not exists public.remarketing_campanha_pessoas (
  campanha_id    uuid not null references public.remarketing_campanhas(id) on delete cascade,
  idconsultor    integer not null references public.remarketing_licenciados(idconsultor) on delete cascade,
  whatsapp_e164  text not null,
  nome           text not null,
  status         text not null default 'pendente'
                 check (status in ('pendente', 'na_fila', 'enviado', 'falhou', 'pulado')),
  turbo_contato  uuid,                          -- contato no Turbo (o "add" devolve)
  erro           text,
  enviado_em     timestamptz,
  primary key (campanha_id, idconsultor)
);
create index if not exists remarketing_campanha_pessoas_pessoa on public.remarketing_campanha_pessoas (idconsultor);
create index if not exists remarketing_campanha_pessoas_fila   on public.remarketing_campanha_pessoas (campanha_id, status);

alter table public.remarketing_campanhas        enable row level security;
alter table public.remarketing_campanha_pessoas enable row level security;

drop policy if exists "admin le remarketing_campanhas"        on public.remarketing_campanhas;
drop policy if exists "admin le remarketing_campanha_pessoas" on public.remarketing_campanha_pessoas;
create policy "admin le remarketing_campanhas"        on public.remarketing_campanhas        for select to authenticated using (public.eh_admin());
create policy "admin le remarketing_campanha_pessoas" on public.remarketing_campanha_pessoas for select to authenticated using (public.eh_admin());

revoke all on public.remarketing_campanhas, public.remarketing_campanha_pessoas from anon, authenticated;
grant select on public.remarketing_campanhas, public.remarketing_campanha_pessoas to authenticated;
grant all on public.remarketing_campanhas, public.remarketing_campanha_pessoas to service_role;

-- ── Ocultar (pedido de 10/12/2026: "um ícone de um olho pra eu tocar em cima e ocultar") ──
-- Não esconde: a linha fica esmaecida e vai para o fim da lista em qualquer ordem. O filtro
-- "Exibidos / Ocultados / Os dois" escolhe o que aparece. Quem grava é a função (ação "ocultar");
-- o "importar" não manda essa coluna, então atualizar pelo Escritório não desfaz.
alter table public.remarketing_licenciados add column if not exists oculto    boolean not null default false;
alter table public.remarketing_licenciados add column if not exists oculto_em timestamptz;
