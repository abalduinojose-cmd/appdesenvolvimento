import { EmConstrucao } from "@/components/common/em-construcao";
import { CabecalhoDaPagina } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { repositorio } from "@/lib/data";
import { formatarDiaLongo, hojeISO } from "@/lib/date";

export const metadata = { title: "Hoje" };

export default async function PaginaDeHoje() {
  const hoje = hojeISO();
  const dia = await repositorio().diaComRegistros(hoje);

  return (
    <>
      <CabecalhoDaPagina
        titulo="Check-in de hoje"
        descricao={formatarDiaLongo(hoje)}
        acoes={
          <Badge
            variant={dia ? "secondary" : "outline"}
            className="font-normal"
          >
            {dia ? "dia já preenchido" : "dia em aberto"}
          </Badge>
        }
      />

      <EmConstrucao
        fase="Fase 2"
        itens={[
          "Hábitos diários com atalhos de +15, +30 e alvo",
          "Hábitos semanais com o progresso da semana",
          "Humor, energia e nota do dia",
          "Campo livre para como foi o dia",
          "Lançamento financeiro rápido",
          "Salvar com upsert e seletor de data",
        ]}
      />
    </>
  );
}
