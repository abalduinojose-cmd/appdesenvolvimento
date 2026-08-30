import { Flame } from "lucide-react";

import { Secao } from "@/components/common/section";
import type { Streak } from "@/lib/domain/streak";
import { formatarContagem } from "@/lib/format";
import { cn } from "@/lib/utils";

export type LinhaDeStreak = {
  habitId: string;
  titulo: string;
  streak: Streak;
};

export function Streaks({ linhas }: { linhas: LinhaDeStreak[] }) {
  return (
    <Secao
      titulo="Sequências"
      descricao="Dias seguidos para hábito diário, semanas seguidas para hábito de janela semanal."
    >
      <ul className="divide-y divide-border">
        {linhas.map((linha) => {
          const noRecorde =
            linha.streak.atual > 0 &&
            linha.streak.atual === linha.streak.recorde;

          return (
            <li
              key={linha.habitId}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <span className="min-w-0 flex-1 truncate text-sm">
                {linha.titulo}
              </span>

              <span
                className={cn(
                  "inline-flex items-center gap-1 text-sm font-medium tabular-nums",
                  linha.streak.atual > 0
                    ? "text-warning"
                    : "text-muted-foreground",
                )}
              >
                {linha.streak.atual > 0 && <Flame className="size-3.5" />}
                {formatarContagem(linha.streak.atual, linha.streak.unidade)}
              </span>

              <span className="w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                {noRecorde
                  ? "no recorde"
                  : `recorde ${formatarContagem(linha.streak.recorde, linha.streak.unidade)}`}
              </span>
            </li>
          );
        })}
      </ul>
    </Secao>
  );
}
