"use client";

import { formatarDiaCurto, formatarDiaLongo, nomeDoMesCurto } from "@/lib/date";
import {
  formatarNumero,
  formatarNumeroCompacto,
  formatarReais,
} from "@/lib/format";
import { cn } from "@/lib/utils";

/** Grade e eixos são hairline sólidos, um tom acima da superfície. */
export const COR_DA_GRADE = "var(--border)";
export const COR_DO_EIXO = "var(--muted-foreground)";

export const EIXO = {
  stroke: COR_DO_EIXO,
  fontSize: 10,
  // eixo em mono: número de gráfico é dado, não texto
  fontFamily: "var(--font-mono)",
  tickLine: false,
  axisLine: false,
} as const;

export type Serie = {
  chave: string;
  nome: string;
  cor: string;
};

/**
 * Formatação viaja como descritor, não como função: Server Component não passa
 * função para Client Component.
 */
export type FormatoDeValor = "inteiro" | "decimal" | "reais";
export type FormatoDeEixoX = "dia" | "semana" | "texto";

/** O eixo é compacto; a precisão fica no tooltip. */
export function formatarParaEixo(
  formato: FormatoDeValor,
  valor: number,
): string {
  if (formato === "reais") return formatarNumeroCompacto(valor);
  return formatarNumero(valor);
}

export function formatarParaTooltip(
  formato: FormatoDeValor,
  valor: number,
): string {
  if (formato === "reais") return formatarReais(valor * 100);
  if (formato === "decimal") return formatarNumero(valor, 1);
  return formatarNumero(valor);
}

export function formatarRotuloX(
  formato: FormatoDeEixoX,
  valor: string,
): string {
  if (formato === "dia") return nomeDoMesCurto(valor);
  if (formato === "semana") return formatarDiaCurto(valor);
  return valor;
}

export function formatarTituloDoTooltip(
  formato: FormatoDeEixoX,
  valor: string,
): string {
  if (formato === "dia") return formatarDiaLongo(valor);
  if (formato === "semana") return `semana de ${formatarDiaCurto(valor)}`;
  return valor;
}

export type ItemDoTooltip = {
  chave: string;
  nome: string;
  valor: number | null;
  cor: string;
};

export function TooltipDoGrafico({
  ativo,
  rotulo,
  itens,
  formatoDeValor,
  formatoDeEixo,
}: {
  ativo: boolean;
  rotulo: string;
  itens: ItemDoTooltip[];
  formatoDeValor: FormatoDeValor;
  formatoDeEixo: FormatoDeEixoX;
}) {
  if (!ativo || itens.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <p className="mb-1.5 text-muted-foreground">
        {formatarTituloDoTooltip(formatoDeEixo, rotulo)}
      </p>
      <ul className="space-y-1">
        {itens.map((item) => (
          <li key={item.chave} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: item.cor }}
            />
            <span className="flex-1">{item.nome}</span>
            <span className="dado-mono font-medium">
              {item.valor === null
                ? "sem dado"
                : formatarParaTooltip(formatoDeValor, item.valor)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Legenda própria: a do Recharts não respeita a tipografia do app. */
export function LegendaDoGrafico({
  series,
  referencia,
  className,
}: {
  series: readonly Serie[];
  referencia?: string;
  className?: string;
}) {
  if (series.length < 2 && !referencia) return null;

  return (
    <ul className={cn("mt-3 flex flex-wrap gap-x-4 gap-y-1.5", className)}>
      {series.length > 1 &&
        series.map((serie) => (
          <li
            key={serie.chave}
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <span
              aria-hidden
              className="size-2 rounded-[2px]"
              style={{ backgroundColor: serie.cor }}
            />
            {serie.nome}
          </li>
        ))}

      {referencia && (
        <li className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            aria-hidden
            className="inline-block w-4 border-t border-dashed border-muted-foreground/60"
          />
          {referencia}
        </li>
      )}
    </ul>
  );
}
