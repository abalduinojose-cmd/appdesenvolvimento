import { EmConstrucao } from "@/components/common/em-construcao";
import { CabecalhoDaPagina } from "@/components/common/page-header";

export const metadata = { title: "Histórico" };

export default function PaginaDeHistorico() {
  return (
    <>
      <CabecalhoDaPagina
        titulo="Histórico"
        descricao="Todos os check-ins, com busca na nota e filtro por período."
      />

      <EmConstrucao
        fase="Fase 5"
        itens={[
          "Lista de check-ins por dia",
          "Busca por texto na nota",
          "Filtro por período",
          "Abrir o dia em modo edição",
        ]}
      />
    </>
  );
}
