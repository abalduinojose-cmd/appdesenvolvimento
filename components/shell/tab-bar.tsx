"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAVEGACAO, ehRotaAtiva } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

export function BarraDeAbas() {
  const pathname = usePathname();

  return (
    <nav className="area-segura-b fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar/95 backdrop-blur lg:hidden">
      <ul className="grid grid-cols-5">
        {NAVEGACAO.map((item) => {
          const ativo = ehRotaAtiva(pathname, item.href);
          const Icone = item.icone;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                  ativo ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-0 h-0.5 w-9 rounded-full bg-primary transition-opacity",
                    ativo ? "opacity-100" : "opacity-0",
                  )}
                />
                <Icone className="size-5" />
                {item.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
