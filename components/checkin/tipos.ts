import type { Habit } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import type { Streak } from "@/lib/domain/streak";

export type ValorDoDia = { done: boolean | null; amount: number | null };

export type CartaoDeHabito = {
  habito: Habit;
  corDaArea: string;
  /** O que já está salvo para o dia aberto. */
  registro: ValorDoDia | null;
  janela: {
    de: ISODate;
    ate: ISODate;
    /** Realizado na janela sem contar o dia aberto. */
    realizadoForaDoDia: number;
    diasRestantes: number;
  };
  streak: Streak;
};

export type GrupoDeHabitos = {
  areaId: string;
  nome: string;
  cor: string;
  cartoes: CartaoDeHabito[];
};

export type ValoresDoFormulario = {
  entry_date: ISODate;
  mood: number | null;
  energy: number | null;
  day_score: number | null;
  notes: string;
  habitos: { habit_id: string; done: boolean | null; amount: number | null }[];
};
