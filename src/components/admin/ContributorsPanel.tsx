"use client";

import { useState, useMemo, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { useContributors, dbWrite } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import {
  Code,
  Briefcase,
  UserX,
  Edit2,
  Loader2,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  ExternalLink,
  Globe,
  CheckCircle2,
  Sparkles,
  X,
  Upload,
  Crop as CropIcon,
  Image as ImageIcon,
  ClipboardList,
} from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { uploadImageSafe } from "@/lib/image-upload";
import { normalizeMediaUrl } from "@/lib/utils";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import { ContributorCardStudio } from "./ContributorCardStudio";
import { ContributorFormsPanel } from "./ContributorFormsPanel";
import type { Contributor } from "@/lib/types";
import "./admin-dashboard.css";

function ContributorAvatar({ name, imageUrl }: { name: string; imageUrl?: string }) {
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(() => normalizeMediaUrl(imageUrl));

  useEffect(() => {
    setHasError(false);
    setCurrentSrc(normalizeMediaUrl(imageUrl));
  }, [imageUrl]);

  const initials = useMemo(() => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return "";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [name]);

  return (
    <div className="relative h-12 w-12 rounded-full overflow-hidden border border-[var(--bd)] bg-[var(--sub)] shrink-0 flex items-center justify-center select-none">
      {currentSrc && !hasError ? (
        <img
          src={currentSrc}
          alt=""
          className="h-full w-full object-cover"
          onError={() => {
            if (currentSrc.startsWith("/image/")) {
              const filename = currentSrc.replace("/image/", "");
              const parts = filename.split(".");
              const id = parts[0];
              const ext = parts[1] || "jpg";
              if (id.length <= 16 && !id.startsWith("community_")) {
                const fallbackUrl = `https://i.ibb.co/${id}/image.${ext}`;
                if (currentSrc !== fallbackUrl) {
                  setCurrentSrc(fallbackUrl);
                  return;
                }
              }
            }
            setCurrentSrc("/fallback-avatar.svg");
          }}
        />
      ) : (
        <span className="font-bold text-xs text-[var(--fg)]">
          {initials}
        </span>
      )}
    </div>
  );
}

export function ContributorsPanel() {
  const pathname = usePathname();
  const router = useRouter();
  const { contributors, loading } = useContributors();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioContributor, setStudioContributor] = useState<Contributor | null>(null);

  const openStudio = (member?: Contributor) => {
    setStudioContributor(member || contributors[0] || null);
    setStudioOpen(true);
  };

  const isFormsRoute =
    pathname?.startsWith("/main/system/contributors/forms") ||
    pathname?.startsWith("/main/system/contributors/form/");

  const [workspaceTab, setWorkspaceTab] = useState<"directory" | "forms">(() =>
    isFormsRoute ? "forms" : "directory"
  );

  useEffect(() => {
    setWorkspaceTab(isFormsRoute ? "forms" : "directory");
  }, [isFormsRoute]);

  const switchWorkspaceTab = (next: "directory" | "forms") => {
    setWorkspaceTab(next);
    if (next === "forms") {
      if (!isFormsRoute) {
        router.push("/main/system/contributors/forms");
      }
    } else {
      router.push("/main/system/contributors");
    }
  };
  const [activeCategory, setActiveCategory] = useState<"all" | "leads" | "advisors" | "contributors">("all");

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    role: "",
    description: "",
    imageUrl: "",
    githubUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
    isLead: false,
    isAdvisor: false,
    active: true,
    designation: "",
    department: "",
    batch: "",
  });

  const openModal = (contributor?: any) => {
    if (contributor) {
      setFormData({
        id: contributor.id || "",
        name: contributor.name || "",
        role: contributor.role || "",
        description: contributor.description || "",
        imageUrl: contributor.imageUrl || "",
        githubUrl: contributor.githubUrl || "",
        linkedinUrl: contributor.linkedinUrl || "",
        portfolioUrl: contributor.portfolioUrl || "",
        isLead: Boolean(contributor.isLead),
        isAdvisor: Boolean(contributor.isAdvisor),
        active: contributor.active !== false,
        designation: contributor.designation || "",
        department: contributor.department || "",
        batch: contributor.batch || "",
      });
    } else {
      setFormData({
        id: "",
        name: "",
        role: "",
        description: "",
        imageUrl: "",
        githubUrl: "",
        linkedinUrl: "",
        portfolioUrl: "",
        isLead: false,
        isAdvisor: false,
        active: true,
        designation: "",
        department: "",
        batch: "",
      });
    }
    setModalOpen(true);
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a valid image file.");
      return;
    }

    setPendingCropFile(file);
    setCropSrc(null);
    setCropperOpen(true);
    e.target.value = "";
  };

  const handleCropExistingImage = () => {
    if (!formData.imageUrl) return;
    setPendingCropFile(null);
    setCropSrc(formData.imageUrl);
    setCropperOpen(true);
  };

  const handleCropComplete = async (croppedFile: File, previewUrl?: string) => {
    if (previewUrl) {
      setFormData((prev) => ({ ...prev, imageUrl: previewUrl }));
    }
    setUploadingImage(true);
    try {
      const res = await uploadImageSafe(croppedFile);
      if (res.success && res.url) {
        setFormData((prev) => ({ ...prev, imageUrl: normalizeMediaUrl(res.url!) }));
        toast.success("1:1 Cropped image uploaded successfully.");
      } else {
        toast.error(res.error || "Failed to upload image. Please try another file.");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Error uploading image. Please check your connection."));
    } finally {
      setUploadingImage(false);
      setPendingCropFile(null);
      setCropSrc(null);
    }
  };

  const handleSave = async () => {
    const name = formData.name || "";
    const role = formData.role || "";
    if (!name.trim() || !role.trim()) {
      toast.error("Name and role are required.");
      return;
    }

    setSaving(true);
    try {
      await dbWrite.saveContributor({
        ...formData,
        imageUrl: normalizeMediaUrl(formData.imageUrl),
      });
      toast.success("Contributor saved successfully.");
      setModalOpen(false);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to save contributor. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name}?`)) return;
    try {
      await dbWrite.deleteContributor(id);
      toast.success("Contributor removed.");
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to remove contributor. Please try again."));
    }
  };

  const filteredContributors = useMemo(() => {
    return contributors.filter((c) => {
      if (activeCategory === "leads") return c.isLead;
      if (activeCategory === "advisors") return c.isAdvisor;
      if (activeCategory === "contributors") return !c.isLead && !c.isAdvisor;
      return true;
    });
  }, [contributors, activeCategory]);

  const leadsCount = contributors.filter((c) => c.isLead).length;
  const advisorsCount = contributors.filter((c) => c.isAdvisor).length;
  const activeCount = contributors.filter((c) => c.active !== false).length;

  return (
    <div className="diu-admin-wrap diu-contributors-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Team & Contributors</h1>
            <p className="diu-lead-sub">
              Manage core project architects, lead maintainers, faculty advisors, and open-source contributors displayed on the public Contributors wall.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                switchWorkspaceTab(workspaceTab === "forms" ? "directory" : "forms")
              }
              className={`diu-bt ${workspaceTab === "forms" ? "p" : ""}`}
            >
              <ClipboardList className="h-4 w-4" />
              {workspaceTab === "forms" ? "Team Directory" : "Forms & Responses"}
            </button>
            <button
              type="button"
              onClick={() => openStudio()}
              className="diu-bt"
              disabled={contributors.length === 0}
            >
              <ImageIcon className="h-4 w-4" /> Photocard Studio
            </button>
            <button
              type="button"
              onClick={() => openModal()}
              className="diu-bt p"
            >
              <Plus className="h-4 w-4" /> Add Contributor
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--bd)] flex flex-wrap items-center justify-between gap-3">
          <div className="diu-psr-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "directory"}
              className={`diu-psr-tab-btn ${workspaceTab === "directory" ? "active" : ""}`}
              onClick={() => switchWorkspaceTab("directory")}
            >
              Team Directory ({contributors.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "forms"}
              className={`diu-psr-tab-btn ${workspaceTab === "forms" ? "active" : ""}`}
              onClick={() => switchWorkspaceTab("forms")}
            >
              <ClipboardList className="h-3.5 w-3.5 inline mr-1.5" />
              Forms &amp; Responses
            </button>
          </div>
        </div>
      </div>

      {workspaceTab === "forms" && (
        <ContributorFormsPanel onContributorCreated={() => switchWorkspaceTab("directory")} />
      )}

      <div className={workspaceTab === "forms" ? "hidden" : ""}>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Members</small>
          <b>{contributors.length}</b>
          <span>Community profiles</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Lead Maintainers</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-blue-500">{leadsCount}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <Sparkles className="h-3 w-3" /> Leads
            </span>
          </div>
          <span>Core architecture</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Faculty Advisors</small>
          <b>{advisorsCount}</b>
          <span>Academic counsel</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Public Visibility</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-emerald-500">{activeCount}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Live
            </span>
          </div>
          <span>Published to site</span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="diu-psr-tabs mt-6">
        <button
          type="button"
          onClick={() => setActiveCategory("all")}
          className={`diu-psr-tab-btn ${activeCategory === "all" ? "active" : ""}`}
        >
          All Members ({contributors.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveCategory("leads")}
          className={`diu-psr-tab-btn ${activeCategory === "leads" ? "active" : ""}`}
        >
          Lead Maintainers ({leadsCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveCategory("advisors")}
          className={`diu-psr-tab-btn ${activeCategory === "advisors" ? "active" : ""}`}
        >
          Faculty Advisors ({advisorsCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveCategory("contributors")}
          className={`diu-psr-tab-btn ${activeCategory === "contributors" ? "active" : ""}`}
        >
          Contributors ({contributors.length - leadsCount - advisorsCount})
        </button>
      </div>

      {/* Contributors Grid */}
      <div className="mt-4">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--mut)]">
            Loading team profiles...
          </div>
        ) : filteredContributors.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
              <Briefcase className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">No contributors found</h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                Add members to this category using the button above.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredContributors.map((c) => (
              <div
                key={c.id}
                className={`diu-card p-5 flex flex-col justify-between gap-4 transition-all ${
                  c.active === false ? "opacity-60 grayscale" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ContributorAvatar name={c.name} imageUrl={c.imageUrl} />

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[var(--fg)] truncate">
                          {c.name}
                        </h3>
                        <p className="text-xs text-[var(--mut)] truncate">
                          {c.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {c.isLead && (
                        <span className="diu-doc-pl ok" style={{ height: "22px", fontSize: "10.5px" }}>
                          Lead
                        </span>
                      )}
                      {c.isAdvisor && (
                        <span className="diu-doc-pl wn" style={{ height: "22px", fontSize: "10.5px" }}>
                          Advisor
                        </span>
                      )}
                    </div>
                  </div>

                  {c.description && (
                    <p className="text-xs text-[var(--mut)] line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[var(--mut)]">
                    {c.department && <span className="diu-rtn-tag">{c.department}</span>}
                    {c.batch && <span className="diu-rtn-tag">Batch {c.batch}</span>}
                  </div>
                </div>

                {/* Footer and Actions */}
                <div className="pt-3 border-t border-[var(--bd)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.githubUrl && (
                      <a
                        href={c.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--mut)] hover:text-[var(--fg)]"
                      >
                        <FaGithub className="h-4 w-4" />
                      </a>
                    )}
                    {c.linkedinUrl && (
                      <a
                        href={c.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--mut)] hover:text-[var(--fg)]"
                      >
                        <FaLinkedin className="h-4 w-4" />
                      </a>
                    )}
                    {c.portfolioUrl && (
                      <a
                        href={c.portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--mut)] hover:text-[var(--fg)]"
                      >
                        <Globe className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openStudio(c)}
                      className="diu-bt sm"
                      style={{ height: "30px", fontSize: "11px" }}
                      title="Generate 1:1 FB Photocard"
                    >
                      <ImageIcon className="h-3 w-3" /> Card
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal(c)}
                      className="diu-bt sm"
                      style={{ height: "30px", fontSize: "11px" }}
                    >
                      <Edit2 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id, c.name)}
                      className="diu-bt cf sm"
                      style={{ height: "30px", width: "30px", padding: 0 }}
                      title="Remove Member"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Contributor Modal */}
      {modalOpen && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="diu-modal-box max-w-lg animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <h3 className="text-base font-bold text-[var(--fg)]">
                {formData.id ? "Edit Contributor Profile" : "Add Contributor Profile"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Full Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Nur Said"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Project Role *</label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    placeholder="e.g. Lead Developer / UI Architect"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--fg)]">Bio / Contribution Details</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Short summary of contributions..."
                  rows={2}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              {/* Avatar Image Upload & 1:1 Preview */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">Avatar Image (1:1 Ratio)</label>
                <div className="flex items-center gap-3">
                  {formData.imageUrl ? (
                    <div className="relative h-11 w-11 rounded-xl border border-[var(--bd)] overflow-hidden shrink-0 bg-[var(--sub)] flex items-center justify-center">
                      <img
                        src={normalizeMediaUrl(formData.imageUrl)}
                        alt=""
                        className="h-full w-full object-cover relative z-10"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          const src = target.src;
                          if (src.includes("/image/")) {
                            const filename = src.split("/image/")[1];
                            const parts = filename.split(".");
                            const id = parts[0];
                            const ext = parts[1] || "jpg";
                            if (id.length <= 16 && !id.startsWith("community_")) {
                              const fallbackUrl = `https://i.ibb.co/${id}/image.${ext}`;
                              if (target.src !== fallbackUrl) {
                                target.src = fallbackUrl;
                                return;
                              }
                            }
                          }
                          // If masked URL failed, fall back to direct raw URL
                          if (formData.imageUrl.includes("ibb.co") && target.src.includes("/api/image?url=")) {
                            try {
                              const raw = decodeURIComponent(target.src.split("/api/image?url=")[1]);
                              if (target.src !== raw) {
                                target.src = raw;
                                return;
                              }
                            } catch {}
                          }
                          target.src = "/fallback-avatar.svg";
                        }}
                      />
                      <span className="font-bold text-xs text-[var(--fg)] select-none absolute z-0">
                        {(formData.name || "DIU").slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  ) : null}

                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="Image URL or upload a file..."
                    className="flex-1 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />

                  {formData.imageUrl && (
                    <button
                      type="button"
                      onClick={handleCropExistingImage}
                      disabled={uploadingImage}
                      className="diu-bt sm shrink-0 flex items-center gap-1.5"
                      title="Crop in 1:1 square ratio"
                    >
                      <CropIcon className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Crop 1:1</span>
                    </button>
                  )}

                  <label className="diu-bt sm shrink-0 cursor-pointer flex items-center gap-1.5">
                    {uploadingImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingImage ? "Uploading..." : "Upload File"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Academic Affiliation */}
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Department</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="SWE"
                    className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Batch</label>
                  <input
                    type="text"
                    value={formData.batch}
                    onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                    placeholder="64"
                    className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="Student / Lecturer"
                    className="w-full h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={formData.githubUrl}
                  onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                  placeholder="GitHub URL"
                  className="h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
                <input
                  type="text"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                  placeholder="LinkedIn URL"
                  className="h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
                <input
                  type="text"
                  value={formData.portfolioUrl}
                  onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                  placeholder="Portfolio / Site"
                  className="h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              {/* Checkbox Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={formData.isLead}
                    onChange={(e) => setFormData({ ...formData, isLead: e.target.checked })}
                    className="rounded border-[var(--bd)] h-4 w-4"
                  />
                  Lead Maintainer
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={formData.isAdvisor}
                    onChange={(e) => setFormData({ ...formData, isAdvisor: e.target.checked })}
                    className="rounded border-[var(--bd)] h-4 w-4"
                  />
                  Faculty Advisor
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                    className="rounded border-[var(--bd)] h-4 w-4"
                  />
                  Visible on Website
                </label>
              </div>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="diu-bt sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="diu-bt p sm"
              >
                {saving ? "Saving..." : "Save Contributor"}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* 1:1 Image Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => {
          setCropperOpen(false);
          setPendingCropFile(null);
          setCropSrc(null);
        }}
        imageFile={pendingCropFile}
        imageSrc={cropSrc}
        onCropComplete={handleCropComplete}
        circularMaskDefault={false}
        title="Crop Contributor Avatar (1:1 Ratio)"
      />

      {/* 1:1 Social Photocard Generator Studio */}
      <ContributorCardStudio
        isOpen={studioOpen}
        onClose={() => setStudioOpen(false)}
        contributors={contributors}
        initialContributor={studioContributor}
      />
    </div>
  );
}
