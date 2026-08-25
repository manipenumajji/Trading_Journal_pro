import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useTrades, Trade } from "@/lib/trades-store";
import { useCurrency } from "@/lib/settings-store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter, ArrowUpDown, Eye, Trash2, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/trades")({
  head: () => ({
    meta: [
      { title: "Trades — EdgeJournal" },
      { name: "description", content: "All your trades, searchable and filterable." },
    ],
  }),
  component: TradesPage,
});

type SortKey = "newest" | "oldest" | "highest" | "lowest";

function TradesPage() {
  const { trades, remove } = useTrades();
  const { format: fmt } = useCurrency();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [side, setSide] = useState<"all" | "wins" | "losses">("all");
  const [strategy, setStrategy] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const strategies = useMemo(() => Array.from(new Set(trades.map((t) => t.strategy))), [trades]);

  const filtered = useMemo(() => {
    let out = trades;
    if (q) {
      const ql = q.toLowerCase();
      out = out.filter((t) => t.symbol.toLowerCase().includes(ql) || t.strategy.toLowerCase().includes(ql) || t.emotion.toLowerCase().includes(ql));
    }
    if (side === "wins") out = out.filter((t) => t.pnl > 0);
    if (side === "losses") out = out.filter((t) => t.pnl < 0);
    if (strategy !== "all") out = out.filter((t) => t.strategy === strategy);
    const sorted = [...out];
    sorted.sort((a, b) => {
      switch (sort) {
        case "newest": return +new Date(b.trade_date) - +new Date(a.trade_date);
        case "oldest": return +new Date(a.trade_date) - +new Date(b.trade_date);
        case "highest": return b.pnl - a.pnl;
        case "lowest": return a.pnl - b.pnl;
      }
    });
    return sorted;
  }, [trades, q, side, strategy, sort]);

  return (
    <AppShell
      title="Trades"
      subtitle={`${filtered.length} of ${trades.length} trades`}
      actions={
        <Button asChild className="btn-glow">
          <Link to="/add-trade"><PlusCircle className="size-4" /> Add Trade</Link>
        </Button>
      }
    >
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search symbol, strategy, emotion..." className="pl-9 bg-background border-border" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Select value={side} onValueChange={(v) => setSide(v as any)}>
            <SelectTrigger className="w-[130px] bg-background"><Filter className="size-3.5 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Results</SelectItem>
              <SelectItem value="wins">Wins Only</SelectItem>
              <SelectItem value="losses">Losses Only</SelectItem>
            </SelectContent>
          </Select>
          <Select value={strategy} onValueChange={setStrategy}>
            <SelectTrigger className="w-[150px] bg-background"><SelectValue placeholder="Strategy" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Strategies</SelectItem>
              {strategies.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="w-[150px] bg-background"><ArrowUpDown className="size-3.5 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
              <SelectItem value="highest">Highest PnL</SelectItem>
              <SelectItem value="lowest">Lowest PnL</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border bg-background/40">
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-5 py-3 font-medium">Symbol</th>
                <th className="px-5 py-3 font-medium">Side</th>
                <th className="px-5 py-3 font-medium text-right">PnL</th>
                <th className="px-5 py-3 font-medium">Strategy</th>
                <th className="px-5 py-3 font-medium">Emotion</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, i) => (
                <Row key={t.id} t={t} i={i} onView={() => nav({ to: "/trades/$id", params: { id: t.id } })} onDelete={() => { remove(t.id); toast.success("Trade deleted"); }} />
              ))}
              {!filtered.length && (
                <tr><td colSpan={8} className="px-5 py-16 text-center text-muted-foreground">No trades match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

function Row({ t, i, onView, onDelete }: { t: Trade; i: number; onView: () => void; onDelete: () => void }) {
  const { format: fmt } = useCurrency();
  return (
    <tr className="border-b border-border/60 last:border-0 transition-colors hover:bg-secondary/40 group">
      <td className="px-5 py-3 text-xs text-muted-foreground font-mono">#{(i + 1).toString().padStart(4, "0")}</td>
      <td className="px-5 py-3 font-mono font-semibold">{t.symbol}</td>
      <td className="px-5 py-3">
        <span className={cn("text-xs px-2 py-0.5 rounded-md ring-1", t.side === "long" ? "bg-profit-soft text-profit ring-profit/30" : "bg-loss-soft text-loss ring-loss/30")}>{t.side.toUpperCase()}</span>
      </td>
      <td className={cn("px-5 py-3 text-right font-mono tabular-nums font-medium", t.pnl >= 0 ? "text-profit" : "text-loss")}>
        {t.pnl >= 0 ? "+" : ""}{fmt(t.pnl)}
      </td>
      <td className="px-5 py-3 text-muted-foreground">{t.strategy}</td>
      <td className="px-5 py-3 text-muted-foreground">{t.emotion}</td>
      <td className="px-5 py-3 text-muted-foreground">{new Date(t.trade_date).toLocaleDateString()}</td>
      <td className="px-5 py-3">
        <div className="flex items-center gap-1 justify-end opacity-60 group-hover:opacity-100 transition-opacity">
          <Button size="icon" variant="ghost" className="size-8" onClick={onView}><Eye className="size-4" /></Button>
          <Button size="icon" variant="ghost" className="size-8 hover:text-loss" onClick={onDelete}><Trash2 className="size-4" /></Button>
        </div>
      </td>
    </tr>
  );
}
