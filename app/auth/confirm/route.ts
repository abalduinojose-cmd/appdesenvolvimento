import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { clienteDeServidor } from "@/lib/supabase/server";

/**
 * Onde o link do e-mail cai. Troca o token pela sessão e manda o usuário para
 * a tela que ele pediu. A troca acontece no servidor, então o cookie de sessão
 * nasce httpOnly.
 */
export async function GET(requisicao: NextRequest): Promise<NextResponse> {
  const parametros = requisicao.nextUrl.searchParams;
  const token_hash = parametros.get("token_hash");
  const tipo = parametros.get("type") as EmailOtpType | null;

  // só caminho interno: link de fora não vira destino de redirecionamento
  const pedido = parametros.get("next") ?? "/today";
  const proxima =
    pedido.startsWith("/") && !pedido.startsWith("//") ? pedido : "/today";

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? requisicao.nextUrl.origin;

  if (token_hash && tipo) {
    const supabase = await clienteDeServidor();
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash });

    if (!error) {
      return NextResponse.redirect(new URL(proxima, base));
    }
  }

  return NextResponse.redirect(new URL("/login?erro=link", base));
}
