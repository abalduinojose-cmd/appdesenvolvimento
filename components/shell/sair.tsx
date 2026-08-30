"use client";

import { LogOut } from "lucide-react";
import { useTransition } from "react";

import { sair } from "@/actions/auth";
import { cn } from "@/lib/utils";

export function BotaoDeSair({ className }: { className?: string }) {
  const [pendente, iniciar] = useTransition();

  return (
    <button
      type="button"
      aria-label="Sair da conta"
      disabled={pendente}
      onClick={() => iniciar(async () => void (await sair()))}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        className,
      )}
    >
      <LogOut className="size-4" />
    </button>
  );
}
