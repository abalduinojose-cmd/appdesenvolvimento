"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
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

export type LinhaDeDados = Record<string, string | number | null>;

export function GraficoDeLinhas({
  dados,
  chaveX,
  series,
  formatoDeValor = "inteiro",
  formatoDeEixo = "texto",
  dominioY,
  altura = 200,
  referencia,
}: {
  dados: LinhaDeDados[];
  chaveX: string;
  series: readonly Serie[];
  formatoDeValor?: FormatoDeValor;
  formatoDeEixo?: FormatoDeEixoX;
  dominioY?: [number | "auto", number | "auto"];
  altura?: number;
  referencia?: { valor: number; rotulo: string };
}) {
  return (
    <div>
      <div style={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={dados}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke={COR_DA_GRADE} vertical={false} />
            <XAxis
              dataKey={chaveX}
              {...EIXO}
              minTickGap={44}
              tickFormatter={(valor: string) =>
                formatarRotuloX(formatoDeEixo, valor)
              }
            />
            <YAxis
              {...EIXO}
              width={formatoDeValor === "reais" ? 52 : 40}
              domain={dominioY ?? [0, "auto"]}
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
              cursor={{ stroke: COR_DA_GRADE, strokeWidth: 1 }}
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
            {series.map((serie) => (
              <Line
                key={serie.chave}
                type="monotone"
                dataKey={serie.chave}
                name={serie.nome}
                stroke={serie.cor}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                connectNulls={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <LegendaDoGrafico series={series} referencia={referencia?.rotulo} />
    </div>
  );
}
