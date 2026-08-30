"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { CLASSE_DE_SELECT } from "@/components/goals/campos";
import { Input } from "@/components/ui/input";
import type { ISODate } from "@/lib/date";
import { cn } from "@/lib/utils";

export type FiltroDoHistorico = {
  de: ISODate;
  ate: ISODate;
  busca: string;
  preset: string;
};

export const PRESETS = [
  { chave: "30-dias", rotulo: "30 dias" },
  { chave: "90-dias", rotulo: "90 dias" },
  { chave: "ano", rotulo: "12 meses" },
] as const;

export function FiltrosDoHistorico({ filtro }: { filtro: FiltroDoHistorico }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [busca, setBusca] = useState(filtro.busca);

  // o texto digitado só vira navegação depois que a digitação para
  useEffect(() => {
    if (busca === filtro.busca) return;

    const relogio = setTimeout(() => aplicar({ busca }), 400);
    return () => clearTimeout(relogio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  function aplicar(mudanca: Partial<FiltroDoHistorico>) {
    const proximo = { ...filtro, busca, ...mudanca };
    const parametros = new URLSearchParams();

    if (mudanca.preset) {
      parametros.set("preset", mudanca.preset);
    } else {
      parametros.set("de", proximo.de);
      parametros.set("ate", proximo.ate);
    }
    if (proximo.busca.trim()) parametros.set("q", proximo.busca.trim());

    iniciar(() => router.push(`/history?${parametros.toString()}`));
  }

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border border-border bg-card p-4",
        pendente && "opacity-60",
      )}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <label htmlFor="historico-busca" className="sr-only">
          Buscar na anotação do dia
        </label>
        <Input
          id="historico-busca"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Buscar na anotação do dia"
          className="h-10 pr-9 pl-9"
        />
        {busca && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              setBusca("");
              aplicar({ busca: "" });
            }}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.chave}
            type="button"
            aria-pressed={filtro.preset === preset.chave}
            onClick={() => aplicar({ preset: preset.chave })}
            className={cn(
              "h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors",
              filtro.preset === preset.chave
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
            )}
          >
            {preset.rotulo}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="historico-de" className="sr-only">
            Data inicial
          </label>
          <input
            id="historico-de"
            type="date"
            value={filtro.de}
            max={filtro.ate}
            onChange={(evento) =>
              evento.target.value &&
              aplicar({ de: evento.target.value, preset: "" })
            }
            className={CLASSE_DE_SELECT}
          />
        </div>
        <div>
          <label htmlFor="historico-ate" className="sr-only">
            Data final
          </label>
          <input
            id="historico-ate"
            type="date"
            value={filtro.ate}
            min={filtro.de}
            onChange={(evento) =>
              evento.target.value &&
              aplicar({ ate: evento.target.value, preset: "" })
            }
            className={CLASSE_DE_SELECT}
          />
        </div>
      </div>
    </div>
  );
}
