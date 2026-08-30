import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { BarraDeProgresso } from "@/components/common/progress-bar";
import { Secao } from "@/components/common/section";
import { formatarDiaCurto } from "@/lib/date";
import type { ResumoSemanal } from "@/lib/domain/aggregations";
import { formatarNumero, formatarPercentual } from "@/lib/format";
import { cn } from "@/lib/utils";

function Variacao({ pontos }: { pontos: number | null }) {
  if (pontos === null || Math.abs(pontos) < 0.005) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
        <Minus className="size-3" />
        igual
      </span>
    );
  }

  const subiu = pontos > 0;
  const Icone = subiu ? ArrowUp : ArrowDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
        subiu ? "text-success" : "text-warning",
      )}
    >
      <Icone className="size-3" />
      {formatarPercentual(Math.abs(pontos))}
    </span>
  );
}

export function ResumoDaSemana({ resumo }: { resumo: ResumoSemanal }) {
  const variacaoDaNota =
    resumo.notaMedia !== null && resumo.notaMediaAnterior !== null
      ? resumo.notaMedia - resumo.notaMediaAnterior
      : null;

  return (
    <Secao
      titulo="Resumo da semana"
      descricao={`De ${formatarDiaCurto(resumo.inicio)} a ${formatarDiaCurto(resumo.fim)}, comparado com a semana anterior.`}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
            Dias preenchidos
          </p>
          <p className="mt-1 font-heading text-lg font-semibold tabular-nums">
            {formatarNumero(resumo.diasPreenchidos)}
            <span className="text-sm font-normal text-muted-foreground">
              /{formatarNumero(resumo.diasDecorridos)}
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-border bg-secondary/20 px-3 py-2.5">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
            Nota média
          </p>
          <p className="mt-1 flex items-baseline gap-2 font-heading text-lg font-semibold tabular-nums">
            {resumo.notaMedia === null
              ? "sem dado"
              : formatarNumero(resumo.notaMedia, 1)}
            {variacaoDaNota !== null && (
              <span
                className={cn(
                  "text-xs font-medium",
                  variacaoDaNota >= 0 ? "text-success" : "text-warning",
                )}
              >
                {variacaoDaNota >= 0 ? "+" : "-"}
                {formatarNumero(Math.abs(variacaoDaNota), 1)}
              </span>
            )}
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {resumo.habitos.map((habito) => (
          <li key={habito.habitId}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
              <span className="min-w-0 truncate">{habito.titulo}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-muted-foreground tabular-nums">
                  {formatarNumero(habito.realizado)}/
                  {formatarNumero(habito.alvo)}
                  {habito.unidade ? ` ${habito.unidade}` : ""}
                </span>
                <Variacao pontos={habito.variacao} />
              </span>
            </div>
            <BarraDeProgresso
              fracao={habito.fracao}
              tom={habito.fracao >= 1 ? "positivo" : "neutro"}
            />
          </li>
        ))}
      </ul>

      {resumo.destaque && resumo.destaque.variacao !== null && (
        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
          Maior variação da semana:{" "}
          <span className="font-medium text-foreground">
            {resumo.destaque.titulo}
          </span>
          , {resumo.destaque.variacao >= 0 ? "subiu" : "caiu"}{" "}
          {formatarPercentual(Math.abs(resumo.destaque.variacao))} em relação à
          semana anterior.
        </p>
      )}
    </Secao>
  );
}
