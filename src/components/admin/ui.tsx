import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Loader2, Upload, Crop as CropIcon, Image as ImageIcon, X } from "lucide-react";
import { uploadImageSafe } from "@/lib/image-upload";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";

export function Panel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">{title}</h1>
          {description ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  multiline,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  type?: string;
}) {
  const shared =
    "mt-1.5 w-full h-[46px] rounded-[12px] border-2 border-transparent bg-[var(--sub)] px-3.5 text-sm font-medium text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors";
  const sharedTa =
    "mt-1.5 w-full rounded-[12px] border-2 border-transparent bg-[var(--sub)] px-3.5 py-3 text-sm font-medium text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors";
  return (
    <label className="block text-sm">
      <span className="font-medium text-foreground">{label}</span>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={sharedTa}
        />
      ) : (
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={shared}
        />
      )}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}) {
  const shared =
    "mt-1.5 w-full rounded-[12px] border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-foreground transition-colors cursor-pointer";
  return (
    <label className="block text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={shared}
      >
        <option value="" disabled>Select {label}</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </label>
  );
}

export function AdminButton({
  children,
  onClick,
  variant = "primary",
  disabled,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger" | "secondary";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = {
    primary: "bg-foreground text-background hover:opacity-90",
    ghost: "border border-border bg-card text-foreground hover:bg-secondary",
    danger: "bg-destructive text-destructive-foreground hover:opacity-90",
    secondary: "bg-secondary border border-border text-foreground hover:bg-secondary/80",
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-semibold transition-opacity disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-3xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </Card>
  );
}

export function ImageField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a valid image file.");
      return;
    }

    setPendingFile(file);
    setCropSrc(null);
    setCropperOpen(true);
    e.target.value = "";
  };

  const handleCropExisting = () => {
    if (!value) return;
    setPendingFile(null);
    setCropSrc(value);
    setCropperOpen(true);
  };

  const handleCropComplete = async (croppedFile: File) => {
    setUploading(true);
    try {
      const res = await uploadImageSafe(croppedFile);
      if (res.success && res.url) {
        onChange(res.url);
        toast.success("1:1 Cropped image uploaded to ImgBB successfully!");
      } else {
        toast.error(res.error || "Failed to upload image.");
      }
    } catch {
      toast.error("Error uploading image.");
    } finally {
      setUploading(false);
      setPendingFile(null);
      setCropSrc(null);
    }
  };

  return (
    <div className="space-y-2 block text-sm">
      <span className="font-medium block text-foreground">{label}</span>
      
      {/* Live Preview & Input Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {value ? (
          <div className="relative group shrink-0">
            <div className="h-14 w-14 rounded-xl border border-border overflow-hidden bg-muted flex items-center justify-center">
              <img
                src={value}
                alt="Preview"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            </div>
            <button
              type="button"
              onClick={handleCropExisting}
              className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
              title="Re-crop image (1:1)"
            >
              <CropIcon className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="h-14 w-14 rounded-xl border border-dashed border-border shrink-0 bg-muted/40 flex items-center justify-center text-muted-foreground">
            <ImageIcon className="h-5 w-5 opacity-50" />
          </div>
        )}

        <div className="flex-1 w-full flex gap-2 items-center">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || "https://..."}
            className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary font-mono"
          />

          {value && (
            <button
              type="button"
              onClick={handleCropExisting}
              disabled={uploading}
              className="h-10 px-3 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 shrink-0 transition-colors"
              title="Crop image in 1:1 ratio"
            >
              <CropIcon className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Crop 1:1</span>
            </button>
          )}

          <div className="relative shrink-0 overflow-hidden">
            <button
              type="button"
              disabled={uploading}
              className="h-10 px-3.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              ) : (
                <Upload className="h-4 w-4 text-emerald-400" />
              )}
              <span className="hidden sm:inline">Upload</span>
            </button>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </div>

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="h-10 w-10 rounded-xl border border-border bg-card hover:bg-rose-500/10 hover:border-rose-500/30 text-muted-foreground hover:text-rose-400 flex items-center justify-center shrink-0 transition-colors"
              title="Clear image URL"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 1:1 Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => {
          setCropperOpen(false);
          setPendingFile(null);
          setCropSrc(null);
        }}
        imageFile={pendingFile}
        imageSrc={cropSrc}
        onCropComplete={handleCropComplete}
        title="Crop Image (1:1 Ratio)"
      />
    </div>
  );
}
