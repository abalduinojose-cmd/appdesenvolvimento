/**
 * Service worker mínimo. Só guarda o que é imutável: os pacotes com hash do
 * Next e os ícones. HTML e dados nunca entram no cache, senão o painel abriria
 * com número velho.
 */
const CACHE = "painel-estatico-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter((chave) => chave !== CACHE)
            .map((chave) => caches.delete(chave)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function ehImutavel(url) {
  return (
    // includes e não startsWith: publicado em subpasta o caminho vem prefixado
    url.pathname.includes("/_next/static/") ||
    /\.(png|svg|ico|woff2)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (evento) => {
  const requisicao = evento.request;
  if (requisicao.method !== "GET") return;

  const url = new URL(requisicao.url);
  if (url.origin !== self.location.origin || !ehImutavel(url)) return;

  evento.respondWith(
    caches.match(requisicao).then((guardado) => {
      if (guardado) return guardado;

      return fetch(requisicao).then((resposta) => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(requisicao, copia));
        }
        return resposta;
      });
    }),
  );
});
