import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { CHAVE_ANONIMA, URL_DO_SUPABASE } from "@/lib/supabase/config";

let cliente: SupabaseClient | null = null;

/**
 * Client único do navegador. Não há login, então não há sessão para persistir:
 * o acesso é o da chave anônima, com a RLS aberta.
 */
export function clienteDoNavegador(): SupabaseClient {
  if (!cliente) {
    cliente = createClient(URL_DO_SUPABASE, CHAVE_ANONIMA, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cliente;
}
