import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import { AdminButton, Card, Field, Panel } from "./ui";

export function AppearancePanel() {
  const { config } = useSiteConfig();
  const [theme, setTheme] = useState<SiteConfig["theme"]>(config.theme);
  const [seo, setSeo] = useState<SiteConfig["seo"]>(config.seo);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) {
      setTheme(config.theme);
      setSeo(config.seo);
    }
  }, [config, dirty]);

  const save = async () => {
    try {
      await dbWrite.setSiteConfig({ theme, seo });
      setDirty(false);
      toast.success("Appearance and search settings saved.");
    } catch {
      toast.error("Could not save the changes.");
    }
  };

  return (
    <Panel
      title="Appearance & SEO"
      description="Colours apply instantly across the public website."
      actions={
        <AdminButton onClick={() => void save()} disabled={!dirty}>
          <Save className="h-4 w-4" /> Save changes
        </AdminButton>
      }
    >
      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">
          Colours (any CSS colour, e.g. oklch(0.3 0.1 260) or #123456)
        </h2>
        {(Object.keys(theme) as (keyof SiteConfig["theme"])[]).map((key) => (
          <div key={key} className="flex items-end gap-3">
            <div className="flex-1">
              <Field
                label={key}
                value={theme[key]}
                onChange={(v) => {
                  setDirty(true);
                  setTheme({ ...theme, [key]: v });
                }}
              />
            </div>
            {key !== "radius" ? (
              <span
                className="mb-1 h-9 w-9 rounded-lg border border-border"
                style={{ background: theme[key] }}
              />
            ) : null}
          </div>
        ))}
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Search engine listing</h2>
        {(Object.keys(seo) as (keyof SiteConfig["seo"])[]).map((key) => (
          <Field
            key={key}
            label={key}
            value={seo[key]}
            onChange={(v) => {
              setDirty(true);
              setSeo({ ...seo, [key]: v });
            }}
          />
        ))}
      </Card>
    </Panel>
  );
}
