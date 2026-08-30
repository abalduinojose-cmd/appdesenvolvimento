import Link from "next/link";

import { Button } from "@/components/ui/button";

export function PainelVazio() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
      <h2 className="font-heading text-lg font-semibold">
        Ainda não há nada para mostrar
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        O painel começa a ganhar forma no primeiro check-in. Streaks, heatmap e
        gráficos aparecem conforme os dias vão sendo preenchidos.
      </p>
      <Button asChild className="mt-5">
        <Link href="/today">Preencher o dia de hoje</Link>
      </Button>
    </div>
  );
}
