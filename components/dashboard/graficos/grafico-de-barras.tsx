"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  COR_DA_GRADE,
  EIXO,
  LegendaDoGrafico,
  TooltipDoGrafico,
  formatarParaEixo,
  formatarRotuloX,
  type FormatoDeEixoX,
  type FormatoDeValor,
  type Serie,
} from "@/components/dashboard/graficos/base";

export type LinhaDeBarras = Record<string, string | number>;

export function GraficoDeBarras({
  dados,
  chaveX,
  series,
  empilhado = false,
  formatoDeValor = "inteiro",
  formatoDeEixo = "texto",
  altura = 200,
  referencia,
}: {
  dados: LinhaDeBarras[];
  chaveX: string;
  series: readonly Serie[];
  empilhado?: boolean;
  formatoDeValor?: FormatoDeValor;
  formatoDeEixo?: FormatoDeEixoX;
  altura?: number;
  referencia?: { valor: number; rotulo: string };
}) {
  const ultima = series.length - 1;

  return (
    <div>
      <div style={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke={COR_DA_GRADE} vertical={false} />
            <XAxis
              dataKey={chaveX}
              {...EIXO}
              minTickGap={24}
              tickFormatter={(valor: string) =>
                formatarRotuloX(formatoDeEixo, valor)
              }
            />
            <YAxis
              {...EIXO}
              width={formatoDeValor === "reais" ? 52 : 40}
              tickFormatter={(valor: number) =>
                formatarParaEixo(formatoDeValor, valor)
              }
            />
            {referencia && (
              <ReferenceLine
                y={referencia.valor}
                stroke={COR_DA_GRADE}
                strokeDasharray="4 4"
              />
            )}
            <Tooltip
              cursor={{ fill: "var(--accent)", opacity: 0.4 }}
              content={(props) => (
                <TooltipDoGrafico
                  ativo={props.active ?? false}
                  rotulo={String(props.label ?? "")}
                  itens={(props.payload ?? []).map((item) => ({
                    chave: String(item.dataKey),
                    nome: String(item.name ?? ""),
                    valor: typeof item.value === "number" ? item.value : null,
                    cor: String(item.color ?? ""),
                  }))}
                  formatoDeValor={formatoDeValor}
                  formatoDeEixo={formatoDeEixo}
                />
              )}
            />
            {series.map((serie, indice) => (
              <Bar
                key={serie.chave}
                dataKey={serie.chave}
                name={serie.nome}
                fill={serie.cor}
                stackId={empilhado ? "pilha" : undefined}
                // o vão entre fatias vem da superfície, não de uma borda
                stroke={empilhado ? "var(--card)" : undefined}
                strokeWidth={empilhado ? 1 : 0}
                radius={
                  empilhado
                    ? indice === ultima
                      ? [4, 4, 0, 0]
                      : [0, 0, 0, 0]
                    : [4, 4, 0, 0]
                }
                maxBarSize={38}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <LegendaDoGrafico series={series} referencia={referencia?.rotulo} />
    </div>
  );
}
