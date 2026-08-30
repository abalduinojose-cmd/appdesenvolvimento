/**
 * O app roda com a base local enquanto o Supabase não existe. A presença das
 * variáveis é o que liga o banco de verdade: nenhum código de tela muda.
 */
export const URL_DO_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const CHAVE_ANONIMA = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function temSupabase(): boolean {
  return URL_DO_SUPABASE.length > 0 && CHAVE_ANONIMA.length > 0;
}
