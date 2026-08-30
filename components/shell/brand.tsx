import { cn } from "@/lib/utils";

export function Marca({
  className,
  compacta = false,
}: {
  className?: string;
  compacta?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-primary text-primary-foreground">
        <svg
          viewBox="0 0 24 24"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 18 L10 11 L14 15 L20 6" />
        </svg>
      </span>
      {!compacta && (
        <span className="leading-none">
          <span className="block font-heading text-[15px] font-semibold tracking-tight">
            Painel
          </span>
          <span className="block text-[11px] text-muted-foreground">
            metas e finanças
          </span>
        </span>
      )}
    </div>
  );
}
