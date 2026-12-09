-- 08/12/2026 · Grupos: troca do modelo de transcrição de áudio
-- O google/gemini-2.5-flash saiu da OpenRouter em 01/12/2026 (HTTP 404 "no provider serves this model")
-- e todo áudio dos grupos ficou sem texto desde então. A transcrição passa ao google/gemini-3.8-flash.
-- Os áudios que gastaram as 3 tentativas contra o modelo que sumiu voltam para a fila
-- (a função relê os áudios dos últimos 8 dias).

alter table public.grupos_config alter column modelo_audio set default 'google/gemini-3.8-flash';

update public.grupos_config
   set modelo_audio = 'google/gemini-3.8-flash'
 where modelo_audio = 'google/gemini-2.5-flash';

update public.grupo_mensagens
   set audio_tentativas = 0
 where tipo = 'audioMessage'
   and texto in ('[áudio]', '[áudio de voz]')
   and ts >= '2026-12-01'
   and audio_tentativas > 0;
