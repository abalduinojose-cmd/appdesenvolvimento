/**
 * O app roda com a base local enquanto o Supabase não existe. A presença das
 * variáveis é o que liga o banco de verdade: nenhum código de tela muda.
 *
 * Sem o prefixo NEXT_PUBLIC_ de propósito. Como o app não tem login, a chave
 * anônima abre o banco inteiro, então ela não pode ser servida ao navegador.
 * Todo acesso a dado acontece em Server Component ou server action, então ela
 * nunca precisa sair do servidor.
 */
export const URL_DO_SUPABASE =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export const CHAVE_ANONIMA =
  process.env.SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** O único dono dos dados. Espelha public.dono() no banco. */
export const DONO = "00000000-0000-4000-8000-000000000001";

export function temSupabase(): boolean {
  return URL_DO_SUPABASE.length > 0 && CHAVE_ANONIMA.length > 0;
}
