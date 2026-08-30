import { describe, expect, it } from "vitest";

import { streakDoHabito } from "@/lib/domain/streak";
import { criarHabito, feito, quantidade } from "./fixtures";

describe("streak diário", () => {
  it("conta dias consecutivos em que o alvo foi atingido", () => {
    const habito = criarHabito({ target: 30 });
    const registros = [
      quantidade("2026-08-26", 30),
      quantidade("2026-08-27", 45),
      quantidade("2026-08-28", 30),
    ];

    const streak = streakDoHabito(habito, registros, {
      desde: "2026-08-20",
      hoje: "2026-08-28",
    });

    expect(streak).toEqual({ atual: 3, recorde: 3, unidade: "dias" });
  });

  it("não quebra porque o dia corrente ainda não foi preenchido", () => {
    const habito = criarHabito({ target: 30 });
    const registros = [
      quantidade("2026-08-26", 30),
      quantidade("2026-08-27", 30),
      // hoje ainda está em aberto
    ];

    const streak = streakDoHabito(habito, registros, {
      desde: "2026-08-20",
      hoje: "2026-08-28",
    });

    expect(streak.atual).toBe(2);
  });

  it("zera quando o dia anterior falhou e hoje ainda está vazio", () => {
    const habito = criarHabito({ target: 30 });
    const registros = [
      quantidade("2026-08-26", 30),
      quantidade("2026-08-27", 10),
    ];

    const streak = streakDoHabito(habito, registros, {
      desde: "2026-08-20",
      hoje: "2026-08-28",
    });

    expect(streak.atual).toBe(0);
    expect(streak.recorde).toBe(1);
  });

  it("pula os dias em que o hábito não é cobrado", () => {
    // só segunda, quarta e sexta
    const habito = criarHabito({ target: 1, weekdays: [1, 3, 5] });
    const registros = [
      feito("2026-08-24", true), // segunda
      feito("2026-08-26", true), // quarta
      feito("2026-08-28", true), // sexta
    ];

    const streak = streakDoHabito(
      criarHabito({ ...habito, tracking: "boolean" }),
      registros,
      {
        desde: "2026-08-17",
        hoje: "2026-08-29", // sábado, dia não cobrado
      },
    );

    expect(streak.atual).toBe(3);
  });
});

describe("streak semanal", () => {
  const corrida = criarHabito({
    tracking: "boolean",
    unit: null,
    period: "week",
    target: 2,
  });

  it("não quebra por um dia sem correr", () => {
    const registros = [
      // semana de 10 a 16 de agosto: correu terça e quinta
      feito("2026-08-11", true),
      feito("2026-08-12", false),
      feito("2026-08-13", true),
      // semana de 17 a 23: correu segunda e sábado
      feito("2026-08-17", true),
      feito("2026-08-19", false),
      feito("2026-08-22", true),
      // semana de 24 a 30: correu terça e quinta
      feito("2026-08-25", true),
      feito("2026-08-27", true),
    ];

    const streak = streakDoHabito(corrida, registros, {
      desde: "2026-08-10",
      hoje: "2026-08-28",
    });

    expect(streak).toEqual({ atual: 3, recorde: 3, unidade: "semanas" });
  });

  it("mantém a sequência enquanto a semana corrente não fecha", () => {
    const registros = [
      feito("2026-08-11", true),
      feito("2026-08-13", true),
      feito("2026-08-18", true),
      feito("2026-08-20", true),
      // semana corrente: só uma corrida até agora, alvo é 2
      feito("2026-08-25", true),
    ];

    const streak = streakDoHabito(corrida, registros, {
      desde: "2026-08-10",
      hoje: "2026-08-26",
    });

    expect(streak.atual).toBe(2);
  });

  it("conta a semana corrente assim que o alvo é atingido", () => {
    const registros = [
      feito("2026-08-18", true),
      feito("2026-08-20", true),
      feito("2026-08-25", true),
      feito("2026-08-26", true),
    ];

    const streak = streakDoHabito(corrida, registros, {
      desde: "2026-08-17",
      hoje: "2026-08-26",
    });

    expect(streak.atual).toBe(2);
  });

  it("quebra quando uma semana inteira fica abaixo do alvo", () => {
    const registros = [
      feito("2026-08-11", true),
      feito("2026-08-13", true),
      // semana de 17 a 23 com uma corrida só
      feito("2026-08-18", true),
      // semana corrente já cumprida
      feito("2026-08-25", true),
      feito("2026-08-27", true),
    ];

    const streak = streakDoHabito(corrida, registros, {
      desde: "2026-08-10",
      hoje: "2026-08-28",
    });

    expect(streak.atual).toBe(1);
    expect(streak.recorde).toBe(1);
  });

  it("soma quantidade dentro da semana, como a prospecção", () => {
    const prospeccao = criarHabito({
      tracking: "quantity",
      unit: "clientes",
      period: "week",
      target: 20,
    });

    const registros = [
      quantidade("2026-08-17", 7),
      quantidade("2026-08-19", 8),
      quantidade("2026-08-21", 6),
      quantidade("2026-08-24", 5),
      quantidade("2026-08-26", 4),
    ];

    const streak = streakDoHabito(prospeccao, registros, {
      desde: "2026-08-17",
      hoje: "2026-08-28",
    });

    // a primeira semana fechou 21, a corrente está em 9 e ainda não conta contra
    expect(streak.atual).toBe(1);
  });
});
