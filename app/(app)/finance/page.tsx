import { EmConstrucao } from "@/components/common/em-construcao";
import { CabecalhoDaPagina } from "@/components/common/page-header";

export const metadata = { title: "Finanças" };

export default function PaginaDeFinancas() {
  return (
    <>
      <CabecalhoDaPagina
        titulo="Finanças"
        descricao="Livro-caixa com filtro por período, tipo e categoria."
      />

      <EmConstrucao
        fase="Fase 4"
        itens={[
          "Tabela de lançamentos com filtros",
          "Totais no rodapé",
          "CRUD de categorias",
          "Exportar CSV do período filtrado",
        ]}
      />
    </>
  );
}
