import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ListOrdered, BarChart3, PlusCircle, Settings, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/trades", label: "Trades", icon: ListOrdered },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/add-trade", label: "Add Trade", icon: PlusCircle, accent: true },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground sticky top-0 h-screen">
      <div className="px-6 py-6 flex items-center gap-2.5 border-b border-sidebar-border">
        <div className="size-9 rounded-lg bg-primary/15 grid place-items-center ring-1 ring-primary/30">
          <TrendingUp className="size-5 text-primary" />
        </div>
        <div className="leading-tight">
          <div className="font-display font-semibold text-base tracking-tight">EdgeJournal</div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Trading Journal Pro</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {items.map((it) => {
          const active = it.exact ? pathname === it.to : pathname === it.to || pathname.startsWith(it.to + "/");
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              className={cn(
                "group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium",
                "transition-all duration-200 will-change-transform",
                "hover:bg-sidebar-accent hover:translate-x-1",
                active && "bg-sidebar-accent text-foreground",
                it.accent && !active && "text-primary",
              )}
            >
              <span
                className={cn(
                  "absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-full bg-primary opacity-0 transition-opacity",
                  active && "opacity-100",
                )}
              />
              <Icon className={cn("size-4 shrink-0", active && "text-primary")} />
              <span>{it.label}</span>
              {it.accent && (
                <span className="ml-auto text-[10px] rounded-md bg-primary/15 text-primary px-1.5 py-0.5 ring-1 ring-primary/30">+</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <div className="rounded-xl bg-gradient-to-br from-primary/10 to-transparent p-4 ring-1 ring-primary/20">
          <div className="text-xs text-muted-foreground">Pro Tip</div>
          <div className="text-sm mt-1 text-foreground/90">Journal every trade. Edge compounds with reflection.</div>
        </div>
      </div>
    </aside>
  );
}
