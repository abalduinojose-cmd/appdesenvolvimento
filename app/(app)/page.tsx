import { EmConstrucao } from "@/components/common/em-construcao";
import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Indicador } from "@/components/common/stat";
import { repositorio } from "@/lib/data";
import { formatarDiaCurto, hojeISO } from "@/lib/date";
import { paraCentavos, somarCentavos } from "@/lib/domain/money";
import { inicioDoMes, somarDias } from "@/lib/domain/week";
import { formatarNumero, formatarReais } from "@/lib/format";

export default async function PaginaDoPainel() {
  const repo = repositorio();
  const hoje = hojeISO();
  const inicioDoAno = somarDias(hoje, -364);

  const [dias, habitos, lancamentosDoMes] = await Promise.all([
    repo.dias({ de: inicioDoAno, ate: hoje }),
    repo.habitos(),
    repo.lancamentos({ de: inicioDoMes(hoje), ate: hoje }),
  ]);

  const centavos = (tipo: "income" | "expense") =>
    somarCentavos(
      lancamentosDoMes
        .filter((lancamento) => lancamento.kind === tipo)
        .map((lancamento) => paraCentavos(lancamento.amount)),
    );

  const receita = centavos("income");
  const despesa = centavos("expense");
  const saldo = receita - despesa;
  const primeiroDia = dias.at(0)?.entry_date;

  return (
    <>
      <CabecalhoDaPagina
        titulo="Painel"
        descricao="Visão geral das metas, hábitos e finanças."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador
          rotulo="Dias registrados"
          valor={formatarNumero(dias.length)}
          detalhe={
            primeiroDia
              ? `desde ${formatarDiaCurto(primeiroDia)}`
              : "sem registros"
          }
        />
        <Indicador
          rotulo="Hábitos ativos"
          valor={formatarNumero(habitos.length)}
          detalhe="nas duas áreas"
        />
        <Indicador
          rotulo="Receita do mês"
          valor={formatarReais(receita)}
          tom="positivo"
          detalhe={`${lancamentosDoMes.length} lançamentos no mês`}
        />
        <Indicador
          rotulo="Saldo do mês"
          valor={formatarReais(saldo)}
          tom={saldo >= 0 ? "positivo" : "negativo"}
          detalhe={`despesa de ${formatarReais(despesa)}`}
        />
      </section>

      <div className="mt-4">
        <EmConstrucao
          fase="Fase 3"
          itens={[
            "Cards de meta por área com progresso da janela corrente",
            "Heatmap anual por hábito",
            "Streaks em dias e em semanas",
            "Gráficos de treino, leitura, corrida e prospecção",
            "Painel financeiro do mês com comparação",
            "Resumo da semana",
          ]}
        />
      </div>
    </>
  );
}
