import type { Repositorio } from "@/lib/data/repo";
import { repositorioSupabase } from "@/lib/data/supabase/repo";

/** Ponto único de acesso a dados. O app fala direto com o Postgres. */
export function repositorio(): Repositorio {
  return repositorioSupabase;
}

export type { Intervalo, Repositorio } from "@/lib/data/repo";
