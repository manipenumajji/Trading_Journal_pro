import { createFileRoute, Link, useParams, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useTrades } from "@/lib/trades-store";
import { useCurrency } from "@/lib/settings-store";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trash2, TrendingUp, TrendingDown, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/trades/$id")({
  head: () => ({ meta: [{ title: "Trade Details — EdgeJournal" }] }),
  component: TradeDetail,
});

function TradeDetail() {
  const { id } = useParams({ from: "/trades/$id" });
  const { trades, remove } = useTrades();
  const { format: fmt } = useCurrency();
  const nav = useNavigate();
  const t = trades.find((x) => x.id === id);

  if (!t) {
    return (
      <AppShell title="Trade not found">
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <p className="text-muted-foreground">This trade no longer exists.</p>
          <Button asChild className="mt-4"><Link to="/trades">Back to Trades</Link></Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={`${t.symbol} · ${t.side.toUpperCase()}`}
      subtitle={new Date(t.trade_date).toLocaleString()}
      actions={
        <>
          <Button variant="outline" asChild><Link to="/trades"><ArrowLeft className="size-4" /> Back</Link></Button>
          <Button variant="outline" className="hover:text-loss" onClick={() => { remove(t.id); toast.success("Trade deleted"); nav({ to: "/trades" }); }}><Trash2 className="size-4" /> Delete</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className={cn("p-6 border-b border-border", t.pnl >= 0 ? "bg-profit-soft" : "bg-loss-soft")}>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Profit / Loss</div>
              <div className={cn("text-5xl font-display font-semibold tabular-nums mt-2", t.pnl >= 0 ? "text-profit" : "text-loss")}>
                {t.pnl >= 0 ? "+" : ""}{fmt(t.pnl)}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                {t.quantity} × ({t.side === "long" ? `${t.exit_price} − ${t.entry_price}` : `${t.entry_price} − ${t.exit_price}`})
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-border">
              <Stat label="Entry" value={t.entry_price.toString()} mono />
              <Stat label="Exit" value={t.exit_price.toString()} mono />
              <Stat label="Quantity" value={t.quantity.toString()} mono />
              <Stat label="Side" value={
                <span className={cn("inline-flex items-center gap-1 text-sm font-semibold", t.side === "long" ? "text-profit" : "text-loss")}>
                  {t.side === "long" ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                  {t.side.toUpperCase()}
                </span>
              } />
            </div>
          </div>

          <Section title="Strategy & Context">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Pill label="Strategy" value={t.strategy} />
              <Pill label="Timeframe" value={t.timeframe} />
              <Pill label="Grade" value={t.trade_grade} accent />
            </div>
          </Section>

          <Section title="Emotional State">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-xl bg-secondary grid place-items-center text-xl">
                {t.emotion === "Confident" ? "💪" : t.emotion === "Fearful" ? "😨" : t.emotion === "Greedy" ? "🤑" : t.emotion === "FOMO" ? "⚡" : "🧘"}
              </div>
              <div>
                <div className="font-semibold">{t.emotion}</div>
                <div className="text-xs text-muted-foreground">Recorded mindset during this trade</div>
              </div>
            </div>
          </Section>

          {t.notes && (
            <Section title="Journal Notes">
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{t.notes}</p>
            </Section>
          )}

          <Section title="Chart Screenshots">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Shot label="Before Entry" img={t.before_image} />
              <Shot label="After Exit" img={t.after_image} />
            </div>
          </Section>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-3">Trade Summary</h3>
            <dl className="space-y-2.5 text-sm">
              <KV k="Symbol" v={<span className="font-mono">{t.symbol}</span>} />
              <KV k="Date" v={new Date(t.trade_date).toLocaleDateString()} />
              <KV k="Strategy" v={t.strategy} />
              <KV k="Timeframe" v={t.timeframe} />
              <KV k="Emotion" v={t.emotion} />
              <KV k="Grade" v={<span className="font-semibold text-primary">{t.trade_grade}</span>} />
              <KV k="PnL" v={<span className={cn("font-mono font-semibold", t.pnl >= 0 ? "text-profit" : "text-loss")}>{t.pnl >= 0 ? "+" : ""}{fmt(t.pnl)}</span>} />
            </dl>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border border-border bg-card p-5"><h2 className="text-base font-semibold mb-4">{title}</h2>{children}</div>;
}
function Stat({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="p-5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
      <div className={cn("mt-1 text-lg font-semibold", mono && "font-mono tabular-nums")}>{value}</div>
    </div>
  );
}
function Pill({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-lg border border-border bg-background/40 p-3", accent && "border-primary/40 bg-primary/5")}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("text-base font-semibold mt-0.5", accent && "text-primary")}>{value}</div>
    </div>
  );
}
function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-center justify-between"><dt className="text-muted-foreground text-xs uppercase tracking-wider">{k}</dt><dd>{v}</dd></div>;
}
function Shot({ label, img }: { label: string; img?: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1.5">{label}</div>
      <div className="aspect-video rounded-lg border border-border bg-background/50 grid place-items-center overflow-hidden group">
        {img ? <img src={img} alt={label} className="size-full object-contain transition-transform group-hover:scale-105" /> : (
          <div className="text-center text-muted-foreground">
            <ImageIcon className="size-8 mx-auto mb-2 opacity-50" />
            <div className="text-xs">No screenshot</div>
          </div>
        )}
      </div>
    </div>
  );
}
