import { cn } from "@/lib/utils";

export type TomDeProgresso = "neutro" | "positivo" | "atencao" | "negativo";

export function BarraDeProgresso({
  fracao,
  tom = "neutro",
  className,
}: {
  fracao: number;
  tom?: TomDeProgresso;
  className?: string;
}) {
  const largura = Math.max(0, Math.min(1, fracao)) * 100;
  const cores: Record<TomDeProgresso, string> = {
    neutro: "bg-primary",
    positivo: "bg-success",
    atencao: "bg-warning",
    negativo: "bg-danger",
  };

  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      role="presentation"
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300",
          cores[tom],
        )}
        style={{ width: `${largura}%` }}
      />
    </div>
  );
}
