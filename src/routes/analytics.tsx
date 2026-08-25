import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { useTrades, Trade } from "@/lib/trades-store";
import { useCurrency } from "@/lib/settings-store";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, AreaChart, Area,
  BarChart, Bar, Cell,
} from "recharts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Analytics — EdgeJournal" }] }),
  component: Analytics,
});

function rollingWinRate(trades: Trade[]) {
  const sorted = [...trades].sort((a, b) => +new Date(a.trade_date) - +new Date(b.trade_date));
  let w = 0;
  return sorted.map((t, i) => {
    if (t.pnl > 0) w++;
    return { date: new Date(t.trade_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }), rate: +((w / (i + 1)) * 100).toFixed(1) };
  });
}

function pnlCurve(trades: Trade[]) {
  const sorted = [...trades].sort((a, b) => +new Date(a.trade_date) - +new Date(b.trade_date));
  let s = 0;
  return sorted.map((t) => {
    s += t.pnl;
    return { date: new Date(t.trade_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }), pnl: +s.toFixed(2) };
  });
}

function groupSum<T>(arr: T[], k: (t: T) => string, v: (t: T) => number) {
  const m = new Map<string, { count: number; sum: number }>();
  arr.forEach((x) => {
    const key = k(x);
    const cur = m.get(key) ?? { count: 0, sum: 0 };
    cur.count++; cur.sum += v(x);
    m.set(key, cur);
  });
  return Array.from(m, ([name, val]) => ({ name, ...val }));
}

function Analytics() {
  const { trades } = useTrades();
  const { format: fmt } = useCurrency();

  const winRate = useMemo(() => rollingWinRate(trades), [trades]);
  const pnl = useMemo(() => pnlCurve(trades), [trades]);

  const stratBreakdown = useMemo(() => {
    const g = groupSum(trades, (t) => t.strategy, () => 1);
    const total = trades.length || 1;
    return g.map((x) => ({ ...x, pct: +((x.count / total) * 100).toFixed(0) })).sort((a, b) => b.count - a.count);
  }, [trades]);

  const emotionImpact = useMemo(() => {
    return groupSum(trades, (t) => t.emotion, (t) => t.pnl).sort((a, b) => b.sum - a.sum);
  }, [trades]);

  const timeOfDay = useMemo(() => {
    const buckets = [
      { name: "Night", from: 0, to: 6, sum: 0, count: 0 },
      { name: "Morning", from: 6, to: 12, sum: 0, count: 0 },
      { name: "Afternoon", from: 12, to: 18, sum: 0, count: 0 },
      { name: "Evening", from: 18, to: 24, sum: 0, count: 0 },
    ];
    trades.forEach((t) => {
      const h = new Date(t.trade_date).getHours();
      const b = buckets.find((x) => h >= x.from && h < x.to)!;
      b.sum += t.pnl; b.count++;
    });
    return buckets;
  }, [trades]);

  return (
    <AppShell title="Analytics" subtitle="Turn raw trades into insight.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Win Rate Trend" subtitle="Rolling win rate over your journey">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={winRate}>
                <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} width={40} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} formatter={(v: number) => [`${v}%`, "Win Rate"]} />
                <Line type="monotone" dataKey="rate" stroke="var(--primary)" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="PnL Trend" subtitle="Cumulative profit curve">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pnl}>
                <defs>
                  <linearGradient id="pn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--profit)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--profit)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} formatter={(v: number) => [fmt(v), "Cumulative PnL"]} />
                <Area type="monotone" dataKey="pnl" stroke="var(--profit)" strokeWidth={2.5} fill="url(#pn)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Strategy Breakdown" subtitle="Where do your trades come from?">
          <div className="space-y-3">
            {stratBreakdown.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted-foreground tabular-nums">{s.count} trades · {s.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-all" style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
            {!stratBreakdown.length && <p className="text-sm text-muted-foreground">No trades yet.</p>}
          </div>
        </Card>

        <Card title="Emotion Impact" subtitle="What emotions cost or earn you money?">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={emotionImpact} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} formatter={(v: number) => [fmt(v), "Net PnL"]} />
                <Bar dataKey="sum" radius={[0, 6, 6, 0]}>
                  {emotionImpact.map((e, i) => (
                    <Cell key={i} fill={e.sum >= 0 ? "var(--profit)" : "var(--loss)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Best Trading Time" subtitle="When are you sharpest?" className="lg:col-span-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {timeOfDay.map((b) => {
              const positive = b.sum >= 0;
              return (
                <div key={b.name} className={cn("rounded-xl border p-4", positive ? "border-profit/30 bg-profit-soft" : "border-loss/30 bg-loss-soft")}>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">{b.name}</div>
                  <div className={cn("mt-1 text-xl font-display font-semibold tabular-nums", positive ? "text-profit" : "text-loss")}>
                    {positive ? "+" : ""}{fmt(b.sum)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{b.count} trades</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

function Card({ title, subtitle, children, className }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <div className="mb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
