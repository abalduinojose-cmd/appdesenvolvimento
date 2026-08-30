import { TriangleAlert } from "lucide-react";

/** Enquanto o navegador busca os dados. */
export function Carregando() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-secondary" />
      <div className="h-40 animate-pulse rounded-2xl bg-card" />
      <div className="h-40 animate-pulse rounded-2xl bg-card" />
      <span className="sr-only">Carregando</span>
    </div>
  );
}

export function ErroDeCarga({ mensagem }: { mensagem: string }) {
  return (
    <div className="rounded-2xl border border-danger/40 bg-danger-soft/40 p-5">
      <p className="flex items-center gap-2 text-sm font-medium text-danger">
        <TriangleAlert className="size-4" />
        Não consegui carregar
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{mensagem}</p>
      <p className="mt-3 text-xs text-muted-foreground">
        Se o projeto do Supabase estiver pausado, reative pelo painel e
        recarregue esta página.
      </p>
    </div>
  );
}
