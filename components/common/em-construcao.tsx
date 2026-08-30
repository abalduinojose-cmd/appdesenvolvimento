import { Badge } from "@/components/ui/badge";

export function EmConstrucao({
  fase,
  itens,
}: {
  fase: string;
  itens: readonly string[];
}) {
  return (
    <section className="rounded-xl border border-dashed border-border bg-card/60 p-5">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="font-normal">
          {fase}
        </Badge>
        <span className="text-sm text-muted-foreground">
          o que entra nesta tela
        </span>
      </div>
      <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
        {itens.map((item) => (
          <li key={item} className="flex gap-2">
            <span
              aria-hidden
              className="mt-2 size-1 shrink-0 rounded-full bg-current text-primary"
            />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
