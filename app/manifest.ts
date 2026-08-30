import type { MetadataRoute } from "next";

import { BASE } from "@/lib/supabase/config";

/**
 * Ler process.env deixaria a rota dinâmica e o export estático quebra: o
 * manifesto é fixo no build, então é declarado como estático.
 */
export const dynamic = "force-static";

/**
 * O basePath do Next não entra nos caminhos de dentro do manifesto, então o
 * prefixo é colado à mão. Sem isso, instalado em subpasta, o app abre em 404.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Painel de metas",
    short_name: "Painel",
    description: "Check-in diário de metas pessoais e profissionais.",
    lang: "pt-BR",
    dir: "ltr",
    // o app abre direto no check-in, que é o motivo de abrir pelo celular
    start_url: `${BASE}/today/`,
    scope: `${BASE}/`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0a0e",
    theme_color: "#0a0a0e",
    categories: ["productivity", "lifestyle"],
    icons: [
      {
        src: `${BASE}/icon-192.png`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `${BASE}/icon-512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `${BASE}/icon-maskable-512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
