export function CabecalhoDaPagina({
  kicker,
  titulo,
  descricao,
  acoes,
}: {
  /** Rótulo curto em mono acima do título, a voz do painel de instrumento. */
  kicker?: string;
  titulo: string;
  descricao?: string;
  acoes?: React.ReactNode;
}) {
  return (
    <div className="surge mb-7 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {kicker && <p className="rotulo-micro mb-2.5">{kicker}</p>}
        <h1 className="font-heading text-[32px] leading-none font-bold first-letter:uppercase lg:text-[40px]">
          {titulo}
        </h1>
        {descricao && (
          <p className="mt-2.5 text-sm text-muted-foreground">{descricao}</p>
        )}
      </div>
      {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
    </div>
  );
}
