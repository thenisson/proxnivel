import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { getRanking } from "./ranking.functions";

export const LEVELS = [
  { name: "Bronze", points: 100, days: 1 },
  { name: "Prata", points: 1000, days: 10 },
  { name: "Ouro", points: 2500, days: 25 },
  { name: "Diamante", points: 4000, days: 40 },
  { name: "Platina", points: 6000, days: 60 },
  { name: "Mestre", points: 10000, days: 100 },
] as const;

const count = z.number().int().nonnegative();
export const participantSchema = z.object({
  name: z.string(), avatar_url: z.string().nullable(), position: z.number().int().positive(),
  is_me: z.boolean(), points: count, wins: count, losses: count, draws: count,
  operated_days: count, current_streak: count, best_streak: count,
  level: z.enum(["Iniciante", "Bronze", "Prata", "Ouro", "Diamante", "Platina", "Mestre"]),
  next_level: z.enum(["Bronze", "Prata", "Ouro", "Diamante", "Platina", "Mestre"]).nullable(),
  remaining: count, progress: z.number().min(0).max(100),
});
export type Participant = z.infer<typeof participantSchema>;

export const rankingSchema = z.object({
  participants: z.array(participantSchema),
  my_days: z.array(z.object({ day: z.string(), outcome: z.enum(["win", "loss", "draw"]) })),
  as_of: z.string(), updated_at: z.string(),
});

export const rankingQuery = queryOptions({
  queryKey: ["consistency-ranking"],
  staleTime: 0,
  refetchInterval: 30_000,
  refetchOnWindowFocus: true,
  queryFn: async () => {
    return rankingSchema.parse(JSON.parse(await getRanking()));
  },
});
