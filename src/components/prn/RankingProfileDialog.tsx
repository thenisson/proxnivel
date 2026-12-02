import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RankAvatar } from "./RankIdentity";
import type { Participant } from "@/lib/gamification-data";

export function RankingProfileDialog({ participant }: { participant: Participant }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(participant.name);
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Informe seu nome ou apelido.");
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Entre novamente para salvar seu perfil.");
      const { data: profile, error: readError } = await supabase.from("profiles").select("avatar_url").eq("id", auth.user.id).single();
      if (readError) throw readError;
      let path: string | null = null;
      if (file) {
        const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
        const extension = extensions[file.type];
        if (!extension || file.size > 5 * 1024 * 1024) throw new Error("Escolha uma foto JPG, PNG ou WebP de até 5 MB.");
        path = `${auth.user.id}/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from("ranking-avatars").upload(path, file, { contentType: file.type });
        if (error) throw error;
      }
      const { error } = await supabase.from("profiles").update({ full_name: name.trim(), ...(path ? { avatar_url: path } : {}) }).eq("id", auth.user.id);
      if (error) {
        if (path) await supabase.storage.from("ranking-avatars").remove([path]);
        throw error;
      }
      if (path && profile.avatar_url?.startsWith(`${auth.user.id}/`)) {
        await supabase.storage.from("ranking-avatars").remove([profile.avatar_url]);
      }
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["consistency-ranking"] }), qc.invalidateQueries({ queryKey: ["profile"] })]);
      setOpen(false);
      setFile(null);
      toast.success("Perfil atualizado");
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (value) { setName(participant.name); setFile(null); } }}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><Pencil className="size-4" /> Meu perfil</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Meu perfil no ranking</DialogTitle></DialogHeader>
        <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
          <div className="flex items-center gap-4">
            <RankAvatar participant={participant} className="size-16" />
            <div className="min-w-0">
              <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}><Camera className="size-4" /> Alterar foto</Button>
              <p className="mt-2 truncate text-xs text-muted-foreground">{file?.name ?? "JPG, PNG ou WebP · até 5 MB"}</p>
              <input ref={fileInput} type="file" aria-label="Foto do perfil" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </div>
          </div>
          <div className="space-y-2"><Label htmlFor="ranking-name">Nome ou apelido</Label><Input id="ranking-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></div>
          <Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar perfil"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}