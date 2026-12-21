import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMAIL_JIMMY, destinosDoAviso, emailDoAviso, linhaLicenca } from '../supabase/functions/_shared/aviso.mjs';

const jimmy = [{ numero: '5548991067007', email: EMAIL_JIMMY, nome: 'Jimmy' }];
const mario = { slug: 'mariogomes', nome: 'Mario Gomes', whatsapp: '5511999990000', email: 'mario@exemplo.com' };

test('lead do Jimmy: só os destinatários da aba Notificações, sem cópia', () => {
  assert.deepEqual(destinosDoAviso({ lic: null, destinatarios: jimmy }), jimmy);
});

test('lead de licenciado: o licenciado e uma cópia por e-mail para o Jimmy', () => {
  const d = destinosDoAviso({ lic: mario, destinatarios: [] });
  assert.deepEqual(d, [
    { numero: mario.whatsapp, email: mario.email, nome: 'Mario Gomes' },
    { numero: null, email: EMAIL_JIMMY, nome: 'Jimmy', copia: true },
  ]);
});

test('licenciado sem e-mail nem WhatsApp: o Jimmy ainda recebe a cópia', () => {
  const d = destinosDoAviso({ lic: { ...mario, whatsapp: null, email: null }, destinatarios: [] });
  assert.equal(d.length, 1);
  assert.equal(d[0].email, EMAIL_JIMMY);
});

test('licenciado com o e-mail do Jimmy: não duplica', () => {
  const d = destinosDoAviso({ lic: { ...mario, email: 'Contato@JimmyFenner.com.br' }, destinatarios: [] });
  assert.equal(d.filter((x) => x.email && x.email.toLowerCase() === EMAIL_JIMMY).length, 1);
});

test('reunião marcada: o contato@ entra mesmo fora da aba Notificações', () => {
  const d = destinosDoAviso({ lic: null, ehAgenda: true, destinatarios: [{ numero: '5548991067007', email: null, nome: 'Jimmy' }] });
  assert.deepEqual(d.at(-1), { numero: null, email: EMAIL_JIMMY, nome: 'Jimmy', copia: false });
});

test('teste do painel: sem cópia', () => {
  assert.equal(destinosDoAviso({ lic: mario, destinatarios: [], ehTeste: true }).length, 1);
});

const base = {
  corpo: '*Lead novo — A Nova Profissao*\n\nAna — Joinville/SC',
  assuntoBase: 'Lead novo: Ana — Joinville/SC',
};

test('e-mail do Jimmy termina com o link do painel do site certo', () => {
  const home = emailDoAviso(jimmy[0], { ...base, lic: null, texto: base.corpo, assunto: base.assuntoBase });
  assert.equal(home.assunto, base.assuntoBase);
  assert.ok(home.texto.endsWith('No painel: https://anovaprofissao.com.br/admin'));
  const integ = emailDoAviso(jimmy[0], { ...base, lic: null, texto: base.corpo, assunto: base.assuntoBase, ehInteg: true });
  assert.ok(integ.texto.endsWith('No painel: https://querovendercarregador.com.br/admin'));
});

test('cópia do lead de licenciado: diz de quem é a página e quem chama', () => {
  const textoLic = `Via a sua pagina anovaprofissao.com.br/mariogomes\n\n${base.corpo}\n\nSeus leads: anovaprofissao.com.br/painel`;
  const ctx = { ...base, lic: mario, texto: textoLic, assunto: `[anovaprofissao.com.br/mariogomes] ${base.assuntoBase}` };
  const copia = emailDoAviso({ email: EMAIL_JIMMY, copia: true }, ctx);
  assert.equal(copia.assunto, '[Página de Mario Gomes] Lead novo: Ana — Joinville/SC');
  assert.match(copia.texto, /^Lead da página de Mario Gomes \(anovaprofissao\.com\.br\/mariogomes\)\.\nO aviso foi para Mario Gomes, que é quem chama este lead\./);
  assert.ok(!copia.texto.includes('Via a sua pagina'));
  assert.ok(!copia.texto.includes('Seus leads'));
  assert.ok(copia.texto.endsWith('No painel: https://anovaprofissao.com.br/admin'));
  // o e-mail do licenciado continua igual
  assert.deepEqual(emailDoAviso({ email: mario.email }, ctx), { assunto: ctx.assunto, texto: textoLic });
});

test('teste do painel: e-mail sem mudança', () => {
  const t = { assunto: 'Teste de aviso — A Nova Profissao', texto: 'Teste' };
  assert.deepEqual(emailDoAviso(jimmy[0], { ...base, ...t, lic: null, ehTeste: true }), t);
});

// Confirmação da licença no aviso (21/12/2026): linhaLicenca(lead, ehInteg)
test('integrador que confirmou a licença: a linha traz a marca e a animação', () => {
  const v = 'Ciente da licença de R$ 1.997 por ano · assistiu a 40% da animação da iGreen';
  assert.equal(linhaLicenca({ investimento: v }, true), `✅ ${v}`);
});

test('integrador sem a confirmação: o aviso alerta', () => {
  assert.equal(linhaLicenca({ investimento: null }, true), '⚠️ Não confirmou o valor da licença');
  assert.equal(linhaLicenca({}, true), '⚠️ Não confirmou o valor da licença');
  assert.equal(linhaLicenca({ investimento: '   ' }, true), '⚠️ Não confirmou o valor da licença');
});

test('cadastro direto da home sem a coluna: nenhuma linha, nem alerta', () => {
  assert.equal(linhaLicenca({ investimento: null }, false), null);
  assert.equal(linhaLicenca({}), null);
});

test('valor que não é a marca sai como Investimento, sem o sinal de confirmado', () => {
  assert.equal(linhaLicenca({ investimento: 'Consigo à vista' }, false), 'Investimento: Consigo à vista');
});
