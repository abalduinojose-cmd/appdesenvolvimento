import { cn } from "@/lib/utils";

export function Indicador({
  rotulo,
  valor,
  detalhe,
  tom = "neutro",
  className,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  tom?: "neutro" | "positivo" | "atencao" | "negativo";
  className?: string;
}) {
  const cores = {
    neutro: "text-foreground",
    positivo: "text-success",
    atencao: "text-warning",
    negativo: "text-danger",
  } as const;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card px-4 py-3.5",
        className,
      )}
    >
      <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
        {rotulo}
      </p>
      <p
        className={cn(
          "mt-1.5 font-heading text-xl font-semibold tabular-nums",
          cores[tom],
        )}
      >
        {valor}
      </p>
      {detalhe && (
        <p className="mt-0.5 text-xs text-muted-foreground">{detalhe}</p>
      )}
    </div>
  );
}
