import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { OperationDialog } from "@/components/prn/OperationDialog";
import { operationsQuery, settingsHistoryQuery } from "@/lib/prn-data";
import { formatMoney, formatSigned } from "@/lib/finance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/operacoes")({
  head: () => ({
    meta: [
      { title: "Operações | Próximo Nível - PRN" },
      { name: "description", content: "Histórico das suas operações." },
      { property: "og:title", content: "Operações | Próximo Nível - PRN" },
      { property: "og:description", content: "Histórico das suas operações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(operationsQuery), context.queryClient.ensureQueryData(settingsHistoryQuery)]),
  component: Operations,
});

const LABEL = { win: "WIN", loss: "LOSS", draw: "EMPATE" } as const;

function Operations() {
  const { data: ops } = useSuspenseQuery(operationsQuery);
  const { data: history } = useSuspenseQuery(settingsHistoryQuery);
  const c = history[0]?.currency ?? "BRL";
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("operations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["operations"] });
      qc.invalidateQueries({ queryKey: ["consistency-ranking"] });
      toast.success("Operação excluída");
    },
    onError: () => toast.error("Não foi possível excluir"),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Operações</h1>
        <OperationDialog
          currency={c}
          defaultPayout={history[0]?.payout_pct ?? 87}
          trigger={<Button className="bg-gradient-primary shadow-glow"><Plus className="size-4" /> Nova</Button>}
        />
      </header>
      {ops.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-muted-foreground">Nenhuma operação registrada ainda.</div>
      ) : (
        <ul className="glass divide-y divide-border overflow-hidden rounded-2xl">
          {ops.map((o) => (
            <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "w-16 shrink-0 rounded-md py-1 text-center text-xs font-bold",
                    o.result === "win" && "bg-profit/15 text-profit",
                    o.result === "loss" && "bg-loss/15 text-loss",
                    o.result === "draw" && "bg-gold/15 text-gold",
                  )}
                >
                  {LABEL[o.result]}
                </span>
                <div className="min-w-0">
                  <p className="text-sm">
                    {formatMoney(o.amount, c)} <span className="text-muted-foreground">· payout {o.payout_pct}%</span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(o.op_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                    {o.notes ? ` · ${o.notes}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className={cn("mr-2 font-semibold tabular-nums", o.profit > 0 && "text-profit", o.profit < 0 && "text-loss")}>
                  {formatSigned(o.profit, c)}
                </span>
                <OperationDialog
                  operation={o}
                  currency={c}
                  trigger={<Button size="icon" variant="ghost" aria-label="Editar"><Pencil className="size-4" /></Button>}
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label="Excluir"><Trash2 className="size-4" /></Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir operação?</AlertDialogTitle>
                      <AlertDialogDescription>A banca e os indicadores serão recalculados.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => del.mutate(o.id)}>Excluir</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
