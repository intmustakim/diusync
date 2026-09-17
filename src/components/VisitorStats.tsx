import { Eye, Users, Radio } from "lucide-react";
import { useAnalytics } from "@/lib/analytics";

const format = (value: number) => new Intl.NumberFormat("en-US").format(value);

/** Live visitor counters shown to everyone on the public pages. */
export function VisitorStats() {
  const { totalViews, todayViews, onlineNow, loading } = useAnalytics();

  const items = [
    { icon: Eye, label: "Total visits", value: totalViews },
    { icon: Users, label: "Today", value: todayViews },
    { icon: Radio, label: "Online now", value: onlineNow, live: true },
  ];

  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-3 gap-2 rounded-2xl border border-border bg-card/70 p-2 text-center sm:gap-3 sm:p-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl px-2 py-2 sm:px-3">
          <span className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:text-xs">
            <item.icon className="h-3.5 w-3.5 text-primary" />
            {item.label}
          </span>
          <p className="mt-1 text-lg font-bold tabular-nums sm:text-2xl">
            {loading ? "—" : format(item.value)}
            {item.live && !loading ? (
              <span className="ml-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-primary align-middle" />
            ) : null}
          </p>
        </div>
      ))}
    </div>
  );
}
