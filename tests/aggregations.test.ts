import { describe, expect, it } from "vitest";

import type { DailyEntry } from "@/lib/data/types";
import {
  estadoPorSemana,
  mediaMovel,
  progressoCorrente,
  resumoSemanal,
  serieDiaria,
  serieSemanal,
} from "@/lib/domain/aggregations";
import { criarHabito, quantidade, USUARIO } from "./fixtures";

function dia(
  entry_date: string,
  parcial: Partial<DailyEntry> = {},
): DailyEntry {
  return {
    id: `dia-${entry_date}`,
    user_id: USUARIO,
    entry_date,
    mood: 3,
    energy: 3,
    day_score: 6,
    notes: null,
    created_at: `${entry_date}T21:00:00.000-03:00`,
    updated_at: `${entry_date}T21:00:00.000-03:00`,
    ...parcial,
  };
}

describe("série diária", () => {
  const habito = criarHabito({ target: 60 });

  it("preenche com zero os dias sem registro", () => {
    const serie = serieDiaria(habito, [quantidade("2026-08-25", 30)], {
      de: "2026-08-24",
      ate: "2026-08-26",
    });

    expect(serie.map((ponto) => ponto.valor)).toEqual([0, 30, 0]);
    expect(serie[1]!.fracao).toBe(0.5);
  });

  it("marca como não cobrado os dias fora dos weekdays", () => {
    const comDias = criarHabito({ target: 60, weekdays: [1, 3, 5] });
    const serie = serieDiaria(comDias, [], {
      de: "2026-08-24",
      ate: "2026-08-26",
    });

    expect(serie.map((ponto) => ponto.cobrado)).toEqual([true, false, true]);
  });

  it("usa o alvo diário proporcional em hábito de janela semanal", () => {
    const semanal = criarHabito({
      period: "week",
      target: 21,
      unit: "clientes",
    });
    const serie = serieDiaria(semanal, [quantidade("2026-08-24", 3)], {
      de: "2026-08-24",
      ate: "2026-08-24",
    });

    // 21 por semana equivale a 3 por dia
    expect(serie[0]!.fracao).toBe(1);
  });
});

describe("média móvel", () => {
  const habito = criarHabito({ target: 10 });

  it("deixa null enquanto a janela não fecha", () => {
    const pontos = serieDiaria(
      habito,
      [
        quantidade("2026-08-24", 10),
        quantidade("2026-08-25", 20),
        quantidade("2026-08-26", 30),
      ],
      { de: "2026-08-24", ate: "2026-08-26" },
    );

    const media = mediaMovel(pontos, 3);
    expect(media.map((ponto) => ponto.valor)).toEqual([null, null, 20]);
  });

  it("desliza a janela descartando o dia que saiu", () => {
    const pontos = serieDiaria(
      habito,
      [
        quantidade("2026-08-24", 30),
        quantidade("2026-08-25", 30),
        quantidade("2026-08-26", 30),
        quantidade("2026-08-27", 0),
      ],
      { de: "2026-08-24", ate: "2026-08-27" },
    );

    const media = mediaMovel(pontos, 2);
    expect(media.map((ponto) => ponto.valor)).toEqual([null, 30, 30, 15]);
  });
});

describe("série semanal", () => {
  const prospeccao = criarHabito({
    period: "week",
    target: 20,
    unit: "clientes",
  });

  it("soma por semana e marca quem bateu o alvo", () => {
    const semanas = serieSemanal(
      prospeccao,
      [
        quantidade("2026-08-17", 12),
        quantidade("2026-08-20", 9),
        quantidade("2026-08-25", 5),
      ],
      { de: "2026-08-17", ate: "2026-08-30" },
    );

    expect(semanas).toHaveLength(2);
    expect(semanas[0]!.total).toBe(21);
    expect(semanas[0]!.cumpriu).toBe(true);
    expect(semanas[1]!.total).toBe(5);
    expect(semanas[1]!.cumpriu).toBe(false);
  });

  it("devolve semana zerada quando não houve registro nenhum", () => {
    const semanas = serieSemanal(prospeccao, [], {
      de: "2026-08-24",
      ate: "2026-08-30",
    });

    expect(semanas).toHaveLength(1);
    expect(semanas[0]).toMatchObject({
      inicio: "2026-08-24",
      fim: "2026-08-30",
      total: 0,
      cumpriu: false,
    });
  });

  it("converte o alvo diário em alvo semanal", () => {
    const leitura = criarHabito({ target: 30 });
    const semanas = serieSemanal(leitura, [], {
      de: "2026-08-24",
      ate: "2026-08-30",
    });

    expect(semanas[0]!.alvo).toBe(210);
  });
});

describe("resumo da semana", () => {
  const treino = criarHabito({ id: "treino", target: 60 });

  const registros = [
    // semana anterior, de 17 a 23
    quantidade("2026-08-18", 60, "treino"),
    quantidade("2026-08-20", 60, "treino"),
    // semana corrente, de 24 a 30
    quantidade("2026-08-24", 60, "treino"),
    quantidade("2026-08-25", 60, "treino"),
    quantidade("2026-08-26", 60, "treino"),
  ];

  const dias = [
    dia("2026-08-18", { day_score: 5 }),
    dia("2026-08-20", { day_score: 7 }),
    dia("2026-08-24", { day_score: 8 }),
    dia("2026-08-25", { day_score: 8 }),
    dia("2026-08-26", { day_score: 9 }),
  ];

  it("conta os dias preenchidos até hoje, não a semana inteira", () => {
    const resumo = resumoSemanal([treino], registros, dias, "2026-08-26");

    expect(resumo.inicio).toBe("2026-08-24");
    expect(resumo.fim).toBe("2026-08-30");
    expect(resumo.diasPreenchidos).toBe(3);
    expect(resumo.diasDecorridos).toBe(3);
  });

  it("compara a nota média com a da semana anterior", () => {
    const resumo = resumoSemanal([treino], registros, dias, "2026-08-26");

    expect(resumo.notaMedia).toBeCloseTo(8.33, 2);
    expect(resumo.notaMediaAnterior).toBe(6);
  });

  it("mede a variação de cumprimento em relação à semana anterior", () => {
    const resumo = resumoSemanal([treino], registros, dias, "2026-08-26");
    const doTreino = resumo.habitos[0]!;

    // alvo semanal de 420 min: 180 agora contra 120 antes
    expect(doTreino.alvo).toBe(420);
    expect(doTreino.realizado).toBe(180);
    expect(doTreino.variacao).toBeCloseTo(60 / 420, 5);
    expect(resumo.destaque?.habitId).toBe("treino");
  });

  it("aguenta semana sem nenhum dia preenchido", () => {
    const resumo = resumoSemanal([treino], [], [], "2026-08-26");

    expect(resumo.diasPreenchidos).toBe(0);
    expect(resumo.notaMedia).toBeNull();
    expect(resumo.habitos[0]!.fracao).toBe(0);
  });
});

describe("estado por semana", () => {
  it("faz a média ignorando o que ficou sem resposta", () => {
    const semanas = estadoPorSemana(
      [
        dia("2026-08-24", { mood: 4, energy: null, day_score: 8 }),
        dia("2026-08-25", { mood: 2, energy: 3, day_score: 6 }),
      ],
      { de: "2026-08-24", ate: "2026-08-30" },
    );

    expect(semanas).toHaveLength(1);
    expect(semanas[0]!.humor).toBe(3);
    expect(semanas[0]!.energia).toBe(3);
    expect(semanas[0]!.nota).toBe(7);
  });

  it("devolve null na semana sem nenhum check-in", () => {
    const semanas = estadoPorSemana([], {
      de: "2026-08-24",
      ate: "2026-08-30",
    });

    expect(semanas[0]).toMatchObject({
      humor: null,
      energia: null,
      nota: null,
    });
  });
});

describe("progresso corrente", () => {
  it("usa a janela da semana em hábito semanal", () => {
    const corrida = criarHabito({
      tracking: "boolean",
      unit: null,
      period: "week",
      target: 2,
    });

    const progresso = progressoCorrente(
      corrida,
      [
        {
          habit_id: "habito-1",
          entry_date: "2026-08-25",
          done: true,
          amount: null,
        },
        {
          habit_id: "habito-1",
          entry_date: "2026-08-27",
          done: true,
          amount: null,
        },
        // semana passada não entra
        {
          habit_id: "habito-1",
          entry_date: "2026-08-20",
          done: true,
          amount: null,
        },
      ],
      "2026-08-28",
    );

    expect(progresso).toEqual({
      realizado: 2,
      alvo: 2,
      fracao: 1,
      de: "2026-08-24",
      ate: "2026-08-30",
    });
  });
});
