// Quem recebe o aviso de lead novo e o que vai no e-mail (função "whatsapp").
//
// Pedido do Jimmy em 04/12/2026: receber e-mail de todo lead novo do painel do
// anovaprofissao.com.br e do querovendercarregador.com.br. Os leads dele já davam
// e-mail para o contato@ (destinatário da aba Notificações). Faltavam os leads das
// páginas dos licenciados (anovaprofissao.com.br/<slug>): o aviso ia só para o
// licenciado, mas o lead aparece no painel do Jimmy. Agora ele recebe uma cópia
// desses, só por e-mail (o WhatsApp dele não recebe, porque quem chama é o licenciado).

export const EMAIL_JIMMY = "contato@jimmyfenner.com.br";

const PAINEL = {
  home: "https://anovaprofissao.com.br/admin",
  integ: "https://querovendercarregador.com.br/admin",
};

const mesmoEmail = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

/**
 * Destinos do aviso.
 * - Lead do Jimmy: os destinatários ativos da aba Notificações.
 * - Lead da página de um licenciado: o licenciado (WhatsApp e e-mail) e uma cópia
 *   por e-mail para o Jimmy (`copia: true`).
 * - Reunião marcada: sempre também o e-mail do Jimmy (pedido de nov/2026).
 * O teste do painel não leva cópia. O e-mail do Jimmy nunca entra duas vezes.
 */
export function destinosDoAviso({ lic, destinatarios, ehAgenda = false, ehTeste = false }) {
  const lista = lic
    ? [{ numero: lic.whatsapp || null, email: lic.email || null, nome: lic.nome }].filter((d) => d.numero || d.email)
    : (destinatarios ?? []).map((d) => ({ ...d }));
  if (!ehTeste && (lic || ehAgenda) && !lista.some((d) => mesmoEmail(d.email, EMAIL_JIMMY))) {
    lista.push({ numero: null, email: EMAIL_JIMMY, nome: "Jimmy", copia: !!lic });
  }
  return lista;
}

/**
 * Assunto e texto do e-mail para um destino.
 * `texto` e `assunto` são os do aviso normal (no espelho, já falam com o licenciado);
 * `corpo` e `assuntoBase` são os mesmos sem a moldura do espelho.
 * Os e-mails do Jimmy terminam com o link do painel do site de onde o lead veio.
 */
export function emailDoAviso(d, { lic, corpo, texto, assunto, assuntoBase, ehInteg = false, ehTeste = false }) {
  if (ehTeste) return { assunto, texto };
  const painel = `No painel: ${ehInteg ? PAINEL.integ : PAINEL.home}`;
  if (d.copia && lic) {
    return {
      assunto: `[Página de ${lic.nome}] ${assuntoBase}`,
      texto: `Lead da página de ${lic.nome} (anovaprofissao.com.br/${lic.slug}).\n` +
        `O aviso foi para ${lic.nome}, que é quem chama este lead.\n\n${corpo}\n\n${painel}`,
    };
  }
  // o licenciado: o texto já termina com o painel dele (anovaprofissao.com.br/painel)
  if (lic) return { assunto, texto };
  return { assunto, texto: `${texto}\n\n${painel}` };
}
