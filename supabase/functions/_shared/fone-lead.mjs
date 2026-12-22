// WhatsApp em todo lead do diário de reuniões (22/12/2026).
// Pedido do Jimmy: "Como eu posso fazer pra que tudo tenha pelo menos o whatsapp do cliente? Preciso que todas as
// origens de agendamento me tragam estas informações". Turbo, sites e agenda de reservas já trazem o número; quem
// fica sem é o Meet aberto na hora, o evento criado à mão e o convidado que outra pessoa levou. Para esses, a
// conversa quase sempre existe no Turbo, mas a única ligação é o NOME, que não identifica ninguém sozinho: por isso
// aqui sai uma sugestão para o Jimmy confirmar com um toque (painel) ou uma resposta (1575), nunca um preenchimento.
// Puro: testado em tests/fone-lead.test.mjs.
import { chaveFone } from './turbo-lead.mjs';

const DIA = 24 * 3600e3;
const PERTO_DIAS = 12;
const LIGACAO = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

const palavrasDe = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length > 1 && !LIGACAO.has(p));

// "Benedito (convidado da Mariana Trajano)" e "Itamar, trazido por Bonfim" são Benedito e Itamar
export function palavrasDoNome(nome) {
  return palavrasDe(String(nome || '').replace(/\([^)]*\)/g, ' ').split(',')[0]);
}
// o que perguntar ao Turbo: só o primeiro nome (o contato pode estar salvo sem o sobrenome)
export const nomeDeBusca = (nome) => palavrasDoNome(nome).find((p) => /[a-z]{2}/.test(p)) || null;

// Até 3 contatos do Turbo que podem ser o lead. `datas`: dias das reuniões dele (AAAA-MM-DD).
// Nome e sobrenome batendo vale mais; só o primeiro nome serve quando são poucos, ou poucos com conversa perto da reunião.
export function sugerirFones({ lead, datas = [], contatos = [], leads = [], linkDe }) {
  const nome = palavrasDoNome(lead?.nome);
  if (!nome.length) return [];
  const dias = datas.map((d) => Date.parse(`${d}T12:00:00-03:00`)).filter(Number.isFinite);
  const vistos = new Set();
  const lista = [];
  const recentes = [...contatos].sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
  for (const c of recentes) {
    const chave = chaveFone(c.phone);
    if (chave.length !== 10 || vistos.has(chave)) continue;
    // o nome salvo no Turbo e o apelido que a própria pessoa pôs no WhatsApp
    const salvo = palavrasDe(c.name), apelido = palavrasDe(c.push_name);
    const dele = new Set([...salvo, ...apelido]);
    if (!dele.has(nome[0])) continue;
    vistos.add(chave);
    const ultima = Date.parse(c.last_message_at || '');
    lista.push({
      c, chave,
      batem: nome.filter((p) => dele.has(p)).length,
      comeca: salvo[0] === nome[0] || apelido[0] === nome[0], // "Paulo Roberto" não é o Roberto Boechat
      perto: Number.isFinite(ultima) && dias.some((d) => Math.abs(ultima - d) <= PERTO_DIAS * DIA),
    });
  }
  let bons = lista.filter((x) => x.batem > 1);
  if (!bons.length) {
    const so = lista.filter((x) => x.comeca);
    bons = so.length <= 3 ? so : so.filter((x) => x.perto);
  }
  if (bons.length > 3 && bons.every((x) => x.batem === 1)) return []; // muita gente com o mesmo nome: melhor não chutar
  return bons
    .sort((a, b) => b.batem - a.batem || Number(b.perto) - Number(a.perto))
    .slice(0, 3)
    .map(({ c, chave }) => ({
      nome: c.name || null,
      telefone: String(c.phone),
      turbo_url: linkDe(c.contact_id),
      ultima: c.last_message_at || null,
      // número que já está em outro lead: mostra de quem é, para o Jimmy ver qual dos dois está certo
      ja_em: leads.find((l) => l.id !== lead.id && l.telefone && chaveFone(l.telefone) === chave)?.nome || null,
    }));
}
