import { CabecalhoDaPagina } from "@/components/common/page-header";
import { ListaDeAreas } from "@/components/goals/lista-de-areas";
import { ListaDeHabitos } from "@/components/goals/lista-de-habitos";
import { ListaDeMetas } from "@/components/goals/lista-de-metas";
import { repositorio } from "@/lib/data";

export const metadata = { title: "Metas" };
export const dynamic = "force-dynamic";

export default async function PaginaDeMetas() {
  const repo = repositorio();

  const [areas, habitos, metas] = await Promise.all([
    repo.areas(),
    repo.habitos({ incluirInativos: true }),
    repo.metas({ incluirArquivadas: true }),
  ]);

  const contagens: Record<string, { habitos: number; metas: number }> = {};
  for (const area of areas) {
    contagens[area.id] = {
      habitos: habitos.filter((habito) => habito.area_id === area.id).length,
      metas: metas.filter((meta) => meta.area_id === area.id).length,
    };
  }

  return (
    <>
      <CabecalhoDaPagina
        titulo="Metas"
        descricao="Áreas, metas e hábitos. Mudou aqui, muda no check-in e no painel."
      />

      <div className="space-y-4">
        <ListaDeAreas areas={areas} contagens={contagens} />
        <ListaDeHabitos habitos={habitos} areas={areas} metas={metas} />
        <ListaDeMetas metas={metas} areas={areas} />
      </div>
    </>
  );
}
