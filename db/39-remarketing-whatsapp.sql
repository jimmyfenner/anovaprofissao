-- A NOVA PROFISSÃO — db/39: trocar o WhatsApp de quem mudou de número no /remarketing (10/12/2026)
--
-- Pedido do Jimmy: "Preciso conseguir editar o whatsapp de quem trocou de número".
-- O número vinha só do Escritório e cada atualização da lista regravava por cima.
-- Agora são três colunas:
--
--   whatsapp_escritorio  o que o Escritório diz (só o "importar" grava).
--   whatsapp_manual      o que o Jimmy digitou no detalhe (só a ação "whatsapp" grava;
--                        vazio = vale o do Escritório). O "importar" não manda essa
--                        coluna, então atualizar pelo Escritório não desfaz a troca.
--   whatsapp_e164        o que vale (fluxos, Conversa, observações no Turbo, busca):
--                        o gatilho abaixo calcula = manual, senão Escritório.
--
-- Pode rodar de novo sem estrago.

alter table public.remarketing_licenciados add column if not exists whatsapp_escritorio text;
alter table public.remarketing_licenciados add column if not exists whatsapp_manual     text;
alter table public.remarketing_licenciados add column if not exists whatsapp_manual_em  timestamptz;

alter table public.remarketing_licenciados drop constraint if exists remarketing_whatsapp_escritorio_ok;
alter table public.remarketing_licenciados add  constraint remarketing_whatsapp_escritorio_ok
  check (whatsapp_escritorio is null or whatsapp_escritorio ~ '^55[1-9][0-9]9?[0-9]{8}$');
alter table public.remarketing_licenciados drop constraint if exists remarketing_whatsapp_manual_ok;
alter table public.remarketing_licenciados add  constraint remarketing_whatsapp_manual_ok
  check (whatsapp_manual is null or whatsapp_manual ~ '^55[1-9][0-9]9?[0-9]{8}$');

-- antes do gatilho: o número de hoje veio todo do Escritório
update public.remarketing_licenciados
   set whatsapp_escritorio = whatsapp_e164
 where whatsapp_escritorio is null and whatsapp_manual is null and whatsapp_e164 is not null;

create or replace function public.remarketing_whatsapp_vale()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.whatsapp_e164 := coalesce(new.whatsapp_manual, new.whatsapp_escritorio);
  return new;
end;
$$;

drop trigger if exists remarketing_whatsapp_vale on public.remarketing_licenciados;
create trigger remarketing_whatsapp_vale
  before insert or update on public.remarketing_licenciados
  for each row execute function public.remarketing_whatsapp_vale();
