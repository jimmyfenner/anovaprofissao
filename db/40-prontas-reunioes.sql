-- A NOVA PROFISSÃO — mensagens prontas do painel de reuniões (23/12/2026)
--
-- A Conversa do /reunioes é a mesma do /admin, com as mesmas mensagens prontas.
-- Este grupo novo ("reunioes") aparece só lá, para as mensagens de depois da
-- reunião não se misturarem com as dos leads do site. Pode rodar de novo.
alter table public.mensagens_prontas drop constraint if exists mensagens_prontas_para_check;
alter table public.mensagens_prontas add constraint mensagens_prontas_para_check
  check (para in ('todos', 'integrador', 'quiz', 'direto', 'agendamento', 'remarketing', 'reunioes'));
insert into public.mensagens_prontas (titulo, texto, para, ordem)
select 'Depois da reunião',
       'Oi, {primeiro_nome}! Aqui é o Jimmy. Passando para saber se ficou alguma dúvida da nossa reunião e como posso te ajudar no próximo passo.',
       'reunioes', 20
where not exists (select 1 from public.mensagens_prontas where para = 'reunioes');
