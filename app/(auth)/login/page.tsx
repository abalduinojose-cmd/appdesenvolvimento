import Link from "next/link";

import { Marca } from "@/components/shell/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata = { title: "Entrar" };

export default function PaginaDeLogin() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <div
        aria-hidden
        className="atmosfera pointer-events-none fixed inset-0 -z-10"
      />

      <div className="w-full max-w-sm">
        <Marca className="mb-7" />

        <div className="rounded-2xl border border-border bg-card p-6">
          <h1 className="font-heading text-xl font-semibold">Entrar</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Você recebe um link de acesso por e-mail. Sem senha.
          </p>

          <div className="mt-5 space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              disabled
            />
          </div>

          <Button className="mt-4 w-full" disabled>
            Enviar link de acesso
          </Button>

          <p className="mt-4 text-xs text-muted-foreground">
            A autenticação entra junto com o Supabase, na última fase. Enquanto
            isso o painel roda com a base local.
          </p>
        </div>

        <p className="mt-5 text-center text-sm">
          <Link href="/" className="text-primary hover:underline">
            Ir para o painel
          </Link>
        </p>
      </div>
    </main>
  );
}
