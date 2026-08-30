import { Marca } from "@/components/shell/brand";
import { BotaoDeSair } from "@/components/shell/sair";
import { NavegacaoLateral } from "@/components/shell/sidebar-nav";
import { BarraDeAbas } from "@/components/shell/tab-bar";
import { AlternarTema } from "@/components/shell/theme-toggle";
import { temSupabase } from "@/lib/supabase/config";
import { clienteDeServidor } from "@/lib/supabase/server";

/** Quem está logado, quando existe login. */
async function identidade(): Promise<{ nome: string; detalhe: string }> {
  if (!temSupabase()) return { nome: "Anderson", detalhe: "sessão local" };

  const supabase = await clienteDeServidor();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? "";

  return {
    nome: email ? email.split("@")[0]! : "Conta",
    detalhe: email || "sessão ativa",
  };
}

export async function AppShell({ children }: { children: React.ReactNode }) {
  const usuario = await identidade();

  return (
    <div className="min-h-dvh">
      {/* duas camadas: a luz que dá profundidade e a malha que dá contexto */}
      <div
        aria-hidden
        className="atmosfera pointer-events-none fixed inset-0 -z-10"
      />
      <div
        aria-hidden
        className="malha-de-fundo pointer-events-none fixed inset-0 -z-10"
      />

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-62 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="px-5 py-5">
          <Marca />
        </div>

        <div className="flex-1 overflow-y-auto px-3">
          <NavegacaoLateral />
        </div>

        <div className="flex items-center justify-between gap-1 border-t border-sidebar-border px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{usuario.nome}</p>
            <p className="dado-mono truncate text-[10px] text-muted-foreground">
              {usuario.detalhe}
            </p>
          </div>
          <AlternarTema />
          {temSupabase() && <BotaoDeSair />}
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Marca />
        <AlternarTema />
      </header>

      <div className="lg:pl-62">
        <main className="px-4 pt-5 pb-24 lg:px-8 lg:pt-8 lg:pb-12">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <BarraDeAbas />
    </div>
  );
}
