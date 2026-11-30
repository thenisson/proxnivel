import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { BankSettings, Operation } from "./finance";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data } = await supabase.from("profiles").select("full_name").eq("id", u.user.id).maybeSingle();
    return { name: data?.full_name ?? u.user.email?.split("@")[0] ?? "Trader", email: u.user.email ?? "" };
  },
});

export type SettingsRow = BankSettings & { id: string; created_at: string };

export const settingsHistoryQuery = queryOptions({
  queryKey: ["bank_settings"],
  queryFn: async (): Promise<SettingsRow[]> => {
    const { data, error } = await supabase
      .from("bank_settings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      ...r,
      initial_bank: Number(r.initial_bank),
      daily_goal_pct: Number(r.daily_goal_pct),
      stop_loss_pct: Number(r.stop_loss_pct),
      risk_pct: Number(r.risk_pct),
      payout_pct: Number(r.payout_pct),
    }));
  },
});

export const operationsQuery = queryOptions({
  queryKey: ["operations"],
  queryFn: async (): Promise<Operation[]> => {
    const { data, error } = await supabase
      .from("operations")
      .select("id, op_at, amount, result, payout_pct, profit, notes")
      .order("op_at", { ascending: false })
      .limit(1000);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      ...r,
      result: r.result as Operation["result"],
      amount: Number(r.amount),
      payout_pct: Number(r.payout_pct),
      profit: Number(r.profit),
    }));
  },
});
