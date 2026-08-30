import { describe, expect, it } from "vitest";

import type { Goal } from "@/lib/data/types";
import { progressoDaMeta } from "@/lib/domain/goals";
import { USUARIO } from "./fixtures";

function criarMeta(parcial: Partial<Goal> = {}): Goal {
  return {
    id: "meta-1",
    user_id: USUARIO,
    area_id: "area-1",
    title: "Meta",
    description: null,
    type: "numeric",
    target_value: 100,
    unit: null,
    direction: "increase",
    start_date: "2026-08-01",
    due_date: "2026-08-31",
    status: "active",
    created_at: "2026-08-01T00:00:00.000Z",
    updated_at: "2026-08-01T00:00:00.000Z",
    ...parcial,
  };
}

describe("meta de aumento", () => {
  it("mede a fração em cima do alvo", () => {
    const progresso = progressoDaMeta(criarMeta(), 40, "2026-08-16");

    expect(progresso.fracao).toBeCloseTo(0.4, 10);
    expect(progresso.atingida).toBe(false);
  });

  it("aponta atraso quando o acumulado fica abaixo do esperado", () => {
    // dia 16 de 31: esperado 51,6 de 100
    const progresso = progressoDaMeta(criarMeta(), 40, "2026-08-16");

    expect(progresso.esperado).toBeCloseTo(51.61, 2);
    expect(progresso.noRitmo).toBe(false);
  });

  it("fica no ritmo quando passa do esperado", () => {
    const progresso = progressoDaMeta(criarMeta(), 60, "2026-08-16");
    expect(progresso.noRitmo).toBe(true);
  });

  it("dilui o que falta pelos dias restantes", () => {
    const progresso = progressoDaMeta(criarMeta(), 40, "2026-08-16");

    expect(progresso.diasRestantes).toBe(15);
    expect(progresso.ritmoNecessario).toBeCloseTo(4, 10);
  });

  it("considera atingida assim que chega no alvo", () => {
    const progresso = progressoDaMeta(criarMeta(), 100, "2026-08-10");

    expect(progresso.atingida).toBe(true);
    expect(progresso.noRitmo).toBe(true);
    expect(progresso.ritmoNecessario).toBe(0);
  });
});

describe("meta de redução", () => {
  // teto de 3000 no mês: o bom é não passar
  const teto = criarMeta({ direction: "decrease", target_value: 3000 });

  it("está atingida enquanto o acumulado não passa do teto", () => {
    expect(progressoDaMeta(teto, 2500, "2026-08-31").atingida).toBe(true);
    expect(progressoDaMeta(teto, 3200, "2026-08-31").atingida).toBe(false);
  });

  it("estar abaixo do esperado é estar no ritmo", () => {
    // dia 16 de 31: dá para ter gasto até 1548
    const dentro = progressoDaMeta(teto, 1200, "2026-08-16");
    const estourando = progressoDaMeta(teto, 2400, "2026-08-16");

    expect(dentro.noRitmo).toBe(true);
    expect(estourando.noRitmo).toBe(false);
  });

  it("o ritmo necessário vira quanto ainda cabe por dia", () => {
    const progresso = progressoDaMeta(teto, 1200, "2026-08-16");

    expect(progresso.diasRestantes).toBe(15);
    expect(progresso.ritmoNecessario).toBeCloseTo(120, 10);
  });

  it("não devolve folga negativa depois de estourar o teto", () => {
    const progresso = progressoDaMeta(teto, 4000, "2026-08-16");

    expect(progresso.ritmoNecessario).toBe(0);
    expect(progresso.fracao).toBeCloseTo(1.333, 3);
  });
});

describe("meta sem prazo", () => {
  it("não inventa ritmo nem esperado", () => {
    const progresso = progressoDaMeta(
      criarMeta({ due_date: null }),
      40,
      "2026-08-16",
    );

    expect(progresso.diasRestantes).toBeNull();
    expect(progresso.esperado).toBeNull();
    expect(progresso.noRitmo).toBeNull();
    expect(progresso.ritmoNecessario).toBeNull();
    expect(progresso.fracao).toBeCloseTo(0.4, 10);
  });

  it("aguenta meta sem alvo definido", () => {
    const progresso = progressoDaMeta(
      criarMeta({ target_value: null, due_date: null }),
      500,
      "2026-08-16",
    );

    expect(progresso.alvo).toBe(0);
    expect(progresso.fracao).toBe(1);
  });
});

describe("virada de mês no prazo", () => {
  it("conta os dias corretamente atravessando o mês", () => {
    const meta = criarMeta({
      start_date: "2026-08-20",
      due_date: "2026-09-10",
    });

    const progresso = progressoDaMeta(meta, 50, "2026-09-01");

    // 22 dias no total, 13 decorridos, 9 restantes
    expect(progresso.diasRestantes).toBe(9);
    expect(progresso.esperado).toBeCloseTo((100 * 13) / 22, 6);
  });
});
