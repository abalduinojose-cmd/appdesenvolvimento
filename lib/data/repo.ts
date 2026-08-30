import type {
  Area,
  DailyEntry,
  DiaComRegistros,
  DirecaoDeMeta,
  FinanceCategory,
  FinanceEntry,
  Goal,
  Habit,
  Janela,
  Profile,
  Rastreio,
  RegistroDeHabito,
  StatusDeMeta,
  TipoDeArea,
  TipoDeLancamento,
  TipoDeMeta,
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

export type AreaParaSalvar = {
  name: string;
  kind: TipoDeArea;
  color: string;
};

export type MetaParaSalvar = {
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
};

export type HabitoParaSalvar = {
  area_id: UUID;
  goal_id: UUID | null;
  title: string;
  tracking: Rastreio;
  unit: string | null;
  period: Janela;
  target: number;
  weekdays: number[] | null;
};

export type CategoriaParaSalvar = {
  name: string;
  kind: TipoDeLancamento;
  color: string;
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
  metas(opcoes?: { incluirArquivadas?: boolean }): Promise<Goal[]>;
  habitos(opcoes?: { incluirInativos?: boolean }): Promise<Habit[]>;
  categoriasFinanceiras(): Promise<FinanceCategory[]>;

  diaComRegistros(data: ISODate): Promise<DiaComRegistros | null>;
  dias(intervalo: Intervalo): Promise<DailyEntry[]>;
  registrosDeHabito(intervalo: Intervalo): Promise<RegistroDeHabito[]>;
  lancamentos(intervalo: Intervalo): Promise<FinanceEntry[]>;

  /** Upsert por (user_id, entry_date). Reabrir o mesmo dia não duplica linha. */
  salvarCheckin(checkin: CheckinParaSalvar): Promise<DiaComRegistros>;

  criarLancamento(lancamento: LancamentoParaSalvar): Promise<FinanceEntry>;
  atualizarLancamento(
    id: UUID,
    lancamento: LancamentoParaSalvar,
  ): Promise<FinanceEntry>;
  removerLancamento(id: UUID): Promise<void>;

  criarArea(area: AreaParaSalvar): Promise<Area>;
  atualizarArea(id: UUID, area: AreaParaSalvar): Promise<Area>;
  removerArea(id: UUID): Promise<void>;

  criarMeta(meta: MetaParaSalvar): Promise<Goal>;
  atualizarMeta(id: UUID, meta: MetaParaSalvar): Promise<Goal>;
  definirStatusDaMeta(id: UUID, status: StatusDeMeta): Promise<Goal>;
  removerMeta(id: UUID): Promise<void>;

  criarHabito(habito: HabitoParaSalvar): Promise<Habit>;
  atualizarHabito(id: UUID, habito: HabitoParaSalvar): Promise<Habit>;
  definirAtividadeDoHabito(id: UUID, ativo: boolean): Promise<Habit>;
  removerHabito(id: UUID): Promise<void>;

  criarCategoria(categoria: CategoriaParaSalvar): Promise<FinanceCategory>;
  atualizarCategoria(
    id: UUID,
    categoria: CategoriaParaSalvar,
  ): Promise<FinanceCategory>;
  removerCategoria(id: UUID): Promise<void>;
}
