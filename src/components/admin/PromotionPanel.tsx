"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Image from "next/image";
import { toast } from "sonner";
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
} from "lucide-react";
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
import { AdminButton, Card, Panel } from "./ui";

function FormField({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {description && (
        <p className="text-[11px] text-muted-foreground/80">{description}</p>
      )}
      {children}
    </div>
  );
}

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

  // Requests tab state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<PromotionRequest | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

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
      await dbWrite.setSiteSection("promotion", promotion);
      setDirty(false);
      toast.success("Promotion settings saved successfully!");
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
        setPromotion((prev) => ({ ...prev, imageUrl: data.data.url }));
        toast.success("Banner image uploaded successfully");
      } else {
        toast.error("Failed to upload image: " + data.error?.message);
      }
    } catch {
      toast.error("Error uploading image");
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = "";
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
    if (!confirm("Are you sure you want to delete this promotion request?")) return;
    try {
      await dbWrite.deletePromotionRequest(id);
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
      features: featuresList.length > 0 ? featuresList : ["High visibility on DIUSync"],
    };

    const currentPackages = promotion.packages || [];
    const exists = currentPackages.some((p) => p.id === updatedPackage.id);

    const nextPackages = exists
      ? currentPackages.map((p) => (p.id === updatedPackage.id ? updatedPackage : p))
      : [...currentPackages, updatedPackage];

    setDirty(true);
    setPromotion((prev) => ({ ...prev, packages: nextPackages }));
    setEditingPackage(null);
    setNewPackageFeaturesText("");
    toast.success("Package updated! Remember to click Save Changes.");
  };

  const handleDeletePackage = (pkgId: string) => {
    if (!confirm("Are you sure you want to remove this package?")) return;
    const currentPackages = promotion.packages || [];
    setDirty(true);
    setPromotion((prev) => ({
      ...prev,
      packages: currentPackages.filter((p) => p.id !== pkgId),
    }));
    toast.success("Package removed.");
  };

  // Policy helpers
  const handleAddPolicy = () => {
    if (!newPolicyInput.trim()) return;
    setDirty(true);
    setPromotion((prev) => ({
      ...prev,
      policyNotes: [...(prev.policyNotes || []), newPolicyInput.trim()],
    }));
    setNewPolicyInput("");
  };

  const handleDeletePolicy = (index: number) => {
    const next = [...(promotion.policyNotes || [])];
    next.splice(index, 1);
    setDirty(true);
    setPromotion((prev) => ({ ...prev, policyNotes: next }));
  };

  return (
    <Panel
      title="Promotions & Brand Partnerships"
      description="Review advertiser promotion requests, customize active homepage banners, and configure public promotion packages."
      actions={
        activeTab !== "requests" ? (
          <AdminButton onClick={() => void savePromotionConfig()} disabled={!dirty}>
            <Save className="h-4 w-4 mr-1.5" />
            <span>Save Changes</span>
          </AdminButton>
        ) : undefined
      }
    >
      {/* 3-Tab Switcher Bar */}
      <div className="flex border-b border-border mb-6 overflow-x-auto">
        {/* Tab 1: Request */}
        <button
          type="button"
          onClick={() => setActiveTab("requests")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "requests"
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40"
          }`}
        >
          <Send className="h-4 w-4" />
          <span>Request</span>
          {pendingCount > 0 && (
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-primary text-primary-foreground">
              {pendingCount}
            </span>
          )}
        </button>

        {/* Tab 2: Promotion */}
        <button
          type="button"
          onClick={() => setActiveTab("promotion")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "promotion"
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40"
          }`}
        >
          <Rocket className="h-4 w-4" />
          <span>Promotion</span>
          {promotion.enabled && (
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Live Banner Active" />
          )}
        </button>

        {/* Tab 3: Settings */}
        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "settings"
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40"
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
          {dirty && (
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: PROMOTION REQUESTS                                      */}
      {/* ============================================================== */}
      {activeTab === "requests" && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by brand, person, phone, package..."
                className="w-full rounded-xl border border-border bg-card pl-9 pr-4 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-border bg-card p-1 text-xs font-medium">
                {["all", "pending", "contacted", "approved", "rejected"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-md capitalize transition-all ${
                      statusFilter === st
                        ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Master Detail View */}
          {requestsLoading ? (
            <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mb-2 text-primary" />
              <p className="text-sm">Loading promotion requests...</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Rocket className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-foreground">No promotion requests found</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                {searchQuery || statusFilter !== "all"
                  ? "No requests matched your active filters."
                  : "When brands or clubs apply from /promotion, their proposals will appear here."}
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Requests List Column */}
              <div className="lg:col-span-5 space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
                {filteredRequests.map((req) => {
                  const isSelected = selectedRequest?.id === req.id;
                  const dateStr = new Date(req.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  const statusColors: Record<string, string> = {
                    pending: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
                    contacted: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
                    approved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                    rejected: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
                  };

                  return (
                    <div
                      key={req.id}
                      onClick={() => setSelectedRequest(req)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/30"
                          : "border-border bg-card/70 hover:bg-card hover:border-border/80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-sm font-bold text-foreground truncate">
                          {req.brandName}
                        </span>
                        <span className="text-[11px] text-muted-foreground shrink-0">{dateStr}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                            statusColors[req.status] || "bg-secondary text-secondary-foreground"
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                          {req.packageName}
                        </span>
                        {req.imageUrl && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-secondary text-secondary-foreground">
                            <ImageIcon className="h-3 w-3" />
                            Banner
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-muted-foreground line-clamp-1">
                        Contact: <strong className="text-foreground">{req.contactName}</strong> ({req.phone})
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Request Details Preview Column */}
              <div className="lg:col-span-7">
                {selectedRequest ? (
                  <Card className="p-6 sticky top-20 border-border shadow-sm space-y-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-extrabold text-foreground">
                            {selectedRequest.brandName}
                          </h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                            {selectedRequest.packageName}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Submitted on{" "}
                          {new Date(selectedRequest.createdAt).toLocaleString("en-US", {
                            dateStyle: "full",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteRequest(selectedRequest.id)}
                          title="Delete Request"
                          className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Direct Contact Action Bar */}
                    <div className="rounded-xl bg-secondary/50 p-4 border border-border/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Advertiser Contact Details
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          {selectedRequest.contactName}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        {/* WhatsApp */}
                        <a
                          href={`https://wa.me/${selectedRequest.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                            `Hello ${selectedRequest.contactName}, thank you for your promotion request for ${selectedRequest.brandName} on DIUSync!`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>

                        {/* Phone */}
                        <a
                          href={`tel:${selectedRequest.phone}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-bold transition-all"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call Phone</span>
                        </a>

                        {/* Email */}
                        <a
                          href={`mailto:${selectedRequest.email}?subject=${encodeURIComponent(
                            `[DIUSync Promotion] Partnership Inquiry for ${selectedRequest.brandName}`
                          )}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-bold transition-all"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Send Email</span>
                        </a>
                      </div>

                      {selectedRequest.websiteUrl && (
                        <div className="pt-1 flex items-center justify-between text-xs border-t border-border/50">
                          <span className="text-muted-foreground">Destination / Website:</span>
                          <a
                            href={selectedRequest.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                          >
                            <span>{selectedRequest.websiteUrl}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Campaign Notes */}
                    {selectedRequest.notes && (
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Campaign Notes & Goals
                        </h4>
                        <div className="rounded-xl bg-card border border-border p-3.5 text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                          {selectedRequest.notes}
                        </div>
                      </div>
                    )}

                    {/* Attached Banner Preview */}
                    {selectedRequest.imageUrl && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5" />
                            Submitted Creative / Banner
                          </h4>
                          <a
                            href={selectedRequest.imageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
                          >
                            <span>Open original</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <div
                          onClick={() => setPreviewImage(selectedRequest.imageUrl || null)}
                          className="group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-black/10 dark:bg-white/5 max-h-[260px] flex items-center justify-center"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedRequest.imageUrl}
                            alt="Submitted banner"
                            className="max-h-[260px] w-auto object-contain transition-transform group-hover:scale-[1.02]"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                            <Eye className="h-4 w-4" />
                            Click to Enlarge
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Status Update & Approval Actions */}
                    <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(selectedRequest.id, "contacted")}
                          className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-secondary transition-all"
                        >
                          Mark Contacted
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(selectedRequest.id, "rejected")}
                          className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-destructive hover:bg-destructive/10 transition-all"
                        >
                          Reject
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleApproveAndLaunch(selectedRequest)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        <Rocket className="h-4 w-4" />
                        <span>Approve & Launch Banner</span>
                      </button>
                    </div>
                  </Card>
                ) : (
                  <Card className="p-12 text-center border-dashed">
                    <Rocket className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-semibold text-foreground">Select a proposal</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Click on any request to view full details, contact via WhatsApp, inspect creative, or approve & activate.
                    </p>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: ACTIVE HOMEPAGE BANNER (PROMOTION)                      */}
      {/* ============================================================== */}
      {activeTab === "promotion" && (
        <div className="max-w-4xl space-y-6">
          <Card className="p-6 space-y-6">
            {/* Toggle */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-foreground">Enable Homepage Promotion Banner</h3>
                <p className="text-xs text-muted-foreground">
                  When enabled, this banner appears prominently on the DIUSync homepage for all visitors.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={promotion.enabled}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, enabled: e.target.checked }));
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-secondary peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Banner Image */}
            <div className="space-y-3">
              <FormField
                label="Banner Image URL"
                description="Upload an image to ImgBB or paste a direct image URL."
              >
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={promotion.imageUrl}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, imageUrl: e.target.value }));
                    }}
                    placeholder="https://i.ibb.co/... or https://..."
                    className="flex-1 rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : (
                      <UploadCloud className="h-4 w-4" />
                    )}
                    <span>{uploadingImage ? "Uploading..." : "Upload"}</span>
                  </button>
                </div>
              </FormField>

              {promotion.imageUrl && (
                <div className="rounded-2xl overflow-hidden border border-border bg-black/10 dark:bg-white/5 max-h-52 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={promotion.imageUrl}
                    alt="Current Banner"
                    className="max-h-52 w-auto object-contain"
                  />
                </div>
              )}
            </div>

            {/* Badges */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Primary Badge"
                description="e.g. 'Campus Partner', 'Official Sponsor'"
              >
                <input
                  type="text"
                  value={promotion.primaryBadge}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, primaryBadge: e.target.value }));
                  }}
                  placeholder="Sponsored"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>

              <FormField
                label="Secondary Badge"
                description="e.g. '20% Student Discount', 'Limited Time'"
              >
                <input
                  type="text"
                  value={promotion.secondaryBadge}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, secondaryBadge: e.target.value }));
                  }}
                  placeholder="Special Offer"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>
            </div>

            {/* Title & Description */}
            <div className="space-y-4">
              <FormField
                label="Campaign Title"
                description="Headline displayed on the banner."
              >
                <input
                  type="text"
                  value={promotion.title}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, title: e.target.value }));
                  }}
                  placeholder="e.g. Get 20% Off at Ashulia Tech Hub"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>

              <FormField
                label="Campaign Description"
                description="Supporting description copy."
              >
                <textarea
                  rows={3}
                  value={promotion.description}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, description: e.target.value }));
                  }}
                  placeholder="Briefly describe the promotional offer, product, or campus campaign..."
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20 resize-y"
                />
              </FormField>
            </div>

            {/* Action Button Text & Link */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Button Label"
                description="Call to action button text."
              >
                <input
                  type="text"
                  value={promotion.buttonText}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, buttonText: e.target.value }));
                  }}
                  placeholder="Visit Website / Claim Offer"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>

              <FormField
                label="Destination URL"
                description="Target website or social link."
              >
                <input
                  type="url"
                  value={promotion.buttonLink}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, buttonLink: e.target.value }));
                  }}
                  placeholder="https://example.com/promo"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>
            </div>

            {/* Live Preview Box */}
            <div className="pt-4 border-t border-border space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Eye className="h-3.5 w-3.5 text-primary" />
                <span>Live Homepage Preview Mockup</span>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                {promotion.imageUrl && (
                  <div className="mb-4 rounded-xl overflow-hidden max-h-48 border border-border/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={promotion.imageUrl}
                      alt={promotion.title || "Preview"}
                      className="w-full h-auto object-cover max-h-48"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {promotion.primaryBadge && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary text-primary-foreground">
                      {promotion.primaryBadge}
                    </span>
                  )}
                  {promotion.secondaryBadge && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-secondary text-secondary-foreground">
                      {promotion.secondaryBadge}
                    </span>
                  )}
                </div>
                <h4 className="text-lg font-bold text-foreground">
                  {promotion.title || "Promotion Title Preview"}
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {promotion.description || "Promotion description will render here."}
                </p>
                {promotion.buttonText && (
                  <div className="mt-4">
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold">
                      <span>{promotion.buttonText}</span>
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <AdminButton onClick={() => void savePromotionConfig()} disabled={!dirty}>
                <Save className="h-4 w-4 mr-1.5" />
                <span>Save Changes</span>
              </AdminButton>
            </div>
          </Card>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: SETTINGS & PACKAGES                                     */}
      {/* ============================================================== */}
      {activeTab === "settings" && (
        <div className="max-w-4xl space-y-6">
          {/* General Promotion Page Copy */}
          <Card className="p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-foreground">Public Page Copy</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Headlines shown at the top of the /promotion public page.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <FormField
                label="Page Headline"
                description="Main title on /promotion"
              >
                <input
                  type="text"
                  value={promotion.headlineTitle}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, headlineTitle: e.target.value }));
                  }}
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </FormField>

              <FormField
                label="Page Subtitle"
                description="Supporting narrative under the headline."
              >
                <textarea
                  rows={2}
                  value={promotion.headlineSubtitle}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, headlineSubtitle: e.target.value }));
                  }}
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20 resize-y"
                />
              </FormField>
            </div>
          </Card>

          {/* Contact Details for Advertisers */}
          <Card className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">Advertiser Helpline & Contacts</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Manage contact channels (WhatsApp, phone, email) and the headline narrative displayed on the /promotion helpline card.
                </p>
              </div>

              <AdminButton
                onClick={() => void savePromotionConfig()}
                disabled={!dirty}
                variant="primary"
                className="shrink-0"
              >
                <Save className="h-4 w-4 mr-1.5" />
                <span>Save Contact Settings</span>
              </AdminButton>
            </div>

            {/* Channels: WhatsApp, Button Text, Phone, Email */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Contact Channels & Actions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField
                  label="Sponsor WhatsApp"
                  description="Phone or WhatsApp with country code"
                >
                  <input
                    type="text"
                    value={promotion.contactWhatsapp || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, contactWhatsapp: e.target.value }));
                    }}
                    placeholder="+880 1XXXXXXXXX"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <FormField
                  label="WhatsApp Button Label"
                  description="Label on the WhatsApp action button"
                >
                  <input
                    type="text"
                    value={promotion.whatsappButtonText || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, whatsappButtonText: e.target.value }));
                    }}
                    placeholder="WhatsApp Chat"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <FormField
                  label="Sponsor Phone"
                  description="Direct call telephone number"
                >
                  <input
                    type="text"
                    value={promotion.contactPhone || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, contactPhone: e.target.value }));
                    }}
                    placeholder="+880 1XXXXXXXXX"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <FormField
                  label="Sponsor Email"
                  description="Public inquiry email address"
                >
                  <input
                    type="email"
                    value={promotion.contactEmail || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, contactEmail: e.target.value }));
                    }}
                    placeholder="sponsor@diusync.com"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>
              </div>
            </div>

            {/* Helpline Banner Text & Status Customization */}
            <div className="space-y-4 pt-2 border-t border-border/60">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Helpline Card Header & Content
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Response Badge / Status Text"
                  description="Live status shown with the green ping dot"
                >
                  <input
                    type="text"
                    value={promotion.helplineStatusText || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, helplineStatusText: e.target.value }));
                    }}
                    placeholder="Direct Maintainer Desk · Typical Response < 1 Hour"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <FormField
                  label="Helpline Card Title"
                  description="Primary headline inside the helpline banner"
                >
                  <input
                    type="text"
                    value={promotion.helplineTitle || ""}
                    onChange={(e) => {
                      setDirty(true);
                      setPromotion((prev) => ({ ...prev, helplineTitle: e.target.value }));
                    }}
                    placeholder="Have Custom Sponsorship Questions or Need Design Help?"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>
              </div>

              <FormField
                label="Helpline Card Description"
                description="Supporting narrative inside the helpline banner"
              >
                <textarea
                  rows={2}
                  value={promotion.helplineDescription || ""}
                  onChange={(e) => {
                    setDirty(true);
                    setPromotion((prev) => ({ ...prev, helplineDescription: e.target.value }));
                  }}
                  placeholder="Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly."
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/20 resize-y"
                />
              </FormField>
            </div>

            {/* Live Interactive Preview */}
            <div className="pt-2 border-t border-border/60 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                Live Preview (As displayed on /promotion)
              </span>
              <div className="rounded-2xl border border-border/90 bg-gradient-to-r from-card via-card to-primary/5 p-5 shadow-xs">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                  <div className="space-y-1.5 max-w-lg">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>{promotion.helplineStatusText || "Direct Maintainer Desk · Typical Response < 1 Hour"}</span>
                    </div>
                    <h5 className="text-base font-bold text-foreground">
                      {promotion.helplineTitle || "Have Custom Sponsorship Questions or Need Design Help?"}
                    </h5>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {promotion.helplineDescription || "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {promotion.contactWhatsapp ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xs">
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>{promotion.whatsappButtonText || "WhatsApp Chat"}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground italic bg-secondary/40 px-2.5 py-1.5 rounded-lg border border-border/60">
                        No WhatsApp configured
                      </span>
                    )}

                    {promotion.contactPhone && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-secondary text-foreground text-xs font-semibold">
                        <Phone className="h-3.5 w-3.5" />
                        <span>{promotion.contactPhone}</span>
                      </span>
                    )}

                    {promotion.contactEmail && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-secondary text-foreground text-xs font-semibold">
                        <Mail className="h-3.5 w-3.5" />
                        <span>{promotion.contactEmail}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Promotion Packages Manager */}
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Promotion Packages</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage the pricing tiers and benefits offered on the promotion page.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingPackage({
                    id: `pkg-${Date.now()}`,
                    name: "New Package",
                    tagline: "Short package summary",
                    price: "৳ 2,000",
                    duration: "10 Days",
                    features: ["Homepage banner placement", "Direct click link"],
                    popular: false,
                    badge: "",
                  });
                  setNewPackageFeaturesText("Homepage banner placement\nDirect click link");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Package</span>
              </button>
            </div>

            {/* Package Editor Dialog/Inline */}
            {editingPackage && (
              <div className="rounded-2xl border border-primary/40 bg-primary/5 p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-primary/20">
                  <h4 className="text-sm font-bold text-foreground">
                    {editingPackage.name ? `Edit: ${editingPackage.name}` : "Create New Package"}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingPackage(null)}
                    className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Package Name">
                    <input
                      type="text"
                      value={editingPackage.name}
                      onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })}
                      placeholder="e.g. Weekly Spotlight"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
                    />
                  </FormField>

                  <FormField label="Price">
                    <input
                      type="text"
                      value={editingPackage.price}
                      onChange={(e) => setEditingPackage({ ...editingPackage, price: e.target.value })}
                      placeholder="e.g. ৳ 1,500"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
                    />
                  </FormField>

                  <FormField label="Duration">
                    <input
                      type="text"
                      value={editingPackage.duration}
                      onChange={(e) => setEditingPackage({ ...editingPackage, duration: e.target.value })}
                      placeholder="e.g. 7 Days Live"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
                    />
                  </FormField>

                  <FormField label="Highlight Badge (Optional)">
                    <input
                      type="text"
                      value={editingPackage.badge || ""}
                      onChange={(e) => setEditingPackage({ ...editingPackage, badge: e.target.value })}
                      placeholder="e.g. Most Popular, Best Value"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
                    />
                  </FormField>

                  <div className="md:col-span-2">
                    <FormField label="Tagline / Short description">
                      <input
                        type="text"
                        value={editingPackage.tagline}
                        onChange={(e) => setEditingPackage({ ...editingPackage, tagline: e.target.value })}
                        placeholder="e.g. Ideal for student ventures and club events"
                        className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
                      />
                    </FormField>
                  </div>

                  <div className="md:col-span-2">
                    <FormField
                      label="Features / Bullets (One per line)"
                      description="Each line will appear as a feature bullet with checkmark."
                    >
                      <textarea
                        rows={4}
                        value={newPackageFeaturesText}
                        onChange={(e) => setNewPackageFeaturesText(e.target.value)}
                        placeholder="Homepage banner placement&#10;Mobile & desktop responsive&#10;Custom link"
                        className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden resize-y font-mono text-xs"
                      />
                    </FormField>
                  </div>

                  <div className="md:col-span-2 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="pkg-popular"
                      checked={editingPackage.popular || false}
                      onChange={(e) => setEditingPackage({ ...editingPackage, popular: e.target.checked })}
                      className="rounded border-border"
                    />
                    <label htmlFor="pkg-popular" className="text-xs font-semibold text-foreground cursor-pointer">
                      Mark as &quot;Popular / Recommended&quot; Tier (Highlighted card styling)
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-primary/20">
                  <button
                    type="button"
                    onClick={() => setEditingPackage(null)}
                    className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePackage}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                  >
                    Apply Package
                  </button>
                </div>
              </div>
            )}

            {/* Packages Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(promotion.packages || []).map((pkg) => (
                <div
                  key={pkg.id}
                  className={`relative rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    pkg.popular
                      ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/30"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="font-bold text-sm text-foreground">{pkg.name}</h4>
                      {pkg.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                          {pkg.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-extrabold text-foreground">{pkg.price}</span>
                      <span className="text-xs text-muted-foreground">/ {pkg.duration}</span>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {pkg.tagline}
                    </p>

                    <div className="pt-2 border-t border-border/60 space-y-1">
                      {pkg.features.map((f, fIdx) => (
                        <div key={fIdx} className="flex items-center gap-1.5 text-xs text-foreground/80">
                          <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                          <span className="truncate">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 mt-3 border-t border-border flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPackage(pkg);
                        setNewPackageFeaturesText(pkg.features.join("\n"));
                      }}
                      className="px-3 py-1 rounded-lg border border-border text-xs font-semibold hover:bg-secondary transition-all"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePackage(pkg.id)}
                      className="p-1 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                      title="Delete package"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Promotion Policy & Guidelines */}
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Promotion Policies & Guidelines</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bullet points displayed under the Policy section on the public /promotion page.
              </p>
            </div>

            <div className="space-y-2">
              {(promotion.policyNotes || []).map((policy, pIdx) => (
                <div
                  key={pIdx}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card text-xs text-foreground/90"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>{policy}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePolicy(pIdx)}
                    className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                    title="Remove rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newPolicyInput}
                onChange={(e) => setNewPolicyInput(e.target.value)}
                placeholder="Add a new guideline or policy bullet..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddPolicy();
                  }
                }}
                className="flex-1 rounded-xl border border-border bg-card px-3.5 py-2 text-sm focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddPolicy}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all"
              >
                Add Bullet
              </button>
            </div>
          </Card>

          {/* Bottom Save Action */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">
              {dirty ? "You have unsaved changes." : "All changes are up to date."}
            </span>
            <AdminButton onClick={() => void savePromotionConfig()} disabled={!dirty}>
              <Save className="h-4 w-4 mr-1.5" />
              <span>Save Changes</span>
            </AdminButton>
          </div>
        </div>
      )}

      {/* Lightbox Image Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-card border border-border shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage}
              alt="Attached preview"
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </Panel>
  );
}
