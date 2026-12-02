import { Award, Crown, Diamond, Medal, Shield, Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Participant } from "@/lib/gamification-data";
import { cn } from "@/lib/utils";

const LEVEL_STYLE = {
  Iniciante: { icon: Shield, tone: "text-muted-foreground" },
  Bronze: { icon: Medal, tone: "text-bronze" },
  Prata: { icon: Medal, tone: "text-silver" },
  Ouro: { icon: Award, tone: "text-gold" },
  Diamante: { icon: Diamond, tone: "text-diamond" },
  Platina: { icon: Trophy, tone: "text-profit" },
  Mestre: { icon: Crown, tone: "text-gold" },
};

export function LevelBadge({ level, className }: { level: Participant["level"]; className?: string }) {
  const { icon: Icon, tone } = LEVEL_STYLE[level];
  return <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", tone, className)}><Icon className="size-4" />{level}</span>;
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