import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { CHAVE_ANONIMA, URL_DO_SUPABASE } from "@/lib/supabase/config";

/**
 * Client de servidor. A service_role key nunca aparece aqui: quem separa os
 * dados é a RLS, com a chave anônima e a sessão do usuário.
 */
export async function clienteDeServidor() {
  const armazenamento = await cookies();

  return createServerClient(URL_DO_SUPABASE, CHAVE_ANONIMA, {
    cookies: {
      getAll() {
        return armazenamento.getAll();
      },
      setAll(cookiesNovos) {
        try {
          for (const { name, value, options } of cookiesNovos) {
            armazenamento.set(name, value, options);
          }
        } catch {
          // Server Component não escreve cookie. Quem renova a sessão é o
          // middleware, então aqui dá para ignorar sem perder nada.
        }
      },
    },
  });
}
