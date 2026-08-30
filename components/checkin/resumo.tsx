import { Check, Flame, X } from "lucide-react";

import type { ResumoDoCheckin } from "@/lib/domain/checkin";
import { nomeDoDiaDaSemana } from "@/lib/date";
import { formatarContagem, formatarNumero } from "@/lib/format";

export function ResumoDoDiaSalvo({
  resumo,
  aoFechar,
}: {
  resumo: ResumoDoCheckin;
  aoFechar: () => void;
}) {
  return (
    <section className="rounded-xl border border-success/30 bg-success-soft/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-success">
          <Check className="size-4" />
          Dia salvo.
        </p>
        <button
          type="button"
          onClick={aoFechar}
          aria-label="Fechar resumo"
          className="-mt-1 -mr-1 rounded-lg p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      {resumo.streaks.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-muted-foreground">Sequências de pé</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {resumo.streaks.map((streak) => (
              <li
                key={streak.habitId}
                className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning"
              >
                <Flame className="size-3" />
                {streak.titulo}:{" "}
                {formatarContagem(streak.atual, streak.unidade)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {resumo.pendencias.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-muted-foreground">Ainda falta</p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {resumo.pendencias.map((pendencia) => (
              <li
                key={pendencia.habitId}
                className="flex justify-between gap-3"
              >
                <span className="min-w-0 truncate">{pendencia.titulo}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatarNumero(pendencia.realizado)}/
                  {formatarNumero(pendencia.alvo)}
                  {pendencia.janela === "week" &&
                    ` até ${nomeDoDiaDaSemana(pendencia.ate)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {resumo.pendencias.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Nada pendente nas janelas de hoje.
        </p>
      )}
    </section>
  );
}
