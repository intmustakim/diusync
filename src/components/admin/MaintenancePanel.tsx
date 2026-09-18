import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import { AdminButton, Card, Field, Panel } from "./ui";

export function MaintenancePanel() {
  const { config } = useSiteConfig();
  const [maintenance, setMaintenance] = useState<Required<SiteConfig>["maintenance"]>({
    enabled: false,
    title: "",
    message: "",
    timerEndsAt: null,
  });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty && config.maintenance) {
      setMaintenance(config.maintenance);
    }
  }, [config, dirty]);

  const save = async () => {
    try {
      await dbWrite.setSiteSection("maintenance", maintenance);
      setDirty(false);
      toast.success("Maintenance settings saved.");
    } catch {
      toast.error("Could not save the changes.");
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDirty(true);
    if (!e.target.value) {
      setMaintenance({ ...maintenance, timerEndsAt: null });
      return;
    }
    const timestamp = new Date(e.target.value).getTime();
    setMaintenance({ ...maintenance, timerEndsAt: timestamp });
  };

  // Convert timestamp to local datetime-local format
  const getDatetimeValue = (timestamp?: number | null) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    // Format: YYYY-MM-DDThh:mm
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  return (
    <Panel
      title="Maintenance Mode"
      description="Enable this to block the homepage and show a maintenance message while uploading new routines."
      actions={
        <AdminButton onClick={() => void save()} disabled={!dirty}>
          <Save className="h-4 w-4" /> Save changes
        </AdminButton>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-sm font-semibold">Enable Maintenance Mode</h2>
            <p className="text-xs text-muted-foreground mt-1">
              When turned on, the search box and quick stats will be hidden, and a notification will be displayed instead.
            </p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={maintenance.enabled}
              onChange={(e) => {
                setDirty(true);
                setMaintenance({ ...maintenance, enabled: e.target.checked });
              }}
            />
            <div className="peer h-6 w-11 rounded-full bg-secondary after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border after:bg-card after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white rtl:peer-checked:after:-translate-x-full" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Title"
            value={maintenance.title}
            onChange={(v) => {
              setDirty(true);
              setMaintenance({ ...maintenance, title: v });
            }}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Countdown Timer (Optional)
            </label>
            <input
              type="datetime-local"
              value={getDatetimeValue(maintenance.timerEndsAt)}
              onChange={handleDateChange}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              Message
            </label>
            <textarea
              value={maintenance.message}
              onChange={(e) => {
                setDirty(true);
                setMaintenance({ ...maintenance, message: e.target.value });
              }}
              rows={3}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </Card>
    </Panel>
  );
}
