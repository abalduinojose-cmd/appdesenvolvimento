"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAVEGACAO, ehRotaAtiva } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

export function NavegacaoLateral() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-0.5">
      {NAVEGACAO.map((item) => {
        const ativo = ehRotaAtiva(pathname, item.href);
        const Icone = item.icone;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              ativo
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary transition-opacity",
                ativo ? "opacity-100" : "opacity-0",
              )}
            />
            <Icone
              className={cn(
                "size-4 shrink-0",
                ativo ? "text-primary" : "text-muted-foreground",
              )}
            />
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
