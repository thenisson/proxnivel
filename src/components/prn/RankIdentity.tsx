import { Award, Crown, Diamond, Medal, Shield, Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Participant } from "@/lib/gamification-data";
import { cn } from "@/lib/utils";

const LEVEL_STYLE = {
  Iniciante: { icon: Shield, tone: "text-muted-foreground", surface: "bg-muted border-muted-foreground/20" },
  Bronze: { icon: Medal, tone: "text-bronze", surface: "bg-bronze/10 border-bronze/35" },
  Prata: { icon: Medal, tone: "text-silver", surface: "bg-silver/10 border-silver/35" },
  Ouro: { icon: Award, tone: "text-gold", surface: "bg-gold/10 border-gold/40" },
  Diamante: { icon: Diamond, tone: "text-diamond", surface: "bg-diamond/10 border-diamond/35" },
  Platina: { icon: Trophy, tone: "text-profit", surface: "bg-profit/10 border-profit/35" },
  Mestre: { icon: Crown, tone: "text-gold", surface: "bg-gold/15 border-gold/50" },
};

export function LevelBadge({ level, className }: { level: Participant["level"]; className?: string }) {
  const { icon: Icon, tone, surface } = LEVEL_STYLE[level];
  return <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold", tone, surface, className)}><Icon className="size-3.5" />{level}</span>;
}

export function LevelEmblem({ level, className, iconClassName }: { level: Participant["level"]; className?: string; iconClassName?: string }) {
  const { icon: Icon, tone, surface } = LEVEL_STYLE[level];
  return (
    <span className={cn("relative inline-flex size-16 shrink-0 items-center justify-center rounded-[1.4rem] border shadow-lg", tone, surface, className)}>
      <Icon className={cn("size-8", iconClassName)} strokeWidth={1.8} />
      <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-current opacity-70" />
    </span>
  );
}

export function RankAvatar({ participant, className }: { participant: Pick<Participant, "name" | "avatar_url">; className?: string }) {
  const initials = participant.name.split(/\s+/).slice(0, 2).map((word) => word[0] ?? "").join("").toUpperCase();
  return (
    <Avatar className={cn("size-10 border border-border", className)}>
      {participant.avatar_url && <AvatarImage className="object-cover" src={participant.avatar_url} alt={`Foto de ${participant.name}`} referrerPolicy="no-referrer" />}
      <AvatarFallback className="font-display font-bold text-muted-foreground">{initials || "PN"}</AvatarFallback>
    </Avatar>
  );
}
