import type {
  Area,
  DailyEntry,
  FinanceCategory,
  FinanceEntry,
  Goal,
  Habit,
  HabitLog,
  MetricLog,
  Profile,
  UUID,
} from "@/lib/data/types";
import { hojeISO, type ISODate } from "@/lib/date";
import {
  chaveDaSemana,
  diaDaSemana,
  diasNoIntervalo,
  somarDias,
} from "@/lib/domain/week";

export const VERSAO_DA_BASE = 1;
export const USUARIO_LOCAL: UUID = "00000000-0000-4000-8000-000000000001";
export const DIAS_SEMEADOS = 365;

export type BancoLocal = {
  versao: number;
  profile: Profile;
  areas: Area[];
  goals: Goal[];
  habits: Habit[];
  finance_categories: FinanceCategory[];
  daily_entries: DailyEntry[];
  habit_logs: HabitLog[];
  finance_entries: FinanceEntry[];
  metric_logs: MetricLog[];
};

/** PRNG determinístico: a mesma janela de datas gera sempre a mesma base. */
function gerador(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function uuid(rnd: () => number): UUID {
  let hex = "";
  for (let i = 0; i < 32; i += 1) hex += Math.floor(rnd() * 16).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `a${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

function inteiro(rnd: () => number, min: number, max: number): number {
  return min + Math.floor(rnd() * (max - min + 1));
}

function dinheiro(rnd: () => number, min: number, max: number): number {
  return Math.round((min + rnd() * (max - min)) * 100) / 100;
}

function escolher<T>(rnd: () => number, itens: readonly T[]): T {
  return itens[Math.floor(rnd() * itens.length)]!;
}

function carimbo(data: ISODate, hora = "21:40"): string {
  return `${data}T${hora}:00.000-03:00`;
}

const NOTAS = [
  "Dia cheio, mas fechei tudo que tinha planejado.",
  "Acordei sem energia e ainda assim treinei.",
  "Muita reunião, sobrou pouco tempo para leitura.",
  "Consegui adiantar duas propostas.",
  "Dia leve, bom para organizar a semana.",
  "Cansaço batendo forte no fim da tarde.",
  "Foco melhor do que ontem.",
  "Fiquei devendo a corrida, deixo para amanhã.",
  "Fechei um cliente novo, dia bom.",
  "Perdi tempo com retrabalho, preciso ajustar o processo.",
  "Dormi mal e senti o dia inteiro.",
  "Boa conversa de manhã, começou o dia diferente.",
  "Semana pesada de entrega, mas no ritmo.",
  "Dia de casa e família, sem culpa.",
];

const DESCRICOES: Record<string, readonly string[]> = {
  vendas: [
    "Site institucional",
    "Landing page",
    "Pacote de identidade",
    "Site com blog",
  ],
  servicos: [
    "Manutenção mensal",
    "Gestão de tráfego",
    "Consultoria",
    "Ajustes no site",
  ],
  marketing: [
    "Anúncios Meta",
    "Anúncios Google",
    "Impulsionamento",
    "Material gráfico",
  ],
  ferramentas: [
    "Hospedagem",
    "Domínios",
    "Assinatura de design",
    "Assinatura de IA",
  ],
  pessoal: ["Mercado", "Combustível", "Almoço", "Farmácia", "Academia"],
  outros: ["Diversos", "Reembolso", "Taxa bancária"],
};

type ChaveDeHabito = "treino" | "corrida" | "leitura" | "oracao" | "prospeccao";

type SementeDeHabito = {
  chave: ChaveDeHabito;
  titulo: string;
  area: "pessoal" | "profissional";
  tracking: Habit["tracking"];
  unit: string | null;
  period: Habit["period"];
  target: number;
};

const HABITOS: readonly SementeDeHabito[] = [
  {
    chave: "treino",
    titulo: "Treino",
    area: "pessoal",
    tracking: "quantity",
    unit: "min",
    period: "day",
    target: 60,
  },
  {
    chave: "corrida",
    titulo: "Corrida",
    area: "pessoal",
    tracking: "boolean",
    unit: null,
    period: "week",
    target: 2,
  },
  {
    chave: "leitura",
    titulo: "Leitura",
    area: "pessoal",
    tracking: "quantity",
    unit: "min",
    period: "day",
    target: 30,
  },
  {
    chave: "oracao",
    titulo: "Conversa com Deus",
    area: "pessoal",
    tracking: "quantity",
    unit: "min",
    period: "day",
    target: 5,
  },
  {
    chave: "prospeccao",
    titulo: "Prospecção de clientes",
    area: "profissional",
    tracking: "quantity",
    unit: "clientes",
    period: "week",
    target: 20,
  },
];

const CATEGORIAS: readonly {
  nome: string;
  tipo: FinanceCategory["kind"];
  cor: string;
}[] = [
  { nome: "Vendas", tipo: "income", cor: "#35c08a" },
  { nome: "Serviços", tipo: "income", cor: "#8b6bf2" },
  { nome: "Outros", tipo: "income", cor: "#8b86a8" },
  { nome: "Fixos", tipo: "expense", cor: "#e5484d" },
  { nome: "Marketing", tipo: "expense", cor: "#ff9d2e" },
  { nome: "Ferramentas", tipo: "expense", cor: "#8b6bf2" },
  { nome: "Impostos", tipo: "expense", cor: "#d4468f" },
  { nome: "Pessoal", tipo: "expense", cor: "#35c08a" },
  { nome: "Outros", tipo: "expense", cor: "#8b86a8" },
];

/**
 * A base nasce com a configuração e **sem histórico**: o painel começa zerado
 * e o primeiro número é o do primeiro check-in de verdade.
 *
 * `comHistorico` semeia um ano de dados falsos, o que só serve para ver as
 * telas cheias em desenvolvimento (`npm run seed:demo`).
 */
export function gerarBancoLocal(
  hoje: ISODate = hojeISO(),
  { comHistorico = false }: { comHistorico?: boolean } = {},
): BancoLocal {
  const rnd = gerador(20260830);
  const inicio = somarDias(hoje, -(DIAS_SEMEADOS - 1));
  const dias = diasNoIntervalo(inicio, hoje);

  const profile: Profile = {
    id: USUARIO_LOCAL,
    display_name: "Anderson",
    timezone: "America/Sao_Paulo",
    created_at: carimbo(inicio, "08:00"),
  };

  const areas: Area[] = [
    {
      id: uuid(rnd),
      user_id: USUARIO_LOCAL,
      name: "Pessoal",
      kind: "personal",
      color: "#ff9d2e",
      sort_order: 1,
    },
    {
      id: uuid(rnd),
      user_id: USUARIO_LOCAL,
      name: "Profissional",
      kind: "professional",
      color: "#9b1e63",
      sort_order: 2,
    },
  ];
  const areaPessoal = areas[0]!;
  const areaProfissional = areas[1]!;

  const metaFinanceira: Goal = {
    id: uuid(rnd),
    user_id: USUARIO_LOCAL,
    area_id: areaProfissional.id,
    title: "Controle de faturamento e gastos",
    description:
      "Acompanhado pelo módulo de finanças. Sem alvo mensal definido.",
    type: "numeric",
    target_value: null,
    unit: "R$",
    direction: "increase",
    start_date: inicio,
    due_date: null,
    status: "active",
    created_at: carimbo(inicio, "08:00"),
    updated_at: carimbo(inicio, "08:00"),
  };

  const habits: Habit[] = HABITOS.map((semente, indice) => ({
    id: uuid(rnd),
    user_id: USUARIO_LOCAL,
    area_id: semente.area === "pessoal" ? areaPessoal.id : areaProfissional.id,
    goal_id: null,
    title: semente.titulo,
    tracking: semente.tracking,
    unit: semente.unit,
    period: semente.period,
    target: semente.target,
    weekdays: null,
    active: true,
    sort_order: indice + 1,
    created_at: carimbo(inicio, "08:00"),
  }));

  const idPorChave = new Map<ChaveDeHabito, UUID>(
    HABITOS.map((semente, indice) => [semente.chave, habits[indice]!.id]),
  );

  const finance_categories: FinanceCategory[] = CATEGORIAS.map(
    (item, indice) => ({
      id: uuid(rnd),
      user_id: USUARIO_LOCAL,
      name: item.nome,
      kind: item.tipo,
      color: item.cor,
      sort_order: indice + 1,
    }),
  );

  const daily_entries: DailyEntry[] = [];
  const habit_logs: HabitLog[] = [];

  let semanaAtual = "";
  let intensidade = 1;
  let diasDeCorrida: number[] = [];

  for (const dia of comHistorico ? dias : []) {
    const semana = chaveDaSemana(dia);
    if (semana !== semanaAtual) {
      semanaAtual = semana;
      // algumas semanas rendem menos: viagem, correria, cansaço
      intensidade = rnd() < 0.16 ? 0.55 + rnd() * 0.2 : 0.82 + rnd() * 0.35;
      const quantasCorridas = rnd() < 0.68 ? 2 : rnd() < 0.55 ? 3 : 1;
      diasDeCorrida = [2, 4, 6, 3].slice(0, quantasCorridas);
    }

    const dow = diaDaSemana(dia);
    const chanceDePreencher = dow === 0 ? 0.68 : 0.93;
    if (rnd() > chanceDePreencher * Math.min(1, intensidade + 0.25)) continue;

    const entryId = uuid(rnd);

    const treinou = dow !== 0 && rnd() < 0.78 * intensidade;
    const minutosTreino = treinou
      ? escolher(rnd, [30, 40, 45, 50, 60, 60, 60, 70, 75, 90])
      : 0;

    const leu = rnd() < 0.72 * intensidade;
    const minutosLeitura = leu
      ? escolher(rnd, [10, 15, 20, 25, 30, 30, 35, 45, 50])
      : 0;

    const orou = rnd() < 0.86 * intensidade;
    const minutosOracao = orou
      ? escolher(rnd, [5, 5, 8, 10, 12, 15, 20, 25])
      : 0;

    const correu = diasDeCorrida.includes(dow) && rnd() < 0.82 * intensidade;

    const diaUtil = dow >= 1 && dow <= 5;
    const prospectou = diaUtil && rnd() < 0.84 * intensidade;
    const clientes = prospectou ? inteiro(rnd, 2, 7) : 0;

    habit_logs.push(
      {
        id: uuid(rnd),
        entry_id: entryId,
        habit_id: idPorChave.get("treino")!,
        done: null,
        amount: minutosTreino,
      },
      {
        id: uuid(rnd),
        entry_id: entryId,
        habit_id: idPorChave.get("corrida")!,
        done: correu,
        amount: null,
      },
      {
        id: uuid(rnd),
        entry_id: entryId,
        habit_id: idPorChave.get("leitura")!,
        done: null,
        amount: minutosLeitura,
      },
      {
        id: uuid(rnd),
        entry_id: entryId,
        habit_id: idPorChave.get("oracao")!,
        done: null,
        amount: minutosOracao,
      },
      {
        id: uuid(rnd),
        entry_id: entryId,
        habit_id: idPorChave.get("prospeccao")!,
        done: null,
        amount: clientes,
      },
    );

    const cumprimento =
      (Math.min(1, minutosTreino / 60) +
        Math.min(1, minutosLeitura / 30) +
        Math.min(1, minutosOracao / 5) +
        (correu ? 1 : 0.45) +
        Math.min(1, clientes / 4)) /
      5;

    const limitar = (valor: number, min: number, max: number) =>
      Math.max(min, Math.min(max, Math.round(valor)));

    daily_entries.push({
      id: entryId,
      user_id: USUARIO_LOCAL,
      entry_date: dia,
      mood: limitar(2.4 + cumprimento * 2.4 + (rnd() - 0.5), 1, 5),
      energy: limitar(2.2 + cumprimento * 2.6 + (rnd() - 0.5), 1, 5),
      day_score: limitar(3.5 + cumprimento * 6 + (rnd() - 0.5) * 1.6, 1, 10),
      notes: rnd() < 0.34 ? escolher(rnd, NOTAS) : null,
      created_at: carimbo(dia),
      updated_at: carimbo(dia),
    });
  }

  const finance_entries = comHistorico
    ? gerarFinancas(rnd, dias, finance_categories)
    : [];

  return {
    versao: VERSAO_DA_BASE,
    profile,
    areas,
    goals: [metaFinanceira],
    habits,
    finance_categories,
    daily_entries,
    habit_logs,
    finance_entries,
    metric_logs: [],
  };
}

function gerarFinancas(
  rnd: () => number,
  dias: readonly ISODate[],
  categorias: readonly FinanceCategory[],
): FinanceEntry[] {
  const idDaCategoria = (nome: string, tipo: FinanceCategory["kind"]): UUID =>
    categorias.find((c) => c.name === nome && c.kind === tipo)!.id;

  const lancamentos: FinanceEntry[] = [];
  const diasValidos = new Set(dias);

  const lancar = (
    data: ISODate,
    tipo: FinanceEntry["kind"],
    nomeDaCategoria: string,
    valor: number,
    descricao: string,
  ) => {
    if (!diasValidos.has(data)) return;
    lancamentos.push({
      id: uuid(rnd),
      user_id: USUARIO_LOCAL,
      entry_date: data,
      kind: tipo,
      amount: valor,
      category_id: idDaCategoria(nomeDaCategoria, tipo),
      description: descricao,
      created_at: carimbo(data, "10:00"),
      updated_at: carimbo(data, "10:00"),
    });
  };

  const meses: string[] = [];
  for (const dia of dias) {
    const mes = dia.slice(0, 7);
    if (!meses.includes(mes)) meses.push(mes);
  }

  let receitaDoMesAnterior = 0;

  for (const mes of meses) {
    const ultimoDia = new Date(
      Number(mes.slice(0, 4)),
      Number(mes.slice(5, 7)),
      0,
    ).getDate();
    const dia = (numero: number): ISODate =>
      `${mes}-${String(Math.min(numero, ultimoDia)).padStart(2, "0")}`;

    let receitaDoMes = 0;

    for (let i = 0; i < inteiro(rnd, 1, 3); i += 1) {
      const valor = dinheiro(rnd, 900, 5200);
      receitaDoMes += valor;
      lancar(
        dia(inteiro(rnd, 2, 27)),
        "income",
        "Vendas",
        valor,
        escolher(rnd, DESCRICOES.vendas!),
      );
    }
    for (let i = 0; i < inteiro(rnd, 1, 2); i += 1) {
      const valor = dinheiro(rnd, 650, 2900);
      receitaDoMes += valor;
      lancar(
        dia(inteiro(rnd, 3, 26)),
        "income",
        "Serviços",
        valor,
        escolher(rnd, DESCRICOES.servicos!),
      );
    }
    if (rnd() < 0.3) {
      const valor = dinheiro(rnd, 120, 800);
      receitaDoMes += valor;
      lancar(
        dia(inteiro(rnd, 5, 25)),
        "income",
        "Outros",
        valor,
        escolher(rnd, DESCRICOES.outros!),
      );
    }

    lancar(
      dia(5),
      "expense",
      "Fixos",
      dinheiro(rnd, 1380, 1520),
      "Aluguel do escritório",
    );
    lancar(
      dia(8),
      "expense",
      "Fixos",
      dinheiro(rnd, 240, 420),
      "Internet e energia",
    );
    lancar(
      dia(10),
      "expense",
      "Ferramentas",
      dinheiro(rnd, 89, 320),
      escolher(rnd, DESCRICOES.ferramentas!),
    );
    if (rnd() < 0.45) {
      lancar(
        dia(12),
        "expense",
        "Ferramentas",
        dinheiro(rnd, 49, 190),
        escolher(rnd, DESCRICOES.ferramentas!),
      );
    }

    for (let i = 0; i < inteiro(rnd, 2, 4); i += 1) {
      lancar(
        dia(inteiro(rnd, 2, 28)),
        "expense",
        "Marketing",
        dinheiro(rnd, 150, 1200),
        escolher(rnd, DESCRICOES.marketing!),
      );
    }

    if (receitaDoMesAnterior > 0) {
      lancar(
        dia(20),
        "expense",
        "Impostos",
        Math.round(receitaDoMesAnterior * 6) / 100,
        "DAS do mês",
      );
    }

    for (let i = 0; i < inteiro(rnd, 4, 9); i += 1) {
      lancar(
        dia(inteiro(rnd, 1, 28)),
        "expense",
        "Pessoal",
        dinheiro(rnd, 35, 420),
        escolher(rnd, DESCRICOES.pessoal!),
      );
    }
    if (rnd() < 0.5) {
      lancar(
        dia(inteiro(rnd, 1, 28)),
        "expense",
        "Outros",
        dinheiro(rnd, 60, 500),
        escolher(rnd, DESCRICOES.outros!),
      );
    }

    receitaDoMesAnterior = receitaDoMes;
  }

  return lancamentos.sort((a, b) => a.entry_date.localeCompare(b.entry_date));
}
