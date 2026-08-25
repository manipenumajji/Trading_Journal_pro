import { useEffect, useState, useCallback } from "react";

export type Side = "long" | "short";
export type Strategy = "SMC" | "Breakout" | "Scalp" | "Swing" | "Liquidity Grab";
export type Timeframe = "1M" | "5M" | "15M" | "1H" | "4H" | "Daily";
export type Emotion = "Confident" | "Fearful" | "Greedy" | "FOMO" | "Calm";
export type Grade = "A+" | "A" | "B" | "C" | "D";

export interface Trade {
  id: string;
  symbol: string;
  side: Side;
  entry_price: number;
  exit_price: number;
  quantity: number;
  pnl: number;
  strategy: Strategy;
  timeframe: Timeframe;
  emotion: Emotion;
  trade_grade: Grade;
  notes: string;
  trade_date: string; // ISO
  before_image?: string;
  after_image?: string;
}

const KEY = "tjp.trades.v1";

export function calcPnL(side: Side, entry: number, exit: number, qty: number): number {
  if (!entry || !exit || !qty) return 0;
  const diff = side === "long" ? exit - entry : entry - exit;
  return +(diff * qty).toFixed(2);
}

function seed(): Trade[] {
  const now = Date.now();
  const day = 86400000;
  const mk = (i: number, sym: string, side: Side, e: number, x: number, q: number, strat: Strategy, tf: Timeframe, em: Emotion, gr: Grade, daysAgo: number, notes: string): Trade => ({
    id: `seed-${i}`,
    symbol: sym, side, entry_price: e, exit_price: x, quantity: q,
    pnl: calcPnL(side, e, x, q),
    strategy: strat, timeframe: tf, emotion: em, trade_grade: gr,
    notes,
    trade_date: new Date(now - daysAgo * day).toISOString(),
  });
  return [
    mk(1, "BTCUSDT", "long", 62000, 63250, 0.2, "SMC", "1H", "Confident", "A", 14, "Clean break of structure with HTF alignment. Held to target."),
    mk(2, "ETHUSDT", "short", 3450, 3380, 1.5, "Breakout", "15M", "Calm", "A+", 12, "Range high rejection. Risk well defined."),
    mk(3, "SOLUSDT", "long", 142, 138, 10, "Scalp", "5M", "FOMO", "D", 11, "Chased the move. No plan. Lesson: wait for retest."),
    mk(4, "BTCUSDT", "short", 64200, 63500, 0.15, "Liquidity Grab", "1H", "Confident", "A", 9, "Took out highs, swept liquidity, clean fade."),
    mk(5, "AAPL", "long", 178.5, 181.2, 50, "Swing", "Daily", "Calm", "B", 8, "Earnings drift, partial position."),
    mk(6, "ETHUSDT", "long", 3300, 3270, 1.2, "SMC", "4H", "Greedy", "C", 7, "Held too long, gave back profit."),
    mk(7, "NQ", "short", 18250, 18180, 1, "Breakout", "5M", "Confident", "A", 6, "ORB short, executed plan to the dot."),
    mk(8, "BTCUSDT", "long", 63100, 64500, 0.1, "SMC", "4H", "Calm", "A+", 5, "Daily demand reclaim. Patient entry."),
    mk(9, "SOLUSDT", "short", 148, 152, 8, "Scalp", "1M", "Fearful", "D", 4, "Cut for tiny loss after hesitation."),
    mk(10, "ETHUSDT", "long", 3380, 3450, 1, "Breakout", "1H", "Confident", "A", 3, "Range breakout with volume confirmation."),
    mk(11, "BTCUSDT", "short", 65000, 64200, 0.18, "Liquidity Grab", "15M", "Calm", "A", 2, "Wick into supply, clean rejection."),
    mk(12, "AAPL", "short", 182, 180, 40, "Swing", "Daily", "Confident", "B", 1, "Bearish divergence on daily."),
  ];
}

function load(): Trade[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const s = seed();
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function save(trades: Trade[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(trades));
  window.dispatchEvent(new Event("tjp.trades.changed"));
}

export function useTrades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  useEffect(() => {
    setTrades(load());
    const h = () => setTrades(load());
    window.addEventListener("tjp.trades.changed", h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener("tjp.trades.changed", h);
      window.removeEventListener("storage", h);
    };
  }, []);

  const add = useCallback((t: Omit<Trade, "id" | "pnl"> & { pnl?: number }) => {
    const pnl = t.pnl ?? calcPnL(t.side, t.entry_price, t.exit_price, t.quantity);
    const trade: Trade = { ...t, pnl, id: crypto.randomUUID() };
    const next = [trade, ...load()];
    save(next);
    return trade;
  }, []);

  const update = useCallback((id: string, patch: Partial<Trade>) => {
    const next = load().map((t) => (t.id === id ? { ...t, ...patch } : t));
    save(next);
  }, []);

  const remove = useCallback((id: string) => {
    save(load().filter((t) => t.id !== id));
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    save(load());
  }, []);

  return { trades, add, update, remove, reset };
}

export function formatCurrency(n: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
}
