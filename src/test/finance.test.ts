import { describe, expect, it } from "vitest";
import { calcProfit, summarizeDay, type BankSettings, type Operation } from "@/lib/finance";

const settings: BankSettings = {
  initial_bank: 5000,
  bank_since: "2026-01-01T00:00:00",
  daily_goal_pct: 5,
  stop_loss_pct: 3,
  risk_pct: 2,
  payout_pct: 87,
  currency: "BRL",
};
let n = 0;
const op = (op_at: string, amount: number, result: Operation["result"]): Operation => ({
  id: String(n++),
  op_at,
  amount,
  result,
  payout_pct: 87,
  profit: calcProfit(amount, result, 87),
  notes: null,
});

describe("calcProfit", () => {
  it("WIN de R$100 com payout 87% rende R$87", () => expect(calcProfit(100, "win", 87)).toBe(87));
  it("LOSS de R$100 perde R$100", () => expect(calcProfit(100, "loss", 87)).toBe(-100));
  it("EMPATE resulta em R$0", () => expect(calcProfit(100, "draw", 87)).toBe(0));
});

describe("summarizeDay", () => {
  const now = new Date("2026-03-10T15:00:00");

  it("calcula meta, stop e risco sobre a banca de R$5.000", () => {
    const s = summarizeDay(settings, [], now);
    expect(s.goal).toBe(250);
    expect(s.stopLimit).toBe(150);
    expect(s.riskPerOp).toBe(100);
  });

  it("meta usa a banca do início do dia, não a atualizada", () => {
    const ops = [op("2026-03-09T10:00:00", 1000, "win"), op("2026-03-10T10:00:00", 100, "win")];
    const s = summarizeDay(settings, ops, now);
    expect(s.dayStartBank).toBe(5870);
    expect(s.goal).toBe(293.5);
    expect(s.currentBank).toBe(5957);
  });

  it("marca meta batida e o horário quando o acumulado chega a R$250", () => {
    const ops = [
      op("2026-03-10T09:00:00", 100, "win"),
      op("2026-03-10T09:30:00", 100, "win"),
      op("2026-03-10T10:00:00", 100, "win"),
    ];
    const s = summarizeDay(settings, ops, now);
    expect(s.dayProfit).toBe(261);
    expect(s.goalHit).toBe(true);
    expect(s.goalHitAt).toBe("2026-03-10T10:00:00");
  });

  it("progresso de R$150 sobre meta de R$250 é 60%", () => {
    const ops = [op("2026-03-10T09:00:00", 150, "win")];
    const s = summarizeDay({ ...settings, payout_pct: 100 }, [{ ...ops[0]!, profit: 150 }], now);
    expect(s.progressPct).toBe(60);
    expect(s.rentabilityPct).toBe(3);
  });

  it("atinge stop loss ao perder 3% da banca do dia", () => {
    const ops = [op("2026-03-10T09:00:00", 100, "loss"), op("2026-03-10T09:10:00", 50, "loss")];
    expect(summarizeDay(settings, ops, now).stopHit).toBe(true);
  });
});
