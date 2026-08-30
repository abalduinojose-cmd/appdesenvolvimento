"use client";

import { useCallback } from "react";

import { Carregando, ErroDeCarga } from "@/components/common/estados";
import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Secao } from "@/components/common/section";
import {
  CardsDeMeta,
  type CartaoDeMeta,
  type GrupoDeMetas,
} from "@/components/dashboard/cards-de-meta";
import type { Serie } from "@/components/dashboard/graficos/base";
import { GraficoDeBarras } from "@/components/dashboard/graficos/grafico-de-barras";
import { GraficoDeLinhas } from "@/components/dashboard/graficos/grafico-de-linhas";
import {
  HeatmapAnual,
  type SerieDeCalor,
} from "@/components/dashboard/heatmap";
import {
  PainelFinanceiro,
  type DadosFinanceiros,
} from "@/components/dashboard/painel-financeiro";
import { ResumoDaSemana } from "@/components/dashboard/resumo-da-semana";
import { Streaks, type LinhaDeStreak } from "@/components/dashboard/streaks";
import { PainelVazio } from "@/components/dashboard/vazio";
import { repositorio } from "@/lib/data";
import type {
  Area,
  DailyEntry,
  FinanceCategory,
  FinanceEntry,
  Habit,
  RegistroDeHabito,
} from "@/lib/data/types";
import { formatarDiaLongo, hojeISO, type ISODate } from "@/lib/date";
import { formatarNumero, formatarReais } from "@/lib/format";
import {
  estadoPorSemana,
  mediaMovel,
  progressoCorrente,
  resumoSemanal,
  serieDiaria,
  serieSemanal,
} from "@/lib/domain/aggregations";
import {
  despesaPorCategoria,
  despesaPorCategoriaPorMes,
  fecharMes,
  fecharMeses,
  mesAnteriorDe,
  saldoAcumulado,
  variacao,
} from "@/lib/domain/finance";
import { limitesDaJanela, ritmoDaJanela } from "@/lib/domain/progress";
import { streakDoHabito } from "@/lib/domain/streak";
import {
  chaveDoMes,
  diasNoIntervalo,
  fimDaSemana,
  inicioDaSemana,
  somarDias,
} from "@/lib/domain/week";
import { useDados } from "@/lib/use-dados";

const DIAS_DE_HISTORICO = 365;
const SLOTS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
] as const;

/** A cor segue a entidade: o slot vem da ordem cadastrada, não do ranking. */
function corDoSlot(indice: number): string {
  return SLOTS[indice % SLOTS.length]!;
}

function nivelDeCalor(fracao: number): number {
  if (fracao >= 1) return 5;
  if (fracao > 0.75) return 4;
  if (fracao > 0.5) return 3;
  if (fracao > 0.25) return 2;
  if (fracao > 0) return 1;
  return 0;
}

type DadosDoPainel = {
  habitos: Habit[];
  areas: Area[];
  dias: DailyEntry[];
  registros: RegistroDeHabito[];
  categorias: FinanceCategory[];
  lancamentos: FinanceEntry[];
};

export default function PaginaDoPainel() {
  const hoje = hojeISO();
  const desde = somarDias(hoje, -(DIAS_DE_HISTORICO - 1));

  const carregar = useCallback(async () => {
    const repo = repositorio();
    const [habitos, areas, dias, registros, categorias, lancamentos] =
      await Promise.all([
        repo.habitos(),
        repo.areas(),
        repo.dias({ de: desde, ate: hoje }),
        repo.registrosDeHabito({ de: desde, ate: hoje }),
        repo.categoriasFinanceiras(),
        repo.lancamentos({ de: desde, ate: hoje }),
      ]);

    return { habitos, areas, dias, registros, categorias, lancamentos };
  }, [desde, hoje]);

  const { dados, erro } = useDados<DadosDoPainel>(carregar);

  if (erro) {
    return (
      <>
        <CabecalhoDaPagina kicker={formatarDiaLongo(hoje)} titulo="Painel" />
        <ErroDeCarga mensagem={erro} />
      </>
    );
  }

  if (!dados) {
    return (
      <>
        <CabecalhoDaPagina kicker={formatarDiaLongo(hoje)} titulo="Painel" />
        <Carregando />
      </>
    );
  }

  return <Painel dados={dados} hoje={hoje} desde={desde} />;
}

/**
 * Todo o cálculo do painel vive aqui, sem hooks: só roda quando os dados já
 * chegaram, então nenhuma derivação precisa lidar com o estado vazio.
 */
function Painel({
  dados,
  hoje,
  desde,
}: {
  dados: DadosDoPainel;
  hoje: ISODate;
  desde: ISODate;
}) {
  const { habitos, areas, dias, registros, categorias, lancamentos } = dados;

  if (dias.length === 0 && lancamentos.length === 0) {
    return (
      <>
        <CabecalhoDaPagina
          kicker={formatarDiaLongo(hoje)}
          titulo="Painel"
          descricao="Tudo zerado, esperando o primeiro dia."
        />
        <PainelVazio />
      </>
    );
  }

  const streaks = new Map(
    habitos.map((habito) => [
      habito.id,
      streakDoHabito(habito, registros, { desde, hoje }),
    ]),
  );

  const grupos: GrupoDeMetas[] = areas
    .map((area) => ({
      areaId: area.id,
      nome: area.name,
      cor: area.color,
      cartoes: habitos
        .filter((habito) => habito.area_id === area.id)
        .map((habito): CartaoDeMeta => {
          const progresso = progressoCorrente(habito, registros, hoje);
          return {
            habito,
            progresso,
            ritmo: ritmoDaJanela(
              progresso.realizado,
              habito.target,
              hoje,
              limitesDaJanela(habito.period, hoje),
            ),
            streak: streaks.get(habito.id)!,
          };
        }),
    }))
    .filter((grupo) => grupo.cartoes.length > 0);

  const linhasDeStreak: LinhaDeStreak[] = habitos.map((habito) => ({
    habitId: habito.id,
    titulo: habito.title,
    streak: streaks.get(habito.id)!,
  }));

  const resumo = resumoSemanal(habitos, registros, dias, hoje);

  // heatmap: a grade começa na segunda da primeira semana e fecha no domingo da última
  const inicioDaGrade = inicioDaSemana(desde);
  const fimDaGrade = fimDaSemana(hoje);
  const diasDaGrade = diasNoIntervalo(inicioDaGrade, fimDaGrade);

  const seriesDeCalor: SerieDeCalor[] = habitos.map((habito) => {
    const serie = new Map(
      serieDiaria(habito, registros, {
        de: inicioDaGrade,
        ate: fimDaGrade,
      }).map((ponto) => [ponto.data, ponto]),
    );

    const niveis: number[] = [];
    const valores: number[] = [];

    for (const data of diasDaGrade) {
      const ponto = serie.get(data);
      valores.push(ponto?.valor ?? 0);

      if (data > hoje) niveis.push(-2);
      else if (ponto && !ponto.cobrado) niveis.push(-1);
      else niveis.push(nivelDeCalor(ponto?.fracao ?? 0));
    }

    return {
      habitId: habito.id,
      titulo: habito.title,
      unidade: habito.unit,
      alvo: habito.target,
      inicio: inicioDaGrade,
      niveis,
      valores,
    };
  });

  const graficosDeMinutos = montarGraficosDiarios(habitos, registros, {
    de: desde,
    ate: hoje,
  });
  const graficosSemanais = montarGraficosSemanais(habitos, registros, {
    de: desde,
    ate: hoje,
  });

  const estado = estadoPorSemana(dias, { de: desde, ate: hoje });
  const dadosDeEstado = estado.map((ponto) => ({
    semana: ponto.inicio,
    humor: arredondar(ponto.humor),
    energia: arredondar(ponto.energia),
    nota: arredondar(ponto.nota),
  }));

  const dadosFinanceiros = montarFinanceiro(lancamentos, categorias, hoje);

  // a descrição do topo é dado ao vivo, não frase de enfeite
  const cartoes = grupos.flatMap((grupo) => grupo.cartoes);
  const batidosHoje = cartoes.filter(
    (cartao) => cartao.progresso.realizado >= cartao.progresso.alvo,
  ).length;

  const linhaDeSinal = [
    `${formatarNumero(batidosHoje)} de ${formatarNumero(cartoes.length)} alvos batidos`,
    `${formatarNumero(resumo.diasPreenchidos)} de ${formatarNumero(resumo.diasDecorridos)} dias preenchidos na semana`,
    `saldo de ${formatarReais(dadosFinanceiros.fechamento.saldo)} no mês`,
  ].join(" · ");

  return (
    <>
      <CabecalhoDaPagina
        kicker={formatarDiaLongo(hoje)}
        titulo="Painel"
        descricao={linhaDeSinal}
      />

      <div className="entrada-escalonada space-y-4">
        <CardsDeMeta grupos={grupos} />

        <div className="grid gap-4 lg:grid-cols-2">
          <ResumoDaSemana resumo={resumo} />
          <Streaks linhas={linhasDeStreak} />
        </div>

        <Secao
          titulo="Heatmap do ano"
          descricao="Cada quadrado é um dia. A intensidade é a porcentagem do alvo atingida."
        >
          <HeatmapAnual series={seriesDeCalor} />
        </Secao>

        {graficosDeMinutos.map((grafico) => (
          <Secao
            key={grafico.unidade}
            titulo={`Evolução em ${grafico.unidade}`}
            descricao="Média móvel de 7 dias, para o dia a dia não virar serrilha."
          >
            <GraficoDeLinhas
              dados={grafico.dados}
              chaveX="data"
              series={grafico.series}
              altura={220}
              formatoDeValor="decimal"
              formatoDeEixo="dia"
            />
          </Secao>
        ))}

        <div className="grid gap-4 lg:grid-cols-2">
          {graficosSemanais.map((grafico) => (
            <Secao
              key={grafico.habitId}
              titulo={grafico.titulo}
              descricao="Total por semana, com o alvo marcado."
            >
              <GraficoDeBarras
                dados={grafico.dados}
                chaveX="semana"
                series={grafico.series}
                altura={200}
                referencia={{
                  valor: grafico.alvo,
                  rotulo: grafico.rotuloDoAlvo,
                }}
                formatoDeValor="inteiro"
                formatoDeEixo="semana"
              />
            </Secao>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Secao
            titulo="Humor e energia por semana"
            descricao="Média das respostas de 1 a 5."
          >
            <GraficoDeLinhas
              dados={dadosDeEstado}
              chaveX="semana"
              series={[
                { chave: "humor", nome: "Humor", cor: "var(--chart-1)" },
                { chave: "energia", nome: "Energia", cor: "var(--chart-2)" },
              ]}
              dominioY={[1, 5]}
              altura={200}
              formatoDeValor="decimal"
              formatoDeEixo="semana"
            />
          </Secao>

          <Secao
            titulo="Nota do dia por semana"
            descricao="Média das notas de 1 a 10."
          >
            <GraficoDeLinhas
              dados={dadosDeEstado}
              chaveX="semana"
              series={[{ chave: "nota", nome: "Nota", cor: "var(--chart-3)" }]}
              dominioY={[1, 10]}
              altura={200}
              formatoDeValor="decimal"
              formatoDeEixo="semana"
            />
          </Secao>
        </div>

        <PainelFinanceiro dados={dadosFinanceiros} />
      </div>
    </>
  );
}

function arredondar(valor: number | null): number | null {
  return valor === null ? null : Math.round(valor * 10) / 10;
}

type GraficoDiario = {
  unidade: string;
  series: Serie[];
  dados: Record<string, string | number | null>[];
};

/**
 * Um gráfico por unidade: séries de escalas diferentes nunca dividem o mesmo
 * eixo, então minutos e clientes não acabam no mesmo desenho.
 */
function montarGraficosDiarios(
  habitos: readonly Habit[],
  registros: Parameters<typeof serieDiaria>[1],
  intervalo: { de: ISODate; ate: ISODate },
): GraficoDiario[] {
  const porUnidade = new Map<string, Habit[]>();

  for (const habito of habitos) {
    if (habito.period !== "day" || habito.tracking !== "quantity") continue;
    const unidade = habito.unit ?? "vezes";
    const atual = porUnidade.get(unidade);
    if (atual) atual.push(habito);
    else porUnidade.set(unidade, [habito]);
  }

  return [...porUnidade.entries()].map(([unidade, doGrupo]) => {
    const medias = doGrupo.map((habito) =>
      mediaMovel(serieDiaria(habito, registros, intervalo), 7),
    );

    const dados = diasNoIntervalo(intervalo.de, intervalo.ate).map(
      (data, indice) => {
        const linha: Record<string, string | number | null> = { data };
        doGrupo.forEach((habito, posicao) => {
          const ponto = medias[posicao]?.[indice]?.valor ?? null;
          linha[habito.id] =
            ponto === null ? null : Math.round(ponto * 10) / 10;
        });
        return linha;
      },
    );

    return {
      unidade,
      dados,
      series: doGrupo.map((habito, posicao) => ({
        chave: habito.id,
        nome: habito.title,
        cor: corDoSlot(posicao),
      })),
    };
  });
}

type GraficoSemanal = {
  habitId: string;
  titulo: string;
  alvo: number;
  rotuloDoAlvo: string;
  series: Serie[];
  dados: Record<string, string | number>[];
};

function montarGraficosSemanais(
  habitos: readonly Habit[],
  registros: Parameters<typeof serieSemanal>[1],
  intervalo: { de: ISODate; ate: ISODate },
): GraficoSemanal[] {
  return habitos
    .filter((habito) => habito.period !== "day")
    .map((habito, posicao) => {
      const semanas = serieSemanal(habito, registros, intervalo);

      return {
        habitId: habito.id,
        titulo: `${habito.title} por semana`,
        alvo: habito.target,
        rotuloDoAlvo: `alvo de ${habito.target}${habito.unit ? ` ${habito.unit}` : ""} por semana`,
        series: [
          {
            chave: "total",
            nome: habito.unit ?? habito.title,
            cor: corDoSlot(posicao),
          },
        ],
        dados: semanas.map((semana) => ({
          semana: semana.inicio,
          total: semana.total,
        })),
      };
    });
}

function montarFinanceiro(
  lancamentos: Parameters<typeof fecharMeses>[0],
  categorias: Parameters<typeof despesaPorCategoria>[1],
  hoje: ISODate,
): DadosFinanceiros {
  const mes = chaveDoMes(hoje);
  const anterior = mesAnteriorDe(mes);

  const fechamento = fecharMes(lancamentos, mes);
  const fechamentoAnterior = fecharMes(lancamentos, anterior);
  const fechamentos = fecharMeses(lancamentos);
  const meses = fechamentos.map((item) => item.mes);

  const despesas = categorias.filter(
    (categoria) => categoria.kind === "expense",
  );

  return {
    mes,
    fechamento,
    anterior: fechamentoAnterior,
    variacaoDaReceita: variacao(fechamento.receita, fechamentoAnterior.receita),
    variacaoDaDespesa: variacao(fechamento.despesa, fechamentoAnterior.despesa),
    saldos: saldoAcumulado(fechamentos),
    despesasPorMes: despesaPorCategoriaPorMes(lancamentos, categorias, meses),
    categorias: despesas.map((categoria, posicao) => ({
      chave: categoria.id,
      nome: categoria.name,
      cor: corDoSlot(posicao),
    })),
    fatias: despesaPorCategoria(lancamentos, categorias, mes),
  };
}
