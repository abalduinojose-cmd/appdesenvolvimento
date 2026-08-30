import { cn } from "@/lib/utils";

export type TomDeProgresso = "neutro" | "positivo" | "atencao" | "negativo";

export function BarraDeProgresso({
  fracao,
  tom = "neutro",
  espessa = false,
  className,
}: {
  fracao: number;
  tom?: TomDeProgresso;
  espessa?: boolean;
  className?: string;
}) {
  const preenchimento = Math.max(0, Math.min(1, fracao));

  const cores: Record<TomDeProgresso, string> = {
    neutro: "bg-primary",
    positivo: "bg-success",
    atencao: "bg-warning",
    negativo: "bg-danger",
  };

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-secondary",
        espessa ? "h-2" : "h-1.5",
        className,
      )}
      role="presentation"
    >
      {/*
        A barra cresce por scaleX em vez de width: anima na GPU e o valor final
        mora em uma variável, então o keyframe termina exatamente onde deve.
      */}
      <div
        className={cn(
          "barra-preenchida h-full w-full rounded-full",
          cores[tom],
        )}
        style={{ "--fracao": preenchimento } as React.CSSProperties}
      />
    </div>
  );
}
