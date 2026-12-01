import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { settingsHistoryQuery } from "@/lib/prn-data";
import { formatMoney, formatPct } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Gerenciamento | Próximo Nível - PRN" },
      { name: "description", content: "Configure banca, metas e stop loss." },
      { property: "og:title", content: "Gerenciamento | Próximo Nível - PRN" },
      { property: "og:description", content: "Configure banca, metas e stop loss." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsHistoryQuery),
  component: SettingsPage,
});

const num = (s: string) => Number(s.replace(",", "."));

function SettingsPage() {
  const { data: history } = useSuspenseQuery(settingsHistoryQuery);
  const cur = history[0];
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [f, setF] = useState({
    initial_bank: String(cur?.initial_bank ?? 5000),
    daily_goal_pct: String(cur?.daily_goal_pct ?? 5),
    stop_loss_pct: String(cur?.stop_loss_pct ?? 3),
    risk_pct: String(cur?.risk_pct ?? 2),
    payout_pct: String(cur?.payout_pct ?? 87),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const bank = num(f.initial_bank) || 0;
  const goalPct = num(f.daily_goal_pct) || 0;

  const save = useMutation({
    mutationFn: async () => {
      const row = {
        initial_bank: num(f.initial_bank),
        daily_goal_pct: num(f.daily_goal_pct),
        stop_loss_pct: num(f.stop_loss_pct),
        risk_pct: num(f.risk_pct),
        payout_pct: num(f.payout_pct),
        currency: "BRL",
      };
      if (Object.values(row).some((v) => typeof v === "number" && !(v >= 0))) throw new Error("Verifique os valores informados.");
      if (!(row.initial_bank > 0)) throw new Error("A banca inicial deve ser maior que zero.");
      // Changing the initial bank restarts the bank count; otherwise it keeps counting.
      const bank_since = cur && cur.initial_bank === row.initial_bank ? cur.bank_since : new Date().toISOString();
      const { error } = await supabase.from("bank_settings").insert({ ...row, bank_since });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["bank_settings"] });
      toast.success("Gerenciamento salvo");
      if (!cur) navigate({ to: "/dashboard" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Gerenciamento de banca</h1>
      <div className="grid gap-6 lg:grid-cols-5">
        <form
          className="glass space-y-4 rounded-2xl p-6 lg:col-span-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <Field id="initial_bank" label="Banca inicial (R$)" value={f.initial_bank} onChange={set("initial_bank")} />
          <div className="grid grid-cols-2 gap-4">
            <Field id="daily_goal_pct" label="Meta diária (%)" value={f.daily_goal_pct} onChange={set("daily_goal_pct")} />
            <Field id="stop_loss_pct" label="Stop loss diário (%)" value={f.stop_loss_pct} onChange={set("stop_loss_pct")} />
            <Field id="risk_pct" label="Risco por operação (%)" value={f.risk_pct} onChange={set("risk_pct")} />
            <Field id="payout_pct" label="Payout da corretora (%)" value={f.payout_pct} onChange={set("payout_pct")} />
          </div>
          <p className="text-xs text-muted-foreground">Moeda: Real (BRL). Alterar a banca inicial reinicia a contagem da banca.</p>
          <Button type="submit" disabled={save.isPending} className="w-full bg-gradient-primary shadow-glow">
            {save.isPending ? "Salvando..." : "Salvar gerenciamento"}
          </Button>
        </form>
        <div className="glass space-y-3 rounded-2xl p-6 lg:col-span-2">
          <h2 className="font-semibold">Cálculo automático</h2>
          <p className="text-xs text-muted-foreground">Sobre a banca informada. No dia a dia, usa a banca do início de cada dia.</p>
          <Row label="Meta financeira diária" value={formatMoney((bank * goalPct) / 100)} gold />
          <Row label="Limite de perda" value={formatMoney((bank * (num(f.stop_loss_pct) || 0)) / 100)} />
          <Row label="Valor por operação" value={formatMoney((bank * (num(f.risk_pct) || 0)) / 100)} />
          <Row label="Lucro por WIN" value={formatMoney((((bank * (num(f.risk_pct) || 0)) / 100) * (num(f.payout_pct) || 0)) / 100)} />
        </div>
      </div>

      {history.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Histórico de configurações</h2>
          <div className="glass overflow-x-auto rounded-2xl">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  {["Data", "Banca", "Meta", "Stop", "Risco", "Payout"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3">{new Date(h.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-4 py-3">{formatMoney(h.initial_bank)}</td>
                    <td className="px-4 py-3">{formatPct(h.daily_goal_pct)}</td>
                    <td className="px-4 py-3">{formatPct(h.stop_loss_pct)}</td>
                    <td className="px-4 py-3">{formatPct(h.risk_pct)}</td>
                    <td className="px-4 py-3">{formatPct(h.payout_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function Field({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} inputMode="decimal" value={value} onChange={onChange} />
    </div>
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={gold ? "font-semibold text-gold" : "font-semibold"}>{value}</span>
    </div>
  );
}
