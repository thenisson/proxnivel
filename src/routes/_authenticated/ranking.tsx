import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Flame, RefreshCw, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LevelBadge, RankAvatar } from "@/components/prn/RankIdentity";
import { RankingProfileDialog } from "@/components/prn/RankingProfileDialog";
import { LEVELS, rankingQuery, type Participant } from "@/lib/gamification-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ranking")({
  head: () => ({ meta: [
    { title: "Ranking de consistência | Próximo Nível - PRN" },
    { name: "description", content: "Quem vai pro próximo nível? Ranking de disciplina, dias positivos e evolução dos participantes PRN." },
    { property: "og:title", content: "Quem vai pro próximo nível? | PRN" },
    { property: "og:description", content: "Acompanhe o TOP 10, sua posição e sua evolução por consistência operacional." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(rankingQuery),
  component: Ranking,
});

const number = (value: number) => value.toLocaleString("pt-BR");
const RESULT = { win: { label: "WIN", tone: "text-profit", points: "+100" }, loss: { label: "LOSS", tone: "text-loss", points: "−50" }, draw: { label: "BE", tone: "text-gold", points: "+20" } };

function Ranking() {
  const { data, isFetching, isRefetchError } = useSuspenseQuery(rankingQuery);
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const participants = data.participants;
  const me = participants.find((p) => p.is_me);
  const podium = participants.slice(0, 3);
  const pages = Math.max(1, Math.ceil(participants.length / 20));
  const activePage = Math.min(page, pages - 1);
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-gold"><Trophy className="size-4" /> Ranking PRN</p>
          <h1 className="max-w-2xl font-display text-2xl font-bold sm:text-3xl">QUEM VAI PRO PRÓXIMO NÍVEL?</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">Os 10 participantes que estão demonstrando mais consistência e disciplina.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {me && <RankingProfileDialog participant={me} />}
          <Button variant="outline" size="icon" title="Atualizar ranking" aria-label="Atualizar ranking" disabled={isFetching} onClick={() => qc.invalidateQueries({ queryKey: ["consistency-ranking"] })}><RefreshCw className={cn("size-4", isFetching && "animate-spin motion-reduce:animate-none")} /></Button>
        </div>
      </header>

      {isRefetchError && <p role="alert" className="text-sm text-loss">Não foi possível atualizar o ranking. Exibindo a última classificação disponível.</p>}

      <Tabs defaultValue="top10">
        <TabsList className="mb-6"><TabsTrigger value="top10">TOP 10</TabsTrigger><TabsTrigger value="all">Classificação</TabsTrigger><TabsTrigger value="evolution">Minha evolução</TabsTrigger></TabsList>
        <TabsContent value="top10" className="space-y-6">
          <section aria-label="Três primeiros colocados" className="grid gap-4 md:grid-cols-3">
            {podium.map((p) => <Podium key={p.position} participant={p} />)}
          </section>
          {participants.length === 0 ? <p className="py-10 text-center text-muted-foreground">Ainda não há participantes.</p> : participants.length > 3 && <RankList participants={participants.slice(3, 10)} />}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>{number(participants.length)} participantes · Atualizado às {new Date(data.updated_at).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}</span>
            <span>Horário de Brasília · Dia atual em andamento</span>
          </div>
        </TabsContent>
        <TabsContent value="all" className="space-y-4">
          <h2 className="text-lg font-semibold">Classificação geral <span className="text-sm font-normal text-muted-foreground">({number(participants.length)})</span></h2>
          <RankList participants={participants.slice(activePage * 20, activePage * 20 + 20)} />
          {pages > 1 && <div className="flex items-center justify-end gap-3"><Button variant="outline" size="icon" aria-label="Página anterior" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><ChevronLeft /></Button><span className="text-xs text-muted-foreground">{activePage + 1} / {pages}</span><Button variant="outline" size="icon" aria-label="Próxima página" disabled={activePage + 1 >= pages} onClick={() => setPage(activePage + 1)}><ChevronRight /></Button></div>}
        </TabsContent>
        <TabsContent value="evolution" className="space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-semibold">Caminho até Mestre</h2>
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LEVELS.map((level) => <li key={level.name} className="flex items-center gap-4 border-b border-border py-4"><LevelBadge level={level.name} className="min-w-24 text-sm" /><div><p className={cn("font-display font-bold tabular-nums", me && me.points >= level.points ? "text-foreground" : "text-muted-foreground")}>{number(level.points)} pts</p><p className="mt-1 text-xs text-muted-foreground">{level.days} {level.days === 1 ? "dia WIN" : "dias WIN"} · referência</p></div></li>)}
            </ol>
          </section>
          <section>
            <h2 className="mb-4 text-lg font-semibold">Seus resultados diários</h2>
            {data.my_days.length === 0 ? <p className="border-y border-border py-8 text-sm text-muted-foreground">Você ainda não tem dias operados.</p> : <ol className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{data.my_days.slice(-90).reverse().map((day) => <li key={day.day} className="flex items-center justify-between gap-3 border-b border-border py-3 text-sm"><span className="text-muted-foreground">{day.day.split("-").reverse().join("/")}{day.day === data.as_of && <span className="ml-2 text-xs">Hoje</span>}</span><span className={cn("font-semibold", RESULT[day.outcome].tone)}>{RESULT[day.outcome].label}</span><span className="w-14 text-right tabular-nums">{RESULT[day.outcome].points}</span></li>)}</ol>}
          </section>
        </TabsContent>
      </Tabs>

      {me && <section aria-label="Sua posição e evolução" className="border-y border-border py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3"><RankAvatar participant={me} className="size-12" /><div className="min-w-0"><p className="text-xs text-muted-foreground">Sua posição</p><h2 className="mt-1 font-display text-xl font-bold">{me.position}º lugar <span className="font-normal text-muted-foreground">·</span> {number(me.points)} pts</h2><LevelBadge level={me.level} className="mt-1" /></div></div>
          <div className="flex gap-6 text-sm"><div><p className="flex items-center gap-1.5 text-profit"><Flame className="size-4" /><strong>{me.current_streak}</strong> dias WIN</p><p className="mt-1 text-xs text-muted-foreground">Sequência atual</p></div><div><p className="font-semibold">{me.best_streak} dias WIN</p><p className="mt-1 text-xs text-muted-foreground">Maior sequência</p></div></div>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div><div className="mb-3 flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2"><Target className="size-4 text-gold" />{me.next_level ? `Próximo nível: ${me.next_level}` : "MESTRE · Nível máximo"}</span><span className="shrink-0 text-xs text-muted-foreground">{me.next_level ? `${number(me.remaining)} pts restantes` : "10.000+ pts"}</span></div><Progress value={me.progress} className="h-2 [&>div]:bg-gold" aria-label="Progresso até o próximo nível" /><p className="mt-2 text-right text-xs text-muted-foreground">{number(me.progress)}%</p></div>
          <dl className="grid grid-cols-4 gap-2 text-center"><Metric label="Dias WIN" value={me.wins} tone="text-profit" /><Metric label="Dias LOSS" value={me.losses} tone="text-loss" /><Metric label="Dias BE" value={me.draws} tone="text-gold" /><Metric label="Dias operados" value={me.operated_days} /></dl>
        </div>
      </section>}
      <blockquote className="max-w-2xl border-l-2 border-gold pl-4 text-sm leading-relaxed text-muted-foreground">“Não vence quem ganha mais em um único dia. Vence quem consegue manter a consistência ao longo do tempo.”</blockquote>
    </div>
  );
}

function Podium({ participant: p }: { participant: Participant }) {
  const tone = p.position === 1 ? "text-gold" : p.position === 2 ? "text-silver" : "text-bronze";
  const border = p.position === 1 ? "border-gold/40" : p.position === 2 ? "border-silver/30" : "border-bronze/30";
  return (
    <article className={cn("relative rounded-lg border bg-card p-5", border)}>
      <div className="flex items-center justify-between"><span className={cn("flex items-center gap-2 text-sm font-semibold", tone)}><Trophy className="size-4" />{p.position}º lugar</span>{p.is_me && <span className="text-xs text-muted-foreground">Você</span>}</div>
      <div className="mt-5 flex min-w-0 items-center gap-3"><RankAvatar participant={p} className="size-14" /><div className="min-w-0"><h2 className="break-words font-semibold">{p.name}</h2><LevelBadge level={p.level} className="mt-1" /></div></div>
      <p className={cn("mt-5 font-display text-3xl font-bold tabular-nums", tone)}>{number(p.points)} <span className="text-xs font-normal text-muted-foreground">pts</span></p>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center"><Metric label="WIN" value={p.wins} tone="text-profit" /><Metric label="LOSS" value={p.losses} tone="text-loss" /><Metric label="BE" value={p.draws} tone="text-gold" /></dl>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Flame className="size-3.5 text-profit" />{p.current_streak} dias WIN consecutivos</p>
    </article>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return <div><dd className={cn("font-display text-xl font-bold tabular-nums", tone)}>{number(value)}</dd><dt className="mt-1 text-[11px] text-muted-foreground">{label}</dt></div>;
}

function RankList({ participants }: { participants: Participant[] }) {
  return <ol aria-label="Participantes classificados" className="divide-y divide-border border-y border-border">{participants.map((p) => <li key={p.position} className={cn("grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 py-4 sm:gap-4", p.is_me && "bg-primary/5")}><span className="text-center font-display text-sm font-bold text-muted-foreground">{p.position}º</span><div className="flex min-w-0 items-center gap-3"><RankAvatar participant={p} /><div className="min-w-0"><p className="break-words text-sm font-semibold">{p.name}{p.is_me && <span className="ml-2 text-xs font-normal text-gold">Você</span>}</p><LevelBadge level={p.level} className="mt-1" /><p className="mt-1 text-[11px] text-muted-foreground">{p.wins} WIN · {p.losses} LOSS · {p.draws} BE</p></div></div><div className="text-right"><p className="font-display text-lg font-bold tabular-nums">{number(p.points)} <span className="text-[11px] font-normal text-muted-foreground">pts</span></p><p className="mt-1 flex items-center justify-end gap-1 text-xs text-profit"><Flame className="size-3" />{p.current_streak} dias</p></div></li>)}</ol>;
}