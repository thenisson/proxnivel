import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { calcProfit, formatSigned, type OpResult, type Operation } from "@/lib/finance";
import { cn } from "@/lib/utils";

function toLocalInput(d: Date) {
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

const RESULTS: { v: OpResult; label: string; cls: string }[] = [
  { v: "win", label: "WIN", cls: "data-[on=true]:bg-profit/20 data-[on=true]:text-profit data-[on=true]:border-profit/60" },
  { v: "loss", label: "LOSS", cls: "data-[on=true]:bg-loss/20 data-[on=true]:text-loss data-[on=true]:border-loss/60" },
  { v: "draw", label: "EMPATE", cls: "data-[on=true]:bg-gold/15 data-[on=true]:text-gold data-[on=true]:border-gold/50" },
];

export function OperationDialog({
  trigger,
  defaultAmount,
  defaultPayout,
  operation,
  currency = "BRL",
}: {
  trigger: ReactNode;
  defaultAmount?: number;
  defaultPayout?: number;
  operation?: Operation;
  currency?: string;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");
  const [amount, setAmount] = useState("");
  const [payout, setPayout] = useState("");
  const [result, setResult] = useState<OpResult>("win");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setWhen(toLocalInput(operation ? new Date(operation.op_at) : new Date()));
    setAmount(String(operation?.amount ?? defaultAmount ?? ""));
    setPayout(String(operation?.payout_pct ?? defaultPayout ?? 87));
    setResult(operation?.result ?? "win");
    setNotes(operation?.notes ?? "");
  }, [open, operation, defaultAmount, defaultPayout]);

  const amt = Number(amount.replace(",", "."));
  const pay = Number(payout.replace(",", "."));
  const preview = amt > 0 && pay >= 0 ? calcProfit(amt, result, pay) : 0;

  const save = useMutation({
    mutationFn: async () => {
      if (!(amt > 0)) throw new Error("Informe um valor investido maior que zero.");
      if (!(pay >= 0)) throw new Error("Informe um payout válido.");
      const row = {
        op_at: new Date(when).toISOString(),
        amount: amt,
        payout_pct: pay,
        result,
        notes: notes.trim() || null,
      };
      const { error } = operation
        ? await supabase.from("operations").update(row).eq("id", operation.id)
        : await supabase.from("operations").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["operations"] });
      qc.invalidateQueries({ queryKey: ["consistency-ranking"] });
      toast.success(operation ? "Operação atualizada" : "Operação registrada");
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="glass sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{operation ? "Editar operação" : "Nova operação"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Resultado">
            {RESULTS.map((r) => (
              <button
                key={r.v}
                type="button"
                role="radio"
                aria-checked={result === r.v}
                data-on={result === r.v}
                onClick={() => setResult(r.v)}
                className={cn(
                  "rounded-lg border border-border py-2.5 text-sm font-bold tracking-wide text-muted-foreground transition-all",
                  r.cls,
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="op-amount">Valor investido</Label>
              <Input id="op-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100,00" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-payout">Payout (%)</Label>
              <Input id="op-payout" inputMode="decimal" value={payout} onChange={(e) => setPayout(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="op-when">Data e horário</Label>
            <Input id="op-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="op-notes">Observações</Label>
            <Textarea id="op-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3">
            <span className="text-sm text-muted-foreground">Resultado</span>
            <span
              className={cn(
                "font-display text-lg font-bold tabular-nums",
                preview > 0 && "text-profit",
                preview < 0 && "text-loss",
              )}
            >
              {formatSigned(preview, currency)}
            </span>
          </div>
          <Button type="submit" className="w-full bg-gradient-primary shadow-glow" disabled={save.isPending}>
            {save.isPending ? "Salvando..." : operation ? "Salvar alterações" : "Registrar operação"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
