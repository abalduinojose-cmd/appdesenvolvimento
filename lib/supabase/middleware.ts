import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  CHAVE_ANONIMA,
  URL_DO_SUPABASE,
  temSupabase,
} from "@/lib/supabase/config";

/** Rotas que não exigem sessão. */
const ABERTAS = ["/login", "/auth"];

export async function atualizarSessao(
  requisicao: NextRequest,
): Promise<NextResponse> {
  // sem chave configurada o app segue na base local, sem exigir login
  if (!temSupabase()) return NextResponse.next({ request: requisicao });

  let resposta = NextResponse.next({ request: requisicao });

  const supabase = createServerClient(URL_DO_SUPABASE, CHAVE_ANONIMA, {
    cookies: {
      getAll() {
        return requisicao.cookies.getAll();
      },
      setAll(cookiesNovos) {
        for (const { name, value } of cookiesNovos) {
          requisicao.cookies.set(name, value);
        }
        resposta = NextResponse.next({ request: requisicao });
        for (const { name, value, options } of cookiesNovos) {
          resposta.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser revalida o token no servidor. getSession só lê o cookie, então
  // não serve para decidir acesso.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const caminho = requisicao.nextUrl.pathname;
  const ehAberta = ABERTAS.some(
    (rota) => caminho === rota || caminho.startsWith(`${rota}/`),
  );

  if (!user && !ehAberta) {
    const destino = requisicao.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("de", caminho);
    return NextResponse.redirect(destino);
  }

  if (user && caminho === "/login") {
    const destino = requisicao.nextUrl.clone();
    destino.pathname = "/today";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return resposta;
}
