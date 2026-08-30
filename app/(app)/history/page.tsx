import Link from "next/link";

import { CabecalhoDaPagina } from "@/components/common/page-header";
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

export const metadata = { title: "Histórico" };
export const dynamic = "force-dynamic";

/** Teto de linhas renderizadas de uma vez, para a lista não virar um monólito. */
const LIMITE = 400;

type Props = {
  searchParams: Promise<{
    de?: string;
    ate?: string;
    q?: string;
    preset?: string;
  }>;
};

function resolverIntervalo(
  preset: string,
  hoje: ISODate,
): { de: ISODate; ate: ISODate } {
  if (preset === "30-dias") return { de: somarDias(hoje, -29), ate: hoje };
  if (preset === "ano") return { de: somarDias(hoje, -364), ate: hoje };
  return { de: somarDias(hoje, -89), ate: hoje };
}

export default async function PaginaDeHistorico({ searchParams }: Props) {
  const parametros = await searchParams;
  const hoje = hojeISO();

  const temDatas =
    parametros.de &&
    parametros.ate &&
    ehISODate(parametros.de) &&
    ehISODate(parametros.ate);

  const preset = temDatas ? "" : (parametros.preset ?? "90-dias");
  const intervalo = temDatas
    ? { de: parametros.de as ISODate, ate: parametros.ate as ISODate }
    : resolverIntervalo(preset, hoje);

  const busca = parametros.q ?? "";
  const filtro: FiltroDoHistorico = { ...intervalo, busca, preset };

  const repo = repositorio();
  const [dias, registros, habitos] = await Promise.all([
    repo.dias(intervalo),
    repo.registrosDeHabito(intervalo),
    repo.habitos({ incluirInativos: true }),
  ]);

  const habitoPorId = new Map(habitos.map((habito) => [habito.id, habito]));

  const registrosPorDia = new Map<ISODate, typeof registros>();
  for (const registro of registros) {
    const doDia = registrosPorDia.get(registro.entry_date);
    if (doDia) doDia.push(registro);
    else registrosPorDia.set(registro.entry_date, [registro]);
  }

  const termo = normalizarParaBusca(busca);

  const linhas: DiaDoHistorico[] = dias
    .filter(
      (dia) => !termo || normalizarParaBusca(dia.notes ?? "").includes(termo),
    )
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
    .slice(0, LIMITE)
    .map((dia) => {
      const chips: ChipDeHabito[] = (registrosPorDia.get(dia.entry_date) ?? [])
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

  return (
    <>
      <CabecalhoDaPagina
        titulo="Histórico"
        descricao="Todos os check-ins do período. Tocar em um dia abre ele para editar."
      />

      <div className="space-y-4">
        <FiltrosDoHistorico filtro={filtro} />

        {linhas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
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
