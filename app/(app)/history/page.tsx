"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo } from "react";

import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Carregando, ErroDeCarga } from "@/components/common/estados";
import {
  FiltrosDoHistorico,
  type FiltroDoHistorico,
} from "@/components/history/filtros";
import {
  ListaDoHistorico,
  type ChipDeHabito,
  type DiaDoHistorico,
} from "@/components/history/lista";
import { Button } from "@/components/ui/button";
import { repositorio } from "@/lib/data";
import { ehISODate, hojeISO, type ISODate } from "@/lib/date";
import { valorDoRegistro } from "@/lib/domain/progress";
import { somarDias } from "@/lib/domain/week";
import { formatarNumero, normalizarParaBusca } from "@/lib/format";
import { useDados } from "@/lib/use-dados";

/** Teto de linhas renderizadas de uma vez, para a lista não virar um monólito. */
const LIMITE = 400;

function resolverIntervalo(
  preset: string,
  hoje: ISODate,
): { de: ISODate; ate: ISODate } {
  if (preset === "30-dias") return { de: somarDias(hoje, -29), ate: hoje };
  if (preset === "ano") return { de: somarDias(hoje, -364), ate: hoje };
  return { de: somarDias(hoje, -89), ate: hoje };
}

function Conteudo() {
  const parametros = useSearchParams();
  const hoje = hojeISO();

  const de = parametros.get("de");
  const ate = parametros.get("ate");
  const temDatas = Boolean(de && ate && ehISODate(de) && ehISODate(ate));

  const preset = temDatas ? "" : (parametros.get("preset") ?? "90-dias");
  const intervalo = temDatas
    ? { de: de as ISODate, ate: ate as ISODate }
    : resolverIntervalo(preset, hoje);

  const busca = parametros.get("q") ?? "";
  const filtro: FiltroDoHistorico = { ...intervalo, busca, preset };

  const inicio = intervalo.de;
  const fim = intervalo.ate;

  const carregar = useCallback(async () => {
    const repo = repositorio();
    const [dias, registros, habitos] = await Promise.all([
      repo.dias({ de: inicio, ate: fim }),
      repo.registrosDeHabito({ de: inicio, ate: fim }),
      repo.habitos({ incluirInativos: true }),
    ]);
    return { dias, registros, habitos };
  }, [inicio, fim]);

  const { dados, erro } = useDados(carregar);

  const termo = normalizarParaBusca(busca);

  const linhas = useMemo<DiaDoHistorico[]>(() => {
    if (!dados) return [];

    const habitoPorId = new Map(dados.habitos.map((h) => [h.id, h]));
    const registrosPorDia = new Map<ISODate, typeof dados.registros>();

    for (const registro of dados.registros) {
      const doDia = registrosPorDia.get(registro.entry_date);
      if (doDia) doDia.push(registro);
      else registrosPorDia.set(registro.entry_date, [registro]);
    }

    return dados.dias
      .filter(
        (dia) => !termo || normalizarParaBusca(dia.notes ?? "").includes(termo),
      )
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
      .slice(0, LIMITE)
      .map((dia) => {
        const chips: ChipDeHabito[] = (
          registrosPorDia.get(dia.entry_date) ?? []
        )
          .map((registro): ChipDeHabito | null => {
            const habito = habitoPorId.get(registro.habit_id);
            if (!habito) return null;

            const valor = valorDoRegistro(habito, registro);
            // hábito de janela longa é registrado por dia, o alvo é da semana
            const alvoDoDia = habito.period === "day" ? habito.target : null;

            if (habito.tracking === "boolean") {
              if (!registro.done) return null;
              return {
                habitId: habito.id,
                titulo: habito.title,
                texto: "feito",
                cumprido: true,
              };
            }

            if (valor <= 0) return null;

            return {
              habitId: habito.id,
              titulo: habito.title,
              texto: alvoDoDia
                ? `${formatarNumero(valor)}/${formatarNumero(alvoDoDia)}${habito.unit ? ` ${habito.unit}` : ""}`
                : `${formatarNumero(valor)}${habito.unit ? ` ${habito.unit}` : ""}`,
              cumprido: alvoDoDia !== null && valor >= alvoDoDia,
            };
          })
          .filter((chip): chip is ChipDeHabito => chip !== null)
          .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));

        return {
          data: dia.entry_date,
          humor: dia.mood,
          energia: dia.energy,
          nota: dia.day_score,
          anotacao: dia.notes,
          chips,
        };
      });
  }, [dados, termo]);

  return (
    <>
      <CabecalhoDaPagina
        kicker="Histórico"
        titulo="Todos os dias"
        descricao="Tocar em um dia abre ele para editar."
      />

      <div className="space-y-4">
        <FiltrosDoHistorico filtro={filtro} />

        {erro ? (
          <ErroDeCarga mensagem={erro} />
        ) : !dados ? (
          <Carregando />
        ) : linhas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {termo
                ? "Nenhuma anotação com esse texto no período."
                : "Nenhum check-in neste período."}
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/today">Preencher o dia de hoje</Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {formatarNumero(linhas.length)} dia(s)
              {linhas.length === LIMITE && ", mostrando os mais recentes"}
            </p>
            <ListaDoHistorico dias={linhas} />
          </>
        )}
      </div>
    </>
  );
}

export default function PaginaDeHistorico() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
