import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import { AdminButton, Card, Field, Panel, ImageField } from "./ui";

export function ContentPanel() {
  const { config } = useSiteConfig();
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(config);
  }, [config, dirty]);

  const edit = (patch: Partial<SiteConfig>) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const save = async () => {
    try {
      await dbWrite.setSiteConfig(draft as unknown as Record<string, unknown>);
      setDirty(false);
      toast.success("Website text updated.");
    } catch {
      toast.error("Could not save the changes.");
    }
  };

  return (
    <Panel
      title="Content"
      description="Every word on the public website is editable here."
      actions={
        <AdminButton onClick={() => void save()} disabled={!dirty}>
          <Save className="h-4 w-4" /> Save changes
        </AdminButton>
      }
    >
      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Branding</h2>
        <Field label="Site name" value={draft.branding.siteName} onChange={(v) => edit({ branding: { ...draft.branding, siteName: v } })} />
        <Field label="University" value={draft.branding.university} onChange={(v) => edit({ branding: { ...draft.branding, university: v } })} />
        <Field label="Department" value={draft.branding.department} onChange={(v) => edit({ branding: { ...draft.branding, department: v } })} />
        <Field label="Motto" value={draft.branding.motto} onChange={(v) => edit({ branding: { ...draft.branding, motto: v } })} />
        <ImageField label="Logo URL" value={draft.branding.logoUrl} onChange={(v) => edit({ branding: { ...draft.branding, logoUrl: v } })} />
        <ImageField label="Poster Logo URL" value={draft.branding.posterLogoUrl ?? ""} onChange={(v) => edit({ branding: { ...draft.branding, posterLogoUrl: v } })} />
        <ImageField label="Favicon URL" value={draft.branding.faviconUrl} onChange={(v) => edit({ branding: { ...draft.branding, faviconUrl: v } })} />
        <div className="sm:col-span-2">
          <Field label="Custom Credit Text (Routine Bottom)" value={draft.branding.creditText ?? ""} onChange={(v) => edit({ branding: { ...draft.branding, creditText: v } })} />
        </div>
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Homepage</h2>
        <Field label="Eyebrow" value={draft.homepage.eyebrow} onChange={(v) => edit({ homepage: { ...draft.homepage, eyebrow: v } })} />
        <Field label="Heading" value={draft.homepage.heading} onChange={(v) => edit({ homepage: { ...draft.homepage, heading: v } })} />
        <Field label="Highlighted words" value={draft.homepage.highlight} onChange={(v) => edit({ homepage: { ...draft.homepage, highlight: v } })} />
        <Field label="Button text" value={draft.homepage.ctaText} onChange={(v) => edit({ homepage: { ...draft.homepage, ctaText: v } })} />
        <div className="sm:col-span-2">
          <Field multiline label="Subtitle" value={draft.homepage.subtitle} onChange={(v) => edit({ homepage: { ...draft.homepage, subtitle: v } })} />
        </div>
        <Field label="Announcement bar" value={draft.announcement} onChange={(v) => edit({ announcement: v })} />
        <Field label="Search placeholder" value={draft.search.placeholder} onChange={(v) => edit({ search: { ...draft.search, placeholder: v } })} />
        <div className="sm:col-span-2">
          <Field
            label="Search examples (comma separated)"
            value={draft.search.examples.join(", ")}
            onChange={(v) =>
              edit({
                search: {
                  ...draft.search,
                  examples: v.split(",").map((item) => item.trim()).filter(Boolean),
                },
              })
            }
          />
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Feature cards</h2>
          <AdminButton
            variant="ghost"
            onClick={() =>
              edit({ features: [...draft.features, { title: "", description: "" }] })
            }
          >
            <Plus className="h-4 w-4" /> Add card
          </AdminButton>
        </div>
        <div className="mt-4 space-y-4">
          {draft.features.map((feature, index) => (
            <div key={index} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
              <Field
                label="Title"
                value={feature.title}
                onChange={(v) => {
                  const features = [...draft.features];
                  features[index] = { ...feature, title: v };
                  edit({ features });
                }}
              />
              <Field
                label="Description"
                value={feature.description}
                onChange={(v) => {
                  const features = [...draft.features];
                  features[index] = { ...feature, description: v };
                  edit({ features });
                }}
              />
              <div className="flex items-end">
                <AdminButton
                  variant="danger"
                  onClick={() =>
                    edit({ features: draft.features.filter((_, i) => i !== index) })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </AdminButton>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Routine page</h2>
        <Field label="Title" value={draft.routine.title} onChange={(v) => edit({ routine: { ...draft.routine, title: v } })} />
        <Field label="Subtitle" value={draft.routine.subtitle} onChange={(v) => edit({ routine: { ...draft.routine, subtitle: v } })} />
        <Field multiline label="Notice" value={draft.routine.notice} onChange={(v) => edit({ routine: { ...draft.routine, notice: v } })} />
        <Field multiline label="Footer notice" value={draft.routine.footerNotice} onChange={(v) => edit({ routine: { ...draft.routine, footerNotice: v } })} />
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">Messages</h2>
        {(Object.keys(draft.messages) as (keyof SiteConfig["messages"])[]).map((key) => (
          <Field
            key={key}
            label={key}
            value={draft.messages[key]}
            onChange={(v) => edit({ messages: { ...draft.messages, [key]: v } })}
          />
        ))}
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-sm font-semibold">About &amp; contact</h2>
        <Field label="About title" value={draft.about.title} onChange={(v) => edit({ about: { ...draft.about, title: v } })} />
        <Field label="Contact title" value={draft.contact.title} onChange={(v) => edit({ contact: { ...draft.contact, title: v } })} />
        <div className="sm:col-span-2">
          <Field multiline label="About description" value={draft.about.description} onChange={(v) => edit({ about: { ...draft.about, description: v } })} />
        </div>
        <Field label="Email" value={draft.contact.email} onChange={(v) => edit({ contact: { ...draft.contact, email: v } })} />
        <Field label="Phone" value={draft.contact.phone} onChange={(v) => edit({ contact: { ...draft.contact, phone: v } })} />
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Footer</h2>
          <a
            href="/main/system/footer"
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            Open Advanced Footer Manager & Sections →
          </a>
        </div>
        <Field label="Heading" value={draft.footer.heading} onChange={(v) => edit({ footer: { ...draft.footer, heading: v } })} />
        <Field label="Copyright" value={draft.footer.copyright} onChange={(v) => edit({ footer: { ...draft.footer, copyright: v } })} />
        <Field label="Developed By" value={draft.footer.developedBy || ""} onChange={(v) => edit({ footer: { ...draft.footer, developedBy: v } })} />
        <div className="sm:col-span-2">
          <Field multiline label="Description" value={draft.footer.description} onChange={(v) => edit({ footer: { ...draft.footer, description: v } })} />
        </div>
      </Card>
    </Panel>
  );
}
