import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { Save, Loader2, UploadCloud, ImageIcon } from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { SiteConfig } from "@/lib/types";
import { AdminButton, Card, Field, Panel } from "./ui";

export function PromotionPanel() {
  const { config } = useSiteConfig();
  const [promotion, setPromotion] = useState<Required<SiteConfig>["promotion"]>({
    enabled: false,
    imageUrl: "",
    primaryBadge: "",
    secondaryBadge: "",
    title: "",
    description: "",
    buttonText: "",
    buttonLink: "",
  });
  const [dirty, setDirty] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!dirty && config.promotion) {
      setPromotion(config.promotion);
    }
  }, [config, dirty]);

  const save = async () => {
    try {
      await dbWrite.setSiteSection("promotion", promotion);
      setDirty(false);
      toast.success("Promotion settings saved.");
    } catch {
      toast.error("Could not save the changes.");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formDataObj = new FormData();
    formDataObj.append("image", file);

    try {
      const res = await fetch("https://api.imgbb.com/1/upload?key=d16f9e2279ed67d44e6531987b56a995", {
        method: "POST",
        body: formDataObj,
      });
      const data = await res.json();
      if (data.success) {
        setDirty(true);
        setPromotion(prev => ({ ...prev, imageUrl: data.data.url }));
        toast.success("Banner image uploaded successfully");
      } else {
        toast.error("Failed to upload image: " + data.error?.message);
      }
    } catch (err: any) {
      toast.error("Error uploading image");
    } finally {
      setUploadingImage(false);
      e.target.value = ''; // Reset input
    }
  };

  return (
    <Panel
      title="Promotions"
      description="Run a promotion on the homepage. Customize the banner, text, and link."
      actions={
        <AdminButton onClick={() => void save()} disabled={!dirty}>
          <Save className="h-4 w-4" /> Save changes
        </AdminButton>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-sm font-semibold">Enable Promotion</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Toggle the promotion section on the homepage.
            </p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={promotion.enabled}
              onChange={(e) => {
                setDirty(true);
                setPromotion({ ...promotion, enabled: e.target.checked });
              }}
            />
            <div className="peer h-6 w-11 rounded-full bg-secondary after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border after:bg-card after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white rtl:peer-checked:after:-translate-x-full" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Image Upload section */}
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              Banner Image
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Image URL or upload..."
                className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                value={promotion.imageUrl}
                onChange={(e) => {
                  setDirty(true);
                  setPromotion({ ...promotion, imageUrl: e.target.value });
                }}
              />
              <div className="flex gap-2">
                <AdminButton type="button" disabled={uploadingImage} variant="secondary" className="px-3" onClick={() => fileInputRef.current?.click()}>
                  {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4 mr-2" />}
                  {uploadingImage ? "Uploading..." : "Upload Image"}
                </AdminButton>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                />
              </div>
            </div>
            {promotion.imageUrl && (
              <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card/50 max-w-sm">
                <img src={promotion.imageUrl} alt="Promotion Banner" className="w-full h-auto object-cover max-h-48" />
              </div>
            )}
          </div>

          <Field
            label="Primary Badge (e.g. ONE-ELIXIR x DIU...)"
            value={promotion.primaryBadge}
            onChange={(v) => {
              setDirty(true);
              setPromotion({ ...promotion, primaryBadge: v });
            }}
          />
          <Field
            label="Secondary Badge (e.g. Code: DCS10)"
            value={promotion.secondaryBadge}
            onChange={(v) => {
              setDirty(true);
              setPromotion({ ...promotion, secondaryBadge: v });
            }}
          />
          <div className="sm:col-span-2">
            <Field
              label="Title"
              value={promotion.title}
              onChange={(v) => {
                setDirty(true);
                setPromotion({ ...promotion, title: v });
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              Description
            </label>
            <textarea
              value={promotion.description}
              onChange={(e) => {
                setDirty(true);
                setPromotion({ ...promotion, description: e.target.value });
              }}
              rows={3}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <Field
            label="Button Text (e.g. Visit Facebook Page)"
            value={promotion.buttonText}
            onChange={(v) => {
              setDirty(true);
              setPromotion({ ...promotion, buttonText: v });
            }}
          />
          <Field
            label="Button Link URL"
            value={promotion.buttonLink}
            onChange={(v) => {
              setDirty(true);
              setPromotion({ ...promotion, buttonLink: v });
            }}
          />
        </div>
      </Card>
    </Panel>
  );
}
