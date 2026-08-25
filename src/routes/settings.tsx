import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useTrades } from "@/lib/trades-store";
import { useSettings, Settings as S } from "@/lib/settings-store";
import { toast } from "sonner";
import { Moon, RefreshCw, Trash2 } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — EdgeJournal" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings: s, update } = useSettings();
  const { reset } = useTrades();

  const set = <K extends keyof S>(k: K, v: S[K]) => {
    update(k, v);
    toast.success("Preference saved");
  };

  return (
    <AppShell title="Settings" subtitle="Tune the journal to your workflow.">
      <div className="max-w-3xl space-y-6">
        <Section title="Preferences" desc="These apply across the journal.">
          <Row label="Theme">
            <Select value={s.theme} onValueChange={(v) => set("theme", v as S["theme"])}>
              <SelectTrigger className="w-56"><Moon className="size-3.5 mr-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Dark (default)</SelectItem>
                <SelectItem value="light">Light</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Currency">
            <Select value={s.currency} onValueChange={(v) => set("currency", v)}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["USD", "EUR", "GBP", "INR", "JPY", "AUD"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Timezone">
            <Select value={s.timezone} onValueChange={(v) => set("timezone", v)}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["UTC", "America/New_York", "Europe/London", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Default Strategy">
            <Select value={s.defaultStrategy} onValueChange={(v) => set("defaultStrategy", v)}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["SMC", "Breakout", "Scalp", "Swing", "Liquidity Grab"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </Row>
        </Section>

        <Section title="Data" desc="Manage your local journal data.">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { reset(); toast.success("Journal reset to seed data"); }}>
              <RefreshCw className="size-4" /> Reset to sample data
            </Button>
            <Button variant="outline" className="hover:text-loss" onClick={() => { localStorage.removeItem("tjp.trades.v1"); window.dispatchEvent(new Event("tjp.trades.changed")); toast.success("All trades cleared"); }}>
              <Trash2 className="size-4" /> Clear all trades
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">Data is stored locally in your browser. Cloud sync ships in v3.</p>
        </Section>

        <Section title="Roadmap" desc="What's coming next.">
          <ul className="text-sm space-y-2">
            <RoadItem v="V2" t="Authentication" />
            <RoadItem v="V3" t="Cloud Database (PostgreSQL)" />
            <RoadItem v="V4" t="Trade Import (Binance, CoinDCX, Bybit)" />
            <RoadItem v="V5" t="AI Trade Review" />
            <RoadItem v="V6" t="AI Trading Coach" />
          </ul>
        </Section>
      </div>
    </AppShell>
  );
}

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-border/40 last:border-0">
      <Label className="text-sm">{label}</Label>
      <div>{children}</div>
    </div>
  );
}
function RoadItem({ v, t }: { v: string; t: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="text-[10px] font-mono font-semibold rounded-md bg-primary/10 text-primary px-2 py-1 ring-1 ring-primary/30">{v}</span>
      <span>{t}</span>
    </li>
  );
}
