import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  faltaParaAprovar, macPode, marcarUsados, montarTrechos, normalizarDestinos, normalizarGasto, normalizarOrcamento,
  normalizarColaboradores, normalizarPublicacao, normalizarTitulo, pedidosAutomaticos, recusaram, rotuloUsado, segundosDosTrechos, somarGasto,
  voltaDoOrcamento,
} from '../supabase/functions/_shared/shorts.mjs';

const momentos = [
  { ini: '00:12:40', fim: '00:13:05', quem: 'Carla', tipo: 'reacao', fala: 'Café?', porque: 'p', cuidado: null, forca: 3, fonte: 'transcricao', usado: null },
  { ini: '00:21:10', fim: '00:21:48', quem: 'Carla e Jimmy', tipo: 'pergunta', fala: 'Franquia?', porque: 'q', cuidado: 'Slide com valores', forca: 2, fonte: 'transcricao', usado: null },
];
const reunioes = [
  { chave: 'doc:a', lead_id: 'L1', data: '2026-11-12', hora: '10:02', titulo: 'Reunião com Carla', gravacao_id: 'GRAV12345678', doc_id: 'DOC1', momentos },
  { chave: 'doc:b', lead_id: 'L2', data: '2026-11-10', titulo: 'Sem gravação', gravacao_id: null, momentos },
  { chave: 'doc:c', lead_id: null, data: '2026-11-09', titulo: 'Parceiro', gravacao_id: 'GRAV87654321', momentos },
];
const leads = [{ id: 'L1', nome: '[exemplo] Carla Menezes', short_ok: 'sim' }, { id: 'L2', nome: 'Rogério', short_ok: 'pedido' }, { id: 'L3', nome: 'Marcos', short_ok: 'nao' }];

test('cópia dos trechos guarda o que o Mac precisa', () => {
  const t = montarTrechos([{ chave: 'doc:a', i: 1, ini: '00:21:10' }], reunioes, leads);
  assert.equal(t.length, 1);
  assert.equal(t[0].gravacao_id, 'GRAV12345678');
  assert.equal(t[0].lead, '[exemplo] Carla Menezes');
  assert.equal(t[0].cuidado, 'Slide com valores');
  assert.equal(t[0].fim, '00:21:48');
});

test('recusa trecho repetido, lista mudada, reunião sem gravação e pedido vazio', () => {
  assert.throws(() => montarTrechos([], reunioes, leads), /pelo menos um/);
  assert.throws(() => montarTrechos([{ chave: 'doc:a', i: 0 }, { chave: 'doc:a', i: 0 }], reunioes, leads), /duas vezes/);
  assert.throws(() => montarTrechos([{ chave: 'doc:a', i: 0, ini: '00:99:00' }], reunioes, leads), /mudaram/);
  assert.throws(() => montarTrechos([{ chave: 'doc:a', i: 5 }], reunioes, leads), /mudaram/);
  assert.throws(() => montarTrechos([{ chave: 'doc:b', i: 0 }], reunioes, leads), /sem a gravação/);
  assert.throws(() => montarTrechos([{ chave: 'doc:z', i: 0 }], reunioes, leads), /não existe/);
  assert.throws(() => montarTrechos(Array.from({ length: 13 }, (_, i) => ({ chave: 'doc:a', i })), reunioes, leads), /No máximo 12/);
});

test('sem esperar autorização (ordem de 14/11/2026): só quem recusou fica de fora', () => {
  const comRecusa = [...reunioes, { chave: 'doc:d', lead_id: 'L3', data: '2026-11-08', gravacao_id: 'GRAV11112222', momentos }];
  // sem lead, sem resposta e "pedido" entram normalmente
  assert.equal(montarTrechos([{ chave: 'doc:c', i: 0 }], comRecusa, leads).length, 1);
  assert.throws(() => montarTrechos([{ chave: 'doc:d', i: 0 }], comRecusa, leads), /Marcos recusou aparecer/);
  const t = [{ lead_id: 'L2', data: '2026-11-10' }, { lead_id: 'L3' }, { lead_id: 'L3' }, { lead_id: null }];
  assert.deepEqual(recusaram(t, leads), ['Marcos']);
  assert.deepEqual(recusaram([{ lead_id: 'L2' }, { lead_id: null }], leads), []);
});

test('título de abertura: até 3 linhas de 40 letras', () => {
  assert.equal(normalizarTitulo(' Reuniões reais / com quem quer / ter um eletroposto '), 'Reuniões reais\ncom quem quer\nter um eletroposto');
  assert.equal(normalizarTitulo('  '), null);
  assert.equal(normalizarTitulo(null), null);
  assert.throws(() => normalizarTitulo('a\nb\nc\nd'), /3 linhas/);
  assert.throws(() => normalizarTitulo('x'.repeat(41)), /40 letras/);
});

test('texto da publicação e destinos', () => {
  const p = normalizarPublicacao({ titulo: '  É franquia?   Reuniões reais ', descricao: 'linha 1\r\nlinha 2', legenda: '' });
  assert.equal(p.titulo, 'É franquia? Reuniões reais');
  assert.equal(p.descricao, 'linha 1\nlinha 2');
  assert.equal(p.legenda, null);
  assert.throws(() => normalizarPublicacao({ titulo: 'x'.repeat(101) }), /título do YouTube/);
  assert.deepEqual(normalizarDestinos({ youtube: 1 }), { youtube: true, instagram: false, stories: false });
});

test('colaboradores do Reels: até 3 @, padrão quando não escolhidos', () => {
  // sem a chave ou null: fica o padrão do short (o Mac decide pelo tema)
  assert.equal(normalizarPublicacao({ titulo: 'T' }).colaboradores, null);
  assert.equal(normalizarColaboradores(null), null);
  // texto do campo do painel: @, sem @, link do perfil, vírgula, espaço, maiúsculas e repetido
  assert.deepEqual(normalizarColaboradores('@QueroCarregador, fulano.silva  https://www.instagram.com/maria_2/?hl=pt @fulano.silva'),
    ['querocarregador', 'fulano.silva', 'maria_2']);
  assert.deepEqual(normalizarColaboradores(['@a', 'b']), ['a', 'b']);
  // vazio escolhido = ninguém (diferente de null)
  assert.deepEqual(normalizarColaboradores(''), []);
  assert.deepEqual(normalizarPublicacao({ colaboradores: [] }).colaboradores, []);
  assert.throws(() => normalizarColaboradores('a b c d'), /até 3 colaboradores/);
  assert.throws(() => normalizarColaboradores('@minerandoosol'), /quem publica o Reels/);
  assert.throws(() => normalizarColaboradores('joão'), /não é um @ válido/);
  assert.throws(() => normalizarColaboradores('fim.'), /não é um @ válido/);
  assert.throws(() => normalizarColaboradores('a'.repeat(31)), /não é um @ válido/);
});

test('para aprovar: pronto, destino e textos; ninguém que recusou', () => {
  const trechos = montarTrechos([{ chave: 'doc:a', i: 0 }], reunioes, leads);
  const base = { status: 'pronto', trechos, destinos: { youtube: true, instagram: true }, publicacao: { titulo: 'T', legenda: 'L' } };
  assert.deepEqual(faltaParaAprovar(base, leads), []);
  assert.match(faltaParaAprovar({ ...base, status: 'montando' }, leads)[0], /não está pronto/);
  assert.deepEqual(faltaParaAprovar({ ...base, destinos: {} }, leads), ['Escolha onde publicar.']);
  assert.deepEqual(faltaParaAprovar({ ...base, publicacao: { titulo: 'T' } }, leads), ['Falta a legenda do Reels.']);
  // sem resposta ou sem pedido de autorização: aprova do mesmo jeito
  const semOk = leads.map((l) => ({ ...l, short_ok: l.id === 'L1' ? null : l.short_ok }));
  assert.deepEqual(faltaParaAprovar(base, semOk), []);
  // recusou depois do pedido feito: não aprova
  const recusou = leads.map((l) => ({ ...l, short_ok: l.id === 'L1' ? 'nao' : l.short_ok }));
  assert.match(faltaParaAprovar(base, recusou)[0], /Recusou aparecer em short: Carla Menezes/);
});

test('passos do Mac', () => {
  assert.ok(macPode('fila', 'montando'));
  assert.ok(macPode('ajustar', 'montando'));
  assert.ok(macPode('montando', 'pronto'));
  assert.ok(macPode('aprovado', 'publicando'));
  assert.ok(macPode('publicando', 'publicado'));
  assert.ok(macPode('montando', 'erro'));
  assert.ok(!macPode('fila', 'pronto'));
  assert.ok(!macPode('pronto', 'publicando'));
  assert.ok(!macPode('descartado', 'montando'));
  assert.ok(!macPode('pronto', 'aprovado'));
});

test('duração somada e trechos usados depois de publicar', () => {
  assert.equal(segundosDosTrechos(momentos), 25 + 38);
  assert.equal(rotuloUsado({ criado_em: '2026-11-12T13:00:00Z' }), 'painel 12/11');
  const mudada = [momentos[1], momentos[0]];
  const r = marcarUsados(mudada, [{ ini: '00:12:40', tipo: 'reacao' }], 'painel 12/11');
  assert.equal(r.marcados, 1);
  assert.equal(r.momentos[1].usado, 'painel 12/11');
  assert.equal(r.momentos[0].usado, null);
  assert.equal(mudada[1].usado, null, 'não mexe na lista original');
});

test('pedidos automáticos: um por reunião gravada, mais forte abre, nada repetido', () => {
  const m = [
    { ini: '00:05:00', fim: '00:05:30', tipo: 'reacao', forca: 2 },
    { ini: '00:10:00', fim: '00:10:40', tipo: 'pergunta', forca: 3 },
    { ini: '00:20:00', fim: '00:20:30', tipo: 'depoimento', forca: 2, usado: 'painel 12/11' },
    { ini: '00:30:00', fim: '00:30:35', tipo: 'objecao', forca: 2 },
    { ini: '00:40:00', fim: '00:40:30', tipo: 'humor', forca: 1 },
  ];
  const rs = [
    { chave: 'doc:a', lead_id: 'L1', gravacao_id: 'G1', momentos: m },
    { chave: 'doc:b', lead_id: 'L1', gravacao_id: null, momentos: m },
    { chave: 'doc:c', lead_id: 'L3', gravacao_id: 'G3', momentos: m },
    { chave: 'doc:d', lead_id: null, gravacao_id: 'G4', momentos: [] },
    { chave: 'doc:e', lead_id: null, gravacao_id: 'G5', momentos: m },
  ];
  const ps = pedidosAutomaticos(rs, leads, [{ trechos: [{ chave: 'doc:e' }] }]);
  assert.deepEqual(ps.map((p) => p.chave), ['doc:a']);
  // 40 (forte) + 30 + 35 = 105 s; o de força 1 não cabe; o usado fica de fora; o forte abre, resto em ordem
  assert.deepEqual(ps[0].itens.map((x) => x.i), [1, 0, 3]);
  assert.equal(montarTrechos(ps[0].itens, rs, leads).length, 3);
});

test('orçamento: totais por plataforma, usd só com todos os itens, nada aprovado ainda', () => {
  const o = normalizarOrcamento({
    itens: [
      { plataforma: 'Higgsfield', o_que: '  imagem de estacionamento de hotel à noite, sem carregador ', modelo: 'nano_banana_2', creditos: '2', usd: 0.1 },
      { plataforma: 'elevenlabs', o_que: 'trilha calma de 75 s', modelo: 'eleven_music_v2_5', creditos: 2062.5, usd: 0.37 },
      { plataforma: 'higgsfield', o_que: 'B-roll 5 s', creditos: 8.75, usd: 0.43 },
    ],
    saldo: { higgsfield: 863.5, elevenlabs: 'x' },
    nota: 'para o ajuste "pôr um hotel"',
  });
  assert.equal(o.higgsfield, 10.75);
  assert.equal(o.elevenlabs, 2062.5);
  assert.equal(o.usd, 0.9);
  assert.equal(o.itens[0].plataforma, 'higgsfield');
  assert.equal(o.itens[0].o_que, 'imagem de estacionamento de hotel à noite, sem carregador');
  assert.deepEqual(o.saldo, { higgsfield: 863.5 });
  assert.equal(o.decisao, null);
  assert.equal(o.gasto, null);
  assert.equal(normalizarOrcamento({ itens: [{ plataforma: 'higgsfield', o_que: 'x', creditos: 1 }] }).usd, null);
});

test('orçamento recusa plataforma de fora, item sem crédito ou sem descrição, lista vazia ou longa', () => {
  assert.throws(() => normalizarOrcamento(null), /inválido/);
  assert.throws(() => normalizarOrcamento({ itens: [] }), /1 a 10/);
  assert.throws(() => normalizarOrcamento({ itens: Array(11).fill({ plataforma: 'higgsfield', o_que: 'x', creditos: 1 }) }), /1 a 10/);
  assert.throws(() => normalizarOrcamento({ itens: [{ plataforma: 'suno', o_que: 'música', creditos: 1 }] }), /fora do orçamento/);
  assert.throws(() => normalizarOrcamento({ itens: [{ plataforma: 'higgsfield', o_que: 'x', creditos: 0 }] }), /Créditos/);
  assert.throws(() => normalizarOrcamento({ itens: [{ plataforma: 'higgsfield', o_que: '', creditos: 2 }] }), /o que cada item/);
});

test('gasto e soma dos orçamentos do pedido', () => {
  assert.equal(normalizarGasto(null), null);
  assert.equal(normalizarGasto({ higgsfield: 0 }), null);
  assert.deepEqual(normalizarGasto({ higgsfield: '4', elevenlabs: -1 }), { higgsfield: 4, elevenlabs: 0 });
  assert.deepEqual(somarGasto({ gasto: { higgsfield: 4 }, gasto_antes: { higgsfield: 2, elevenlabs: 1650 } }), { higgsfield: 6, elevenlabs: 1650 });
  assert.deepEqual(somarGasto(null), { higgsfield: 0, elevenlabs: 0 });
});

test('orçamento: só o Mac propõe durante a montagem e a decisão volta para o ajuste ou a fila', () => {
  assert.equal(macPode('montando', 'orcamento'), true);
  assert.equal(macPode('pronto', 'orcamento'), false);
  assert.equal(macPode('orcamento', 'montando'), false);
  assert.equal(macPode('orcamento', 'pronto'), false);
  assert.equal(voltaDoOrcamento({ ajuste: 'pôr música calma' }), 'ajustar');
  assert.equal(voltaDoOrcamento({ ajuste: null, pedido: 'com imagem' }), 'fila');
});
