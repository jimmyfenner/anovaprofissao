-- =========================================================
-- 35 — Grupos do WhatsApp: envio em sequência e listas de grupos (08/12/2026)
--
-- Pedido do Jimmy: "me permita colocar mais de um item ali no texto, com um botão de +,
-- pra mandar em sequência vídeo e/ou imagem e/ou áudio, como um fluxo" e "um botão para
-- eu criar lista de grupos, pra reaproveitar para disparar no futuro sem ter que
-- selecionar novamente".
--
--   grupo_envios.itens     a sequência do envio, na ordem em que sai em cada grupo:
--                          [{tipo: texto|imagem|video|audio, texto?, path?, nome?, bytes?}]
--                          (imagem e vídeo levam o texto como legenda; áudio vai como
--                          áudio de voz). Envio antigo, sem itens, segue com texto + midia_*.
--   grupo_envios.item_pos  em qual item do primeiro grupo pendente a vez atual parou:
--                          uma sequência longa (vários vídeos) não cabe numa chamada só
--   grupo_envios_log.item  o número do item (1, 2, 3…) de cada linha do registro
--   grupo_listas           listas de grupos com nome, para marcar de uma vez no envio
--
-- O bucket grupos-midia passa a aceitar áudio (MP3, OGG/Opus, M4A, AAC, WAV, WebM), até
-- 16 MB, o limite de áudio do WhatsApp (a função confere o tamanho de cada tipo).
--
-- Pode ser executado mais de uma vez sem efeito colateral.
-- =========================================================

alter table public.grupo_envios
  add column if not exists itens    jsonb,
  add column if not exists item_pos smallint;

alter table public.grupo_envios drop constraint if exists grupo_envios_itens_check;
alter table public.grupo_envios add constraint grupo_envios_itens_check
  check (itens is null or (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 10));

-- com itens, o texto solto pode ficar vazio
alter table public.grupo_envios drop constraint if exists grupo_envios_texto_check;
alter table public.grupo_envios add constraint grupo_envios_texto_check
  check (length(texto) <= 4096 and (length(texto) >= 1 or midia_path is not null or itens is not null));

alter table public.grupo_envios_log add column if not exists item smallint;

create table if not exists public.grupo_listas (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null unique check (length(nome) between 1 and 60),
  jids          text[] not null check (cardinality(jids) between 1 and 50),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
-- como as outras tabelas dos grupos: RLS sem policy, tudo passa pela função `grupos`
alter table public.grupo_listas enable row level security;
revoke all on public.grupo_listas from anon, authenticated;

update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'video/mp4',
                                  'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/webm']
 where id = 'grupos-midia';
