import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const rankingShape = z.object({ participants: z.array(z.object({ avatar_url: z.string().nullable() }).passthrough()) }).passthrough();

// Fotos ficam privadas por dono; o servidor assina apenas as fotos de perfil atuais
// devolvidas pelo ranking autenticado.
export const getRanking = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_consistency_ranking");
    if (error) throw new Error("Não foi possível carregar o ranking.");
    const ranking = rankingShape.parse(data);
    const paths = [...new Set(ranking.participants.flatMap((p) =>
      p.avatar_url && !p.avatar_url.startsWith("https://") ? [p.avatar_url] : [],
    ))];
    if (paths.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: photos } = await supabaseAdmin.storage.from("ranking-avatars").createSignedUrls(paths, 3600);
      const urls = new Map(photos?.map((photo) => [photo.path, photo.signedUrl]));
      ranking.participants = ranking.participants.map((p) => ({
        ...p, avatar_url: p.avatar_url?.startsWith("https://") ? p.avatar_url : urls.get(p.avatar_url ?? "") ?? null,
      }));
    }
    return JSON.stringify(ranking);
  });
