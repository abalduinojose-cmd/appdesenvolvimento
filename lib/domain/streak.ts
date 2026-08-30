import type { Habit, Janela } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import {
  ehCobradoEm,
  valorDoRegistro,
  type RegistroNaJanela,
} from "@/lib/domain/progress";
import {
  chaveDaSemana,
  chaveDoMes,
  inicioDaSemana,
  inicioDoMes,
  somarDias,
} from "@/lib/domain/week";

export type UnidadeDeStreak = "dias" | "semanas" | "meses";

export type Streak = {
  atual: number;
  recorde: number;
  unidade: UnidadeDeStreak;
};

export type JanelaDeCalculo = { desde: ISODate; hoje: ISODate };

export function unidadeDaJanela(period: Janela): UnidadeDeStreak {
  if (period === "week") return "semanas";
  if (period === "month") return "meses";
  return "dias";
}

function chaveDoPeriodo(period: Janela, data: ISODate): string {
  if (period === "week") return chaveDaSemana(data);
  if (period === "month") return chaveDoMes(data);
  return data;
}

function proximoPeriodo(period: Janela, inicio: ISODate): ISODate {
  if (period === "week") return somarDias(inicio, 7);
  if (period === "month") {
    const [ano, mes] = inicio.split("-").map(Number);
    const seguinte =
      mes === 12
        ? `${ano! + 1}-01`
        : `${ano}-${String(mes! + 1).padStart(2, "0")}`;
    return `${seguinte}-01`;
  }
  return somarDias(inicio, 1);
}

function inicioDoPeriodo(period: Janela, data: ISODate): ISODate {
  if (period === "week") return inicioDaSemana(data);
  if (period === "month") return inicioDoMes(data);
  return data;
}

/**
 * Streak ciente da janela. `period='day'` conta dias consecutivos e respeita
 * weekdays; `period='week'` conta semanas em que o alvo foi atingido, então um
 * dia sem corrida não zera nada. O período corrente ainda em andamento nunca
 * quebra a sequência: enquanto a semana não fecha, ela não conta contra.
 */
export function streakDoHabito(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  { desde, hoje }: JanelaDeCalculo,
): Streak {
  const unidade = unidadeDaJanela(habito.period);
  if (hoje < desde) return { atual: 0, recorde: 0, unidade };

  const totais = new Map<string, number>();
  for (const registro of registros) {
    if (registro.habit_id !== habito.id) continue;
    if (registro.entry_date < desde || registro.entry_date > hoje) continue;
    const chave = chaveDoPeriodo(habito.period, registro.entry_date);
    totais.set(
      chave,
      (totais.get(chave) ?? 0) + valorDoRegistro(habito, registro),
    );
  }

  const cumpridos: boolean[] = [];
  let cursor = inicioDoPeriodo(habito.period, desde);

  while (cursor <= hoje) {
    const dentroDoIntervalo = cursor >= desde;
    if (dentroDoIntervalo && ehCobradoEm(habito, cursor)) {
      const total = totais.get(chaveDoPeriodo(habito.period, cursor)) ?? 0;
      cumpridos.push(total >= habito.target);
    }
    cursor = proximoPeriodo(habito.period, cursor);
  }

  let indice = cumpridos.length - 1;
  // o período corrente ainda em andamento não quebra a sequência
  if (indice >= 0 && !cumpridos[indice]) indice -= 1;

  let atual = 0;
  while (indice >= 0 && cumpridos[indice]) {
    atual += 1;
    indice -= 1;
  }

  let recorde = 0;
  let corrente = 0;
  for (const cumpriu of cumpridos) {
    corrente = cumpriu ? corrente + 1 : 0;
    if (corrente > recorde) recorde = corrente;
  }

  return { atual, recorde: Math.max(recorde, atual), unidade };
}
