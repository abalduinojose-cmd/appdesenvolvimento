import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { Secao } from "@/components/common/section";
import { GraficoDeBarras } from "@/components/dashboard/graficos/grafico-de-barras";
import { GraficoDeLinhas } from "@/components/dashboard/graficos/grafico-de-linhas";
import type { Serie } from "@/components/dashboard/graficos/base";
import type {
  DespesaMensalPorCategoria,
  FatiaDeCategoria,
  FechamentoMensal,
  PontoDeSaldo,
} from "@/lib/domain/finance";
import { formatarMesCurto } from "@/lib/date";
import { primeiroDiaDoMes } from "@/lib/domain/finance";
import { formatarPercentual, formatarReais } from "@/lib/format";
import { cn } from "@/lib/utils";

export type DadosFinanceiros = {
  mes: string;
  fechamento: FechamentoMensal;
  anterior: FechamentoMensal;
  variacaoDaReceita: number | null;
  variacaoDaDespesa: number | null;
  saldos: PontoDeSaldo[];
  despesasPorMes: DespesaMensalPorCategoria[];
  categorias: Serie[];
  fatias: FatiaDeCategoria[];
};

function Comparacao({
  fracao,
  bomQuandoSobe,
}: {
  fracao: number | null;
  bomQuandoSobe: boolean;
}) {
  if (fracao === null || Math.abs(fracao) < 0.005) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
        <Minus className="size-3" />
        igual ao mês anterior
      </span>
    );
  }

  const subiu = fracao > 0;
  const bom = subiu === bomQuandoSobe;
  const Icone = subiu ? ArrowUp : ArrowDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
        bom ? "text-success" : "text-warning",
      )}
    >
      <Icone className="size-3" />
      {formatarPercentual(Math.abs(fracao))} vs mês anterior
    </span>
  );
}

function rotuloDoMes(mes: string): string {
  return formatarMesCurto(primeiroDiaDoMes(mes));
}

export function PainelFinanceiro({ dados }: { dados: DadosFinanceiros }) {
  const { fechamento } = dados;

  return (
    <div className="space-y-4">
      <Secao
        titulo="Financeiro do mês"
        descricao={`Fechamento de ${rotuloDoMes(dados.mes)} comparado com ${rotuloDoMes(dados.anterior.mes)}.`}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
              Receita
            </p>
            <p className="mt-1 font-heading text-lg font-semibold text-success tabular-nums">
              {formatarReais(fechamento.receita)}
            </p>
            <div className="mt-1">
              <Comparacao fracao={dados.variacaoDaReceita} bomQuandoSobe />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
              Despesa
            </p>
            <p className="mt-1 font-heading text-lg font-semibold tabular-nums">
              {formatarReais(fechamento.despesa)}
            </p>
            <div className="mt-1">
              <Comparacao
                fracao={dados.variacaoDaDespesa}
                bomQuandoSobe={false}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
            <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
              Saldo
            </p>
            <p
              className={cn(
                "mt-1 font-heading text-lg font-semibold tabular-nums",
                fechamento.saldo >= 0 ? "text-success" : "text-danger",
              )}
            >
              {formatarReais(fechamento.saldo)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              no mês anterior {formatarReais(dados.anterior.saldo)}
            </p>
          </div>
        </div>
      </Secao>

      <div className="grid gap-4 lg:grid-cols-2">
        <Secao
          titulo="Saldo acumulado"
          descricao="Soma de todos os meses, mês a mês."
          acoes={
            <span className="tabular-nums">
              hoje {formatarReais(dados.saldos.at(-1)?.acumulado ?? 0)}
            </span>
          }
        >
          <GraficoDeLinhas
            dados={dados.saldos.map((ponto) => ({
              mes: rotuloDoMes(ponto.mes),
              acumulado: ponto.acumulado / 100,
            }))}
            chaveX="mes"
            series={[
              {
                chave: "acumulado",
                nome: "Saldo acumulado",
                cor: "var(--chart-1)",
              },
            ]}
            dominioY={["auto", "auto"]}
            formatoDeValor="reais"
          />
        </Secao>

        <Secao
          titulo="Despesa por categoria"
          descricao="Cada mês empilhado por categoria de saída."
        >
          <GraficoDeBarras
            dados={dados.despesasPorMes.map((linha) => {
              const convertida: Record<string, string | number> = {
                mes: rotuloDoMes(String(linha.mes)),
              };
              for (const categoria of dados.categorias) {
                convertida[categoria.chave] =
                  Number(linha[categoria.chave] ?? 0) / 100;
              }
              return convertida;
            })}
            chaveX="mes"
            series={dados.categorias}
            empilhado
            formatoDeValor="reais"
          />

          <ul className="mt-4 space-y-1.5 border-t border-border pt-3">
            {dados.fatias.map((fatia) => (
              <li
                key={fatia.categoriaId}
                className="flex items-center gap-2 text-xs"
              >
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor:
                      dados.categorias.find(
                        (c) => c.chave === fatia.categoriaId,
                      )?.cor ?? "var(--muted-foreground)",
                  }}
                />
                <span className="min-w-0 flex-1 truncate">{fatia.nome}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatarPercentual(fatia.fracao)}
                </span>
                <span className="w-24 shrink-0 text-right tabular-nums">
                  {formatarReais(fatia.centavos)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Quebra de {rotuloDoMes(dados.mes)}.
          </p>
        </Secao>
      </div>
    </div>
  );
}
