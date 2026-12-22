// Link da conversa no iGreen Turbo e WhatsApp do lead, preenchidos sozinhos (22/12/2026).
// Pedido do Jimmy: "boa parte das reuniões que eu agendo foram agendadas no turbo. Como fazer pra que o link do
// turbo da conversa e também o número de whatsapp cadastrado no turbo já seja preenchido automaticamente".
// O botão "Agendar reunião" da Inbox do Turbo cria o evento sem descrição, então o assistente do Mac não tinha de
// onde tirar os dois. O Turbo guarda o id do evento junto do contato, e a função reunioes pergunta por ele
// (rota /api/public/extension/appointments). Lead sem evento do Turbo mas com telefone: a conversa sai pelo número.
// Só preenche campo vazio. Puro: testado em tests/turbo-lead.test.mjs.

// DDD + 8 finais: compara números com ou sem 55 e com ou sem o nono dígito
export function chaveFone(t) {
  let d = String(t == null ? '' : t).replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  if (d.length === 11) d = d.slice(0, 2) + d.slice(3);
  return d;
}

// Lead que outra pessoa levou para a reunião ("Clovis (convidado de Messias)", "Itamar, trazido por Bonfim"):
// a conversa é de quem levou. O link ajuda, mas o número não é dele, e a reunião seguinte de quem levou
// cairia neste lead (a função acha o lead pelo telefone antes do nome).
export function levadoPorOutro(nome) {
  return /\b(convidad[oa]|trazid[oa]|indicad[oa]|levad[oa])\s+(por|de|da|do|pelo|pela)\b/i.test(String(nome || ''));
}

// O que falta e o que perguntar ao Turbo: os eventos dos leads incompletos (do mais novo para o mais velho)
// e o telefone dos que já têm número mas estão sem link.
export function oQuePerguntar(leads, reunioes) {
  const faltam = (leads || []).filter((l) => !l.turbo_url || !l.telefone);
  const ids = new Set(faltam.map((l) => l.id));
  const eventos = (reunioes || [])
    .filter((r) => r.event_id && ids.has(r.lead_id))
    .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
  return {
    event_ids: [...new Set(eventos.map((r) => r.event_id))].slice(0, 200),
    phones: [...new Set(faltam.filter((l) => l.telefone && !l.turbo_url).map((l) => String(l.telefone)))].slice(0, 200),
  };
}

// Junta a resposta do Turbo com os leads. Devolve [{id, nome, turbo_url?, telefone?}] só com o que estava vazio.
export function completarPeloTurbo({ leads, reunioes, achados, linkDe }) {
  const porEvento = new Map((achados?.events || []).map((e) => [e.event_id, e]));
  const porFone = new Map((achados?.phones || []).map((p) => [String(p.query), p]));
  const usados = new Set((leads || []).filter((l) => l.telefone).map((l) => chaveFone(l.telefone)));
  const saida = [];
  for (const l of leads || []) {
    if (l.turbo_url && l.telefone) continue;
    const doEvento = (reunioes || [])
      .filter((r) => r.lead_id === l.id && porEvento.has(r.event_id))
      .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')))
      .map((r) => porEvento.get(r.event_id))[0];
    const contato = doEvento || (l.telefone ? porFone.get(String(l.telefone)) : null);
    if (!contato?.contact_id) continue;
    const novo = { id: l.id, nome: l.nome };
    if (!l.turbo_url) novo.turbo_url = linkDe(contato.contact_id);
    // número só do agendamento, só se ainda não estiver em outro lead (dois leads da mesma conversa se misturariam)
    const fone = doEvento && !l.telefone ? String(doEvento.phone || '') : '';
    if (fone && !levadoPorOutro(l.nome) && !usados.has(chaveFone(fone))) {
      novo.telefone = fone;
      usados.add(chaveFone(fone));
    }
    if (novo.turbo_url || novo.telefone) saida.push(novo);
  }
  return saida;
}
