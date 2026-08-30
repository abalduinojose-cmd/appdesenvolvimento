import { describe, expect, it } from "vitest";

import type { FinanceCategory, FinanceEntry } from "@/lib/data/types";
import {
  despesaPorCategoria,
  despesaPorCategoriaPorMes,
  fecharMes,
  fecharMeses,
  mesAnteriorDe,
  saldoAcumulado,
  variacao,
} from "@/lib/domain/finance";
import { paraReais } from "@/lib/domain/money";
import { USUARIO } from "./fixtures";

const CATEGORIAS: FinanceCategory[] = [
  {
    id: "vendas",
    user_id: USUARIO,
    name: "Vendas",
    kind: "income",
    color: "#1",
    sort_order: 1,
  },
  {
    id: "fixos",
    user_id: USUARIO,
    name: "Fixos",
    kind: "expense",
    color: "#2",
    sort_order: 1,
  },
  {
    id: "marketing",
    user_id: USUARIO,
    name: "Marketing",
    kind: "expense",
    color: "#3",
    sort_order: 2,
  },
  {
    id: "pessoal",
    user_id: USUARIO,
    name: "Pessoal",
    kind: "expense",
    color: "#4",
    sort_order: 3,
  },
];

function lancar(
  entry_date: string,
  kind: FinanceEntry["kind"],
  amount: number,
  category_id: string,
): FinanceEntry {
  return {
    id: `${entry_date}-${category_id}-${amount}`,
    user_id: USUARIO,
    entry_date,
    kind,
    amount,
    category_id,
    description: null,
    created_at: `${entry_date}T10:00:00.000-03:00`,
    updated_at: `${entry_date}T10:00:00.000-03:00`,
  };
}

const LANCAMENTOS: FinanceEntry[] = [
  lancar("2026-07-10", "income", 4000, "vendas"),
  lancar("2026-07-15", "expense", 1500.5, "fixos"),
  lancar("2026-08-01", "income", 5200.45, "vendas"),
  lancar("2026-08-05", "income", 1200.15, "vendas"),
  lancar("2026-08-05", "expense", 1450.35, "fixos"),
  lancar("2026-08-12", "expense", 320.8, "marketing"),
  lancar("2026-08-31", "expense", 189.9, "pessoal"),
  // fora do mês, não pode entrar no fechamento de agosto
  lancar("2026-09-01", "expense", 999.99, "fixos"),
];

describe("fechamento do mês", () => {
  it("fecha igual à soma manual dos lançamentos", () => {
    const agosto = fecharMes(LANCAMENTOS, "2026-08");

    expect(paraReais(agosto.receita)).toBe(6400.6);
    expect(paraReais(agosto.despesa)).toBe(1961.05);
    expect(paraReais(agosto.saldo)).toBe(4439.55);
  });

  it("não deixa vazar lançamento do mês seguinte", () => {
    const agosto = fecharMes(LANCAMENTOS, "2026-08");
    const setembro = fecharMes(LANCAMENTOS, "2026-09");

    expect(paraReais(setembro.despesa)).toBe(999.99);
    expect(agosto.despesa + setembro.despesa).toBe(
      1961.05 * 100 + 999.99 * 100,
    );
  });

  it("devolve zero em mês sem movimento", () => {
    expect(fecharMes(LANCAMENTOS, "2026-01")).toEqual({
      mes: "2026-01",
      receita: 0,
      despesa: 0,
      saldo: 0,
    });
  });

  it("lista os meses em ordem cronológica", () => {
    expect(fecharMeses(LANCAMENTOS).map((mes) => mes.mes)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
    ]);
  });
});

describe("saldo acumulado", () => {
  it("soma mês a mês sem perder centavo", () => {
    const acumulado = saldoAcumulado(fecharMeses(LANCAMENTOS));

    expect(acumulado.map((ponto) => paraReais(ponto.acumulado))).toEqual([
      2499.5, 6939.05, 5939.06,
    ]);
  });

  it("mantém o acumulado negativo quando o mês fecha no vermelho", () => {
    const acumulado = saldoAcumulado([
      { mes: "2026-01", receita: 0, despesa: 50000, saldo: -50000 },
      { mes: "2026-02", receita: 20000, despesa: 0, saldo: 20000 },
    ]);

    expect(acumulado.map((ponto) => ponto.acumulado)).toEqual([-50000, -30000]);
  });
});

describe("despesa por categoria", () => {
  it("ordena da maior para a menor e calcula a fatia", () => {
    const fatias = despesaPorCategoria(LANCAMENTOS, CATEGORIAS, "2026-08");

    expect(fatias.map((fatia) => fatia.nome)).toEqual([
      "Fixos",
      "Marketing",
      "Pessoal",
    ]);
    expect(paraReais(fatias[0]!.centavos)).toBe(1450.35);

    const soma = fatias.reduce((total, fatia) => total + fatia.fracao, 0);
    expect(soma).toBeCloseTo(1, 10);
  });

  it("ignora categoria sem lançamento no mês", () => {
    const fatias = despesaPorCategoria(LANCAMENTOS, CATEGORIAS, "2026-07");
    expect(fatias).toHaveLength(1);
    expect(fatias[0]!.nome).toBe("Fixos");
  });

  it("monta a matriz mês a mês com zero onde não houve gasto", () => {
    const matriz = despesaPorCategoriaPorMes(LANCAMENTOS, CATEGORIAS, [
      "2026-07",
      "2026-08",
    ]);

    expect(matriz[0]).toMatchObject({
      mes: "2026-07",
      fixos: 150050,
      marketing: 0,
      pessoal: 0,
    });
    expect(matriz[1]!.total).toBe(196105);
  });
});

describe("comparação entre meses", () => {
  it("calcula a variação relativa", () => {
    expect(variacao(120, 100)).toBeCloseTo(0.2, 10);
    expect(variacao(80, 100)).toBeCloseTo(-0.2, 10);
  });

  it("devolve null quando não há base de comparação", () => {
    expect(variacao(500, 0)).toBeNull();
  });

  it("volta um mês inclusive na virada de ano", () => {
    expect(mesAnteriorDe("2026-08")).toBe("2026-07");
    expect(mesAnteriorDe("2026-01")).toBe("2025-12");
  });
});
