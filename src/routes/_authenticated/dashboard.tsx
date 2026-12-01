import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Plus, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { OperationDialog } from "@/components/prn/OperationDialog";
import { operationsQuery, profileQuery, settingsHistoryQuery } from "@/lib/prn-data";
import { dailySeries, formatMoney, formatPct, formatSigned, summarizeDay } from "@/lib/finance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel | Próximo Nível - PRN" },
      { name: "description", content: "Seu painel de banca e metas diárias." },
      { property: "og:title", content: "Painel | Próximo Nível - PRN" },
      { property: "og:description", content: "Seu painel de banca e metas diárias." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery),
      context.queryClient.ensureQueryData(settingsHistoryQuery),
      context.queryClient.ensureQueryData(operationsQuery),
    ]),
  component: Dashboard,
});

const PERIODS = [
  { v: 7, label: "7 dias" },
  { v: 30, label: "30 dias" },
  { v: 90, label: "90 dias" },
] as const;

function Dashboard() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: history } = useSuspenseQuery(settingsHistoryQuery);
  const { data: ops } = useSuspenseQuery(operationsQuery);
  const [period, setPeriod] = useState<number>(30);
  const settings = history[0];
  const now = new Date();

  const summary = useMemo(() => (settings ? summarizeDay(settings, ops) : null), [settings, ops]);
  const series = useMemo(() => {
    if (!settings) return [];
    const from = new Date();
    from.setDate(from.getDate() - (period - 1));
    return dailySeries(settings, ops, from).map((p) => ({ ...p, label: p.day.slice(8, 10) + "/" + p.day.slice(5, 7) }));
  }, [settings, ops, period]);

  const firstName = (profile?.name ?? "Trader").split(" ")[0];
  const dateStr = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  if (!settings || !summary) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <h1 className="text-3xl font-bold">Olá, {firstName}!</h1>
        <p className="mt-3 text-muted-foreground">Para começar, configure sua banca inicial e suas metas diárias.</p>
        <Button asChild size="lg" className="mt-8 bg-gradient-primary shadow-glow">
          <Link to="/configuracoes">Configurar gerenciamento</Link>
        </Button>
      </div>
    );
  }

  const c = settings.currency;
  const s = summary;
  const status = s.goalHit ? "Meta batida" : s.stopHit ? "Stop atingido" : "Em andamento";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm capitalize text-muted-foreground">{dateStr}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Olá, {firstName} 👋</h1>
          <span
            className={cn(
              "mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
              s.goalHit ? "bg-gold/15 text-gold" : s.stopHit ? "bg-loss/15 text-loss" : "bg-primary/15 text-primary-glow",
            )}
          >
            {status}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.v}
                onClick={() => setPeriod(p.v)}
                className={cn("rounded-md px-3 py-1.5 text-xs", period === p.v ? "bg-accent text-foreground" : "text-muted-foreground")}
              >
                {p.label}
              </button>
            ))}
          </div>
          <OperationDialog
            currency={c}
            defaultAmount={s.riskPerOp}
            defaultPayout={settings.payout_pct}
            trigger={
              <Button className="bg-gradient-primary shadow-glow">
                <Plus className="size-4" /> Nova operação
              </Button>
            }
          />
        </div>
      </header>

      {s.goalHit && (
        <div className="animate-rise relative overflow-hidden rounded-2xl border border-gold/40 bg-gold/10 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Trophy className="animate-trophy size-12 shrink-0 text-gold" />
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-bold text-gold">PARABÉNS! META BATIDA! 🏆</h2>
              <p className="mt-1 text-sm text-muted-foreground">Disciplina é o que leva ao próximo nível. Considere encerrar o dia.</p>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <Stat label="Lucro" value={formatSigned(s.dayProfit, c)} />
              <Stat label="Rentabilidade" value={formatPct(s.rentabilityPct, true)} />
              <Stat label="Operações" value={String(s.dayOps)} />
              <Stat label="Horário" value={s.goalHitAt ? new Date(s.goalHitAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-"} />
            </dl>
          </div>
        </div>
      )}

      {s.stopHit && !s.goalHit && (
        <div className="animate-rise flex items-center gap-3 rounded-2xl border border-loss/40 bg-loss/10 p-5">
          <AlertTriangle className="size-6 shrink-0 text-loss" />
          <p className="text-sm">
            <strong className="text-loss">Stop loss atingido.</strong> Você perdeu {formatMoney(Math.abs(s.dayProfit), c)} hoje. Pare por hoje e proteja sua banca.
          </p>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Banca atual" value={formatMoney(s.currentBank, c)} hint={`Início do dia: ${formatMoney(s.dayStartBank, c)}`} highlight />
        <Card
          label="Lucro/Prejuízo do dia"
          value={formatSigned(s.dayProfit, c)}
          tone={s.dayProfit > 0 ? "profit" : s.dayProfit < 0 ? "loss" : undefined}
          hint={`Stop: -${formatMoney(s.stopLimit, c)}`}
        />
        <Card label="Meta diária" value={formatMoney(s.goal, c)} hint={`${formatPct(settings.daily_goal_pct)} da banca do dia`} />
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-muted-foreground">Progresso da meta</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{formatPct(Math.round(s.progressPct))}</p>
          <Progress value={s.progressPct} className="mt-3 h-2 bg-muted [&>div]:bg-gold" />
          <p className="mt-2 text-xs text-muted-foreground">
            {formatMoney(Math.max(0, s.dayProfit), c)} de {formatMoney(s.goal, c)}
          </p>
        </div>
        <Card
          label="Rentabilidade"
          value={formatPct(s.rentabilityPct, true)}
          tone={s.rentabilityPct > 0 ? "profit" : s.rentabilityPct < 0 ? "loss" : undefined}
          hint="Sobre a banca inicial do dia"
        />
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-muted-foreground">Operações hoje</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{s.dayOps}</p>
          <div className="mt-2 flex gap-3 text-xs">
            <span className="text-profit">{s.wins} WIN</span>
            <span className="text-loss">{s.losses} LOSS</span>
            <span className="text-gold">{s.draws} EMPATE</span>
            <span className="ml-auto text-muted-foreground">Acerto {formatPct(Math.round(s.winRate))}</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        <div className="glass rounded-2xl p-5 lg:col-span-3">
          <h2 className="font-semibold">Evolução da banca</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="bankFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={70} domain={["auto", "auto"]} tickFormatter={(v: number) => formatMoney(v, c).replace(/,\d+$/, "")} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} formatter={(v: number) => [formatMoney(v, c), "Banca"]} />
                <Area type="monotone" dataKey="bank" stroke="var(--primary-glow)" strokeWidth={2.5} fill="url(#bankFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="font-semibold">Resultado por dia</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={50} />
                <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} formatter={(v: number) => [formatSigned(v, c), "Resultado"]} />
                <Bar dataKey="profit" radius={[4, 4, 0, 0]}>
                  {series.map((p) => (
                    <Cell key={p.day} fill={p.profit >= 0 ? "var(--profit)" : "var(--loss)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Card({ label, value, hint, tone, highlight }: { label: string; value: string; hint?: string; tone?: "profit" | "loss" | undefined; highlight?: boolean }) {
  return (
    <div className={cn("glass animate-rise rounded-2xl p-5", highlight && "border-primary/40 shadow-glow")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-2 font-display text-3xl font-bold tabular-nums", tone === "profit" && "text-profit", tone === "loss" && "text-loss")}>{value}</p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
