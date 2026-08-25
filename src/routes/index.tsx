import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTrades, Trade } from "@/lib/trades-store";
import { useCurrency } from "@/lib/settings-store";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { Activity, TrendingUp, TrendingDown, Target, Flame, Trophy, Skull, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — EdgeJournal" },
      { name: "description", content: "Your trading performance at a glance." },
    ],
  }),
  component: Dashboard,
});

function buildEquity(trades: Trade[]) {
  const sorted = [...trades].sort((a, b) => +new Date(a.trade_date) - +new Date(b.trade_date));
  let eq = 0;
  return sorted.map((t) => {
    eq += t.pnl;
    return { date: new Date(t.trade_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }), equity: +eq.toFixed(2) };
  });
}

function bestWorstDay(trades: Trade[]) {
  const map = new Map<string, number>();
  trades.forEach((t) => {
    const d = new Date(t.trade_date).toLocaleDateString();
    map.set(d, (map.get(d) ?? 0) + t.pnl);
  });
  let best = { d: "—", v: -Infinity };
  let worst = { d: "—", v: Infinity };
  map.forEach((v, d) => {
    if (v > best.v) best = { d, v };
    if (v < worst.v) worst = { d, v };
  });
  if (!isFinite(best.v)) best = { d: "—", v: 0 };
  if (!isFinite(worst.v)) worst = { d: "—", v: 0 };
  return { best, worst };
}

function currentStreak(trades: Trade[]) {
  const sorted = [...trades].sort((a, b) => +new Date(b.trade_date) - +new Date(a.trade_date));
  if (!sorted.length) return { type: "—", count: 0 };
  const win = sorted[0].pnl >= 0;
  let n = 0;
  for (const t of sorted) {
    if ((t.pnl >= 0) === win) n++;
    else break;
  }
  return { type: win ? "Wins" : "Losses", count: n };
}

function Dashboard() {
  const { trades } = useTrades();
  const { format: fmt } = useCurrency();

  const stats = useMemo(() => {
    const total = trades.length;
    const wins = trades.filter((t) => t.pnl > 0).length;
    const losses = trades.filter((t) => t.pnl < 0).length;
    const pnl = trades.reduce((s, t) => s + t.pnl, 0);
    const avg = total ? pnl / total : 0;
    const winRate = total ? (wins / total) * 100 : 0;
    return { total, wins, losses, pnl, avg, winRate };
  }, [trades]);

  const equity = useMemo(() => buildEquity(trades), [trades]);
  const { best, worst } = useMemo(() => bestWorstDay(trades), [trades]);
  const streak = useMemo(() => currentStreak(trades), [trades]);
  const recent = useMemo(
    () => [...trades].sort((a, b) => +new Date(b.trade_date) - +new Date(a.trade_date)).slice(0, 6),
    [trades],
  );

  const donut = [
    { name: "Wins", value: stats.wins, color: "var(--profit)" },
    { name: "Losses", value: stats.losses, color: "var(--loss)" },
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle="Track your edge. Day by day."
      actions={
        <Button asChild className="btn-glow">
          <Link to="/add-trade">
            <ArrowUpRight className="size-4" /> New Trade
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Trades" value={stats.total} icon={<Activity className="size-4" />} delta={`${stats.wins} wins · ${stats.losses} losses`} />
        <KpiCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} icon={<Target className="size-4" />} tone={stats.winRate >= 50 ? "profit" : "loss"} delta={stats.winRate >= 50 ? "Above breakeven" : "Below breakeven"} />
        <KpiCard label="Total PnL" value={fmt(stats.pnl)} icon={stats.pnl >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />} tone={stats.pnl >= 0 ? "profit" : "loss"} />
        <KpiCard label="Average PnL" value={fmt(stats.avg)} icon={<Flame className="size-4" />} tone={stats.avg >= 0 ? "profit" : "loss"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Equity Curve</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Cumulative account growth over time</p>
            </div>
            <div className={cn("text-sm font-semibold tabular-nums", stats.pnl >= 0 ? "text-profit" : "text-loss")}>
              {stats.pnl >= 0 ? "+" : ""}{fmt(stats.pnl)}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equity} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--profit)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--profit)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
                  labelStyle={{ color: "var(--muted-foreground)" }}
                  formatter={(v: number) => [fmt(v), "Equity"]}
                />
                <Area type="monotone" dataKey="equity" stroke="var(--profit)" strokeWidth={2.5} fill="url(#eq)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">Performance</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Wins vs losses</p>
          <div className="h-56 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donut} dataKey="value" innerRadius={60} outerRadius={88} paddingAngle={3} strokeWidth={0}>
                  {donut.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-items-center pointer-events-none">
              <div className="text-center">
                <div className="text-3xl font-display font-semibold tabular-nums">{stats.winRate.toFixed(0)}%</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">Win Rate</div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="rounded-lg bg-profit-soft p-3 text-center">
              <div className="text-xs text-muted-foreground">Wins</div>
              <div className="text-lg font-semibold text-profit tabular-nums">{stats.wins}</div>
            </div>
            <div className="rounded-lg bg-loss-soft p-3 text-center">
              <div className="text-xs text-muted-foreground">Losses</div>
              <div className="text-lg font-semibold text-loss tabular-nums">{stats.losses}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card overflow-hidden">
          <div className="p-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Recent Trades</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Latest activity</p>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/trades">View all</Link></Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-y border-border">
                  <th className="px-5 py-3 font-medium">Symbol</th>
                  <th className="px-5 py-3 font-medium">Side</th>
                  <th className="px-5 py-3 font-medium text-right">PnL</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id} className="border-b border-border/60 last:border-0 transition-colors hover:bg-secondary/40">
                    <td className="px-5 py-3 font-mono font-medium">{t.symbol}</td>
                    <td className="px-5 py-3">
                      <span className={cn("text-xs px-2 py-0.5 rounded-md ring-1", t.side === "long" ? "bg-profit-soft text-profit ring-profit/30" : "bg-loss-soft text-loss ring-loss/30")}>
                        {t.side.toUpperCase()}
                      </span>
                    </td>
                    <td className={cn("px-5 py-3 text-right font-mono tabular-nums", t.pnl >= 0 ? "text-profit" : "text-loss")}>
                      {t.pnl >= 0 ? "+" : ""}{fmt(t.pnl)}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{new Date(t.trade_date).toLocaleDateString()}</td>
                  </tr>
                ))}
                {!recent.length && (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No trades yet. Add your first.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-full bg-gradient-to-br from-primary/30 to-primary/5 grid place-items-center ring-1 ring-primary/30">
              <span className="font-display font-semibold">YT</span>
            </div>
            <div>
              <div className="font-semibold">Your Trader Profile</div>
              <div className="text-xs text-muted-foreground">Stay disciplined.</div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <ProfileRow icon={<Target className="size-4 text-primary" />} label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} />
            <ProfileRow icon={<Flame className="size-4 text-primary" />} label="Current Streak" value={`${streak.count} ${streak.type}`} />
            <ProfileRow icon={<Trophy className="size-4 text-profit" />} label="Best Day" value={fmt(best.v)} sub={best.d} valueTone="profit" />
            <ProfileRow icon={<Skull className="size-4 text-loss" />} label="Worst Day" value={fmt(worst.v)} sub={worst.d} valueTone="loss" />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function ProfileRow({ icon, label, value, sub, valueTone }: { icon: React.ReactNode; label: string; value: string; sub?: string; valueTone?: "profit" | "loss" }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5 bg-background/40">
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">{icon}{label}</div>
      <div className="text-right">
        <div className={cn("text-sm font-semibold tabular-nums", valueTone === "profit" && "text-profit", valueTone === "loss" && "text-loss")}>{value}</div>
        {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}
