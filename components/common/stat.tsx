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
        "superficie rounded-2xl border border-border bg-card px-4 py-4",
        className,
      )}
    >
      <p className="rotulo-micro">{rotulo}</p>
      <p className={cn("numero-hero mt-3 text-2xl", cores[tom])}>{valor}</p>
      {detalhe && (
        <p className="mt-2 text-xs text-muted-foreground">{detalhe}</p>
      )}
    </div>
  );
}
