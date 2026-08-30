import type {
  Area,
  DailyEntry,
  DiaComRegistros,
  FinanceCategory,
  FinanceEntry,
  Goal,
  Habit,
  Profile,
  RegistroDeHabito,
  TipoDeLancamento,
  UUID,
} from "@/lib/data/types";
import type { ISODate } from "@/lib/date";

export type Intervalo = { de: ISODate; ate: ISODate };

export type RegistroParaSalvar = {
  habit_id: UUID;
  done: boolean | null;
  amount: number | null;
};

export type CheckinParaSalvar = {
  entry_date: ISODate;
  mood: number | null;
  energy: number | null;
  day_score: number | null;
  notes: string | null;
  habitos: RegistroParaSalvar[];
};

export type LancamentoParaSalvar = {
  entry_date: ISODate;
  kind: TipoDeLancamento;
  /** Em reais, como o numeric(12,2) do banco. */
  amount: number;
  category_id: UUID;
  description: string | null;
};

/**
 * Contrato único de acesso a dados. Hoje existe a implementação local em
 * arquivo; o adapter do Supabase entra depois sem tocar em tela nem em action.
 * Toda chamada já assume um usuário resolvido, então nenhuma assinatura carrega
 * user_id: no Postgres quem filtra é a RLS.
 */
export interface Repositorio {
  perfil(): Promise<Profile>;
  areas(): Promise<Area[]>;
  metas(): Promise<Goal[]>;
  habitos(opcoes?: { incluirInativos?: boolean }): Promise<Habit[]>;
  categoriasFinanceiras(): Promise<FinanceCategory[]>;

  diaComRegistros(data: ISODate): Promise<DiaComRegistros | null>;
  dias(intervalo: Intervalo): Promise<DailyEntry[]>;
  registrosDeHabito(intervalo: Intervalo): Promise<RegistroDeHabito[]>;
  lancamentos(intervalo: Intervalo): Promise<FinanceEntry[]>;

  /** Upsert por (user_id, entry_date). Reabrir o mesmo dia não duplica linha. */
  salvarCheckin(checkin: CheckinParaSalvar): Promise<DiaComRegistros>;
  criarLancamento(lancamento: LancamentoParaSalvar): Promise<FinanceEntry>;
  removerLancamento(id: UUID): Promise<void>;
}
