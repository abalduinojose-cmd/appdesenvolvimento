import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { formatarDiaLongo, type ISODate } from "@/lib/date";
import { formatarNumero } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ChipDeHabito = {
  habitId: string;
  titulo: string;
  texto: string;
  cumprido: boolean;
};

export type DiaDoHistorico = {
  data: ISODate;
  humor: number | null;
  energia: number | null;
  nota: number | null;
  anotacao: string | null;
  chips: ChipDeHabito[];
};

export function ListaDoHistorico({ dias }: { dias: DiaDoHistorico[] }) {
  return (
    <ul className="space-y-3">
      {dias.map((dia) => (
        <li key={dia.data}>
          <Link
            href={`/today?data=${dia.data}`}
            className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-input"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {/* capitalize deixaria "30 De Agosto": só a primeira letra sobe */}
                <p className="text-sm font-medium first-letter:uppercase">
                  {formatarDiaLongo(dia.data)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {dia.nota !== null && `nota ${formatarNumero(dia.nota)}`}
                  {dia.humor !== null &&
                    ` · humor ${formatarNumero(dia.humor)}`}
                  {dia.energia !== null &&
                    ` · energia ${formatarNumero(dia.energia)}`}
                </p>
              </div>
              <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            </div>

            {dia.chips.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {dia.chips.map((chip) => (
                  <li
                    key={chip.habitId}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
                      chip.cumprido
                        ? "bg-success-soft text-success"
                        : "bg-secondary/60 text-muted-foreground",
                    )}
                  >
                    {chip.titulo} {chip.texto}
                  </li>
                ))}
              </ul>
            )}

            {dia.anotacao && (
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                {dia.anotacao}
              </p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
