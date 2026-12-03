import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Crown, Flame, LockKeyhole, Minus, RefreshCw, Sparkles, Star, Target, TrendingDown, TrendingUp, Trophy, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LevelBadge, LevelEmblem, RankAvatar } from "@/components/prn/RankIdentity";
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
const RESULT = {
  win: { label: "WIN", tone: "text-profit", surface: "border-profit/20 bg-profit/10", points: "+100", icon: TrendingUp },
  loss: { label: "LOSS", tone: "text-loss", surface: "border-loss/20 bg-loss/10", points: "−50", icon: TrendingDown },
  draw: { label: "BE", tone: "text-gold", surface: "border-gold/20 bg-gold/10", points: "+20", icon: Minus },
};

function Ranking() {
  const { data, isFetching, isRefetchError } = useSuspenseQuery(rankingQuery);
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const participants = data.participants;
  const me = participants.find((p) => p.is_me);
  const podium = [2, 1, 3].map((position) => participants.find((p) => p.position === position)).filter((p): p is Participant => p !== undefined);
  const pages = Math.max(1, Math.ceil(participants.length / 20));
  const activePage = Math.min(page, pages - 1);

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold"><Sparkles className="size-4" /> Central de consistência</p>
          <h1 className="max-w-2xl font-display text-3xl font-black leading-[1.05] tracking-tight sm:text-4xl">QUEM VAI PRO<br /><span className="text-gold">PRÓXIMO NÍVEL?</span></h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Sua disciplina vira progresso. Suba de nível, mantenha sua sequência e avance um dia de cada vez.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {me && <RankingProfileDialog participant={me} />}
          <Button variant="outline" size="icon" className="rounded-xl" title="Atualizar ranking" aria-label="Atualizar ranking" disabled={isFetching} onClick={() => qc.invalidateQueries({ queryKey: ["consistency-ranking"] })}><RefreshCw className={cn("size-4", isFetching && "animate-spin motion-reduce:animate-none")} /></Button>
        </div>
      </header>

      {isRefetchError && <p role="alert" className="rounded-xl border border-loss/30 bg-loss/10 p-3 text-sm text-loss">Não foi possível atualizar o ranking. Exibindo a última classificação disponível.</p>}

      {me && <JourneyHero participant={me} />}

      <Tabs defaultValue="top10">
        <TabsList className="grid h-auto w-full grid-cols-3 rounded-2xl border border-border bg-card/70 p-1.5">
          <TabsTrigger value="top10" className="gap-2 rounded-xl py-2.5 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Trophy className="size-4" />TOP 10</TabsTrigger>
          <TabsTrigger value="all" className="gap-2 rounded-xl py-2.5 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Users className="size-4" /><span className="hidden min-[420px]:inline">Classificação</span><span className="min-[420px]:hidden">Geral</span></TabsTrigger>
          <TabsTrigger value="evolution" className="gap-2 rounded-xl py-2.5 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Zap className="size-4" /><span className="hidden min-[420px]:inline">Minha jornada</span><span className="min-[420px]:hidden">Jornada</span></TabsTrigger>
        </TabsList>

        <TabsContent value="top10" className="space-y-7 pt-2">
          <section aria-label="Três primeiros colocados">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-widest text-gold">Elite da consistência</p><h2 className="mt-1 font-display text-xl font-bold">Pódio da disciplina</h2></div>
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><Star className="size-3.5 text-gold" />Cada ponto conta</span>
            </div>
            {podium.length > 0 ? <div className="flex flex-col gap-4 md:grid md:grid-cols-3 md:items-end md:pt-5">{podium.map((p) => <Podium key={p.position} participant={p} />)}</div> : <EmptyRanking />}
          </section>
          {participants.length > 3 && <section aria-label="Demais participantes do top 10"><h2 className="mb-3 font-display text-lg font-bold">A disputa continua</h2><RankList participants={participants.slice(3, 10)} /></section>}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{number(participants.length)} participantes · Atualizado às {new Date(data.updated_at).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />Horário de Brasília · Dia atual em andamento</span>
          </div>
        </TabsContent>

        <TabsContent value="all" className="space-y-5 pt-2">
          <div><p className="text-xs font-bold uppercase tracking-widest text-gold">Todos na mesma jornada</p><h2 className="mt-1 font-display text-xl font-bold">Classificação geral <span className="text-sm font-normal text-muted-foreground">({number(participants.length)})</span></h2></div>
          {participants.length > 0 ? <RankList participants={participants.slice(activePage * 20, activePage * 20 + 20)} /> : <EmptyRanking />}
          {pages > 1 && <div className="flex items-center justify-end gap-3"><Button variant="outline" size="icon" className="rounded-xl" aria-label="Página anterior" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><ChevronLeft /></Button><span className="text-xs font-semibold text-muted-foreground">{activePage + 1} / {pages}</span><Button variant="outline" size="icon" className="rounded-xl" aria-label="Próxima página" disabled={activePage + 1 >= pages} onClick={() => setPage(activePage + 1)}><ChevronRight /></Button></div>}
        </TabsContent>

        <TabsContent value="evolution" className="space-y-10 pt-2">
          <LevelJourney me={me} />
          <section>
            <div className="mb-5"><p className="text-xs font-bold uppercase tracking-widest text-gold">Um dia de cada vez</p><h2 className="mt-1 font-display text-xl font-bold">Seu histórico de resultados</h2><p className="mt-1 text-sm text-muted-foreground">Cada registro representa o consolidado de um dia operado.</p></div>
            {data.my_days.length === 0 ? <div className="rounded-3xl border border-dashed border-border bg-card/50 px-6 py-10 text-center"><CalendarDays className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 font-semibold">Sua trilha começa no primeiro dia operado.</p><p className="mt-1 text-sm text-muted-foreground">Os resultados dos seus dias aparecerão aqui.</p></div> : <ol className="grid gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">{data.my_days.slice(-90).reverse().map((day) => <ResultDay key={day.day} day={day} isToday={day.day === data.as_of} />)}</ol>}
          </section>
        </TabsContent>
      </Tabs>

      <blockquote className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gold/5 p-5 pl-6 text-sm leading-relaxed text-muted-foreground"><Sparkles className="absolute right-5 top-5 size-10 text-gold/20" /><span className="mb-2 block text-xs font-bold uppercase tracking-widest text-gold">Lembrete PRN</span>“Não vence quem ganha mais em um único dia. Vence quem consegue manter a consistência ao longo do tempo.”</blockquote>
    </div>
  );
}

function JourneyHero({ participant: me }: { participant: Participant }) {
  return (
    <section aria-label="Sua posição e evolução" className="rank-hero shadow-rank relative overflow-hidden rounded-[2rem] border border-primary/25 p-5 sm:p-7">
      <div className="rank-dot-grid pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-40" />
      <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)] lg:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <LevelEmblem level={me.level} className="animate-badge-float size-20 rounded-[1.65rem] sm:size-24" iconClassName="size-10 sm:size-12" />
              <span className="absolute -bottom-2 -right-2 rounded-full border-2 border-card bg-primary px-2 py-0.5 font-display text-[11px] font-black text-primary-foreground">#{me.position}</span>
            </div>
            <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">Sua jornada</p><div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="font-display text-2xl font-black sm:text-3xl">{me.level}</h2><LevelBadge level={me.level} className="sm:hidden" /></div><p className="mt-1 truncate text-sm text-muted-foreground">{me.name}</p></div>
          </div>
          <div className="mt-7 flex items-end justify-between gap-3">
            <div><p className="font-display text-4xl font-black tabular-nums text-gold sm:text-5xl">{number(me.points)} <span className="text-sm font-bold text-muted-foreground">PONTOS</span></p><p className="mt-1 text-xs text-muted-foreground">{me.position}º lugar no ranking geral</p></div>
            {me.next_level && <LevelEmblem level={me.next_level} className="hidden size-12 rounded-xl opacity-70 sm:inline-flex" iconClassName="size-6" />}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="flex items-center gap-1.5 font-semibold"><Target className="size-4 text-gold" />{me.next_level ? `Rumo a ${me.next_level}` : "Nível máximo alcançado"}</span><span className="shrink-0 font-bold text-gold">{number(me.progress)}%</span></div>
            <Progress value={me.progress} className="h-3.5 rounded-full border border-border bg-background/60 p-0.5 [&>div]:rounded-full [&>div]:bg-gold" aria-label="Progresso até o próximo nível" />
            <p className="mt-2 text-xs text-muted-foreground">{me.next_level ? `Faltam ${number(me.remaining)} pontos para desbloquear ${me.next_level}.` : "Você chegou ao nível Mestre. Continue construindo sua consistência."}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 rounded-2xl border border-gold/25 bg-background/45 p-4 backdrop-blur-sm"><div className="flex items-center gap-4"><span className="flex size-12 items-center justify-center rounded-2xl bg-gold/15 text-gold"><Flame className="size-7" fill="currentColor" /></span><div><p className="font-display text-2xl font-black">{me.current_streak} <span className="text-sm font-bold">dias WIN</span></p><p className="text-xs text-muted-foreground">Sequência atual</p></div></div></div>
          <HeroStat label="Melhor sequência" value={`${me.best_streak} dias`} icon={Trophy} />
          <HeroStat label="Dias operados" value={number(me.operated_days)} icon={CalendarDays} />
          <div className="col-span-2 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-background/35 p-3"><Metric label="WIN" value={me.wins} tone="text-profit" /><Metric label="LOSS" value={me.losses} tone="text-loss" /><Metric label="BE" value={me.draws} tone="text-gold" /></div>
        </div>
      </div>
    </section>
  );
}

function HeroStat({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Trophy }) {
  return <div className="rounded-2xl border border-border bg-background/35 p-3.5 backdrop-blur-sm"><Icon className="size-4 text-muted-foreground" /><p className="mt-2 font-display text-lg font-bold tabular-nums">{value}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{label}</p></div>;
}

function Podium({ participant: p }: { participant: Participant }) {
  const first = p.position === 1;
  const tone = first ? "text-gold" : p.position === 2 ? "text-silver" : "text-bronze";
  const border = first ? "border-gold/45 bg-gold/5" : p.position === 2 ? "border-silver/30 bg-silver/5" : "border-bronze/30 bg-bronze/5";
  const avatarBorder = first ? "border-gold" : p.position === 2 ? "border-silver" : "border-bronze";
  return (
    <article className={cn("animate-rise relative overflow-hidden rounded-[1.75rem] border p-5 text-center transition-transform duration-300 hover:-translate-y-1", border, first && "order-first shadow-rank md:order-none md:-translate-y-5 md:hover:-translate-y-6")}>
      {first && <div className="rank-dot-grid pointer-events-none absolute inset-0 opacity-30" />}
      <div className="relative">
        <div className="flex items-center justify-between"><span className={cn("inline-flex items-center gap-1.5 rounded-full bg-background/50 px-3 py-1 text-xs font-black", tone)}><Trophy className="size-3.5" />{p.position}º LUGAR</span>{p.is_me && <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground">VOCÊ</span>}</div>
        <div className="relative mx-auto mt-5 w-fit">
          {first && <Crown className="absolute -top-6 left-1/2 size-8 -translate-x-1/2 -rotate-6 text-gold" fill="currentColor" />}
          <RankAvatar participant={p} className={cn("size-20 border-4 bg-card", avatarBorder, first && "size-24")} />
          <span className={cn("absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-card bg-card font-display text-xs font-black", tone)}>{p.position}</span>
        </div>
        <h3 className="mt-4 break-words font-display text-lg font-bold">{p.name}</h3>
        <div className="mt-2 flex justify-center"><LevelBadge level={p.level} /></div>
        <p className={cn("mt-5 font-display text-4xl font-black tabular-nums", tone)}>{number(p.points)} <span className="text-xs font-bold text-muted-foreground">PTS</span></p>
        <dl className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-background/35 px-2 py-3"><Metric label="WIN" value={p.wins} tone="text-profit" /><Metric label="LOSS" value={p.losses} tone="text-loss" /><Metric label="BE" value={p.draws} tone="text-gold" /></dl>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Flame className="size-4 text-profit" /><strong className="text-foreground">{p.current_streak} dias WIN</strong> consecutivos</p>
      </div>
    </article>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return <div><dd className={cn("font-display text-xl font-black tabular-nums", tone)}>{number(value)}</dd><dt className="mt-0.5 text-[10px] font-semibold text-muted-foreground">{label}</dt></div>;
}

function RankList({ participants }: { participants: Participant[] }) {
  return <ol aria-label="Participantes classificados" className="space-y-2.5">{participants.map((p) => <li key={p.position} className={cn("grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-border bg-card/70 p-3 transition-colors hover:border-primary/30 sm:gap-4 sm:p-4", p.is_me && "border-primary/40 bg-primary/10")}><span className={cn("flex size-9 items-center justify-center rounded-xl bg-secondary font-display text-xs font-black text-muted-foreground", p.position <= 3 && "bg-gold/10 text-gold")}>{p.position}º</span><div className="flex min-w-0 items-center gap-3"><RankAvatar participant={p} className="size-11 shrink-0" /><div className="min-w-0"><p className="break-words text-sm font-bold">{p.name}{p.is_me && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[9px] text-primary-foreground">VOCÊ</span>}</p><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"><LevelBadge level={p.level} /><span className="text-[10px] text-muted-foreground">{p.wins} WIN · {p.losses} LOSS · {p.draws} BE</span></div></div></div><div className="text-right"><p className="font-display text-lg font-black tabular-nums">{number(p.points)} <span className="text-[10px] font-bold text-muted-foreground">PTS</span></p><p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-profit"><Flame className="size-3" />{p.current_streak} dias</p></div></li>)}</ol>;
}

function LevelJourney({ me }: { me: Participant | undefined }) {
  return (
    <section>
      <div className="mb-7 text-center"><p className="text-xs font-bold uppercase tracking-widest text-gold">Seu mapa de evolução</p><h2 className="mt-1 font-display text-2xl font-black">Trilha até Mestre</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">Acumule pontos com consistência e desbloqueie cada conquista. Os dias WIN são apenas uma referência visual.</p></div>
      <ol className="relative mx-auto max-w-3xl space-y-5 py-2 before:absolute before:bottom-10 before:left-7 before:top-10 before:w-1 before:-translate-x-1/2 before:rounded-full before:bg-secondary md:before:left-1/2">
        {LEVELS.map((level, index) => {
          const unlocked = me ? me.points >= level.points : false;
          const current = me?.level === level.name;
          const remaining = Math.max(0, level.points - (me?.points ?? 0));
          return (
            <li key={level.name} aria-current={current ? "step" : undefined} className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 md:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] md:gap-0">
              <div className="z-10 md:col-start-2 md:row-start-1 md:mx-auto"><LevelEmblem level={level.name} className={cn("size-14 rounded-2xl border-4 border-background", current && "animate-badge-float border-gold/60", !unlocked && "opacity-55 saturate-50")} iconClassName="size-6" /></div>
              <article className={cn("rounded-2xl border bg-card p-4", current ? "border-gold/45 bg-gold/5 shadow-rank" : unlocked ? "border-profit/25" : "border-border", index % 2 === 0 ? "md:col-start-1" : "md:col-start-3", "md:row-start-1")}>
                <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><LevelBadge level={level.name} />{current && <span className="text-[10px] font-bold uppercase tracking-wider text-gold">Você está aqui</span>}</div><p className="mt-3 font-display text-xl font-black tabular-nums">{number(level.points)} <span className="text-xs text-muted-foreground">pontos</span></p></div><span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", unlocked ? "bg-profit/15 text-profit" : "bg-secondary text-muted-foreground")}>{unlocked ? <Check className="size-4" strokeWidth={3} /> : <LockKeyhole className="size-3.5" />}</span></div>
                <p className="mt-2 text-xs text-muted-foreground">{current ? "Continue assim para conquistar o próximo nível." : unlocked ? "Nível conquistado. Que evolução!" : `Faltam ${number(remaining)} pontos para desbloquear.`}</p>
                <p className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground"><Flame className="mr-1 inline size-3.5 text-gold" />Referência: {level.days} {level.days === 1 ? "dia WIN" : "dias WIN"}</p>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ResultDay({ day, isToday }: { day: { day: string; outcome: "win" | "loss" | "draw" }; isToday: boolean }) {
  const result = RESULT[day.outcome];
  const Icon = result.icon;
  return <li className={cn("flex items-center gap-3 rounded-2xl border p-3.5", result.surface)}><span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/40", result.tone)}><Icon className="size-5" /></span><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">{day.day.split("-").reverse().join("/")}{isToday && <span className="ml-2 rounded-full bg-background/50 px-2 py-0.5 text-[9px] font-bold text-foreground">HOJE</span>}</p><p className={cn("mt-0.5 text-sm font-black", result.tone)}>{result.label}</p></div><span className={cn("font-display text-sm font-black tabular-nums", result.tone)}>{result.points}</span></li>;
}

function EmptyRanking() {
  return <div className="rounded-3xl border border-dashed border-border bg-card/50 px-6 py-12 text-center"><Trophy className="mx-auto size-10 text-gold" /><p className="mt-4 font-display text-lg font-bold">O pódio está esperando pelos primeiros resultados.</p><p className="mt-2 text-sm text-muted-foreground">Os participantes aparecem aqui conforme constroem sua consistência.</p></div>;
}
