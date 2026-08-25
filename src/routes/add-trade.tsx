import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { calcPnL, useTrades, Strategy, Timeframe, Emotion, Grade, Side } from "@/lib/trades-store";
import { useCurrency } from "@/lib/settings-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Upload, ImageIcon, TrendingUp, TrendingDown, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/add-trade")({
  head: () => ({
    meta: [{ title: "Add Trade — EdgeJournal" }],
  }),
  component: AddTrade,
});

const STRATS: Strategy[] = ["SMC", "Breakout", "Scalp", "Swing", "Liquidity Grab"];
const TFS: Timeframe[] = ["1M", "5M", "15M", "1H", "4H", "Daily"];
const EMOS: Emotion[] = ["Confident", "Fearful", "Greedy", "FOMO", "Calm"];
const GRADES: Grade[] = ["A+", "A", "B", "C", "D"];

function AddTrade() {
  const { add } = useTrades();
  const { format: fmt } = useCurrency();
  const nav = useNavigate();

  const [symbol, setSymbol] = useState("");
  const [side, setSide] = useState<Side>("long");
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [qty, setQty] = useState("");
  const [strategy, setStrategy] = useState<Strategy>("SMC");
  const [timeframe, setTimeframe] = useState<Timeframe>("1H");
  const [emotion, setEmotion] = useState<Emotion>("Calm");
  const [grade, setGrade] = useState<Grade>("A");
  const [notes, setNotes] = useState("");
  const [before, setBefore] = useState<string | undefined>();
  const [after, setAfter] = useState<string | undefined>();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const livePnl = useMemo(() => calcPnL(side, +entry || 0, +exit || 0, +qty || 0), [side, entry, exit, qty]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>, set: (s: string) => void) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => set(r.result as string);
    r.readAsDataURL(f);
  };

  const submit = () => {
    if (!symbol.trim()) return toast.error("Symbol is required");
    if (!entry || !exit || !qty) return toast.error("Entry, exit and quantity are required");
    add({
      symbol: symbol.toUpperCase().trim(), side,
      entry_price: +entry, exit_price: +exit, quantity: +qty,
      strategy, timeframe, emotion, trade_grade: grade,
      notes, trade_date: new Date(date).toISOString(),
      before_image: before, after_image: after,
    });
    toast.success("Trade journaled");
    nav({ to: "/trades" });
  };

  return (
    <AppShell title="Add Trade" subtitle="Log every detail. Patterns emerge from data." actions={
      <Button variant="outline" asChild><Link to="/trades"><ArrowLeft className="size-4" /> Cancel</Link></Button>
    }>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Section title="Trade Basics">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Symbol"><Input value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="BTCUSDT" className="font-mono uppercase" /></Field>
              <Field label="Trade Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label="Side">
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setSide("long")} className={cn("h-10 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ring-1", side === "long" ? "bg-profit-soft text-profit ring-profit/40" : "bg-secondary text-muted-foreground ring-border hover:text-foreground")}>
                    <TrendingUp className="size-4" /> Long
                  </button>
                  <button type="button" onClick={() => setSide("short")} className={cn("h-10 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ring-1", side === "short" ? "bg-loss-soft text-loss ring-loss/40" : "bg-secondary text-muted-foreground ring-border hover:text-foreground")}>
                    <TrendingDown className="size-4" /> Short
                  </button>
                </div>
              </Field>
              <Field label="Quantity"><Input type="number" step="any" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0.00" className="font-mono" /></Field>
              <Field label="Entry Price"><Input type="number" step="any" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.00" className="font-mono" /></Field>
              <Field label="Exit Price"><Input type="number" step="any" value={exit} onChange={(e) => setExit(e.target.value)} placeholder="0.00" className="font-mono" /></Field>
            </div>
          </Section>

          <Section title="Setup & Context">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Strategy">
                <Select value={strategy} onValueChange={(v) => setStrategy(v as Strategy)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STRATS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Timeframe">
                <div className="grid grid-cols-6 gap-1.5">
                  {TFS.map((t) => (
                    <button key={t} type="button" onClick={() => setTimeframe(t)} className={cn("h-9 rounded-md text-xs font-medium transition-all ring-1", timeframe === t ? "bg-primary text-primary-foreground ring-primary" : "bg-secondary text-muted-foreground ring-border hover:text-foreground")}>{t}</button>
                  ))}
                </div>
              </Field>
              <Field label="Emotion">
                <Select value={emotion} onValueChange={(v) => setEmotion(v as Emotion)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{EMOS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Trade Grade">
                <div className="grid grid-cols-5 gap-1.5">
                  {GRADES.map((g) => (
                    <button key={g} type="button" onClick={() => setGrade(g)} className={cn("h-9 rounded-md text-sm font-semibold font-display transition-all ring-1", grade === g ? "bg-primary text-primary-foreground ring-primary" : "bg-secondary text-muted-foreground ring-border hover:text-foreground")}>{g}</button>
                  ))}
                </div>
              </Field>
            </div>
          </Section>

          <Section title="Journal Notes">
            <Field label="What did you see? Why entered/exited? Mistakes? Lessons?">
              <Textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Be honest. Your future self will thank you." className="resize-none" />
            </Field>
          </Section>

          <Section title="Chart Screenshots">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Upl label="Before Entry" img={before} onChange={(e) => onFile(e, setBefore)} />
              <Upl label="After Exit" img={after} onChange={(e) => onFile(e, setAfter)} />
            </div>
          </Section>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-28 rounded-2xl border border-border bg-card p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Live PnL Preview</div>
            <div className={cn("mt-2 text-4xl font-display font-semibold tabular-nums", livePnl > 0 ? "text-profit" : livePnl < 0 ? "text-loss" : "text-foreground")}>
              {livePnl > 0 ? "+" : ""}{fmt(livePnl)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Updates as you type</div>

            <div className="mt-5 space-y-2 text-sm">
              <Row k="Symbol" v={symbol || "—"} mono />
              <Row k="Side" v={side.toUpperCase()} />
              <Row k="Qty × Δ" v={qty && entry && exit ? `${qty} × ${(side === "long" ? +exit - +entry : +entry - +exit).toFixed(2)}` : "—"} mono />
              <Row k="Strategy" v={strategy} />
              <Row k="Grade" v={grade} />
            </div>

            <Button onClick={submit} className="w-full mt-6 btn-glow h-11 text-base">Save Trade</Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</Label>
      {children}
    </div>
  );
}
function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-border/40 pb-2 last:border-0">
      <span className="text-muted-foreground text-xs uppercase tracking-wider">{k}</span>
      <span className={cn("font-medium", mono && "font-mono")}>{v}</span>
    </div>
  );
}
function Upl({ label, img, onChange }: { label: string; img?: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className="group cursor-pointer">
      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1.5">{label}</div>
      <div className="aspect-video rounded-lg border-2 border-dashed border-border bg-background/50 grid place-items-center text-muted-foreground overflow-hidden hover:border-primary/50 hover:bg-background transition-all">
        {img ? <img src={img} alt={label} className="size-full object-cover" /> : (
          <div className="text-center">
            <Upload className="size-6 mx-auto mb-2 opacity-70" />
            <div className="text-xs">Click to upload</div>
          </div>
        )}
      </div>
      <input type="file" accept="image/*" className="hidden" onChange={onChange} />
    </label>
  );
}
