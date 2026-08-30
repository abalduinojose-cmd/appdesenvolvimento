"use client";

import { useCallback } from "react";

import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Carregando, ErroDeCarga } from "@/components/common/estados";
import { ListaDeAreas } from "@/components/goals/lista-de-areas";
import { ListaDeHabitos } from "@/components/goals/lista-de-habitos";
import { ListaDeMetas } from "@/components/goals/lista-de-metas";
import { repositorio } from "@/lib/data";
import { useDados } from "@/lib/use-dados";

export default function PaginaDeMetas() {
  const carregar = useCallback(async () => {
    const repo = repositorio();
    const [areas, habitos, metas] = await Promise.all([
      repo.areas(),
      repo.habitos({ incluirInativos: true }),
      repo.metas({ incluirArquivadas: true }),
    ]);
    return { areas, habitos, metas };
  }, []);

  const { dados, erro, recarregar } = useDados(carregar);

  const contagens: Record<string, { habitos: number; metas: number }> = {};
  for (const area of dados?.areas ?? []) {
    contagens[area.id] = {
      habitos: (dados?.habitos ?? []).filter((h) => h.area_id === area.id)
        .length,
      metas: (dados?.metas ?? []).filter((m) => m.area_id === area.id).length,
    };
  }

  return (
    <>
      <CabecalhoDaPagina
        kicker="Configuração"
        titulo="Metas"
        descricao="Mudou aqui, muda no check-in e no painel."
      />

      {erro ? (
        <ErroDeCarga mensagem={erro} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="space-y-4">
          <ListaDeAreas
            areas={dados.areas}
            contagens={contagens}
            aoMudar={recarregar}
          />
          <ListaDeHabitos
            habitos={dados.habitos}
            areas={dados.areas}
            metas={dados.metas}
            aoMudar={recarregar}
          />
          <ListaDeMetas
            metas={dados.metas}
            areas={dados.areas}
            aoMudar={recarregar}
          />
        </div>
      )}
    </>
  );
}
