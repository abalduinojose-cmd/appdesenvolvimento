import { Marca } from "@/components/shell/brand";
import { NavegacaoLateral } from "@/components/shell/sidebar-nav";
import { BarraDeAbas } from "@/components/shell/tab-bar";
import { AlternarTema } from "@/components/shell/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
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

        <div className="flex items-center justify-between gap-2 border-t border-sidebar-border px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Anderson</p>
            <p className="dado-mono truncate text-[10px] text-muted-foreground">
              painel de metas
            </p>
          </div>
          <AlternarTema />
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
