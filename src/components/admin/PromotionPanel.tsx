"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { uploadImageSafe } from "@/lib/image-upload";
import { normalizeMediaUrl, buildWhatsAppUrl } from "@/lib/utils";
import {
  Save,
  Loader2,
  UploadCloud,
  ImageIcon,
  Send,
  MessageSquare,
  MessageCircle,
  Phone,
  Mail,
  ExternalLink,
  CheckCircle2,
  Clock,
  Trash2,
  Search,
  X,
  Eye,
  Plus,
  Tag,
  Check,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Rocket,
  ShieldCheck,
  Settings,
  Flame,
  LayoutTemplate,
  DollarSign,
  ChevronDown,
  RefreshCw,
  Edit2,
  Crop as CropIcon,
} from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import {
  dbWrite,
  usePromotionRequests,
  useSiteConfig,
} from "@/lib/db";
import type {
  PromotionConfig,
  PromotionPackage,
  PromotionRequest,
} from "@/lib/types";
import {
  DEFAULT_PROMOTION_PACKAGES,
  DEFAULT_PROMOTION_POLICIES,
} from "@/lib/defaults";
import "./admin-dashboard.css";

export function PromotionPanel() {
  const { config } = useSiteConfig();
  const { requests, loading: requestsLoading } = usePromotionRequests();

  const [activeTab, setActiveTab] = useState<"requests" | "promotion" | "settings">("requests");

  // State for active homepage banner (Promotion tab)
  const [promotion, setPromotion] = useState<PromotionConfig>({
    enabled: false,
    imageUrl: "",
    primaryBadge: "",
    secondaryBadge: "",
    title: "",
    description: "",
    buttonText: "",
    buttonLink: "",
    headlineTitle: "",
    headlineSubtitle: "",
    packages: DEFAULT_PROMOTION_PACKAGES,
    policyNotes: DEFAULT_PROMOTION_POLICIES,
    contactEmail: "",
    contactPhone: "",
    contactWhatsapp: "",
    helplineStatusText: "Direct Maintainer Desk · Typical Response < 1 Hour",
    helplineTitle: "Have Custom Sponsorship Questions or Need Design Help?",
    helplineDescription: "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly.",
    whatsappButtonText: "WhatsApp Chat",
  });

  const [dirty, setDirty] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  // Requests tab state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<PromotionRequest | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Settings tab: Package editor state
  const [editingPackage, setEditingPackage] = useState<PromotionPackage | null>(null);
  const [newPackageFeaturesText, setNewPackageFeaturesText] = useState("");
  const [newPolicyInput, setNewPolicyInput] = useState("");

  useEffect(() => {
    if (!dirty && config.promotion) {
      setPromotion({
        enabled: config.promotion.enabled ?? false,
        imageUrl: config.promotion.imageUrl || "",
        primaryBadge: config.promotion.primaryBadge || "",
        secondaryBadge: config.promotion.secondaryBadge || "",
        title: config.promotion.title || "",
        description: config.promotion.description || "",
        buttonText: config.promotion.buttonText || "",
        buttonLink: config.promotion.buttonLink || "",
        headlineTitle: config.promotion.headlineTitle || "Promote Your Brand & Reach Thousands of DIU Students",
        headlineSubtitle: config.promotion.headlineSubtitle || "High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.",
        packages: config.promotion.packages && config.promotion.packages.length > 0 ? config.promotion.packages : DEFAULT_PROMOTION_PACKAGES,
        policyNotes: config.promotion.policyNotes && config.promotion.policyNotes.length > 0 ? config.promotion.policyNotes : DEFAULT_PROMOTION_POLICIES,
        contactEmail: config.promotion.contactEmail || "",
        contactPhone: config.promotion.contactPhone || "",
        contactWhatsapp: config.promotion.contactWhatsapp || "",
        helplineStatusText: config.promotion.helplineStatusText || "Direct Maintainer Desk · Typical Response < 1 Hour",
        helplineTitle: config.promotion.helplineTitle || "Have Custom Sponsorship Questions or Need Design Help?",
        helplineDescription: config.promotion.helplineDescription || "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly.",
        whatsappButtonText: config.promotion.whatsappButtonText || "WhatsApp Chat",
      });
    }
  }, [config, dirty]);

  const savePromotionConfig = async () => {
    try {
      const sanitizedPromotion = {
        ...promotion,
        imageUrl: normalizeMediaUrl(promotion.imageUrl),
      };
      await dbWrite.setSiteSection("promotion", sanitizedPromotion);
      setPromotion(sanitizedPromotion);
      setDirty(false);
      toast.success("Promotion settings saved successfully!");
    } catch {
      toast.error("Could not save the changes.");
    }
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
    if (e.target) e.target.value = "";
  };

  const handleCropExistingImage = () => {
    if (!promotion.imageUrl) return;
    setPendingCropFile(null);
    setCropSrc(promotion.imageUrl);
    setCropperOpen(true);
  };

  const handleCropComplete = async (croppedFile: File) => {
    setUploadingImage(true);
    try {
      const res = await uploadImageSafe(croppedFile);
      if (res.success && res.url) {
        setDirty(true);
        setPromotion((prev) => ({ ...prev, imageUrl: res.url! }));
        toast.success("1:1 Cropped banner image uploaded successfully");
      } else {
        toast.error(res.error || "Failed to upload image");
      }
    } catch {
      toast.error("Error uploading image");
    } finally {
      setUploadingImage(false);
      setPendingCropFile(null);
      setCropSrc(null);
    }
  };

  // Filter requests
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesBrand = req.brandName?.toLowerCase().includes(q);
        const matchesContact = req.contactName?.toLowerCase().includes(q);
        const matchesPhone = req.phone?.toLowerCase().includes(q);
        const matchesEmail = req.email?.toLowerCase().includes(q);
        const matchesPackage = req.packageName?.toLowerCase().includes(q);
        const matchesNotes = req.notes?.toLowerCase().includes(q);
        if (!matchesBrand && !matchesContact && !matchesPhone && !matchesEmail && !matchesPackage && !matchesNotes) {
          return false;
        }
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const pendingCount = useMemo(() => {
    return requests.filter((r) => r.status === "pending").length;
  }, [requests]);

  // Request actions
  const handleApproveAndLaunch = async (req: PromotionRequest) => {
    if (!confirm(`Are you sure you want to approve "${req.brandName}" and immediately activate their banner on the homepage?`)) {
      return;
    }
    try {
      await dbWrite.approveAndLaunchPromotion(req);
      if (selectedRequest?.id === req.id) {
        setSelectedRequest({ ...req, status: "approved" });
      }
      toast.success(`Promotion for ${req.brandName} is now LIVE on the homepage!`);
    } catch {
      toast.error("Failed to launch promotion.");
    }
  };

  const handleUpdateStatus = async (id: string, status: PromotionRequest["status"]) => {
    try {
      await dbWrite.updatePromotionRequestStatus(id, status);
      if (selectedRequest?.id === id) {
        setSelectedRequest({ ...selectedRequest, status });
      }
      toast.success(`Request marked as ${status}.`);
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteRequest = async (id: string) => {
    try {
      await dbWrite.deletePromotionRequest(id);
      setConfirmDeleteId(null);
      if (selectedRequest?.id === id) {
        setSelectedRequest(null);
      }
      toast.success("Request deleted.");
    } catch {
      toast.error("Failed to delete request.");
    }
  };

  // Package editor helpers
  const handleSavePackage = () => {
    if (!editingPackage?.name.trim() || !editingPackage?.price.trim()) {
      toast.error("Please provide a package name and price.");
      return;
    }

    const featuresList = newPackageFeaturesText
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);

    const updatedPackage: PromotionPackage = {
      ...editingPackage,
      features: featuresList,
    };

    const currentPackages = promotion.packages || [];
    const exists = currentPackages.some((p) => p.id === updatedPackage.id);

    const updatedList = exists
      ? currentPackages.map((p) => (p.id === updatedPackage.id ? updatedPackage : p))
      : [...currentPackages, updatedPackage];

    setPromotion((prev) => ({ ...prev, packages: updatedList }));
    setDirty(true);
    setEditingPackage(null);
    toast.success("Package updated. Remember to click 'Save Settings' to publish.");
  };

  const handleDeletePackage = (packageId: string) => {
    if (!confirm("Are you sure you want to delete this package?")) return;
    const updatedList = (promotion.packages || []).filter((p) => p.id !== packageId);
    setPromotion((prev) => ({ ...prev, packages: updatedList }));
    setDirty(true);
    toast.success("Package deleted from list.");
  };

  const handleAddPolicy = () => {
    if (!newPolicyInput.trim()) return;
    const updatedPolicies = [...(promotion.policyNotes || []), newPolicyInput.trim()];
    setPromotion((prev) => ({ ...prev, policyNotes: updatedPolicies }));
    setNewPolicyInput("");
    setDirty(true);
  };

  const handleDeletePolicy = (index: number) => {
    const updatedPolicies = (promotion.policyNotes || []).filter((_, i) => i !== index);
    setPromotion((prev) => ({ ...prev, policyNotes: updatedPolicies }));
    setDirty(true);
  };

  return (
    <div className="diu-admin-wrap diu-promotion-wrap">
      {/* 1:1 Lead Section */}
      <div className="diu-fac-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1>Promotions &amp; Brand Partnerships</h1>
            <p className="diu-lead-sub">
              Review advertiser promotion requests, customize active homepage banners, and configure public promotion packages.
            </p>
          </div>

          <button
            type="button"
            onClick={savePromotionConfig}
            className="diu-fac-bt p"
          >
            <Save className="h-4 w-4" /> Save Changes
          </button>
        </div>
      </div>

      {/* Pill Tabs */}
      <div className="diu-dash-ch mb-5">
        <button
          type="button"
          aria-pressed={activeTab === "requests"}
          className={activeTab === "requests" ? "active" : ""}
          onClick={() => setActiveTab("requests")}
        >
          <span className="inline-flex items-center gap-1.5">
            <Rocket className="h-4 w-4" />
            Request ({requests.length})
          </span>
          {pendingCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "promotion"}
          className={activeTab === "promotion" ? "active" : ""}
          onClick={() => setActiveTab("promotion")}
        >
          <span className="inline-flex items-center gap-1.5">
            <Rocket className="h-4 w-4" />
            Promotion
          </span>
          {promotion.enabled && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
              LIVE
            </span>
          )}
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "settings"}
          className={activeTab === "settings" ? "active" : ""}
          onClick={() => setActiveTab("settings")}
        >
          <span className="inline-flex items-center gap-1.5">
            <Settings className="h-4 w-4" />
            Settings
          </span>
        </button>
      </div>

      {/* ===================== TAB 1: CAMPAIGN REQUESTS ===================== */}
      {activeTab === "requests" && (
        <div className="diu-fac-lay">
          {/* Left Sticky Sidebar */}
          <aside className="diu-fac-side">
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                  <Rocket className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--fg)] tracking-tight">Campaign Metrics</h3>
                  <p className="text-[11px] text-[var(--mut)]">Inbound proposals</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Total Requests</small>
                  <b className="text-lg font-bold text-[var(--fg)] mt-0.5 block">{requests.length}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Pending Review</small>
                  <b className="text-lg font-bold text-amber-500 mt-0.5 block">{pendingCount}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Approved</small>
                  <b className="text-lg font-bold text-emerald-500 mt-0.5 block">
                    {requests.filter((r) => r.status === "approved").length}
                  </b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Banner State</small>
                  <b className="text-sm font-bold mt-1 block">
                    {promotion.enabled ? (
                      <span className="text-emerald-500">Live Active</span>
                    ) : (
                      <span className="text-[var(--mut)]">Inactive</span>
                    )}
                  </b>
                </div>
              </div>
            </div>

            <div className="diu-fac-cd space-y-3">
              <h4 className="text-xs font-bold text-[var(--fg)] uppercase tracking-wider">Quick Direct Channels</h4>
              <p className="text-xs text-[var(--mut)]">Contact inbound sponsors directly via official DIU Sync desks.</p>
              <div className="space-y-1.5 text-xs text-[var(--mut)]">
                {promotion.contactPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-blue-500" />
                    <span>{promotion.contactPhone}</span>
                  </div>
                )}
                {promotion.contactEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-blue-500" />
                    <span>{promotion.contactEmail}</span>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Main Column */}
          <section className="diu-fac-mn">
            {/* Search & Status Filter Toolbar */}
            <div className="diu-fac-tb">
              <div className="diu-fac-sf">
                <Search className="diu-fac-si" />
                <input
                  type="text"
                  placeholder="Search brand, contact, phone or package..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="diu-fac-sc"
                    onClick={() => setSearchQuery("")}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses ({requests.length})</option>
                  <option value="pending">Pending ({pendingCount})</option>
                  <option value="contacted">Contacted</option>
                  <option value="approved">Approved &amp; Live</option>
                  <option value="rejected">Rejected</option>
                </select>
                <ChevronDown className="diu-fac-sa" />
              </div>
            </div>

            {/* Action Bar */}
            <div className="diu-fac-ac">
              <span className="text-xs font-semibold text-[var(--mut)]">
                Showing {filteredRequests.length} campaign request{filteredRequests.length === 1 ? "" : "s"}
              </span>
            </div>

            {/* Table Header */}
            <div className="diu-fac-lh">
              <div>Brand &amp; Campaign</div>
              <div>Package &amp; Pricing</div>
              <div>Status</div>
              <div style={{ textAlign: "right" }}>Actions</div>
            </div>

            {/* Requests List */}
            {requestsLoading ? (
              <div className="diu-fac-cd p-12 text-center text-xs text-[var(--mut)]">
                <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[var(--fg)]" />
                Loading promotion requests...
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="diu-fac-cd p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[var(--sub)] flex items-center justify-center mx-auto text-[var(--mut)]">
                  <Rocket className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-[var(--fg)]">No promotion requests found</h3>
                <p className="text-xs text-[var(--mut)] max-w-sm mx-auto">
                  {searchQuery || statusFilter !== "all"
                    ? "Try resetting your search query or status filter."
                    : "When brands or clubs submit sponsorship proposals, they will show up here."}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredRequests.map((req) => {
                  const isConfirming = confirmDeleteId === req.id;
                  const isPending = req.status === "pending";
                  const isApproved = req.status === "approved";

                  return (
                    <div
                      key={req.id}
                      className={`diu-fac-row ${req.status === "rejected" ? "opacity-60" : ""}`}
                    >
                      {/* Avatar */}
                      <div className="diu-fac-av shrink-0 bg-blue-500/15 text-blue-500 font-bold text-xs">
                        {req.brandName ? req.brandName.slice(0, 2).toUpperCase() : "AD"}
                      </div>

                      {/* Main Details */}
                      <div className="diu-fac-des min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <b className="text-sm font-bold text-[var(--fg)] tracking-tight">{req.brandName}</b>
                          <span className="text-[11px] text-[var(--mut)]">by {req.contactName}</span>
                          {req.websiteUrl && (
                            <a
                              href={req.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-semibold text-blue-500 hover:underline inline-flex items-center gap-1"
                            >
                              <span>Website</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--mut)] mt-1">
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="h-3 w-3 text-[var(--mut)]" /> {req.phone}
                          </span>
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-[var(--mut)]" /> {req.email}
                          </span>
                        </div>

                        {req.notes && (
                          <p className="text-xs text-[var(--mut)] mt-1.5 line-clamp-1 italic">
                            &ldquo;{req.notes}&rdquo;
                          </p>
                        )}

                        <small className="block text-[11px] text-[var(--mut)] mt-1 font-sans">
                          {new Date(req.createdAt).toLocaleString()}
                        </small>
                      </div>

                      {/* Package Pill & Status */}
                      <div className="shrink-0 flex flex-col items-start gap-1.5">
                        <span className="diu-fac-dp font-semibold">{req.packageName}</span>

                        <span
                          className={`diu-fac-ini ${
                            isApproved
                              ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                              : isPending
                              ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                              : "bg-[var(--sub)] text-[var(--mut)] border border-[var(--bd)]"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="diu-fac-acts shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedRequest(req)}
                          className="diu-fac-rb"
                          title="View proposal details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {isPending && (
                          <button
                            type="button"
                            onClick={() => void handleApproveAndLaunch(req)}
                            className="diu-fac-rb text-emerald-500"
                            title="Approve & Launch Banner Live"
                          >
                            <Rocket className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (isConfirming) {
                              void handleDeleteRequest(req.id);
                            } else {
                              setConfirmDeleteId(req.id);
                              setTimeout(() => setConfirmDeleteId((prev) => (prev === req.id ? null : prev)), 3000);
                            }
                          }}
                          className={`diu-fac-rb rd ${isConfirming ? "confirm" : ""}`}
                          title={isConfirming ? "Confirm permanent delete" : "Delete proposal"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================== TAB 2: ACTIVE HOMEPAGE BANNER ===================== */}
      {activeTab === "promotion" && (
        <div className="space-y-6">
          <div className="diu-fac-cd flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--fg)]">Homepage Hero Promotion Banner</h3>
              <p className="text-xs text-[var(--mut)]">
                Control the high-visibility promotional banner shown at the top of the student routine viewer.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="diu-fac-ck cursor-pointer">
                <input
                  type="checkbox"
                  checked={promotion.enabled}
                  onChange={(e) => {
                    setPromotion((prev) => ({ ...prev, enabled: e.target.checked }));
                    setDirty(true);
                  }}
                  className="diu-fac-cb"
                />
                <span className="text-xs font-bold text-[var(--fg)]">
                  {promotion.enabled ? "Banner Enabled (Live)" : "Banner Disabled"}
                </span>
              </label>

              <button
                type="button"
                onClick={savePromotionConfig}
                disabled={!dirty}
                className="diu-fac-bt p text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                Save Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Banner Live Preview */}
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--bd)]">
                <h4 className="font-bold text-[var(--fg)] text-sm">Banner Live Preview</h4>
                <span className={`text-[11px] font-bold ${promotion.enabled ? "text-emerald-500" : "text-[var(--mut)]"}`}>
                  {promotion.enabled ? "Currently Active on Homepage" : "Offline"}
                </span>
              </div>

              {promotion.imageUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-[var(--bd)] bg-[var(--sub)] aspect-[16/7]">
                  <Image
                    src={normalizeMediaUrl(promotion.imageUrl)}
                    alt={promotion.title || "Banner preview"}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[var(--bd)] bg-[var(--sub)] aspect-[16/7] flex flex-col items-center justify-center p-6 text-center text-xs text-[var(--mut)]">
                  <ImageIcon className="h-8 w-8 mb-2 opacity-50" />
                  <span>No banner image uploaded yet</span>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[var(--sub)] border border-[var(--bd)] space-y-2">
                <div className="flex items-center gap-2">
                  {promotion.primaryBadge && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-500 border border-blue-500/30">
                      {promotion.primaryBadge}
                    </span>
                  )}
                  {promotion.secondaryBadge && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      {promotion.secondaryBadge}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-[var(--fg)]">{promotion.title || "Headline Title"}</h3>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  {promotion.description || "Description preview text will appear here."}
                </p>
                {promotion.buttonText && (
                  <div className="pt-2">
                    <span className="diu-fac-bt p text-xs inline-flex items-center gap-1.5">
                      <span>{promotion.buttonText}</span>
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Banner Content Editor */}
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--bd)]">
                <h4 className="font-bold text-[var(--fg)] text-sm">Banner Content &amp; Media</h4>
                <div className="flex items-center gap-2">
                  {promotion.imageUrl && (
                    <button
                      type="button"
                      onClick={handleCropExistingImage}
                      disabled={uploadingImage}
                      className="diu-fac-bt text-xs flex items-center gap-1.5"
                      title="Crop banner image in 1:1 square ratio"
                    >
                      <CropIcon className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Crop 1:1</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="diu-fac-bt text-xs flex items-center gap-1.5"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingImage ? "Uploading..." : "Upload New Image"}</span>
                  </button>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageFileSelect}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Banner Headline Title *</label>
                  <input
                    type="text"
                    value={promotion.title}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, title: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="e.g. DIU Intra University Hackathon 2026"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Banner Description *</label>
                  <textarea
                    rows={3}
                    value={promotion.description}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, description: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Brief description of the announcement..."
                    className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--fg)]">Primary Badge</label>
                    <input
                      type="text"
                      value={promotion.primaryBadge}
                      onChange={(e) => {
                        setPromotion((prev) => ({ ...prev, primaryBadge: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="e.g. SPONSORED"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--fg)]">Secondary Badge</label>
                    <input
                      type="text"
                      value={promotion.secondaryBadge}
                      onChange={(e) => {
                        setPromotion((prev) => ({ ...prev, secondaryBadge: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="e.g. CLUB EVENT"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--fg)]">Button Text</label>
                    <input
                      type="text"
                      value={promotion.buttonText}
                      onChange={(e) => {
                        setPromotion((prev) => ({ ...prev, buttonText: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="e.g. Register Now"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--fg)]">Button Destination URL</label>
                    <input
                      type="url"
                      value={promotion.buttonLink}
                      onChange={(e) => {
                        setPromotion((prev) => ({ ...prev, buttonLink: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="https://..."
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Image URL (Direct)</label>
                  <input
                    type="url"
                    value={promotion.imageUrl}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, imageUrl: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="https://..."
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 3: SETTINGS ===================== */}
      {activeTab === "settings" && (
        <div className="space-y-6">
          {/* Public Page Copy Card */}
          <div className="diu-fac-cd p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--fg)] tracking-tight">Public Page Copy</h3>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                Headlines shown at the top of the /promotion public page.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                PAGE HEADLINE
              </label>
              <p className="text-[11px] text-[var(--mut)]">Main title on /promotion</p>
              <input
                type="text"
                value={promotion.headlineTitle}
                onChange={(e) => {
                  setPromotion((prev) => ({ ...prev, headlineTitle: e.target.value }));
                  setDirty(true);
                }}
                className="w-full h-11 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-semibold"
                placeholder="Promote Your Brand & Reach Thousands of DIU Students"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                PAGE SUBTITLE
              </label>
              <p className="text-[11px] text-[var(--mut)]">Supporting narrative under the headline.</p>
              <textarea
                rows={2}
                value={promotion.headlineSubtitle}
                onChange={(e) => {
                  setPromotion((prev) => ({ ...prev, headlineSubtitle: e.target.value }));
                  setDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] leading-relaxed"
                placeholder="High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty."
              />
            </div>
          </div>

          {/* Advertiser Helpline & Contacts Card */}
          <div className="diu-fac-cd p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-500 flex items-center justify-center shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[var(--fg)] tracking-tight">
                    Advertiser Helpline &amp; Contacts
                  </h3>
                  <p className="text-xs text-[var(--mut)] mt-0.5">
                    Manage contact channels (WhatsApp, phone, email) and the headline narrative displayed on the /promotion helpline card.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={savePromotionConfig}
                className="diu-fac-bt p text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                Save Contact Settings
              </button>
            </div>

            {/* CONTACT CHANNELS & ACTIONS */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider">
                CONTACT CHANNELS &amp; ACTIONS
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    SPONSOR WHATSAPP
                  </label>
                  <p className="text-[11px] text-[var(--mut)] truncate">Phone number, username, or wa.me link</p>
                  <input
                    type="text"
                    value={promotion.contactWhatsapp}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, contactWhatsapp: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="+8801742183554 or username"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-mono font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    WHATSAPP BUTTON LABEL
                  </label>
                  <p className="text-[11px] text-[var(--mut)] truncate">Label on the WhatsApp action button</p>
                  <input
                    type="text"
                    value={promotion.whatsappButtonText}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, whatsappButtonText: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="WhatsApp Chat"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    SPONSOR PHONE
                  </label>
                  <p className="text-[11px] text-[var(--mut)] truncate">Direct call telephone number</p>
                  <input
                    type="text"
                    value={promotion.contactPhone}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, contactPhone: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="+880 1XXXXXXXXX"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    SPONSOR EMAIL
                  </label>
                  <p className="text-[11px] text-[var(--mut)] truncate">Public inquiry email address</p>
                  <input
                    type="email"
                    value={promotion.contactEmail}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, contactEmail: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="contact@diusync.com"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-mono"
                  />
                </div>
              </div>
            </div>

            {/* HELPLINE CARD HEADER & CONTENT */}
            <div className="space-y-3 pt-4 border-t border-[var(--bd)]">
              <h4 className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider">
                HELPLINE CARD HEADER &amp; CONTENT
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    RESPONSE BADGE / STATUS TEXT
                  </label>
                  <p className="text-[11px] text-[var(--mut)]">Live status shown with the green ping dot</p>
                  <input
                    type="text"
                    value={promotion.helplineStatusText}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, helplineStatusText: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Direct Maintainer Desk · Typical Response < 1 Hour"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    HELPLINE CARD TITLE
                  </label>
                  <p className="text-[11px] text-[var(--mut)]">Primary headline inside the helpline banner</p>
                  <input
                    type="text"
                    value={promotion.helplineTitle}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, helplineTitle: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Have Custom Sponsorship Questions or Need Design Help?"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] font-semibold"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                    HELPLINE CARD DESCRIPTION
                  </label>
                  <p className="text-[11px] text-[var(--mut)]">Supporting narrative inside the helpline banner</p>
                  <textarea
                    rows={2}
                    value={promotion.helplineDescription}
                    onChange={(e) => {
                      setPromotion((prev) => ({ ...prev, helplineDescription: e.target.value }));
                      setDirty(true);
                    }}
                    placeholder="Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly."
                    className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* LIVE PREVIEW (AS DISPLAYED ON /PROMOTION) */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--bd)]">
              <label className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider block">
                LIVE PREVIEW (AS DISPLAYED ON /PROMOTION)
              </label>

              <div className="rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{promotion.helplineStatusText || "Direct Maintainer Desk · Typical Response < 1 Hour"}</span>
                  </div>
                  <h4 className="text-sm font-bold text-[var(--fg)]">
                    {promotion.helplineTitle || "Have Custom Sponsorship Questions or Need Design Help?"}
                  </h4>
                  <p className="text-xs text-[var(--mut)] leading-relaxed">
                    {promotion.helplineDescription || "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {promotion.contactWhatsapp && (
                    <a
                      href={buildWhatsAppUrl(promotion.contactWhatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{promotion.whatsappButtonText || "WhatsApp Chat"}</span>
                    </a>
                  )}
                  {promotion.contactEmail && (
                    <a
                      href={`mailto:${promotion.contactEmail}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--bd)] bg-[var(--card)] hover:bg-[var(--sub)] text-[var(--fg)] transition"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{promotion.contactEmail}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Promotion Packages & Policies */}
          <div className="diu-fac-cd flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--fg)]">Promotion Packages &amp; Policies</h3>
              <p className="text-xs text-[var(--mut)]">
                Configure rates, deliverables, and student organization partnership guidelines.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingPackage({
                    id: `pkg_${Date.now()}`,
                    name: "",
                    tagline: "",
                    price: "৳ ",
                    duration: "7 Days",
                    features: [],
                  });
                  setNewPackageFeaturesText("");
                }}
                className="diu-fac-bt text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Package
              </button>
              <button
                type="button"
                onClick={savePromotionConfig}
                disabled={!dirty}
                className="diu-fac-bt p text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                Save Settings
              </button>
            </div>
          </div>

          {/* Packages Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(promotion.packages || []).map((pkg) => (
              <div key={pkg.id} className="diu-fac-cd space-y-3 relative flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[var(--fg)]">{pkg.name}</h4>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      {pkg.price}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--mut)] mt-1">{pkg.tagline}</p>
                  <small className="text-[11px] font-semibold text-blue-500 mt-0.5 block">
                    Duration: {pkg.duration}
                  </small>

                  <ul className="mt-3 space-y-1.5 text-xs text-[var(--mut)] border-t border-[var(--bd)] pt-3">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--bd)]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPackage(pkg);
                      setNewPackageFeaturesText(pkg.features.join("\n"));
                    }}
                    className="diu-fac-rb"
                    title="Edit package"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePackage(pkg.id)}
                    className="diu-fac-rb rd"
                    title="Delete package"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Policies Editor */}
          <div className="diu-fac-cd space-y-4">
            <h4 className="font-bold text-sm text-[var(--fg)]">Sponsorship Policies &amp; Terms</h4>
            <div className="flex gap-2">
              <input
                type="text"
                value={newPolicyInput}
                onChange={(e) => setNewPolicyInput(e.target.value)}
                placeholder="Add a policy term or guideline..."
                className="flex-1 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
              <button
                type="button"
                onClick={handleAddPolicy}
                className="diu-fac-bt"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>

            <div className="space-y-1.5">
              {(promotion.policyNotes || []).map((note, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--sub)] text-xs text-[var(--fg)]">
                  <span>{note}</span>
                  <button
                    type="button"
                    onClick={() => handleDeletePolicy(idx)}
                    className="text-rose-500 hover:text-rose-600 p-1"
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Package Edit Modal */}
      {editingPackage && (
        <div className="diu-modal-scrim" onClick={() => setEditingPackage(null)}>
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="diu-modal-header">
              <div>
                <h3 className="text-base font-bold text-[var(--fg)]">
                  {editingPackage.name ? "Edit Promotion Package" : "Add Promotion Package"}
                </h3>
                <p className="text-xs text-[var(--mut)]">Define pricing, timeline, and feature bullets.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPackage(null)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">Package Title *</label>
                <input
                  type="text"
                  value={editingPackage.name}
                  onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })}
                  className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  placeholder="e.g. Starter Banner"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Price Label *</label>
                  <input
                    type="text"
                    value={editingPackage.price}
                    onChange={(e) => setEditingPackage({ ...editingPackage, price: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    placeholder="৳ 2,500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Duration *</label>
                  <input
                    type="text"
                    value={editingPackage.duration}
                    onChange={(e) => setEditingPackage({ ...editingPackage, duration: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    placeholder="7 Days Live"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">Features (1 per line)</label>
                <textarea
                  rows={4}
                  value={newPackageFeaturesText}
                  onChange={(e) => setNewPackageFeaturesText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] leading-relaxed"
                  placeholder="Top homepage banner visibility&#10;WhatsApp direct link"
                />
              </div>
            </div>

            <div className="diu-modal-footer">
              <button type="button" onClick={() => setEditingPackage(null)} className="diu-bt sm">
                Cancel
              </button>
              <button type="button" onClick={handleSavePackage} className="diu-bt p sm">
                Apply Package
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="diu-modal-scrim" onClick={() => setSelectedRequest(null)}>
          <div className="diu-modal-box max-w-lg animate-in fade-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="diu-modal-header">
              <div>
                <h3 className="text-base font-bold text-[var(--fg)]">{selectedRequest.brandName}</h3>
                <p className="text-xs text-[var(--mut)]">Sponsorship Proposal &amp; Contact Details</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-4">
              {selectedRequest.bannerImageUrl && (
                <div className="relative rounded-2xl overflow-hidden border border-[var(--bd)] aspect-[16/7] bg-[var(--sub)]">
                  <Image
                    src={normalizeMediaUrl(selectedRequest.bannerImageUrl)}
                    alt="Banner submission"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[var(--sub)]">
                  <small className="text-[var(--mut)] block">Contact Person</small>
                  <b>{selectedRequest.contactName}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)]">
                  <small className="text-[var(--mut)] block">Package Selected</small>
                  <b>{selectedRequest.packageName}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)]">
                  <small className="text-[var(--mut)] block">Phone Number</small>
                  <a href={`tel:${selectedRequest.phone}`} className="text-blue-500 font-mono">
                    {selectedRequest.phone}
                  </a>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)]">
                  <small className="text-[var(--mut)] block">Email Address</small>
                  <a href={`mailto:${selectedRequest.email}`} className="text-blue-500">
                    {selectedRequest.email}
                  </a>
                </div>
              </div>

              {selectedRequest.notes && (
                <div className="p-3 rounded-xl bg-[var(--sub)] text-xs">
                  <small className="text-[var(--mut)] block mb-1">Proposal Note:</small>
                  <p className="text-[var(--fg)]">{selectedRequest.notes}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-[var(--bd)]">
                <label className="text-xs font-semibold text-[var(--fg)]">Update Status:</label>
                <div className="diu-fac-sw flex-1">
                  <select
                    value={selectedRequest.status}
                    onChange={(e) => void handleUpdateStatus(selectedRequest.id, e.target.value as any)}
                    className="diu-fac-sl w-full"
                  >
                    <option value="pending">Pending</option>
                    <option value="contacted">Contacted</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <ChevronDown className="diu-fac-sa" />
                </div>
              </div>
            </div>

            <div className="diu-modal-footer">
              <button type="button" onClick={() => setSelectedRequest(null)} className="diu-bt sm">
                Close
              </button>
              {selectedRequest.status !== "approved" && (
                <button
                  type="button"
                  onClick={() => void handleApproveAndLaunch(selectedRequest)}
                  className="diu-bt p sm"
                >
                  <Rocket className="h-4 w-4" />
                  Approve &amp; Launch Live
                </button>
              )}
            </div>
          </div>
        </div>
      )}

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
        title="Crop Banner Image (1:1 Ratio)"
      />
    </div>
  );
}
