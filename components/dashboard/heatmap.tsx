"use client";

import { useMemo, useState } from "react";

import { formatarDiaCurto, formatarDiaLongo, type ISODate } from "@/lib/date";
import { somarDias } from "@/lib/domain/week";
import { formatarNumero, formatarPercentual } from "@/lib/format";
import { cn } from "@/lib/utils";

/** -2 futuro, -1 dia não cobrado, 0 a 5 a rampa sequencial. */
export type SerieDeCalor = {
  habitId: string;
  titulo: string;
  unidade: string | null;
  alvo: number;
  inicio: ISODate;
  niveis: number[];
  valores: number[];
};

const DIAS_DA_SEMANA = ["seg", "", "qua", "", "sex", "", "dom"];

export function HeatmapAnual({ series }: { series: SerieDeCalor[] }) {
  const [selecionado, setSelecionado] = useState(0);
  const [emFoco, setEmFoco] = useState<number | null>(null);

  const serie = series[selecionado];

  const meses = useMemo(() => {
    if (!serie) return [];
    const rotulos: { coluna: number; texto: string }[] = [];
    let mesAnterior = "";
    let ultimaColunaRotulada = -99;

    for (let coluna = 0; coluna * 7 < serie.niveis.length; coluna += 1) {
      const segunda = somarDias(serie.inicio, coluna * 7);
      const mes = segunda.slice(5, 7);
      if (mes === mesAnterior) continue;
      mesAnterior = mes;

      const texto = formatarDiaCurto(segunda).split(" de ")[1] ?? "";

      // dois rótulos colados viram "agoset". O primeiro mês costuma entrar
      // com uma coluna só, então ele cede o lugar para o mês seguinte.
      if (coluna - ultimaColunaRotulada < 3) {
        if (ultimaColunaRotulada === 0 && rotulos.length === 1) {
          rotulos[0] = { coluna, texto };
          ultimaColunaRotulada = coluna;
        }
        continue;
      }

      ultimaColunaRotulada = coluna;
      rotulos.push({ coluna, texto });
    }

    return rotulos;
  }, [serie]);

  if (!serie) return null;

  const colunas = Math.ceil(serie.niveis.length / 7);
  const detalhe = emFoco === null ? null : descrever(serie, emFoco);

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {series.map((item, indice) => (
          <button
            key={item.habitId}
            type="button"
            aria-pressed={indice === selecionado}
            onClick={() => {
              setSelecionado(indice);
              setEmFoco(null);
            }}
            className={cn(
              "h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors",
              indice === selecionado
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
            )}
          >
            {item.titulo}
          </button>
        ))}
      </div>

      <p className="mt-3 min-h-5 text-xs text-muted-foreground">
        {detalhe ?? "Passe o mouse em um dia para ver o registro."}
      </p>

      <div className="-mx-1 mt-2 overflow-x-auto px-1 pb-1">
        <div className="w-max pr-6">
          <div
            className="mb-1 grid gap-[3px] text-[10px] text-muted-foreground"
            style={{
              gridTemplateColumns: `28px repeat(${colunas}, 11px)`,
            }}
          >
            <span />
            {Array.from({ length: colunas }, (_, coluna) => {
              const rotulo = meses.find((mes) => mes.coluna === coluna);
              return (
                <span key={coluna} className="whitespace-nowrap">
                  {rotulo?.texto}
                </span>
              );
            })}
          </div>

          <div className="flex gap-[3px]">
            <div
              className="grid w-7 gap-[3px] text-[10px] leading-[11px] text-muted-foreground"
              style={{ gridTemplateRows: "repeat(7, 11px)" }}
            >
              {DIAS_DA_SEMANA.map((dia, indice) => (
                <span key={indice}>{dia}</span>
              ))}
            </div>

            <div
              className="grid grid-flow-col gap-[3px]"
              style={{ gridTemplateRows: "repeat(7, 11px)" }}
              onMouseLeave={() => setEmFoco(null)}
            >
              {serie.niveis.map((nivel, indice) => (
                <div
                  key={indice}
                  title={nivel < -1 ? undefined : descrever(serie, indice)}
                  onMouseEnter={() => nivel >= -1 && setEmFoco(indice)}
                  className={cn(
                    "size-[11px] rounded-[3px]",
                    nivel === -2 && "opacity-0",
                    nivel === -1 && "border border-dashed border-border",
                  )}
                  style={
                    nivel >= 0
                      ? { backgroundColor: `var(--heat-${nivel})` }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span>menos</span>
        {[0, 1, 2, 3, 4, 5].map((nivel) => (
          <span
            key={nivel}
            className="size-[11px] rounded-[3px]"
            style={{ backgroundColor: `var(--heat-${nivel})` }}
          />
        ))}
        <span>alvo batido</span>
      </div>
    </div>
  );
}

function descrever(serie: SerieDeCalor, indice: number): string {
  const data = somarDias(serie.inicio, indice);
  const valor = serie.valores[indice] ?? 0;
  const unidade = serie.unidade ? ` ${serie.unidade}` : "";
  const fracao = serie.alvo > 0 ? valor / serie.alvo : 0;

  if (serie.niveis[indice] === -1) {
    return `${formatarDiaLongo(data)}: dia não cobrado`;
  }

  if (valor === 0) {
    return `${formatarDiaLongo(data)}: sem registro`;
  }

  return `${formatarDiaLongo(data)}: ${formatarNumero(valor)}${unidade} de ${formatarNumero(serie.alvo)}${unidade} (${formatarPercentual(fracao)})`;
}
