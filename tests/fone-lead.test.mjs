import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nomeDeBusca, palavrasDoNome, sugerirFones } from '../supabase/functions/_shared/fone-lead.mjs';

const linkDe = (id) => `https://igreenturbo.com.br/app/inbox?contact=${id}`;
const c = (id, name, phone, last = '2026-12-01T12:00:00Z') => ({ contact_id: id, name, phone, last_message_at: last });
const roda = (nome, contatos, extra = {}) => sugerirFones({ lead: { id: 'L', nome }, contatos, linkDe, ...extra });

test('nome do lead sem parênteses, sem "trazido por" e sem acento', () => {
  assert.deepEqual(palavrasDoNome('Benedito (convidado da Mariana Trajano)'), ['benedito']);
  assert.deepEqual(palavrasDoNome('Itamar, trazido por Bonfim'), ['itamar']);
  assert.deepEqual(palavrasDoNome('Haroldo da Silva Amorim Júnior'), ['haroldo', 'silva', 'amorim', 'junior']);
  assert.equal(nomeDeBusca('Fábio Mattos'), 'fabio');
  assert.equal(nomeDeBusca('(sem nome)'), null);
});

test('nome e sobrenome ganham de quem só tem o primeiro nome', () => {
  const r = roda('Fábio Mattos', [c('1', 'Fábio Souza', '5548999990001'), c('2', 'Fabio A. Mattos', '5548999990002')]);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0], { nome: 'Fabio A. Mattos', telefone: '5548999990002', turbo_url: linkDe('2'), ultima: '2026-12-01T12:00:00Z', ja_em: null });
});

test('só o primeiro nome serve quando são poucos', () => {
  assert.equal(roda('Keropp Brito', [c('1', 'Keropp', '5548999990001')])[0].telefone, '5548999990001');
});

test('primeiro nome comum: só com conversa perto da reunião; muitos, nenhum', () => {
  const muitos = [1, 2, 3, 4, 5].map((n) => c(String(n), `Lucas ${'abcdef'[n]}x`, `554899999000${n}`, '2026-06-01T12:00:00Z'));
  assert.deepEqual(roda('Lucas', muitos, { datas: ['2026-12-10'] }), []);
  muitos[2].last_message_at = '2026-12-08T12:00:00Z';
  assert.deepEqual(roda('Lucas', muitos, { datas: ['2026-12-10'] }).map((s) => s.telefone), ['5548999990003']);
  for (const m of muitos) m.last_message_at = '2026-12-08T12:00:00Z';
  assert.deepEqual(roda('Lucas', muitos, { datas: ['2026-12-10'] }), []);
});

test('só o primeiro nome: tem de ser o primeiro nome do contato', () => {
  assert.deepEqual(roda('Roberto Boechat', [c('1', 'Paulo Roberto', '5548999990001')]), []);
  assert.equal(roda('Roberto Boechat', [c('2', 'Roberto', '5548999990002')]).length, 1);
});

test('vale também o apelido do WhatsApp', () => {
  const r = roda('Sidney Almeida', [{ ...c('1', 'Sidney Talmid', '5548999990001'), push_name: 'Sidney Almeida' }, c('2', 'Sidney', '5548999990002')]);
  assert.deepEqual(r.map((s) => s.telefone), ['5548999990001']);
});

test('pedaço de nome não vale: Rui não é Ruidival', () => assert.deepEqual(roda('Rui', [c('1', 'Ruidival', '5548999990001')]), []));

test('mesma pessoa em duas instâncias sai uma vez, pela conversa mais nova', () => {
  const r = roda('Josi Lima', [c('velha', 'Josi Lima', '554899990001', '2026-10-01T12:00:00Z'), c('nova', 'Josi Lima', '5548999990001')]);
  assert.deepEqual(r.map((s) => s.turbo_url), [linkDe('nova')]);
});

test('número que já está em outro lead diz em qual', () => {
  const leads = [{ id: 'L', nome: 'Messias Juliano' }, { id: 'X', nome: 'Clovis', telefone: '5551999990001' }];
  assert.equal(roda('Messias Juliano', [c('1', 'Messias', '555199990001')], { leads })[0].ja_em, 'Clovis');
});

test('no máximo três, e número estranho fica fora', () => {
  const r = roda('Alex Santos', [1, 2, 3, 4].map((n) => c(String(n), 'Alex Santos', `554899999000${n}`)).concat(c('9', 'Alex Santos', '12345')));
  assert.equal(r.length, 3);
});
