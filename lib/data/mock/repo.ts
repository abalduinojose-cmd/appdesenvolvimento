import { ErroDeRegra } from "@/lib/data/erros";
import { USUARIO_LOCAL } from "@/lib/data/mock/seed";
import { alterarBanco, carregarBanco } from "@/lib/data/mock/store";
import type {
  AreaParaSalvar,
  CategoriaParaSalvar,
  CheckinParaSalvar,
  HabitoParaSalvar,
  Intervalo,
  LancamentoParaSalvar,
  MetaParaSalvar,
  Repositorio,
} from "@/lib/data/repo";
import type {
  Area,
  StatusDeMeta,
  DailyEntry,
  DiaComRegistros,
  FinanceCategory,
  FinanceEntry,
  Goal,
  Habit,
  Profile,
  RegistroDeHabito,
  UUID,
} from "@/lib/data/types";
import type { ISODate } from "@/lib/date";

function dentro(data: ISODate, intervalo: Intervalo): boolean {
  return data >= intervalo.de && data <= intervalo.ate;
}

function porData<T extends { entry_date: ISODate }>(a: T, b: T): number {
  return a.entry_date.localeCompare(b.entry_date);
}

function proximaOrdem(itens: readonly { sort_order: number }[]): number {
  return itens.reduce((maior, item) => Math.max(maior, item.sort_order), 0) + 1;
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

  async metas(opcoes): Promise<Goal[]> {
    const banco = await carregarBanco();
    return banco.goals
      .filter((meta) => opcoes?.incluirArquivadas || meta.status !== "archived")
      .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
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

  async salvarCheckin(checkin: CheckinParaSalvar): Promise<DiaComRegistros> {
    return alterarBanco((banco) => {
      const agora = new Date().toISOString();
      let dia = banco.daily_entries.find(
        (entrada) => entrada.entry_date === checkin.entry_date,
      );

      if (dia) {
        dia.mood = checkin.mood;
        dia.energy = checkin.energy;
        dia.day_score = checkin.day_score;
        dia.notes = checkin.notes;
        dia.updated_at = agora;
      } else {
        dia = {
          id: crypto.randomUUID(),
          user_id: USUARIO_LOCAL,
          entry_date: checkin.entry_date,
          mood: checkin.mood,
          energy: checkin.energy,
          day_score: checkin.day_score,
          notes: checkin.notes,
          created_at: agora,
          updated_at: agora,
        };
        banco.daily_entries.push(dia);
      }

      for (const registro of checkin.habitos) {
        const existente = banco.habit_logs.find(
          (log) =>
            log.entry_id === dia!.id && log.habit_id === registro.habit_id,
        );

        if (existente) {
          existente.done = registro.done;
          existente.amount = registro.amount;
        } else {
          banco.habit_logs.push({
            id: crypto.randomUUID(),
            entry_id: dia.id,
            habit_id: registro.habit_id,
            done: registro.done,
            amount: registro.amount,
          });
        }
      }

      return {
        ...dia,
        logs: banco.habit_logs.filter((log) => log.entry_id === dia!.id),
      };
    });
  },

  async criarLancamento(
    lancamento: LancamentoParaSalvar,
  ): Promise<FinanceEntry> {
    return alterarBanco((banco) => {
      const agora = new Date().toISOString();
      const novo: FinanceEntry = {
        id: crypto.randomUUID(),
        user_id: USUARIO_LOCAL,
        entry_date: lancamento.entry_date,
        kind: lancamento.kind,
        amount: lancamento.amount,
        category_id: lancamento.category_id,
        description: lancamento.description,
        created_at: agora,
        updated_at: agora,
      };
      banco.finance_entries.push(novo);
      return novo;
    });
  },

  async atualizarLancamento(
    id: UUID,
    lancamento: LancamentoParaSalvar,
  ): Promise<FinanceEntry> {
    return alterarBanco((banco) => {
      const atual = banco.finance_entries.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Lançamento não encontrado.");

      atual.entry_date = lancamento.entry_date;
      atual.kind = lancamento.kind;
      atual.amount = lancamento.amount;
      atual.category_id = lancamento.category_id;
      atual.description = lancamento.description;
      atual.updated_at = new Date().toISOString();

      return atual;
    });
  },

  async removerLancamento(id: UUID): Promise<void> {
    await alterarBanco((banco) => {
      const indice = banco.finance_entries.findIndex(
        (lancamento) => lancamento.id === id,
      );
      if (indice >= 0) banco.finance_entries.splice(indice, 1);
    });
  },

  async criarArea(area: AreaParaSalvar): Promise<Area> {
    return alterarBanco((banco) => {
      const nova: Area = {
        id: crypto.randomUUID(),
        user_id: USUARIO_LOCAL,
        name: area.name,
        kind: area.kind,
        color: area.color,
        sort_order: proximaOrdem(banco.areas),
      };
      banco.areas.push(nova);
      return nova;
    });
  },

  async atualizarArea(id: UUID, area: AreaParaSalvar): Promise<Area> {
    return alterarBanco((banco) => {
      const atual = banco.areas.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Área não encontrada.");

      atual.name = area.name;
      atual.kind = area.kind;
      atual.color = area.color;
      return atual;
    });
  },

  async removerArea(id: UUID): Promise<void> {
    await alterarBanco((banco) => {
      const habitos = banco.habits.filter((habito) => habito.area_id === id);
      const metas = banco.goals.filter((meta) => meta.area_id === id);

      if (habitos.length > 0 || metas.length > 0) {
        // apagar a área levaria junto histórico que não está à vista
        throw new ErroDeRegra(
          `Esta área ainda tem ${habitos.length} hábito(s) e ${metas.length} meta(s). Mova ou exclua esses itens antes.`,
        );
      }

      const indice = banco.areas.findIndex((item) => item.id === id);
      if (indice >= 0) banco.areas.splice(indice, 1);
    });
  },

  async criarMeta(meta: MetaParaSalvar): Promise<Goal> {
    return alterarBanco((banco) => {
      const agora = new Date().toISOString();
      const nova: Goal = {
        id: crypto.randomUUID(),
        user_id: USUARIO_LOCAL,
        ...meta,
        created_at: agora,
        updated_at: agora,
      };
      banco.goals.push(nova);
      return nova;
    });
  },

  async atualizarMeta(id: UUID, meta: MetaParaSalvar): Promise<Goal> {
    return alterarBanco((banco) => {
      const atual = banco.goals.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Meta não encontrada.");

      Object.assign(atual, meta, { updated_at: new Date().toISOString() });
      return atual;
    });
  },

  async definirStatusDaMeta(id: UUID, status: StatusDeMeta): Promise<Goal> {
    return alterarBanco((banco) => {
      const atual = banco.goals.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Meta não encontrada.");

      atual.status = status;
      atual.updated_at = new Date().toISOString();
      return atual;
    });
  },

  async removerMeta(id: UUID): Promise<void> {
    await alterarBanco((banco) => {
      const presos = banco.habits.filter((habito) => habito.goal_id === id);
      for (const habito of presos) habito.goal_id = null;

      const indice = banco.goals.findIndex((item) => item.id === id);
      if (indice >= 0) banco.goals.splice(indice, 1);

      banco.metric_logs = banco.metric_logs.filter(
        (registro) => registro.goal_id !== id,
      );
    });
  },

  async criarHabito(habito: HabitoParaSalvar): Promise<Habit> {
    return alterarBanco((banco) => {
      const novo: Habit = {
        id: crypto.randomUUID(),
        user_id: USUARIO_LOCAL,
        ...habito,
        active: true,
        sort_order: proximaOrdem(banco.habits),
        created_at: new Date().toISOString(),
      };
      banco.habits.push(novo);
      return novo;
    });
  },

  async atualizarHabito(id: UUID, habito: HabitoParaSalvar): Promise<Habit> {
    return alterarBanco((banco) => {
      const atual = banco.habits.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Hábito não encontrado.");

      Object.assign(atual, habito);
      return atual;
    });
  },

  async definirAtividadeDoHabito(id: UUID, ativo: boolean): Promise<Habit> {
    return alterarBanco((banco) => {
      const atual = banco.habits.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Hábito não encontrado.");

      atual.active = ativo;
      return atual;
    });
  },

  async removerHabito(id: UUID): Promise<void> {
    await alterarBanco((banco) => {
      const indice = banco.habits.findIndex((item) => item.id === id);
      if (indice >= 0) banco.habits.splice(indice, 1);

      // excluir o hábito leva junto todo o histórico dele
      banco.habit_logs = banco.habit_logs.filter(
        (registro) => registro.habit_id !== id,
      );
    });
  },

  async criarCategoria(
    categoria: CategoriaParaSalvar,
  ): Promise<FinanceCategory> {
    return alterarBanco((banco) => {
      const doTipo = banco.finance_categories.filter(
        (item) => item.kind === categoria.kind,
      );
      const nova: FinanceCategory = {
        id: crypto.randomUUID(),
        user_id: USUARIO_LOCAL,
        name: categoria.name,
        kind: categoria.kind,
        color: categoria.color,
        sort_order: proximaOrdem(doTipo),
      };
      banco.finance_categories.push(nova);
      return nova;
    });
  },

  async atualizarCategoria(
    id: UUID,
    categoria: CategoriaParaSalvar,
  ): Promise<FinanceCategory> {
    return alterarBanco((banco) => {
      const atual = banco.finance_categories.find((item) => item.id === id);
      if (!atual) throw new ErroDeRegra("Categoria não encontrada.");

      const trocouDeTipo = atual.kind !== categoria.kind;
      const temLancamento = banco.finance_entries.some(
        (lancamento) => lancamento.category_id === id,
      );

      if (trocouDeTipo && temLancamento) {
        throw new ErroDeRegra(
          "Esta categoria já tem lançamentos, então não dá para trocar entre entrada e saída.",
        );
      }

      atual.name = categoria.name;
      atual.kind = categoria.kind;
      atual.color = categoria.color;
      return atual;
    });
  },

  async removerCategoria(id: UUID): Promise<void> {
    await alterarBanco((banco) => {
      const usos = banco.finance_entries.filter(
        (lancamento) => lancamento.category_id === id,
      ).length;

      if (usos > 0) {
        throw new ErroDeRegra(
          `Esta categoria está em ${usos} lançamento(s). Troque a categoria deles antes de excluir.`,
        );
      }

      const indice = banco.finance_categories.findIndex(
        (item) => item.id === id,
      );
      if (indice >= 0) banco.finance_categories.splice(indice, 1);
    });
  },
};
