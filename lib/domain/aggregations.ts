import type { DailyEntry, Habit } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import {
  ehCobradoEm,
  fracaoDoAlvo,
  limitesDaJanela,
  realizadoNaJanela,
  valorDoRegistro,
  type RegistroNaJanela,
} from "@/lib/domain/progress";
import {
  chaveDaSemana,
  diasNoIntervalo,
  fimDaSemana,
  inicioDaSemana,
  somarDias,
} from "@/lib/domain/week";

export type PontoDiario = {
  data: ISODate;
  valor: number;
  /** Realizado dividido pelo alvo do dia. Passa de 1 quando supera. */
  fracao: number;
  /** Falso nos dias em que o hábito não é cobrado. */
  cobrado: boolean;
};

/** Série dia a dia de um hábito, usada no heatmap e nas linhas. */
export function serieDiaria(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  intervalo: { de: ISODate; ate: ISODate },
): PontoDiario[] {
  const porDia = new Map<ISODate, number>();

  for (const registro of registros) {
    if (registro.habit_id !== habito.id) continue;
    if (
      registro.entry_date < intervalo.de ||
      registro.entry_date > intervalo.ate
    ) {
      continue;
    }
    porDia.set(
      registro.entry_date,
      (porDia.get(registro.entry_date) ?? 0) +
        valorDoRegistro(habito, registro),
    );
  }

  return diasNoIntervalo(intervalo.de, intervalo.ate).map((data) => {
    const valor = porDia.get(data) ?? 0;
    return {
      data,
      valor,
      fracao: fracaoDoAlvo(valor, alvoDiario(habito)),
      cobrado: ehCobradoEm(habito, data),
    };
  });
}

/** Um hábito semanal de alvo 20 cobra, em média, 20/7 por dia. */
export function alvoDiario(habito: Habit): number {
  if (habito.period === "week") return habito.target / 7;
  if (habito.period === "month") return habito.target / 30;
  return habito.target;
}

export type PontoDeMedia = { data: ISODate; valor: number | null };

/**
 * Média móvel simples. Os primeiros dias, sem janela cheia, saem como null para
 * a linha não começar com um número que não significa nada.
 */
export function mediaMovel(
  pontos: readonly PontoDiario[],
  janela: number,
): PontoDeMedia[] {
  const resultado: PontoDeMedia[] = [];
  let soma = 0;

  for (let i = 0; i < pontos.length; i += 1) {
    soma += pontos[i]!.valor;
    if (i >= janela) soma -= pontos[i - janela]!.valor;

    resultado.push({
      data: pontos[i]!.data,
      valor: i >= janela - 1 ? soma / janela : null,
    });
  }

  return resultado;
}

export type PontoSemanal = {
  chave: string;
  inicio: ISODate;
  fim: ISODate;
  total: number;
  alvo: number;
  cumpriu: boolean;
};

/** Série semana a semana de um hábito, com a semana começando na segunda. */
export function serieSemanal(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  intervalo: { de: ISODate; ate: ISODate },
): PontoSemanal[] {
  const alvo =
    habito.period === "week"
      ? habito.target
      : alvoSemanalDeHabitoDiario(habito);

  const semanas: PontoSemanal[] = [];
  let cursor = inicioDaSemana(intervalo.de);

  while (cursor <= intervalo.ate) {
    const fim = fimDaSemana(cursor);
    const total = realizadoNaJanela(habito, registros, {
      de: cursor,
      ate: fim,
    });

    semanas.push({
      chave: chaveDaSemana(cursor),
      inicio: cursor,
      fim,
      total,
      alvo,
      cumpriu: total >= alvo,
    });

    cursor = somarDias(cursor, 7);
  }

  return semanas;
}

function alvoSemanalDeHabitoDiario(habito: Habit): number {
  const diasCobrados = habito.weekdays?.length ?? 7;
  return habito.target * diasCobrados;
}

export type CumprimentoDeHabito = {
  habitId: string;
  titulo: string;
  unidade: string | null;
  realizado: number;
  alvo: number;
  fracao: number;
  fracaoAnterior: number | null;
  /** Diferença de pontos percentuais em relação à semana anterior. */
  variacao: number | null;
};

export type ResumoSemanal = {
  inicio: ISODate;
  fim: ISODate;
  diasPreenchidos: number;
  diasDecorridos: number;
  notaMedia: number | null;
  notaMediaAnterior: number | null;
  habitos: CumprimentoDeHabito[];
  destaque: CumprimentoDeHabito | null;
};

/** Fechamento da semana corrente comparado com a anterior. */
export function resumoSemanal(
  habitos: readonly Habit[],
  registros: readonly RegistroNaJanela[],
  dias: readonly DailyEntry[],
  hoje: ISODate,
): ResumoSemanal {
  const inicio = inicioDaSemana(hoje);
  const fim = fimDaSemana(hoje);
  const inicioAnterior = somarDias(inicio, -7);
  const fimAnterior = somarDias(inicio, -1);

  const preenchidos = dias.filter(
    (dia) => dia.entry_date >= inicio && dia.entry_date <= hoje,
  );
  const anteriores = dias.filter(
    (dia) => dia.entry_date >= inicioAnterior && dia.entry_date <= fimAnterior,
  );

  const habitosDaSemana = habitos.map((habito) =>
    cumprimentoNaSemana(habito, registros, {
      inicio,
      fim,
      inicioAnterior,
      fimAnterior,
    }),
  );

  const comVariacao = habitosDaSemana.filter((item) => item.variacao !== null);
  const destaque =
    comVariacao.length > 0
      ? comVariacao.reduce((maior, item) =>
          Math.abs(item.variacao ?? 0) > Math.abs(maior.variacao ?? 0)
            ? item
            : maior,
        )
      : null;

  return {
    inicio,
    fim,
    diasPreenchidos: preenchidos.length,
    diasDecorridos: diasNoIntervalo(inicio, hoje).length,
    notaMedia: media(preenchidos.map((dia) => dia.day_score)),
    notaMediaAnterior: media(anteriores.map((dia) => dia.day_score)),
    habitos: habitosDaSemana,
    destaque,
  };
}

function cumprimentoNaSemana(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  semanas: {
    inicio: ISODate;
    fim: ISODate;
    inicioAnterior: ISODate;
    fimAnterior: ISODate;
  },
): CumprimentoDeHabito {
  const alvo =
    habito.period === "week"
      ? habito.target
      : alvoSemanalDeHabitoDiario(habito);

  const realizado = realizadoNaJanela(habito, registros, {
    de: semanas.inicio,
    ate: semanas.fim,
  });
  const anterior = realizadoNaJanela(habito, registros, {
    de: semanas.inicioAnterior,
    ate: semanas.fimAnterior,
  });

  const fracao = fracaoDoAlvo(realizado, alvo);
  const fracaoAnterior = fracaoDoAlvo(anterior, alvo);

  return {
    habitId: habito.id,
    titulo: habito.title,
    unidade: habito.unit,
    realizado,
    alvo,
    fracao,
    fracaoAnterior,
    variacao: fracao - fracaoAnterior,
  };
}

function media(valores: readonly (number | null)[]): number | null {
  const validos = valores.filter((valor): valor is number => valor !== null);
  if (validos.length === 0) return null;
  return validos.reduce((total, valor) => total + valor, 0) / validos.length;
}

export type PontoDeEstado = {
  chave: string;
  inicio: ISODate;
  humor: number | null;
  energia: number | null;
  nota: number | null;
};

/** Humor, energia e nota agregados por semana. */
export function estadoPorSemana(
  dias: readonly DailyEntry[],
  intervalo: { de: ISODate; ate: ISODate },
): PontoDeEstado[] {
  const grupos = new Map<string, DailyEntry[]>();

  for (const dia of dias) {
    if (dia.entry_date < intervalo.de || dia.entry_date > intervalo.ate)
      continue;
    const chave = inicioDaSemana(dia.entry_date);
    const atual = grupos.get(chave);
    if (atual) atual.push(dia);
    else grupos.set(chave, [dia]);
  }

  const semanas: PontoDeEstado[] = [];
  let cursor = inicioDaSemana(intervalo.de);

  while (cursor <= intervalo.ate) {
    const doGrupo = grupos.get(cursor) ?? [];
    semanas.push({
      chave: chaveDaSemana(cursor),
      inicio: cursor,
      humor: media(doGrupo.map((dia) => dia.mood)),
      energia: media(doGrupo.map((dia) => dia.energy)),
      nota: media(doGrupo.map((dia) => dia.day_score)),
    });
    cursor = somarDias(cursor, 7);
  }

  return semanas;
}

export type ProgressoDoHabito = {
  realizado: number;
  alvo: number;
  fracao: number;
  de: ISODate;
  ate: ISODate;
};

/** Progresso na janela corrente, o que os cards do painel mostram. */
export function progressoCorrente(
  habito: Habit,
  registros: readonly RegistroNaJanela[],
  hoje: ISODate,
): ProgressoDoHabito {
  const janela = limitesDaJanela(habito.period, hoje);
  const realizado = realizadoNaJanela(habito, registros, janela);

  return {
    realizado,
    alvo: habito.target,
    fracao: fracaoDoAlvo(realizado, habito.target),
    de: janela.de,
    ate: janela.ate,
  };
}
