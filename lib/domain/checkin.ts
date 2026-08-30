import type { Habit, Janela } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import {
  ehCobradoEm,
  limitesDaJanela,
  realizadoNaJanela,
  type RegistroNaJanela,
} from "@/lib/domain/progress";
import { streakDoHabito, type UnidadeDeStreak } from "@/lib/domain/streak";

export type StreakResumido = {
  habitId: string;
  titulo: string;
  atual: number;
  unidade: UnidadeDeStreak;
};

export type Pendencia = {
  habitId: string;
  titulo: string;
  realizado: number;
  alvo: number;
  restante: number;
  unidade: string | null;
  janela: Janela;
  ate: ISODate;
};

export type ResumoDoCheckin = {
  data: ISODate;
  streaks: StreakResumido[];
  pendencias: Pendencia[];
};

/**
 * O que mostrar depois de salvar o dia: as sequências que continuam de pé e o
 * que ainda falta em cada janela.
 */
export function montarResumo(
  habitos: readonly Habit[],
  registros: readonly RegistroNaJanela[],
  { data, desde }: { data: ISODate; desde: ISODate },
): ResumoDoCheckin {
  const streaks: StreakResumido[] = [];
  const pendencias: Pendencia[] = [];

  for (const habito of habitos) {
    const streak = streakDoHabito(habito, registros, { desde, hoje: data });
    if (streak.atual > 0) {
      streaks.push({
        habitId: habito.id,
        titulo: habito.title,
        atual: streak.atual,
        unidade: streak.unidade,
      });
    }

    if (!ehCobradoEm(habito, data)) continue;

    const janela = limitesDaJanela(habito.period, data);
    const realizado = realizadoNaJanela(habito, registros, janela);
    const restante = Math.max(0, habito.target - realizado);

    if (restante > 0) {
      pendencias.push({
        habitId: habito.id,
        titulo: habito.title,
        realizado,
        alvo: habito.target,
        restante,
        unidade: habito.unit,
        janela: habito.period,
        ate: janela.ate,
      });
    }
  }

  streaks.sort((a, b) => b.atual - a.atual);
  pendencias.sort((a, b) => b.restante / b.alvo - a.restante / a.alvo);

  return { data, streaks, pendencias };
}
