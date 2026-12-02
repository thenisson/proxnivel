import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { History, LayoutDashboard, LogOut, Settings2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/prn/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AppShell,
});

const NAV = [
  { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { to: "/operacoes", label: "Operações", icon: History },
  { to: "/ranking", label: "Ranking", icon: Trophy },
  { to: "/configuracoes", label: "Gerenciamento", icon: Settings2 },
] as const;

function AppShell() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur md:h-screen md:flex-col md:items-stretch md:justify-start md:border-b-0 md:border-r md:bg-sidebar/60 md:p-5">
        <Logo />
        <Button variant="ghost" size="icon" className="md:hidden" onClick={signOut} aria-label="Sair">
          <LogOut className="size-4" />
        </Button>
        <nav className="mt-10 hidden flex-col gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              activeProps={{ className: "bg-sidebar-accent text-foreground" }}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <Button variant="ghost" className="mt-auto hidden justify-start gap-3 text-muted-foreground md:flex" onClick={signOut}>
          <LogOut className="size-4" /> Sair
        </Button>
      </aside>
      <main className="min-w-0 px-4 pb-28 pt-6 sm:px-8 md:pb-10">
        <Outlet />
      </main>
      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-2xl border border-border bg-background/90 p-1.5 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] text-muted-foreground"
            activeProps={{ className: "bg-accent text-foreground" }}
          >
            <n.icon className="size-4" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
