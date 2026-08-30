"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo } from "react";

import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Carregando, ErroDeCarga } from "@/components/common/estados";
import { CategoriasFinanceiras } from "@/components/finance/categorias";
import {
  FiltrosDoLivroCaixa,
  type FiltroDoLivroCaixa,
} from "@/components/finance/filtros";
import { LivroCaixa } from "@/components/finance/livro-caixa";
import { repositorio } from "@/lib/data";
import { ehISODate, hojeISO, type ISODate } from "@/lib/date";
import { mesAnteriorDe, primeiroDiaDoMes } from "@/lib/domain/finance";
import {
  chaveDoMes,
  fimDoMes,
  inicioDoMes,
  somarDias,
} from "@/lib/domain/week";
import { useDados } from "@/lib/use-dados";

/** Janela mais antiga que o app oferece nos presets. */
const ANOS_DE_HISTORICO = 5;

function resolverIntervalo(
  preset: string,
  hoje: ISODate,
): { de: ISODate; ate: ISODate } {
  if (preset === "mes-passado") {
    const anterior = primeiroDiaDoMes(mesAnteriorDe(chaveDoMes(hoje)));
    return { de: anterior, ate: fimDoMes(anterior) };
  }
  if (preset === "90-dias") return { de: somarDias(hoje, -89), ate: hoje };
  if (preset === "ano") return { de: `${hoje.slice(0, 4)}-01-01`, ate: hoje };
  if (preset === "tudo") {
    return {
      de: `${Number(hoje.slice(0, 4)) - ANOS_DE_HISTORICO}-01-01`,
      ate: hoje,
    };
  }
  return { de: inicioDoMes(hoje), ate: fimDoMes(hoje) };
}

function Conteudo() {
  const parametros = useSearchParams();
  const hoje = hojeISO();

  const de = parametros.get("de");
  const ate = parametros.get("ate");
  const temDatas = Boolean(de && ate && ehISODate(de) && ehISODate(ate));

  const preset = temDatas ? "" : (parametros.get("preset") ?? "mes");
  const intervalo = temDatas
    ? { de: de as ISODate, ate: ate as ISODate }
    : resolverIntervalo(preset, hoje);

  const tipoBruto = parametros.get("tipo");
  const tipo =
    tipoBruto === "income" || tipoBruto === "expense" ? tipoBruto : "todos";
  const categoria = parametros.get("categoria") ?? "todas";

  const filtro: FiltroDoLivroCaixa = { ...intervalo, tipo, categoria, preset };

  const inicio = intervalo.de;
  const fim = intervalo.ate;
  const desdeTudo = `${Number(hoje.slice(0, 4)) - ANOS_DE_HISTORICO}-01-01`;

  const carregar = useCallback(async () => {
    const repo = repositorio();
    const [categorias, doPeriodo, todos] = await Promise.all([
      repo.categoriasFinanceiras(),
      repo.lancamentos({ de: inicio, ate: fim }),
      // a contagem por categoria olha o histórico inteiro, não só o filtro
      repo.lancamentos({ de: desdeTudo, ate: hoje }),
    ]);
    return { categorias, doPeriodo, todos };
  }, [inicio, fim, desdeTudo, hoje]);

  const { dados, erro, recarregar } = useDados(carregar);

  const lancamentos = useMemo(() => {
    if (!dados) return [];
    return dados.doPeriodo
      .filter((item) => tipo === "todos" || item.kind === tipo)
      .filter((item) => categoria === "todas" || item.category_id === categoria)
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  }, [dados, tipo, categoria]);

  const usos = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const item of dados?.todos ?? []) {
      contagem[item.category_id] = (contagem[item.category_id] ?? 0) + 1;
    }
    return contagem;
  }, [dados]);

  return (
    <>
      <CabecalhoDaPagina
        kicker="Livro-caixa"
        titulo="Finanças"
        descricao="Filtro por período, tipo e categoria."
      />

      {erro ? (
        <ErroDeCarga mensagem={erro} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="space-y-4">
          <FiltrosDoLivroCaixa filtro={filtro} categorias={dados.categorias} />

          <LivroCaixa
            lancamentos={lancamentos}
            categorias={dados.categorias}
            intervalo={intervalo}
            aoMudar={recarregar}
          />

          <CategoriasFinanceiras
            categorias={dados.categorias}
            usos={usos}
            aoMudar={recarregar}
          />
        </div>
      )}
    </>
  );
}

export default function PaginaDeFinancas() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
