import { ErroDeRegra } from "@/lib/data/erros";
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
  DailyEntry,
  DiaComRegistros,
  FinanceCategory,
  FinanceEntry,
  Goal,
  Habit,
  HabitLog,
  Profile,
  RegistroDeHabito,
  StatusDeMeta,
  UUID,
} from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import { clienteDeServidor } from "@/lib/supabase/server";

type Resposta<T> = { data: T | null; error: { message: string } | null };

function exigir<T>(resposta: Resposta<T>, contexto: string): T {
  if (resposta.error)
    throw new ErroDeRegra(`${contexto}: ${resposta.error.message}`);
  if (resposta.data === null)
    throw new ErroDeRegra(`${contexto}: sem resposta.`);
  return resposta.data;
}

function conferir(
  resposta: { error: { message: string } | null },
  contexto: string,
): void {
  if (resposta.error)
    throw new ErroDeRegra(`${contexto}: ${resposta.error.message}`);
}

async function usuarioAtual(): Promise<UUID> {
  const supabase = await clienteDeServidor();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new ErroDeRegra("Sessão expirada. Entre de novo para continuar.");
  }

  return data.user.id;
}

/**
 * Adapter do Supabase. Fala o mesmo contrato da implementação local, então a
 * troca acontece só em lib/data/index.ts.
 *
 * Nenhuma consulta filtra por user_id à mão: quem separa os dados é a RLS.
 */
export const repositorioSupabase: Repositorio = {
  async perfil(): Promise<Profile> {
    const supabase = await clienteDeServidor();
    const id = await usuarioAtual();

    return exigir(
      await supabase.from("profiles").select("*").eq("id", id).single(),
      "Não consegui ler o perfil",
    );
  },

  async areas(): Promise<Area[]> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase.from("areas").select("*").order("sort_order"),
      "Não consegui ler as áreas",
    );
  },

  async metas(opcoes): Promise<Goal[]> {
    const supabase = await clienteDeServidor();
    let consulta = supabase.from("goals").select("*").order("title");

    if (!opcoes?.incluirArquivadas) {
      consulta = consulta.neq("status", "archived");
    }

    return exigir(await consulta, "Não consegui ler as metas");
  },

  async habitos(opcoes): Promise<Habit[]> {
    const supabase = await clienteDeServidor();
    let consulta = supabase.from("habits").select("*").order("sort_order");

    if (!opcoes?.incluirInativos) {
      consulta = consulta.eq("active", true);
    }

    return exigir(await consulta, "Não consegui ler os hábitos");
  },

  async categoriasFinanceiras(): Promise<FinanceCategory[]> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("finance_categories")
        .select("*")
        .order("kind")
        .order("sort_order"),
      "Não consegui ler as categorias",
    );
  },

  async diaComRegistros(data: ISODate): Promise<DiaComRegistros | null> {
    const supabase = await clienteDeServidor();

    const { data: dia, error } = await supabase
      .from("daily_entries")
      .select("*, habit_logs(*)")
      .eq("entry_date", data)
      .maybeSingle();

    if (error) {
      throw new ErroDeRegra(`Não consegui ler o dia: ${error.message}`);
    }
    if (!dia) return null;

    const { habit_logs: logs, ...entrada } = dia as DailyEntry & {
      habit_logs: HabitLog[];
    };

    return { ...entrada, logs: logs ?? [] };
  },

  async dias(intervalo: Intervalo): Promise<DailyEntry[]> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("daily_entries")
        .select("*")
        .gte("entry_date", intervalo.de)
        .lte("entry_date", intervalo.ate)
        .order("entry_date"),
      "Não consegui ler os dias",
    );
  },

  async registrosDeHabito(intervalo: Intervalo): Promise<RegistroDeHabito[]> {
    const supabase = await clienteDeServidor();

    // o inner join traz a data do dia junto, que é o que o domínio precisa
    const linhas = exigir(
      await supabase
        .from("habit_logs")
        .select("*, daily_entries!inner(entry_date)")
        .gte("daily_entries.entry_date", intervalo.de)
        .lte("daily_entries.entry_date", intervalo.ate),
      "Não consegui ler os registros",
    ) as (HabitLog & { daily_entries: { entry_date: ISODate } })[];

    return linhas
      .map(({ daily_entries, ...log }) => ({
        ...log,
        entry_date: daily_entries.entry_date,
      }))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  },

  async lancamentos(intervalo: Intervalo): Promise<FinanceEntry[]> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("finance_entries")
        .select("*")
        .gte("entry_date", intervalo.de)
        .lte("entry_date", intervalo.ate)
        .order("entry_date"),
      "Não consegui ler os lançamentos",
    );
  },

  async salvarCheckin(checkin: CheckinParaSalvar): Promise<DiaComRegistros> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    // upsert pela chave única (user_id, entry_date): reabrir o dia edita
    const dia = exigir(
      await supabase
        .from("daily_entries")
        .upsert(
          {
            user_id,
            entry_date: checkin.entry_date,
            mood: checkin.mood,
            energy: checkin.energy,
            day_score: checkin.day_score,
            notes: checkin.notes,
          },
          { onConflict: "user_id,entry_date" },
        )
        .select()
        .single(),
      "Não consegui salvar o dia",
    ) as DailyEntry;

    if (checkin.habitos.length > 0) {
      conferir(
        await supabase.from("habit_logs").upsert(
          checkin.habitos.map((registro) => ({
            entry_id: dia.id,
            habit_id: registro.habit_id,
            done: registro.done,
            amount: registro.amount,
          })),
          { onConflict: "entry_id,habit_id" },
        ),
        "Não consegui salvar os hábitos do dia",
      );
    }

    const logs = exigir(
      await supabase.from("habit_logs").select("*").eq("entry_id", dia.id),
      "Não consegui reler os hábitos do dia",
    );

    return { ...dia, logs };
  },

  async criarLancamento(
    lancamento: LancamentoParaSalvar,
  ): Promise<FinanceEntry> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    return exigir(
      await supabase
        .from("finance_entries")
        .insert({ ...lancamento, user_id })
        .select()
        .single(),
      "Não consegui salvar o lançamento",
    );
  },

  async atualizarLancamento(
    id: UUID,
    lancamento: LancamentoParaSalvar,
  ): Promise<FinanceEntry> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("finance_entries")
        .update(lancamento)
        .eq("id", id)
        .select()
        .single(),
      "Não consegui salvar o lançamento",
    );
  },

  async removerLancamento(id: UUID): Promise<void> {
    const supabase = await clienteDeServidor();
    conferir(
      await supabase.from("finance_entries").delete().eq("id", id),
      "Não consegui excluir o lançamento",
    );
  },

  async criarArea(area: AreaParaSalvar): Promise<Area> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    const { count } = await supabase
      .from("areas")
      .select("id", { count: "exact", head: true });

    return exigir(
      await supabase
        .from("areas")
        .insert({ ...area, user_id, sort_order: (count ?? 0) + 1 })
        .select()
        .single(),
      "Não consegui salvar a área",
    );
  },

  async atualizarArea(id: UUID, area: AreaParaSalvar): Promise<Area> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase.from("areas").update(area).eq("id", id).select().single(),
      "Não consegui salvar a área",
    );
  },

  async removerArea(id: UUID): Promise<void> {
    const supabase = await clienteDeServidor();

    const [{ count: habitos }, { count: metas }] = await Promise.all([
      supabase
        .from("habits")
        .select("id", { count: "exact", head: true })
        .eq("area_id", id),
      supabase
        .from("goals")
        .select("id", { count: "exact", head: true })
        .eq("area_id", id),
    ]);

    if ((habitos ?? 0) > 0 || (metas ?? 0) > 0) {
      throw new ErroDeRegra(
        `Esta área ainda tem ${habitos ?? 0} hábito(s) e ${metas ?? 0} meta(s). Mova ou exclua esses itens antes.`,
      );
    }

    conferir(
      await supabase.from("areas").delete().eq("id", id),
      "Não consegui excluir a área",
    );
  },

  async criarMeta(meta: MetaParaSalvar): Promise<Goal> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    return exigir(
      await supabase
        .from("goals")
        .insert({ ...meta, user_id })
        .select()
        .single(),
      "Não consegui salvar a meta",
    );
  },

  async atualizarMeta(id: UUID, meta: MetaParaSalvar): Promise<Goal> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase.from("goals").update(meta).eq("id", id).select().single(),
      "Não consegui salvar a meta",
    );
  },

  async definirStatusDaMeta(id: UUID, status: StatusDeMeta): Promise<Goal> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("goals")
        .update({ status })
        .eq("id", id)
        .select()
        .single(),
      "Não consegui mudar a meta",
    );
  },

  async removerMeta(id: UUID): Promise<void> {
    const supabase = await clienteDeServidor();
    // o hábito ligado fica solto, não some junto
    conferir(
      await supabase.from("habits").update({ goal_id: null }).eq("goal_id", id),
      "Não consegui soltar os hábitos da meta",
    );
    conferir(
      await supabase.from("goals").delete().eq("id", id),
      "Não consegui excluir a meta",
    );
  },

  async criarHabito(habito: HabitoParaSalvar): Promise<Habit> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    const { count } = await supabase
      .from("habits")
      .select("id", { count: "exact", head: true });

    return exigir(
      await supabase
        .from("habits")
        .insert({
          ...habito,
          user_id,
          active: true,
          sort_order: (count ?? 0) + 1,
        })
        .select()
        .single(),
      "Não consegui salvar o hábito",
    );
  },

  async atualizarHabito(id: UUID, habito: HabitoParaSalvar): Promise<Habit> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("habits")
        .update(habito)
        .eq("id", id)
        .select()
        .single(),
      "Não consegui salvar o hábito",
    );
  },

  async definirAtividadeDoHabito(id: UUID, ativo: boolean): Promise<Habit> {
    const supabase = await clienteDeServidor();
    return exigir(
      await supabase
        .from("habits")
        .update({ active: ativo })
        .eq("id", id)
        .select()
        .single(),
      "Não consegui mudar o hábito",
    );
  },

  async removerHabito(id: UUID): Promise<void> {
    const supabase = await clienteDeServidor();
    // habit_logs cai junto pelo on delete cascade
    conferir(
      await supabase.from("habits").delete().eq("id", id),
      "Não consegui excluir o hábito",
    );
  },

  async criarCategoria(
    categoria: CategoriaParaSalvar,
  ): Promise<FinanceCategory> {
    const supabase = await clienteDeServidor();
    const user_id = await usuarioAtual();

    const { count } = await supabase
      .from("finance_categories")
      .select("id", { count: "exact", head: true })
      .eq("kind", categoria.kind);

    return exigir(
      await supabase
        .from("finance_categories")
        .insert({ ...categoria, user_id, sort_order: (count ?? 0) + 1 })
        .select()
        .single(),
      "Não consegui salvar a categoria",
    );
  },

  async atualizarCategoria(
    id: UUID,
    categoria: CategoriaParaSalvar,
  ): Promise<FinanceCategory> {
    const supabase = await clienteDeServidor();

    const { count } = await supabase
      .from("finance_entries")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    const atual = exigir(
      await supabase
        .from("finance_categories")
        .select("kind")
        .eq("id", id)
        .single(),
      "Não consegui ler a categoria",
    ) as { kind: FinanceCategory["kind"] };

    if (atual.kind !== categoria.kind && (count ?? 0) > 0) {
      throw new ErroDeRegra(
        "Esta categoria já tem lançamentos, então não dá para trocar entre entrada e saída.",
      );
    }

    return exigir(
      await supabase
        .from("finance_categories")
        .update(categoria)
        .eq("id", id)
        .select()
        .single(),
      "Não consegui salvar a categoria",
    );
  },

  async removerCategoria(id: UUID): Promise<void> {
    const supabase = await clienteDeServidor();

    const { count } = await supabase
      .from("finance_entries")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if ((count ?? 0) > 0) {
      throw new ErroDeRegra(
        `Esta categoria está em ${count} lançamento(s). Troque a categoria deles antes de excluir.`,
      );
    }

    conferir(
      await supabase.from("finance_categories").delete().eq("id", id),
      "Não consegui excluir a categoria",
    );
  },
};
