"use client";

import { useState, useRef, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bug,
  UploadCloud,
  ImageIcon,
  X,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Send,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useMenuSections, useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

// Helper to ensure only internal public website pages are shown (no external, no admin panel)
function isInternalPublicPage(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();

  // Must be an internal path starting with a single '/'
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;

  // Exclude external links with protocols or anchor/mailto
  if (
    trimmed.includes("://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#")
  ) {
    return false;
  }

  const lower = trimmed.toLowerCase();

  // Exclude admin panel and control room paths
  if (
    lower.startsWith("/main") ||
    lower.startsWith("/control-room") ||
    lower.startsWith("/admin") ||
    lower.startsWith("/system")
  ) {
    return false;
  }

  // Exclude internal API, system or static asset routes
  if (
    lower.startsWith("/api") ||
    lower.startsWith("/_") ||
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".ico") ||
    lower.endsWith(".xml") ||
    lower.endsWith(".txt")
  ) {
    return false;
  }

  return true;
}

// Base core pages in clean serial order
const CORE_PAGES = [
  { name: "Homepage", path: "/" },
  { name: "Class Routine", path: "/routine" },
  { name: "Routine Matcher", path: "/routine-matcher" },
  { name: "Custom Routine Builder", path: "/custom-routine" },
  { name: "Empty Rooms Finder", path: "/empty-rooms" },
  { name: "Attendance Tracker", path: "/attendance" },
  { name: "CGPA Calculator", path: "/cgpa" },
  { name: "Blood Donors Directory", path: "/blood-donors" },
  { name: "Faculty Directory", path: "/faculty" },
  { name: "Academic Notes", path: "/notes" },
  { name: "Transport & Bus Schedule", path: "/transport" },
  { name: "Registered Courses", path: "/registered-courses" },
  { name: "CR Information", path: "/cr-info" },
  { name: "Contributors Directory", path: "/contributor" },
  { name: "Promotion & Advertising", path: "/promotion" },
  { name: "Contact & Support", path: "/contact" },
  { name: "Privacy Policy", path: "/privacy" },
];

export default function BugReportPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const { menuSections, loading: menuLoading } = useMenuSections();

  const [pageWithIssue, setPageWithIssue] = useState("");
  const [customPageName, setCustomPageName] = useState("");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");

  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isLoading = useMinLoadingTime(configLoading || menuLoading);

  // Dynamically assemble only valid public website pages in serial order
  const { corePages, dynamicPages } = useMemo(() => {
    const coreMap = new Map<string, string>();
    for (const p of CORE_PAGES) {
      coreMap.set(p.path, p.name);
    }

    const dynamicMap = new Map<string, string>();

    const checkAndAdd = (rawUrl?: string, rawTitle?: string) => {
      if (!rawUrl || !rawTitle) return;
      const cleanUrl = rawUrl.trim();
      const cleanTitle = rawTitle.trim();
      if (!isInternalPublicPage(cleanUrl)) return;
      if (coreMap.has(cleanUrl)) return;
      if (!dynamicMap.has(cleanUrl)) {
        dynamicMap.set(cleanUrl, cleanTitle);
      }
    };

    // 1. Add internal pages from Menu Manager
    if (menuSections && menuSections.length > 0) {
      for (const section of menuSections) {
        if (section.links) {
          for (const link of section.links) {
            checkAndAdd(link.url, link.title);
          }
        }
      }
    }

    // 2. Add internal pages from Footer Manager
    if (config?.footer?.sections) {
      for (const section of config.footer.sections) {
        if (section.links) {
          for (const link of section.links) {
            checkAndAdd(link.url, link.label);
          }
        }
      }
    }

    const coreList = CORE_PAGES.map((p) => ({
      name: p.name,
      path: p.path,
      label: `${p.name} (${p.path})`,
    }));

    const dynamicList = Array.from(dynamicMap.entries())
      .map(([path, name]) => ({
        name,
        path,
        label: `${name} (${path})`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { corePages: coreList, dynamicPages: dynamicList };
  }, [menuSections, config]);

  // Image Upload handler (ImgBB)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image file size should be under 10MB.");
      return;
    }

    setUploadingImage(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch(
        "https://api.imgbb.com/1/upload?key=d16f9e2279ed67d44e6531987b56a995",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();
      if (data.success && data.data?.url) {
        setImageUrl(data.data.url);
        toast.success("Screenshot uploaded successfully!");
      } else {
        toast.error("Failed to upload image: " + (data.error?.message || "Please try again."));
      }
    } catch {
      toast.error("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!pageWithIssue) {
      toast.error("Please select the page with the issue.");
      return;
    }

    if (!description.trim()) {
      toast.error("Please enter a bug description.");
      return;
    }

    const resolvedPage =
      pageWithIssue === "other"
        ? customPageName.trim() || "Unspecified / Custom Page"
        : pageWithIssue;

    setSubmitting(true);

    try {
      // Save directly to contactMessages in Firebase Realtime Database
      // Categorized as 'bug' so it shows up on the Contact Page in the Admin Panel
      await dbWrite.saveContactMessage({
        name: reporterName.trim() || "Student / Community User",
        email: reporterEmail.trim() || "",
        category: "bug",
        subject: `[Bug Report] ${resolvedPage}`,
        message: `Affected Page: ${resolvedPage}\n\nDescription:\n${description.trim()}`,
        imageUrl: imageUrl.trim() || undefined,
      });

      setSubmitted(true);
      toast.success("Bug report submitted successfully! Thank you for your feedback.");
    } catch (err: any) {
      console.error(err);
      toast.error("Could not submit bug report. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/40 via-background to-background pt-14 pb-12 sm:pt-20 sm:pb-16">
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] h-[340px] bg-primary/10 blur-[130px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="bug-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#bug-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-4 border border-primary/20 shadow-xs"
          >
            <Bug className="h-3.5 w-3.5" />
            <span>Problem Reporter</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground"
          >
            Report a{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
              Bug or Issue
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2"
          >
            Found a problem, routine conflict, or layout glitch? Help us improve by submitting a quick report.
          </motion.p>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-10 shadow-sm">
          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-10 space-y-4"
            >
              <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="text-2xl font-bold text-foreground tracking-tight">Report Received!</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                Thank you for helping us make DIUSync better. Your bug report has been logged directly into our administrative dashboard for quick review and fix.
              </p>
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setPageWithIssue("");
                    setCustomPageName("");
                    setDescription("");
                    setImageUrl("");
                  }}
                  className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-all shadow-xs"
                >
                  Submit Another Report
                </button>
                <Link
                  href="/"
                  className="px-6 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground font-semibold text-xs sm:text-sm transition-all"
                >
                  Return to Home
                </Link>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Header inside card */}
              <div className="mb-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  Issue Details
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  Select the affected page, describe what happened, and attach an optional screenshot.
                </p>
              </div>

              {/* Field 1: Page with an issue */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Page with an issue *
                </label>
                <div className="relative">
                  <select
                    required
                    value={pageWithIssue}
                    onChange={(e) => setPageWithIssue(e.target.value)}
                    className="w-full appearance-none px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm text-foreground outline-hidden transition-all cursor-pointer pr-10"
                  >
                    <option value="" disabled className="text-muted-foreground">
                      Select a page
                    </option>
                    <optgroup label="Main Website Pages & Tools" className="font-semibold text-foreground">
                      {corePages.map((page) => (
                        <option
                          key={page.path}
                          value={page.label}
                          className="py-1 text-foreground bg-background"
                        >
                          {page.label}
                        </option>
                      ))}
                    </optgroup>
                    {dynamicPages.length > 0 && (
                      <optgroup label="Additional Pages" className="font-semibold text-foreground">
                        {dynamicPages.map((page) => (
                          <option
                            key={page.path}
                            value={page.label}
                            className="py-1 text-foreground bg-background"
                          >
                            {page.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="other" className="text-primary font-medium bg-background">
                      Other / Custom URL...
                    </option>
                  </select>
                  <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </div>

                {pageWithIssue === "other" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="pt-2"
                  >
                    <input
                      type="text"
                      value={customPageName}
                      onChange={(e) => setCustomPageName(e.target.value)}
                      placeholder="Enter the page URL or feature name (e.g. /batch/60)..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm text-foreground outline-hidden transition-all"
                    />
                  </motion.div>
                )}
              </div>

              {/* Field 2: Reporter Info (Optional) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm text-foreground outline-hidden transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="student@diu.edu.bd"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm text-foreground outline-hidden transition-all"
                  />
                </div>
              </div>

              {/* Field 3: Bug Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Bug Description *
                </label>
                <textarea
                  required
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Please describe the bug in detail. What did you expect to happen, and what happened instead?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm text-foreground outline-hidden transition-all resize-y leading-relaxed"
                />
              </div>

              {/* Field 4: Attach an Image (Optional) */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Attach Screenshot or Image (Optional)
                </label>

                {imageUrl ? (
                  <div className="relative rounded-2xl border border-border bg-card p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt="Screenshot attached"
                        className="h-14 w-14 object-cover rounded-xl border border-border shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate">
                          Screenshot attached
                        </p>
                        <a
                          href={imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>View uploaded image</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Remove image"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative cursor-pointer border-2 border-dashed border-border/80 hover:border-primary/50 rounded-2xl p-5 text-center transition-all bg-card/40 hover:bg-card/70"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />

                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      {uploadingImage ? (
                        <div className="flex items-center gap-2 text-xs font-medium text-primary py-2">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Uploading screenshot to cloud...</span>
                        </div>
                      ) : (
                        <>
                          <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                            <UploadCloud className="h-5 w-5" />
                          </div>
                          <p className="text-xs font-bold text-foreground">
                            Click or drag to attach a screenshot
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            PNG, JPG, or WebP up to 10MB
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:bg-primary/90 active:scale-[0.99] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting Report...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Bug Report</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
