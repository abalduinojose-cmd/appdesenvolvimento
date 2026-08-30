"use client";

import { useWatch, type Control } from "react-hook-form";

import type {
  CartaoDeHabito,
  ValoresDoFormulario,
} from "@/components/checkin/tipos";
import { BarraDeProgresso } from "@/components/common/progress-bar";
import { formatarNumero } from "@/lib/format";

/**
 * Topo do check-in: o seletor de data e o placar do dia no mesmo bloco. O
 * placar acompanha o formulário em tempo real, então o número sobe enquanto
 * você preenche, antes de salvar.
 */
export function HeroDoDia({
  cartoes,
  control,
  navegacao,
}: {
  cartoes: CartaoDeHabito[];
  control: Control<ValoresDoFormulario>;
  navegacao: React.ReactNode;
}) {
  const valores = useWatch({ control, name: "habitos" });

  const cumpridos = cartoes.reduce((total, cartao, indice) => {
    const registro = valores?.[indice];
    const doDia =
      cartao.habito.tracking === "boolean"
        ? registro?.done
          ? 1
          : 0
        : (registro?.amount ?? 0);

    const realizado = cartao.janela.realizadoForaDoDia + doDia;
    return realizado >= cartao.habito.target ? total + 1 : total;
  }, 0);

  const total = cartoes.length;
  const fracao = total > 0 ? cumpridos / total : 0;

  return (
    <section className="superficie rounded-2xl border border-border bg-card p-4 lg:p-5">
      {navegacao}

      {total > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="rotulo-micro">Alvos batidos</p>
              <p className="numero-hero mt-2.5 text-[40px]">
                {formatarNumero(cumpridos)}
                <span className="text-2xl font-medium text-muted-foreground">
                  /{formatarNumero(total)}
                </span>
              </p>
            </div>

            <p className="dado-mono pb-1 text-right text-xs text-muted-foreground">
              {cumpridos === total
                ? "dia fechado"
                : `faltam ${formatarNumero(total - cumpridos)}`}
            </p>
          </div>

          <BarraDeProgresso
            className="mt-4"
            espessa
            fracao={fracao}
            tom={cumpridos === total ? "positivo" : "neutro"}
          />
        </div>
      )}
    </section>
  );
}
