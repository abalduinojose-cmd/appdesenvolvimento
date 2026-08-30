import type { FinanceCategory, FinanceEntry } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import { paraCentavos, somarCentavos } from "@/lib/domain/money";
import { chaveDoMes } from "@/lib/domain/week";

/** Todo valor daqui para baixo é centavo inteiro. */
export type FechamentoMensal = {
  mes: string;
  receita: number;
  despesa: number;
  saldo: number;
};

export function fecharMes(
  lancamentos: readonly FinanceEntry[],
  mes: string,
): FechamentoMensal {
  const doMes = lancamentos.filter(
    (lancamento) => chaveDoMes(lancamento.entry_date) === mes,
  );

  const receita = somarCentavos(
    doMes
      .filter((lancamento) => lancamento.kind === "income")
      .map((lancamento) => paraCentavos(lancamento.amount)),
  );
  const despesa = somarCentavos(
    doMes
      .filter((lancamento) => lancamento.kind === "expense")
      .map((lancamento) => paraCentavos(lancamento.amount)),
  );

  return { mes, receita, despesa, saldo: receita - despesa };
}

/** Fechamento de cada mês presente no período, em ordem cronológica. */
export function fecharMeses(
  lancamentos: readonly FinanceEntry[],
): FechamentoMensal[] {
  const meses = [
    ...new Set(lancamentos.map((l) => chaveDoMes(l.entry_date))),
  ].sort();
  return meses.map((mes) => fecharMes(lancamentos, mes));
}

export type PontoDeSaldo = FechamentoMensal & { acumulado: number };

export function saldoAcumulado(
  fechamentos: readonly FechamentoMensal[],
): PontoDeSaldo[] {
  let total = 0;
  return fechamentos.map((fechamento) => {
    total += fechamento.saldo;
    return { ...fechamento, acumulado: total };
  });
}

export type FatiaDeCategoria = {
  categoriaId: string;
  nome: string;
  centavos: number;
  fracao: number;
};

/** Quebra da despesa de um mês por categoria, da maior para a menor. */
export function despesaPorCategoria(
  lancamentos: readonly FinanceEntry[],
  categorias: readonly FinanceCategory[],
  mes: string,
): FatiaDeCategoria[] {
  const totais = new Map<string, number>();

  for (const lancamento of lancamentos) {
    if (lancamento.kind !== "expense") continue;
    if (chaveDoMes(lancamento.entry_date) !== mes) continue;
    totais.set(
      lancamento.category_id,
      (totais.get(lancamento.category_id) ?? 0) +
        paraCentavos(lancamento.amount),
    );
  }

  const total = somarCentavos([...totais.values()]);

  return categorias
    .filter((categoria) => totais.has(categoria.id))
    .map((categoria) => ({
      categoriaId: categoria.id,
      nome: categoria.name,
      centavos: totais.get(categoria.id) ?? 0,
      fracao: total > 0 ? (totais.get(categoria.id) ?? 0) / total : 0,
    }))
    .sort((a, b) => b.centavos - a.centavos);
}

export type DespesaMensalPorCategoria = {
  mes: string;
  total: number;
} & Record<string, number | string>;

/**
 * Matriz mês x categoria para a barra empilhada. As chaves das categorias são
 * os ids, então a cor segue a entidade e não a posição na pilha.
 */
export function despesaPorCategoriaPorMes(
  lancamentos: readonly FinanceEntry[],
  categorias: readonly FinanceCategory[],
  meses: readonly string[],
): DespesaMensalPorCategoria[] {
  const despesas = categorias.filter(
    (categoria) => categoria.kind === "expense",
  );

  return meses.map((mes) => {
    const linha: DespesaMensalPorCategoria = { mes, total: 0 };

    for (const categoria of despesas) {
      const total = somarCentavos(
        lancamentos
          .filter(
            (lancamento) =>
              lancamento.kind === "expense" &&
              lancamento.category_id === categoria.id &&
              chaveDoMes(lancamento.entry_date) === mes,
          )
          .map((lancamento) => paraCentavos(lancamento.amount)),
      );
      linha[categoria.id] = total;
      linha.total += total;
    }

    return linha;
  });
}

/** Variação relativa entre dois valores. Null quando não há base de comparação. */
export function variacao(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return (atual - anterior) / Math.abs(anterior);
}

export function mesAnteriorDe(mes: string): string {
  const [ano, numero] = mes.split("-").map(Number);
  if (numero === 1) return `${ano! - 1}-12`;
  return `${ano}-${String(numero! - 1).padStart(2, "0")}`;
}

export function primeiroDiaDoMes(mes: string): ISODate {
  return `${mes}-01`;
}
