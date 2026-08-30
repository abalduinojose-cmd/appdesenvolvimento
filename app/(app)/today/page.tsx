import { FormularioDeCheckin } from "@/components/checkin/checkin-form";
import { NavegacaoDeData } from "@/components/checkin/date-nav";
import { FinanceiroRapido } from "@/components/checkin/financeiro-rapido";
import type {
  CartaoDeHabito,
  GrupoDeHabitos,
} from "@/components/checkin/tipos";
import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { repositorio } from "@/lib/data";
import { ehISODate, formatarDiaLongo, hojeISO } from "@/lib/date";
import { limitesDaJanela, realizadoNaJanela } from "@/lib/domain/progress";
import { streakDoHabito } from "@/lib/domain/streak";
import { diferencaEmDias, somarDias } from "@/lib/domain/week";

export const metadata = { title: "Hoje" };

const DIAS_DE_HISTORICO = 365;

type Props = {
  searchParams: Promise<{ data?: string }>;
};

export default async function PaginaDeHoje({ searchParams }: Props) {
  const { data: dataPedida } = await searchParams;
  const hoje = hojeISO();

  // dia futuro não abre: cai no dia de hoje
  const data =
    dataPedida && ehISODate(dataPedida) && dataPedida <= hoje
      ? dataPedida
      : hoje;

  const repo = repositorio();
  const desde = somarDias(data, -(DIAS_DE_HISTORICO - 1));

  const [habitos, areas, dia, registros, categorias, lancamentos] =
    await Promise.all([
      repo.habitos(),
      repo.areas(),
      repo.diaComRegistros(data),
      repo.registrosDeHabito({ de: desde, ate: data }),
      repo.categoriasFinanceiras(),
      repo.lancamentos({ de: data, ate: data }),
    ]);

  const registroPorHabito = new Map(
    (dia?.logs ?? []).map((log) => [log.habit_id, log]),
  );

  const grupos: GrupoDeHabitos[] = areas
    .map((area) => {
      const cartoes: CartaoDeHabito[] = habitos
        .filter((habito) => habito.area_id === area.id)
        .map((habito) => {
          const janela = limitesDaJanela(habito.period, data);
          const registro = registroPorHabito.get(habito.id) ?? null;

          return {
            habito,
            corDaArea: area.color,
            registro: registro
              ? { done: registro.done, amount: registro.amount }
              : null,
            janela: {
              de: janela.de,
              ate: janela.ate,
              // o dia aberto sai da conta: quem soma o valor de hoje é o formulário
              realizadoForaDoDia: realizadoNaJanela(
                habito,
                registros,
                janela,
                data,
              ),
              diasRestantes: diferencaEmDias(data, janela.ate),
            },
            streak: streakDoHabito(habito, registros, { desde, hoje: data }),
          };
        });

      return {
        areaId: area.id,
        nome: area.name,
        cor: area.color,
        cartoes,
      };
    })
    .filter((grupo) => grupo.cartoes.length > 0);

  return (
    <>
      <CabecalhoDaPagina
        kicker={data === hoje ? "Check-in de hoje" : "Check-in"}
        titulo={formatarDiaLongo(data)}
        acoes={
          <Badge
            variant={dia ? "secondary" : "outline"}
            className="dado-mono font-normal"
          >
            {dia ? "dia preenchido" : "dia em aberto"}
          </Badge>
        }
      />

      <FormularioDeCheckin
        key={data}
        data={data}
        grupos={grupos}
        dia={dia}
        navegacao={<NavegacaoDeData data={data} hoje={hoje} />}
      >
        <FinanceiroRapido
          data={data}
          categorias={categorias}
          lancamentos={lancamentos}
        />
      </FormularioDeCheckin>
    </>
  );
}
