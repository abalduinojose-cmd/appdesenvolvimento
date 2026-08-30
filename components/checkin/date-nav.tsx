"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { formatarDiaLongo, type ISODate } from "@/lib/date";
import { somarDias } from "@/lib/domain/week";
import { cn } from "@/lib/utils";

export function NavegacaoDeData({
  data,
  hoje,
}: {
  data: ISODate;
  hoje: ISODate;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();

  const ehHoje = data === hoje;
  const podeAvancar = data < hoje;

  function ir(destino: ISODate) {
    if (destino > hoje) return;
    iniciar(() => {
      router.push(destino === hoje ? "/today" : `/today?data=${destino}`);
    });
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border bg-card p-2",
        pendente && "opacity-60",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10"
        aria-label="Dia anterior"
        onClick={() => ir(somarDias(data, -1))}
      >
        <ChevronLeft className="size-4" />
      </Button>

      <div className="min-w-0 flex-1 text-center">
        <label className="sr-only" htmlFor="data-do-checkin">
          Dia do check-in
        </label>
        <input
          id="data-do-checkin"
          type="date"
          value={data}
          max={hoje}
          onChange={(evento) => {
            if (evento.target.value) ir(evento.target.value);
          }}
          className="h-10 w-full bg-transparent text-center text-sm font-medium text-foreground tabular-nums focus-visible:outline-none"
        />
        <p className="truncate text-[11px] text-muted-foreground capitalize">
          {ehHoje ? "hoje" : formatarDiaLongo(data)}
        </p>
      </div>

      {ehHoje ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label="Próximo dia"
          disabled
        >
          <ChevronRight className="size-4" />
        </Button>
      ) : (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => ir(hoje)}
          >
            Hoje
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label="Próximo dia"
            disabled={!podeAvancar}
            onClick={() => ir(somarDias(data, 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
