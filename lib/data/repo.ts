import type { ISODate } from "@/lib/date";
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
} from "@/lib/data/types";

export type Intervalo = { de: ISODate; ate: ISODate };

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
}
