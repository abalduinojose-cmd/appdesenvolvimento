import Link from "next/link";

import { FormularioDeLogin } from "@/components/auth/formulario-de-login";
import { Marca } from "@/components/shell/brand";
import { temSupabase } from "@/lib/supabase/config";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ erro?: string }>;
};

export default async function PaginaDeLogin({ searchParams }: Props) {
  const { erro } = await searchParams;
  const configurado = temSupabase();

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <div
        aria-hidden
        className="atmosfera pointer-events-none fixed inset-0 -z-10"
      />
      <div
        aria-hidden
        className="malha-de-fundo pointer-events-none fixed inset-0 -z-10"
      />

      <div className="surge w-full max-w-sm">
        <Marca className="mb-8" />

        <div className="superficie rounded-2xl border border-border bg-card p-6">
          <p className="rotulo-micro">Acesso</p>
          <h1 className="mt-2.5 font-heading text-2xl font-bold">Entrar</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Você recebe um link de acesso por e-mail. Sem senha.
          </p>

          <div className="mt-6">
            {configurado ? (
              <FormularioDeLogin
                erroInicial={
                  erro === "link"
                    ? "Esse link expirou ou já foi usado. Peça outro."
                    : undefined
                }
              />
            ) : (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                O Supabase ainda não está configurado neste ambiente, então o
                painel segue rodando com a base local e sem login. Preencha as
                variáveis do <span className="dado-mono">.env.local</span> para
                ligar o acesso por e-mail.
              </p>
            )}
          </div>
        </div>

        {!configurado && (
          <p className="mt-6 text-center text-sm">
            <Link href="/today" className="text-primary hover:underline">
              Ir para o check-in
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
