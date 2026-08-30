"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo } from "react";

import { FormularioDeCheckin } from "@/components/checkin/checkin-form";
import { NavegacaoDeData } from "@/components/checkin/date-nav";
import { FinanceiroRapido } from "@/components/checkin/financeiro-rapido";
import type {
  CartaoDeHabito,
  GrupoDeHabitos,
} from "@/components/checkin/tipos";
import { Carregando, ErroDeCarga } from "@/components/common/estados";
import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { repositorio } from "@/lib/data";
import { ehISODate, formatarDiaLongo, hojeISO, type ISODate } from "@/lib/date";
import { limitesDaJanela, realizadoNaJanela } from "@/lib/domain/progress";
import { streakDoHabito } from "@/lib/domain/streak";
import { diferencaEmDias, somarDias } from "@/lib/domain/week";
import { useDados } from "@/lib/use-dados";

const DIAS_DE_HISTORICO = 365;

function Conteudo() {
  const parametros = useSearchParams();
  const hoje = hojeISO();

  const pedida = parametros.get("data");
  // dia futuro não abre: cai no dia de hoje
  const data: ISODate =
    pedida && ehISODate(pedida) && pedida <= hoje ? pedida : hoje;

  const desde = somarDias(data, -(DIAS_DE_HISTORICO - 1));

  const carregar = useCallback(async () => {
    const repo = repositorio();
    const [habitos, areas, dia, registros, categorias, lancamentos] =
      await Promise.all([
        repo.habitos(),
        repo.areas(),
        repo.diaComRegistros(data),
        repo.registrosDeHabito({ de: desde, ate: data }),
        repo.categoriasFinanceiras(),
        repo.lancamentos({ de: data, ate: data }),
      ]);

    return { habitos, areas, dia, registros, categorias, lancamentos };
  }, [data, desde]);

  const { dados, erro, recarregar } = useDados(carregar);

  const grupos = useMemo<GrupoDeHabitos[]>(() => {
    if (!dados) return [];

    const registroPorHabito = new Map(
      (dados.dia?.logs ?? []).map((log) => [log.habit_id, log]),
    );

    return dados.areas
      .map((area) => {
        const cartoes: CartaoDeHabito[] = dados.habitos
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
                  dados.registros,
                  janela,
                  data,
                ),
                diasRestantes: diferencaEmDias(data, janela.ate),
              },
              streak: streakDoHabito(habito, dados.registros, {
                desde,
                hoje: data,
              }),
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
  }, [dados, data, desde]);

  return (
    <>
      <CabecalhoDaPagina
        kicker={data === hoje ? "Check-in de hoje" : "Check-in"}
        titulo={formatarDiaLongo(data)}
        acoes={
          dados ? (
            <Badge
              variant={dados.dia ? "secondary" : "outline"}
              className="dado-mono font-normal"
            >
              {dados.dia ? "dia preenchido" : "dia em aberto"}
            </Badge>
          ) : undefined
        }
      />

      {erro ? (
        <ErroDeCarga mensagem={erro} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <FormularioDeCheckin
          key={data}
          data={data}
          grupos={grupos}
          dia={dados.dia}
          aoMudar={recarregar}
          navegacao={<NavegacaoDeData data={data} hoje={hoje} />}
        >
          <FinanceiroRapido
            data={data}
            categorias={dados.categorias}
            lancamentos={dados.lancamentos}
            aoMudar={recarregar}
          />
        </FormularioDeCheckin>
      )}
    </>
  );
}

export default function PaginaDeHoje() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}
