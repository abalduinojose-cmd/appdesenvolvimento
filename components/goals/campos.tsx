import { cn } from "@/lib/utils";

/** Classe única para os selects nativos, que no mobile são mais rápidos. */
export const CLASSE_DE_SELECT =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-secondary/40 px-2 text-sm focus-visible:border-primary focus-visible:outline-none";

export function Campo({
  id,
  rotulo,
  dica,
  erro,
  children,
  className,
}: {
  id: string;
  rotulo: string;
  dica?: string;
  erro?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {rotulo}
      </label>
      {children}
      {dica && !erro && (
        <p className="mt-1 text-xs text-muted-foreground">{dica}</p>
      )}
      {erro && <p className="mt-1 text-xs text-danger">{erro}</p>}
    </div>
  );
}

export const CORES_SUGERIDAS = [
  "#ff9d2e",
  "#9b1e63",
  "#3987e5",
  "#199e70",
  "#c98500",
  "#d55181",
  "#9085e9",
  "#8b86a8",
] as const;

export function SeletorDeCor({
  valor,
  aoEscolher,
}: {
  valor: string;
  aoEscolher: (cor: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {CORES_SUGERIDAS.map((cor) => (
        <button
          key={cor}
          type="button"
          aria-label={`Usar a cor ${cor}`}
          aria-pressed={valor.toLowerCase() === cor}
          onClick={() => aoEscolher(cor)}
          className={cn(
            "size-8 rounded-lg border-2 transition-transform",
            valor.toLowerCase() === cor
              ? "scale-105 border-foreground"
              : "border-transparent",
          )}
          style={{ backgroundColor: cor }}
        />
      ))}
    </div>
  );
}
