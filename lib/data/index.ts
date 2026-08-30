import { repositorioLocal } from "@/lib/data/mock/repo";
import type { Repositorio } from "@/lib/data/repo";

/**
 * Ponto único de troca da fonte de dados. Quando o Supabase entrar, só esta
 * função muda: página nenhuma precisa saber de onde o dado veio.
 */
export function repositorio(): Repositorio {
  return repositorioLocal;
}

export type { Intervalo, Repositorio } from "@/lib/data/repo";
