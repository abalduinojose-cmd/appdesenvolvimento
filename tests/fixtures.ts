import type { Habit } from "@/lib/data/types";
import type { RegistroNaJanela } from "@/lib/domain/progress";

export const USUARIO = "00000000-0000-4000-8000-000000000001";

export function criarHabito(parcial: Partial<Habit> = {}): Habit {
  return {
    id: "habito-1",
    user_id: USUARIO,
    area_id: "area-1",
    goal_id: null,
    title: "Hábito",
    tracking: "quantity",
    unit: "min",
    period: "day",
    target: 60,
    weekdays: null,
    active: true,
    sort_order: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    ...parcial,
  };
}

export function quantidade(
  entry_date: string,
  amount: number,
  habit_id = "habito-1",
): RegistroNaJanela {
  return { habit_id, entry_date, done: null, amount };
}

export function feito(
  entry_date: string,
  done: boolean,
  habit_id = "habito-1",
): RegistroNaJanela {
  return { habit_id, entry_date, done, amount: null };
}
