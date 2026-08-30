/**
 * O app é estático e roda no navegador, então estas variáveis precisam do
 * prefixo NEXT_PUBLIC_ para entrarem no bundle em tempo de build.
 *
 * Consequência assumida: a chave fica pública para quem abrir o site. A RLS
 * está aberta, então quem tem o endereço tem os dados.
 */
export const URL_DO_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const CHAVE_ANONIMA = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** O único dono dos dados. Espelha public.dono() no banco. */
export const DONO = "00000000-0000-4000-8000-000000000001";

/** Prefixo do site quando publicado em subpasta do GitHub Pages. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function temSupabase(): boolean {
  return URL_DO_SUPABASE.length > 0 && CHAVE_ANONIMA.length > 0;
}
