import { CabecalhoDaPagina } from "@/components/common/page-header";
import { CategoriasFinanceiras } from "@/components/finance/categorias";
import {
  FiltrosDoLivroCaixa,
  type FiltroDoLivroCaixa,
} from "@/components/finance/filtros";
import { LivroCaixa } from "@/components/finance/livro-caixa";
import { repositorio } from "@/lib/data";
import { ehISODate, hojeISO, type ISODate } from "@/lib/date";
import {
  fimDoMes,
  inicioDoMes,
  somarDias,
  chaveDoMes,
} from "@/lib/domain/week";
import { mesAnteriorDe, primeiroDiaDoMes } from "@/lib/domain/finance";

export const metadata = { title: "Finanças" };
export const dynamic = "force-dynamic";

/** Janela mais antiga que o app oferece nos presets. */
const ANOS_DE_HISTORICO = 5;

type Props = {
  searchParams: Promise<{
    de?: string;
    ate?: string;
    tipo?: string;
    categoria?: string;
    preset?: string;
  }>;
};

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

export default async function PaginaDeFinancas({ searchParams }: Props) {
  const parametros = await searchParams;
  const hoje = hojeISO();

  const temDatas =
    parametros.de &&
    parametros.ate &&
    ehISODate(parametros.de) &&
    ehISODate(parametros.ate);

  const preset = temDatas ? "" : (parametros.preset ?? "mes");
  const intervalo = temDatas
    ? { de: parametros.de as ISODate, ate: parametros.ate as ISODate }
    : resolverIntervalo(preset, hoje);

  const tipo =
    parametros.tipo === "income" || parametros.tipo === "expense"
      ? parametros.tipo
      : "todos";
  const categoria = parametros.categoria ?? "todas";

  const filtro: FiltroDoLivroCaixa = { ...intervalo, tipo, categoria, preset };

  const repo = repositorio();
  const [categorias, doPeriodo, todos] = await Promise.all([
    repo.categoriasFinanceiras(),
    repo.lancamentos(intervalo),
    // a contagem por categoria olha o histórico inteiro, não só o filtro
    repo.lancamentos({
      de: `${Number(hoje.slice(0, 4)) - ANOS_DE_HISTORICO}-01-01`,
      ate: hoje,
    }),
  ]);

  const lancamentos = doPeriodo
    .filter((item) => tipo === "todos" || item.kind === tipo)
    .filter((item) => categoria === "todas" || item.category_id === categoria)
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date));

  const usos: Record<string, number> = {};
  for (const item of todos) {
    usos[item.category_id] = (usos[item.category_id] ?? 0) + 1;
  }

  return (
    <>
      <CabecalhoDaPagina
        titulo="Finanças"
        descricao="Livro-caixa com filtro por período, tipo e categoria."
      />

      <div className="space-y-4">
        <FiltrosDoLivroCaixa filtro={filtro} categorias={categorias} />

        <LivroCaixa
          lancamentos={lancamentos}
          categorias={categorias}
          intervalo={intervalo}
        />

        <CategoriasFinanceiras categorias={categorias} usos={usos} />
      </div>
    </>
  );
}
