"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { salvarCheckin } from "@/actions/checkin";
import {
  EscalaDeEnergia,
  EscalaDeHumor,
  EscalaDeNota,
} from "@/components/checkin/escalas";
import { CartaoDeHabitoDoDia } from "@/components/checkin/habito-card";
import { HeroDoDia } from "@/components/checkin/hero-do-dia";
import { ResumoDoDiaSalvo } from "@/components/checkin/resumo";
import type {
  GrupoDeHabitos,
  ValoresDoFormulario,
} from "@/components/checkin/tipos";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { DailyEntry } from "@/lib/data/types";
import type { ISODate } from "@/lib/date";
import type { ResumoDoCheckin } from "@/lib/domain/checkin";
import { checkinDoFormularioSchema } from "@/lib/schemas/checkin";

type Props = {
  data: ISODate;
  grupos: GrupoDeHabitos[];
  dia: DailyEntry | null;
  /** O seletor de data entra dentro do bloco de topo, não como caixa separada. */
  navegacao: React.ReactNode;
  children?: React.ReactNode;
  /** Relê o dia depois de salvar: sem servidor, ninguém revalida por nós. */
  aoMudar: () => Promise<void>;
};

export function FormularioDeCheckin({
  data,
  grupos,
  dia,
  navegacao,
  children,
  aoMudar,
}: Props) {
  const [resumo, setResumo] = useState<ResumoDoCheckin | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const cartoes = useMemo(
    () => grupos.flatMap((grupo) => grupo.cartoes),
    [grupos],
  );

  const indicePorHabito = useMemo(
    () => new Map(cartoes.map((cartao, indice) => [cartao.habito.id, indice])),
    [cartoes],
  );

  const { control, handleSubmit, setValue, register, reset, formState } =
    useForm<ValoresDoFormulario>({
      resolver: zodResolver(checkinDoFormularioSchema),
      defaultValues: {
        entry_date: data,
        mood: dia?.mood ?? null,
        energy: dia?.energy ?? null,
        day_score: dia?.day_score ?? null,
        notes: dia?.notes ?? "",
        habitos: cartoes.map((cartao) => ({
          habit_id: cartao.habito.id,
          done:
            cartao.habito.tracking === "boolean"
              ? (cartao.registro?.done ?? false)
              : null,
          amount:
            cartao.habito.tracking === "quantity"
              ? (cartao.registro?.amount ?? 0)
              : null,
        })),
      },
    });

  const humor = useWatch({ control, name: "mood" });
  const energia = useWatch({ control, name: "energy" });
  const nota = useWatch({ control, name: "day_score" });

  function aoEnviar(valores: ValoresDoFormulario) {
    setErro(null);

    iniciar(async () => {
      const resultado = await salvarCheckin({
        ...valores,
        notes: valores.notes.trim() ? valores.notes.trim() : null,
      });

      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }

      setResumo(resultado.resumo);
      reset(valores);
      await aoMudar();
    });
  }

  const mensagem =
    erro ??
    formState.errors.entry_date?.message ??
    formState.errors.notes?.message ??
    formState.errors.habitos?.message;

  return (
    <form
      onSubmit={handleSubmit(aoEnviar)}
      className="entrada-escalonada space-y-5"
    >
      <HeroDoDia cartoes={cartoes} control={control} navegacao={navegacao} />

      {grupos.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
          Nenhum hábito ativo ainda.{" "}
          <Link href="/goals" className="text-primary hover:underline">
            Cadastre em Metas
          </Link>{" "}
          para começar a preencher o dia.
        </p>
      )}

      {grupos.map((grupo) => (
        <section key={grupo.areaId}>
          <h2 className="rotulo-micro mb-2.5 flex items-center gap-2">
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ backgroundColor: grupo.cor }}
            />
            {grupo.nome}
          </h2>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.cartoes.map((cartao) => (
              <CartaoDeHabitoDoDia
                key={cartao.habito.id}
                cartao={cartao}
                index={indicePorHabito.get(cartao.habito.id) ?? 0}
                data={data}
                control={control}
                setValue={setValue}
              />
            ))}
          </ul>
        </section>
      ))}

      <section className="superficie space-y-5 rounded-2xl border border-border bg-card p-4 lg:p-5">
        <h2 className="font-heading text-[15px] font-bold">Como foi o dia</h2>

        <EscalaDeHumor
          valor={humor}
          aoEscolher={(valor) => setValue("mood", valor, { shouldDirty: true })}
        />
        <EscalaDeEnergia
          valor={energia}
          aoEscolher={(valor) =>
            setValue("energy", valor, { shouldDirty: true })
          }
        />
        <EscalaDeNota
          valor={nota}
          aoEscolher={(valor) =>
            setValue("day_score", valor, { shouldDirty: true })
          }
        />

        <div>
          <label htmlFor="notes" className="mb-2 block text-sm font-medium">
            Anotação do dia
          </label>
          <Textarea
            id="notes"
            rows={3}
            placeholder="O que valeu registrar sobre hoje"
            {...register("notes")}
          />
        </div>
      </section>

      {children}

      {resumo && (
        <ResumoDoDiaSalvo resumo={resumo} aoFechar={() => setResumo(null)} />
      )}

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border">
        {mensagem && <p className="mb-2 text-xs text-danger">{mensagem}</p>}
        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={salvando}
        >
          {salvando ? "Salvando..." : "Salvar dia"}
        </Button>
      </div>
    </form>
  );
}
