import type { NextRequest } from "next/server";

import { atualizarSessao } from "@/lib/supabase/middleware";

export async function middleware(requisicao: NextRequest) {
  return atualizarSessao(requisicao);
}

export const config = {
  matcher: [
    /*
     * Tudo menos estático, imagem e os ícones do PWA. O manifesto e o service
     * worker também ficam de fora, senão o app não instala sem sessão.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\.(?:png|svg|ico|webp|woff2)$).*)",
  ],
};
