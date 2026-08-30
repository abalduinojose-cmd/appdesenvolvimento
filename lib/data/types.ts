import type { ISODate } from "@/lib/date";

/**
 * Estes tipos espelham linha a linha o schema alvo do Postgres. Quando o
 * Supabase entrar, o arquivo é substituído pelo `supabase gen types typescript`
 * e o compilador aponta qualquer divergência.
 */

export type UUID = string;
export type Timestamp = string;

export type TipoDeArea = "personal" | "professional";
export type TipoDeMeta = "binary" | "numeric" | "milestone";
export type DirecaoDeMeta = "increase" | "decrease";
export type StatusDeMeta = "active" | "done" | "paused" | "archived";
export type Rastreio = "boolean" | "quantity";
export type Janela = "day" | "week" | "month";
export type TipoDeLancamento = "income" | "expense";

export type Profile = {
  id: UUID;
  display_name: string;
  timezone: string;
  created_at: Timestamp;
};

export type Area = {
  id: UUID;
  user_id: UUID;
  name: string;
  kind: TipoDeArea;
  color: string;
  sort_order: number;
};

export type Goal = {
  id: UUID;
  user_id: UUID;
  area_id: UUID;
  title: string;
  description: string | null;
  type: TipoDeMeta;
  target_value: number | null;
  unit: string | null;
  direction: DirecaoDeMeta;
  start_date: ISODate;
  due_date: ISODate | null;
  status: StatusDeMeta;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type Habit = {
  id: UUID;
  user_id: UUID;
  area_id: UUID;
  goal_id: UUID | null;
  title: string;
  tracking: Rastreio;
  unit: string | null;
  /** Janela em que o alvo é cobrado. */
  period: Janela;
  /** Alvo dentro da janela. */
  target: number;
  /** 0 = domingo ... 6 = sábado. Só faz sentido quando period = 'day'. */
  weekdays: number[] | null;
  active: boolean;
  sort_order: number;
  created_at: Timestamp;
};

export type DailyEntry = {
  id: UUID;
  user_id: UUID;
  entry_date: ISODate;
  mood: number | null;
  energy: number | null;
  day_score: number | null;
  notes: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type HabitLog = {
  id: UUID;
  entry_id: UUID;
  habit_id: UUID;
  /** usado quando tracking = 'boolean' */
  done: boolean | null;
  /** usado quando tracking = 'quantity' */
  amount: number | null;
};

export type FinanceCategory = {
  id: UUID;
  user_id: UUID;
  name: string;
  kind: TipoDeLancamento;
  color: string;
  sort_order: number;
};

export type FinanceEntry = {
  id: UUID;
  user_id: UUID;
  entry_date: ISODate;
  kind: TipoDeLancamento;
  /** numeric(12,2) no banco. Vira centavos antes de qualquer conta. */
  amount: number;
  category_id: UUID;
  description: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type MetricLog = {
  id: UUID;
  entry_id: UUID;
  goal_id: UUID;
  value: number;
};

/** Registro de hábito já resolvido com a data do check-in a que pertence. */
export type RegistroDeHabito = HabitLog & { entry_date: ISODate };

export type DiaComRegistros = DailyEntry & { logs: HabitLog[] };
