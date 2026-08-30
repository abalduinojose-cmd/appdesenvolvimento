import { cn } from "@/lib/utils";

export function Secao({
  titulo,
  descricao,
  acoes,
  children,
  className,
}: {
  titulo: string;
  descricao?: string;
  acoes?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card p-4 lg:p-5",
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-semibold">{titulo}</h2>
          {descricao && (
            <p className="mt-0.5 text-xs text-muted-foreground">{descricao}</p>
          )}
        </div>
        {acoes && <div className="text-xs text-muted-foreground">{acoes}</div>}
      </div>
      {children}
    </section>
  );
}
