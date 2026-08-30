import type { Habit, Janela } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import {
  diaDaSemana,
  diferencaEmDias,
  fimDaSemana,
  fimDoMes,
  inicioDaSemana,
  inicioDoMes,
} from "@/lib/domain/week";

export type LimitesDaJanela = { de: ISODate; ate: ISODate };

/** Valor bruto de um registro, seja ele booleano ou quantidade. */
export type ValorDeRegistro = { done: boolean | null; amount: number | null };

export type RegistroNaJanela = ValorDeRegistro & {
  habit_id: string;
  entry_date: ISODate;
};

export function limitesDaJanela(
  period: Janela,
  data: ISODate,
): LimitesDaJanela {
  if (period === "week") {
    return { de: inicioDaSemana(data), ate: fimDaSemana(data) };
  }
  if (period === "month") {
    return { de: inicioDoMes(data), ate: fimDoMes(data) };
  }
  return { de: data, ate: data };
}

/** Um hábito com weekdays só é cobrado nos dias marcados. */
export function ehCobradoEm(habito: Habit, data: ISODate): boolean {
  if (habito.period !== "day") return true;
  if (!habito.weekdays || habito.weekdays.length === 0) return true;
  return habito.weekdays.includes(diaDaSemana(data));
}

export function valorDoRegistro(
  habito: Habit,
  registro: ValorDeRegistro | null | undefined,
): number {
  if (!registro) return 0;
  if (habito.tracking === "boolean") return registro.done ? 1 : 0;
  return registro.amount ?? 0;
}

/**
 * Soma o realizado dentro da janela. `ignorando` tira um dia específico da
 * conta, usado para somar o resto da semana e deixar o dia de hoje por conta
 * do que o formulário tem na tela.
 */
export function realizadoNaJanela(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  janela: LimitesDaJanela,
  ignorando?: ISODate,
): number {
  let total = 0;

  for (const registro of registros) {
    if (registro.habit_id !== habito.id) continue;
    if (registro.entry_date < janela.de || registro.entry_date > janela.ate)
      continue;
    if (ignorando && registro.entry_date === ignorando) continue;
    total += valorDoRegistro(habito, registro);
  }

  return total;
}

export function fracaoDoAlvo(realizado: number, alvo: number): number {
  if (alvo <= 0) return realizado > 0 ? 1 : 0;
  return realizado / alvo;
}

export type Ritmo = {
  /** Quanto já deveria estar feito a esta altura da janela. */
  esperado: number;
  noRitmo: boolean;
  /** O que ainda falta para bater o alvo. */
  restante: number;
  /** Dias que ainda restam na janela, sem contar hoje. */
  diasRestantes: number;
};

export function ritmoDaJanela(
  realizado: number,
  alvo: number,
  hoje: ISODate,
  janela: LimitesDaJanela,
): Ritmo {
  const diasTotais = diferencaEmDias(janela.de, janela.ate) + 1;
  const decorridos = Math.min(
    diasTotais,
    Math.max(1, diferencaEmDias(janela.de, hoje) + 1),
  );
  const esperado = (alvo * decorridos) / diasTotais;

  return {
    esperado,
    noRitmo: realizado >= alvo || realizado >= esperado,
    restante: Math.max(0, alvo - realizado),
    diasRestantes: Math.max(0, diferencaEmDias(hoje, janela.ate)),
  };
}
