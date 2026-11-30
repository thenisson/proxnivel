import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, ShieldCheck, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/prn/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Próximo Nível - PRN | Gestão de banca para traders" },
      { name: "description", content: "Controle sua banca, defina metas diárias e acompanhe sua evolução em opções binárias." },
      { property: "og:title", content: "Próximo Nível - PRN" },
      { property: "og:description", content: "Controle sua banca, defina metas diárias e acompanhe sua evolução em opções binárias." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Target, title: "Metas diárias", text: "Meta e stop calculados sobre a banca do início do dia." },
  { icon: BarChart3, title: "Evolução real", text: "Gráficos da sua banca, dia após dia." },
  { icon: ShieldCheck, title: "Disciplina", text: "Alertas de stop loss e risco por operação." },
  { icon: Trophy, title: "Meta batida", text: "Comemore cada conquista e saiba a hora certa de parar." },
];

function Index() {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <Button asChild variant="ghost">
          <Link to="/auth">Entrar</Link>
        </Button>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <span className="animate-rise rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-gold">
          Gestão de capital profissional
        </span>
        <h1 className="animate-rise mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
          Leve sua banca ao <span className="text-gradient">próximo nível</span>
        </h1>
        <p className="animate-rise mt-5 max-w-xl text-lg text-muted-foreground">
          Registre suas operações, siga suas metas e veja sua evolução com a clareza de uma plataforma financeira premium.
        </p>
        <div className="animate-rise mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="bg-gradient-primary shadow-glow">
            <Link to="/auth">Começar agora</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/dashboard">Ir para o painel</Link>
          </Button>
        </div>
        <div className="mt-16 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass rounded-2xl p-5 text-left">
              <f.icon className="size-5 text-primary-glow" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
