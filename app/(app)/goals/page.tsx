import { EmConstrucao } from "@/components/common/em-construcao";
import { CabecalhoDaPagina } from "@/components/common/page-header";

export const metadata = { title: "Metas" };

export default function PaginaDeMetas() {
  return (
    <>
      <CabecalhoDaPagina
        titulo="Metas"
        descricao="Áreas, metas e hábitos, incluindo janela, alvo e unidade."
      />

      <EmConstrucao
        fase="Fase 4"
        itens={[
          "CRUD de áreas",
          "CRUD de metas com prazo e direção",
          "CRUD de hábitos com period, target e unit",
          "Validação com Zod no cliente e na action",
          "Arquivar em vez de excluir",
          "Exclusão definitiva sob confirmação",
        ]}
      />
    </>
  );
}
