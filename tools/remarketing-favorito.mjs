// Código do favorito "Atualizar remarketing" (o mesmo que a página monta em rmkFavoritoHref):
// o leitor da rede (painel/remarketing-coletor.js) + o corpo do favorito (rmkFavoritoCorpo, em
// painel/remarketing-ui.js). Serve para rodar no Escritório onde não há barra de favoritos, como
// no navegador do app do Claude:  node tools/remarketing-favorito.mjs > arquivo.js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

export function corpoDoFavorito(raiz = RAIZ) {
  const ui = readFileSync(path.join(raiz, "painel", "remarketing-ui.js"), "utf8");
  const ini = ui.indexOf("function rmkFavoritoCorpo(){");
  const fim = ui.indexOf("\nfunction rmkFavoritoHref(){");
  if (ini < 0 || fim < ini) throw new Error("rmkFavoritoCorpo não encontrado em painel/remarketing-ui.js");
  return ui.slice(ini, fim).trim();
}

export function codigoDoFavorito(raiz = RAIZ) {
  const coletor = readFileSync(path.join(raiz, "painel", "remarketing-coletor.js"), "utf8");
  return "(function(){" + coletor + "\n(" + corpoDoFavorito(raiz) + ")();})()";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(codigoDoFavorito() + "\n");
}
