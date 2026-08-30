"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { CLASSE_DE_SELECT } from "@/components/goals/campos";
import type { FinanceCategory } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import { cn } from "@/lib/utils";

export type FiltroDoLivroCaixa = {
  de: ISODate;
  ate: ISODate;
  tipo: "todos" | "income" | "expense";
  categoria: string;
  preset: string;
};

export const PRESETS = [
  { chave: "mes", rotulo: "Este mês" },
  { chave: "mes-passado", rotulo: "Mês passado" },
  { chave: "90-dias", rotulo: "90 dias" },
  { chave: "ano", rotulo: "Este ano" },
  { chave: "tudo", rotulo: "Tudo" },
] as const;

/**
 * Uma linha de filtro acima de tudo que ela controla. Os valores moram na URL,
 * então o estado é compartilhável e o servidor filtra sem passar pelo cliente.
 */
export function FiltrosDoLivroCaixa({
  filtro,
  categorias,
}: {
  filtro: FiltroDoLivroCaixa;
  categorias: FinanceCategory[];
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();

  function aplicar(mudanca: Partial<FiltroDoLivroCaixa>) {
    const proximo = { ...filtro, ...mudanca };
    const parametros = new URLSearchParams();

    if (mudanca.preset) {
      parametros.set("preset", mudanca.preset);
    } else {
      parametros.set("de", proximo.de);
      parametros.set("ate", proximo.ate);
    }

    if (proximo.tipo !== "todos") parametros.set("tipo", proximo.tipo);
    if (proximo.categoria !== "todas") {
      parametros.set("categoria", proximo.categoria);
    }

    iniciar(() => router.push(`/finance?${parametros.toString()}`));
  }

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border border-border bg-card p-4",
        pendente && "opacity-60",
      )}
    >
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div>
          <label htmlFor="filtro-de" className="sr-only">
            Data inicial
          </label>
          <input
            id="filtro-de"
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
          <label htmlFor="filtro-ate" className="sr-only">
            Data final
          </label>
          <input
            id="filtro-ate"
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

        <div>
          <label htmlFor="filtro-tipo" className="sr-only">
            Tipo
          </label>
          <select
            id="filtro-tipo"
            value={filtro.tipo}
            onChange={(evento) =>
              aplicar({
                tipo: evento.target.value as FiltroDoLivroCaixa["tipo"],
              })
            }
            className={CLASSE_DE_SELECT}
          >
            <option value="todos">Entradas e saídas</option>
            <option value="income">Só entradas</option>
            <option value="expense">Só saídas</option>
          </select>
        </div>

        <div>
          <label htmlFor="filtro-categoria" className="sr-only">
            Categoria
          </label>
          <select
            id="filtro-categoria"
            value={filtro.categoria}
            onChange={(evento) => aplicar({ categoria: evento.target.value })}
            className={CLASSE_DE_SELECT}
          >
            <option value="todas">Todas as categorias</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.name} (
                {categoria.kind === "income" ? "entrada" : "saída"})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
