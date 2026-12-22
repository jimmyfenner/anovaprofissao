import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chaveFone, completarPeloTurbo, levadoPorOutro, oQuePerguntar } from '../supabase/functions/_shared/turbo-lead.mjs';

const linkDe = (id) => `https://igreenturbo.com.br/app/inbox?contact=${id}`;
const ev = (event_id, contact_id, phone = null) => ({ event_id, contact_id, phone });
const roda = (leads, reunioes, achados) => completarPeloTurbo({ leads, reunioes, achados, linkDe });

test('reunião marcada na Inbox do Turbo preenche link e WhatsApp', () => {
  const r = roda([{ id: 1, nome: 'Rui' }], [{ lead_id: 1, event_id: 'e1', data: '2026-12-21' }], { events: [ev('e1', 'c1', '5548999990001')] });
  assert.deepEqual(r, [{ id: 1, nome: 'Rui', turbo_url: linkDe('c1'), telefone: '5548999990001' }]);
});

test('nunca troca o que já está no lead', () => {
  const reunioes = [{ lead_id: 1, event_id: 'e1', data: '2026-12-21' }];
  const achados = { events: [ev('e1', 'c1', '5548999990001')] };
  assert.deepEqual(roda([{ id: 1, nome: 'Rui', turbo_url: 'x', telefone: '5511988887777' }], reunioes, achados), []);
  assert.deepEqual(roda([{ id: 1, nome: 'Rui', telefone: '5511988887777' }], reunioes, achados), [{ id: 1, nome: 'Rui', turbo_url: linkDe('c1') }]);
  assert.deepEqual(roda([{ id: 1, nome: 'Rui', turbo_url: 'x' }], reunioes, achados), [{ id: 1, nome: 'Rui', telefone: '5548999990001' }]);
});

test('sem evento do Turbo, acha a conversa pelo telefone do lead', () => {
  const r = roda([{ id: 1, nome: 'Bruno', telefone: '5548999990001' }], [], { phones: [{ query: '5548999990001', contact_id: 'c9', phone: '554899990001' }] });
  assert.deepEqual(r, [{ id: 1, nome: 'Bruno', turbo_url: linkDe('c9') }]);
});

test('duas reuniões: vale a conversa da mais nova', () => {
  const r = roda([{ id: 1, nome: 'Ana' }], [{ lead_id: 1, event_id: 'velho', data: '2026-11-01' }, { lead_id: 1, event_id: 'novo', data: '2026-12-01' }],
    { events: [ev('velho', 'c1', '5548999990001'), ev('novo', 'c2', '5548999990002')] });
  assert.equal(r[0].turbo_url, linkDe('c2'));
});

test('dois leads da mesma conversa: o link vai nos dois, o número só no primeiro', () => {
  const r = roda([{ id: 1, nome: 'Paulo Maia' }, { id: 2, nome: 'Brasil Park Charge' }],
    [{ lead_id: 1, event_id: 'e1', data: '2026-12-16' }, { lead_id: 2, event_id: 'e2', data: '2026-12-15' }],
    { events: [ev('e1', 'c1', '5548999990001'), ev('e2', 'c1', '5548999990001')] });
  assert.equal(r[0].telefone, '5548999990001');
  assert.deepEqual(r[1], { id: 2, nome: 'Brasil Park Charge', turbo_url: linkDe('c1') });
});

test('número que já é de outro lead não se repete, mesmo sem o nono dígito', () => {
  const r = roda([{ id: 1, nome: 'Messias', telefone: '554899990001', turbo_url: 'x' }, { id: 2, nome: 'Outro' }],
    [{ lead_id: 2, event_id: 'e1', data: '2026-12-16' }], { events: [ev('e1', 'c1', '5548999990001')] });
  assert.deepEqual(r, [{ id: 2, nome: 'Outro', turbo_url: linkDe('c1') }]);
});

test('lead levado por outra pessoa recebe só o link', () => {
  assert.ok(levadoPorOutro('Itamar (Posto Visoto), trazido por Bonfim'));
  assert.ok(levadoPorOutro('Benedito (convidado da Mariana Trajano)'));
  assert.ok(!levadoPorOutro('Carlos (Green Park)'));
  const r = roda([{ id: 1, nome: 'Itamar, trazido por Bonfim' }], [{ lead_id: 1, event_id: 'e1', data: '2026-11-05' }], { events: [ev('e1', 'c1', '5548999990001')] });
  assert.deepEqual(r, [{ id: 1, nome: 'Itamar, trazido por Bonfim', turbo_url: linkDe('c1') }]);
});

test('pergunta só pelos incompletos, os mais novos primeiro', () => {
  const q = oQuePerguntar(
    [{ id: 1, nome: 'A' }, { id: 2, nome: 'B', telefone: '5548999990002' }, { id: 3, nome: 'C', telefone: '5548999990003', turbo_url: 'x' }],
    [{ lead_id: 1, event_id: 'e1', data: '2026-11-01' }, { lead_id: 2, event_id: 'e2', data: '2026-12-01' }, { lead_id: 3, event_id: 'e3', data: '2026-12-02' }, { lead_id: 1, event_id: null, data: '2026-12-03' }]);
  assert.deepEqual(q, { event_ids: ['e2', 'e1'], phones: ['5548999990002'] });
});

test('resposta vazia ou contato sem número não quebra', () => {
  assert.deepEqual(roda([{ id: 1, nome: 'A' }], [{ lead_id: 1, event_id: 'e1' }], null), []);
  assert.deepEqual(roda([{ id: 1, nome: 'A' }], [{ lead_id: 1, event_id: 'e1' }], { events: [ev('e1', 'c1')] }), [{ id: 1, nome: 'A', turbo_url: linkDe('c1') }]);
  assert.equal(chaveFone('+55 (48) 99999-0001'), '4899990001');
});
