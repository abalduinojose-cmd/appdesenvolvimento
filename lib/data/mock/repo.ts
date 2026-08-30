import { carregarBanco } from "@/lib/data/mock/store";
import type { Intervalo, Repositorio } from "@/lib/data/repo";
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
import type { ISODate } from "@/lib/date";

function dentro(data: ISODate, intervalo: Intervalo): boolean {
  return data >= intervalo.de && data <= intervalo.ate;
}

function porData<T extends { entry_date: ISODate }>(a: T, b: T): number {
  return a.entry_date.localeCompare(b.entry_date);
}

export const repositorioLocal: Repositorio = {
  async perfil(): Promise<Profile> {
    const banco = await carregarBanco();
    return banco.profile;
  },

  async areas(): Promise<Area[]> {
    const banco = await carregarBanco();
    return [...banco.areas].sort((a, b) => a.sort_order - b.sort_order);
  },

  async metas(): Promise<Goal[]> {
    const banco = await carregarBanco();
    return [...banco.goals].sort((a, b) =>
      a.title.localeCompare(b.title, "pt-BR"),
    );
  },

  async habitos(opcoes): Promise<Habit[]> {
    const banco = await carregarBanco();
    return banco.habits
      .filter((habito) => opcoes?.incluirInativos || habito.active)
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  async categoriasFinanceiras(): Promise<FinanceCategory[]> {
    const banco = await carregarBanco();
    return [...banco.finance_categories].sort(
      (a, b) => a.kind.localeCompare(b.kind) || a.sort_order - b.sort_order,
    );
  },

  async diaComRegistros(data: ISODate): Promise<DiaComRegistros | null> {
    const banco = await carregarBanco();
    const dia = banco.daily_entries.find(
      (entrada) => entrada.entry_date === data,
    );
    if (!dia) return null;
    return {
      ...dia,
      logs: banco.habit_logs.filter((log) => log.entry_id === dia.id),
    };
  },

  async dias(intervalo: Intervalo): Promise<DailyEntry[]> {
    const banco = await carregarBanco();
    return banco.daily_entries
      .filter((entrada) => dentro(entrada.entry_date, intervalo))
      .sort(porData);
  },

  async registrosDeHabito(intervalo: Intervalo): Promise<RegistroDeHabito[]> {
    const banco = await carregarBanco();
    const datasPorEntrada = new Map<string, ISODate>();

    for (const entrada of banco.daily_entries) {
      if (dentro(entrada.entry_date, intervalo)) {
        datasPorEntrada.set(entrada.id, entrada.entry_date);
      }
    }

    const registros: RegistroDeHabito[] = [];
    for (const log of banco.habit_logs) {
      const data = datasPorEntrada.get(log.entry_id);
      if (data) registros.push({ ...log, entry_date: data });
    }

    return registros.sort(porData);
  },

  async lancamentos(intervalo: Intervalo): Promise<FinanceEntry[]> {
    const banco = await carregarBanco();
    return banco.finance_entries
      .filter((lancamento) => dentro(lancamento.entry_date, intervalo))
      .sort(porData);
  },
};
