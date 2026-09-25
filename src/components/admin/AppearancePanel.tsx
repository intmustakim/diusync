import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import { AdminButton, Card, Field, Panel } from "./ui";

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const isHex = value.startsWith("#") && (value.length === 7 || value.length === 4);
  return (
    <div className="flex items-end gap-3">
      <div className="flex-1">
        <Field label={label} value={value} onChange={onChange} />
      </div>
      <div className="mb-1 relative h-9 w-9 rounded-lg border border-border overflow-hidden flex-shrink-0" style={{ background: value || 'transparent' }}>
        <input 
          type="color" 
          value={isHex ? value : "#000000"} 
          onChange={(e) => onChange(e.target.value)} 
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          title="Pick a color (hex)"
        />
      </div>
    </div>
  );
}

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
        <h2 className="sm:col-span-2 text-sm font-semibold">Light Mode Colours</h2>
        {(Object.keys(theme?.light || {}) as (keyof SiteConfig["theme"]["light"])[]).map((key) => (
          <ColorField 
            key={`light-${key}`} 
            label={key} 
            value={theme.light[key] || ""} 
            onChange={(v) => {
              setDirty(true);
              setTheme({ ...theme, light: { ...theme.light, [key]: v } });
            }} 
          />
        ))}
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Dark Mode Colours</h2>
        {(Object.keys(theme?.dark || {}) as (keyof SiteConfig["theme"]["dark"])[]).map((key) => (
          <ColorField 
            key={`dark-${key}`} 
            label={key} 
            value={theme.dark[key] || ""} 
            onChange={(v) => {
              setDirty(true);
              setTheme({ ...theme, dark: { ...theme.dark, [key]: v } });
            }} 
          />
        ))}
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Global Settings</h2>
        <Field
          label="Radius"
          value={theme?.radius || ""}
          onChange={(v) => {
            setDirty(true);
            setTheme({ ...theme, radius: v });
          }}
        />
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
