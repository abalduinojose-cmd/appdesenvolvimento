import { repositorioLocal } from "@/lib/data/mock/repo";
import type { Repositorio } from "@/lib/data/repo";
import { repositorioSupabase } from "@/lib/data/supabase/repo";
import { temSupabase } from "@/lib/supabase/config";

/**
 * Ponto único de troca da fonte de dados. Com as variáveis do Supabase
 * configuradas o app fala com o Postgres; sem elas, segue na base local. Página
 * nenhuma precisa saber de onde o dado veio.
 */
export function repositorio(): Repositorio {
  return temSupabase() ? repositorioSupabase : repositorioLocal;
}

export type { Intervalo, Repositorio } from "@/lib/data/repo";
