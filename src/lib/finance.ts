export type OpResult = "win" | "loss" | "draw";

export type BankSettings = {
  initial_bank: number;
  bank_since: string;
  daily_goal_pct: number;
  stop_loss_pct: number;
  risk_pct: number;
  payout_pct: number;
  currency: string;
};

export type Operation = {
  id: string;
  op_at: string;
  amount: number;
  result: OpResult;
  payout_pct: number;
  profit: number;
  notes: string | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Same rule as the database trigger: WIN = amount × payout, LOSS = −amount, EMPATE = 0. */
export function calcProfit(amount: number, result: OpResult, payoutPct: number): number {
  if (result === "win") return round2((amount * payoutPct) / 100);
  if (result === "loss") return -round2(amount);
  return 0;
}

export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export type DaySummary = {
  currentBank: number;
  dayStartBank: number;
  dayProfit: number;
  goal: number;
  stopLimit: number;
  riskPerOp: number;
  progressPct: number;
  rentabilityPct: number;
  dayOps: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  goalHit: boolean;
  goalHitAt: string | null;
  stopHit: boolean;
};

/**
 * The daily goal and stop loss are computed on the bank at the START of the day,
 * never on the bank updated after each operation.
 */
export function summarizeDay(settings: BankSettings, ops: Operation[], now: Date = new Date()): DaySummary {
  const since = new Date(settings.bank_since).getTime();
  const dayStart = startOfLocalDay(now).getTime();
  const dayEnd = dayStart + 86_400_000;
  const counted = ops.filter((o) => new Date(o.op_at).getTime() >= since);

  let before = 0;
  let total = 0;
  const today: Operation[] = [];
  for (const o of counted) {
    const t = new Date(o.op_at).getTime();
    total += Number(o.profit);
    if (t < dayStart) before += Number(o.profit);
    else if (t < dayEnd) today.push(o);
  }

  const dayStartBank = round2(Number(settings.initial_bank) + before);
  const currentBank = round2(Number(settings.initial_bank) + total);
  const dayProfit = round2(today.reduce((s, o) => s + Number(o.profit), 0));
  const goal = round2((dayStartBank * Number(settings.daily_goal_pct)) / 100);
  const stopLimit = round2((dayStartBank * Number(settings.stop_loss_pct)) / 100);
  const riskPerOp = round2((dayStartBank * Number(settings.risk_pct)) / 100);

  let cum = 0;
  let goalHitAt: string | null = null;
  const sorted = [...today].sort((a, b) => new Date(a.op_at).getTime() - new Date(b.op_at).getTime());
  for (const o of sorted) {
    cum += Number(o.profit);
    if (goal > 0 && cum >= goal) {
      goalHitAt = o.op_at;
      break;
    }
  }

  const wins = today.filter((o) => o.result === "win").length;
  const losses = today.filter((o) => o.result === "loss").length;
  const draws = today.length - wins - losses;

  return {
    currentBank,
    dayStartBank,
    dayProfit,
    goal,
    stopLimit,
    riskPerOp,
    progressPct: goal > 0 ? Math.max(0, Math.min(100, (dayProfit / goal) * 100)) : 0,
    rentabilityPct: dayStartBank > 0 ? (dayProfit / dayStartBank) * 100 : 0,
    dayOps: today.length,
    wins,
    losses,
    draws,
    winRate: wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0,
    goalHit: goal > 0 && dayProfit >= goal,
    goalHitAt,
    stopHit: stopLimit > 0 && dayProfit <= -stopLimit,
  };
}

export type DailyPoint = { day: string; profit: number; bank: number; ops: number };

/** One point per day from `from` until `now`, with the bank at the end of each day. */
export function dailySeries(settings: BankSettings, ops: Operation[], from: Date, now: Date = new Date()): DailyPoint[] {
  const since = new Date(settings.bank_since).getTime();
  const counted = ops
    .filter((o) => new Date(o.op_at).getTime() >= since)
    .sort((a, b) => new Date(a.op_at).getTime() - new Date(b.op_at).getTime());
  const start = startOfLocalDay(from);
  const byDay = new Map<string, { profit: number; ops: number }>();
  let bank = Number(settings.initial_bank);
  for (const o of counted) {
    const d = new Date(o.op_at);
    if (d < start) {
      bank += Number(o.profit);
      continue;
    }
    const k = dayKey(d);
    const cur = byDay.get(k) ?? { profit: 0, ops: 0 };
    cur.profit += Number(o.profit);
    cur.ops += 1;
    byDay.set(k, cur);
  }
  const out: DailyPoint[] = [];
  for (let d = new Date(start); d <= now; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const k = dayKey(d);
    const v = byDay.get(k) ?? { profit: 0, ops: 0 };
    bank += v.profit;
    out.push({ day: k, profit: round2(v.profit), bank: round2(bank), ops: v.ops });
  }
  return out;
}

export function formatMoney(n: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(n);
}

export function formatSigned(n: number, currency = "BRL"): string {
  const s = formatMoney(Math.abs(n), currency);
  return n > 0 ? `+ ${s}` : n < 0 ? `- ${s}` : s;
}

export function formatPct(n: number, signed = false): string {
  const v = n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return `${signed && n > 0 ? "+" : ""}${v}%`;
}
