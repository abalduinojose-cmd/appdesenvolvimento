import { Check, Flame, TrendingUp, TriangleAlert } from "lucide-react";

import {
  BarraDeProgresso,
  type TomDeProgresso,
} from "@/components/common/progress-bar";
import type { Habit } from "@/lib/data/types";
import { nomeDoDiaDaSemana } from "@/lib/date";
import type { ProgressoDoHabito } from "@/lib/domain/aggregations";
import type { Ritmo } from "@/lib/domain/progress";
import type { Streak } from "@/lib/domain/streak";
import {
  formatarContagem,
  formatarNumero,
  formatarPercentual,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export type CartaoDeMeta = {
  habito: Habit;
  progresso: ProgressoDoHabito;
  ritmo: Ritmo;
  streak: Streak;
};

export type GrupoDeMetas = {
  areaId: string;
  nome: string;
  cor: string;
  cartoes: CartaoDeMeta[];
};

function rotuloDaJanela(period: Habit["period"]): string {
  if (period === "week") return "nesta semana";
  if (period === "month") return "neste mês";
  return "hoje";
}

/** Sinal de estado sempre com ícone e texto, nunca só a cor. */
function Sinal({ cartao }: { cartao: CartaoDeMeta }) {
  const { habito, progresso, ritmo } = cartao;
  const cumprido = progresso.realizado >= progresso.alvo;

  if (cumprido) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
        <Check className="size-3.5" />
        alvo batido
      </span>
    );
  }

  if (habito.period === "day") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <TrendingUp className="size-3.5" />
        faltam {formatarNumero(ritmo.restante)} {habito.unit ?? ""}
      </span>
    );
  }

  const prazo =
    habito.period === "week"
      ? nomeDoDiaDaSemana(progresso.ate)
      : "o fim do mês";

  if (ritmo.noRitmo) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <TrendingUp className="size-3.5" />
        no ritmo, faltam {formatarNumero(ritmo.restante)} até {prazo}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
      <TriangleAlert className="size-3.5" />
      atrasado, faltam {formatarNumero(ritmo.restante)} até {prazo}
    </span>
  );
}

function Cartao({ cartao }: { cartao: CartaoDeMeta }) {
  const { habito, progresso, ritmo, streak } = cartao;
  const cumprido = progresso.realizado >= progresso.alvo;

  const tom: TomDeProgresso = cumprido
    ? "positivo"
    : habito.period === "day" || ritmo.noRitmo
      ? "neutro"
      : "atencao";

  return (
    <li className="rounded-xl border border-border bg-secondary/20 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-heading text-[15px] font-bold">
            {habito.title}
          </p>
          <p className="dado-mono mt-1 text-[11px] text-muted-foreground">
            {habito.unit
              ? `${formatarNumero(habito.target)} ${habito.unit}`
              : `${formatarNumero(habito.target)}x`}{" "}
            {habito.period === "week"
              ? "por semana"
              : habito.period === "month"
                ? "por mês"
                : "por dia"}
          </p>
        </div>

        {streak.atual > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
            <Flame className="size-3" />
            {formatarContagem(streak.atual, streak.unidade)}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <span className="numero-hero text-[28px]">
          {formatarNumero(progresso.realizado)}
          <span className="text-base font-medium text-muted-foreground">
            /{formatarNumero(progresso.alvo)} {habito.unit ?? ""}
          </span>
        </span>
        <span
          className={cn(
            "dado-mono text-sm",
            cumprido ? "text-success" : "text-muted-foreground",
          )}
        >
          {formatarPercentual(Math.min(1, progresso.fracao))}
        </span>
      </div>

      <BarraDeProgresso
        className="mt-3"
        espessa
        fracao={progresso.fracao}
        tom={tom}
      />

      <p className="rotulo-micro mt-3">{rotuloDaJanela(habito.period)}</p>
      <div className="mt-1.5">
        <Sinal cartao={cartao} />
      </div>
    </li>
  );
}

export function CardsDeMeta({ grupos }: { grupos: GrupoDeMetas[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {grupos.map((grupo) => (
        <section
          key={grupo.areaId}
          className="superficie min-w-0 rounded-2xl border border-border bg-card p-4 lg:p-5"
        >
          <h2 className="rotulo-micro mb-3.5 flex items-center gap-2">
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ backgroundColor: grupo.cor }}
            />
            {grupo.nome}
          </h2>

          <ul className="grid gap-3">
            {grupo.cartoes.map((cartao) => (
              <Cartao key={cartao.habito.id} cartao={cartao} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
