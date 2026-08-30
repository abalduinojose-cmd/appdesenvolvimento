"use client";

import { Flame } from "lucide-react";
import { useWatch, type Control, type UseFormSetValue } from "react-hook-form";

import type {
  CartaoDeHabito,
  ValoresDoFormulario,
} from "@/components/checkin/tipos";
import {
  BarraDeProgresso,
  type TomDeProgresso,
} from "@/components/common/progress-bar";
import { Switch } from "@/components/ui/switch";
import { formatarDiaCurto, nomeDoDiaDaSemana } from "@/lib/date";
import { fracaoDoAlvo, ritmoDaJanela } from "@/lib/domain/progress";
import { formatarContagem, formatarNumero } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  cartao: CartaoDeHabito;
  index: number;
  data: string;
  control: Control<ValoresDoFormulario>;
  setValue: UseFormSetValue<ValoresDoFormulario>;
};

/**
 * Atalhos proporcionais ao que se lança em um dia: +15 e +30 não servem para
 * um alvo de 5 min, nem para uma prospecção cobrada por semana.
 */
function atalhosDe(alvo: number, period: string): number[] {
  const porDia =
    period === "day"
      ? alvo
      : Math.max(1, Math.round(alvo / (period === "week" ? 7 : 30)));

  if (porDia <= 3) return [1, 5];
  if (porDia <= 10) return [5, 10];
  if (porDia <= 30) return [10, 15];
  return [15, 30];
}

function rotuloDoPrazo(period: string, ate: string): string {
  if (period === "week") return `até ${nomeDoDiaDaSemana(ate)}`;
  return `até ${formatarDiaCurto(ate)}`;
}

function rotuloDaJanela(period: string): string {
  if (period === "week") return "por semana";
  if (period === "month") return "por mês";
  return "por dia";
}

function SeloDeStreak({ cartao }: { cartao: CartaoDeHabito }) {
  if (cartao.streak.atual <= 0) return null;

  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
      <Flame className="size-3" />
      {formatarContagem(cartao.streak.atual, cartao.streak.unidade)}
    </span>
  );
}

export function CartaoDeHabitoDoDia({
  cartao,
  index,
  data,
  control,
  setValue,
}: Props) {
  const { habito, janela } = cartao;

  const quantidade =
    useWatch({ control, name: `habitos.${index}.amount` }) ?? 0;
  const feito = useWatch({ control, name: `habitos.${index}.done` }) ?? false;

  const valorDoDia =
    habito.tracking === "boolean" ? (feito ? 1 : 0) : quantidade;
  const realizado = janela.realizadoForaDoDia + valorDoDia;
  const fracao = fracaoDoAlvo(realizado, habito.target);
  const cumprido = realizado >= habito.target;

  const ritmo = ritmoDaJanela(realizado, habito.target, data, {
    de: janela.de,
    ate: janela.ate,
  });

  const tom: TomDeProgresso = cumprido
    ? "positivo"
    : habito.period === "day"
      ? "neutro"
      : ritmo.noRitmo
        ? "neutro"
        : "atencao";

  const unidade = habito.unit ?? "";
  const ehJanelaLonga = habito.period !== "day";

  // em janela longa o botão fecha o que falta na semana, não repete o alvo cheio
  const atalhoDeFechamento = ehJanelaLonga
    ? Math.max(0, habito.target - janela.realizadoForaDoDia)
    : habito.target;

  function definir(valor: number) {
    setValue(`habitos.${index}.amount`, Math.max(0, Math.round(valor)), {
      shouldDirty: true,
    });
  }

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{habito.title}</p>
          <p className="text-xs text-muted-foreground">
            {unidade
              ? `${formatarNumero(habito.target)} ${unidade}`
              : `${formatarNumero(habito.target)}x`}{" "}
            {rotuloDaJanela(habito.period)}
          </p>
        </div>
        <SeloDeStreak cartao={cartao} />
      </div>

      {habito.tracking === "boolean" ? (
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-secondary/40 px-3 py-3">
          <span className="text-sm">
            {ehJanelaLonga ? "Fiz neste dia" : "Concluído"}
          </span>
          <Switch
            checked={feito}
            onCheckedChange={(marcado) =>
              setValue(`habitos.${index}.done`, marcado, { shouldDirty: true })
            }
          />
        </label>
      ) : (
        <div className="mt-3">
          <div className="flex items-baseline gap-2">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={String(quantidade)}
              onChange={(evento) => definir(Number(evento.target.value) || 0)}
              onFocus={(evento) => evento.currentTarget.select()}
              aria-label={`${habito.title} neste dia`}
              className={cn(
                "h-12 w-24 rounded-lg border border-input bg-secondary/40 text-center text-2xl font-semibold tabular-nums focus-visible:border-primary focus-visible:outline-none",
                "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
              )}
            />
            {unidade && (
              <span className="text-sm text-muted-foreground">{unidade}</span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {atalhosDe(habito.target, habito.period).map((passo) => (
              <button
                key={passo}
                type="button"
                onClick={() => definir(quantidade + passo)}
                className="h-9 rounded-lg border border-border bg-secondary/40 px-3 text-sm font-medium text-muted-foreground tabular-nums transition-colors hover:border-input hover:text-foreground"
              >
                +{passo}
              </button>
            ))}
            {atalhoDeFechamento > 0 && (
              <button
                type="button"
                onClick={() => definir(atalhoDeFechamento)}
                className="h-9 rounded-lg border border-primary/40 px-3 text-sm font-medium text-primary tabular-nums transition-colors hover:bg-primary/10"
              >
                {ehJanelaLonga ? "completar" : "alvo"}{" "}
                {formatarNumero(atalhoDeFechamento)}
              </button>
            )}
            {quantidade > 0 && (
              <button
                type="button"
                onClick={() => definir(0)}
                className="h-9 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                zerar
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-3">
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
          <span
            className={cn(
              "tabular-nums",
              cumprido ? "text-success" : "text-muted-foreground",
            )}
          >
            {ehJanelaLonga
              ? `${formatarNumero(realizado)}/${formatarNumero(habito.target)} ${habito.period === "week" ? "nesta semana" : "neste mês"}`
              : `${formatarNumero(realizado)}/${formatarNumero(habito.target)} ${unidade}`}
          </span>
          {!cumprido && ehJanelaLonga && (
            <span
              className={cn(
                "tabular-nums",
                ritmo.noRitmo ? "text-muted-foreground" : "text-warning",
              )}
            >
              {ritmo.restante === 1 ? "falta" : "faltam"}{" "}
              {formatarNumero(ritmo.restante)}{" "}
              {rotuloDoPrazo(habito.period, janela.ate)}
            </span>
          )}
          {cumprido && <span className="text-success">alvo batido</span>}
        </div>
        <BarraDeProgresso fracao={fracao} tom={tom} />
      </div>
    </li>
  );
}
