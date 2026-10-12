"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  Cookie,
  Bell,
  Trash2,
  ExternalLink,
  CheckCircle2,
  HelpCircle,
  FileText,
  Mail,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function PrivacyPolicyPage() {
  useTrackVisit();
  const { config, loading } = useSiteConfig();
  const [clearing, setClearing] = useState(false);

  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return <PageLoader />;
  }

  const handleClearLocalStorage = () => {
    setClearing(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("saved_routine");
        localStorage.removeItem("saved_teacher");
        localStorage.removeItem("favorite_teachers");
        localStorage.removeItem("routine_theme");
        localStorage.removeItem("app_preferences");
        toast.success("All locally stored preferences have been cleared successfully.");
      }
    } catch {
      toast.error("Could not clear local preferences.");
    } finally {
      setTimeout(() => setClearing(false), 400);
    }
  };

  const contactEmail = config.contact?.email || "";

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/40 via-background to-background pt-20 pb-16 sm:pt-28 sm:pb-20">
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] h-[340px] bg-primary/10 blur-[130px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="privacy-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#privacy-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-5 border border-primary/20 shadow-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Transparency & Security</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            Privacy Policy
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2"
          >
            At DIUSync, we believe in privacy by design. We don&apos;t require accounts to view class routines, we don&apos;t sell personal data, and your schedule preferences remain on your device.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground"
          >
            <span>Last Updated: October 2026</span>
            <span>•</span>
            <span>Applies to diusync.com</span>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        {/* Quick Summary Highlights */}
        <section className="rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/5 via-card/70 to-card p-6 sm:p-8 shadow-xs">
          <h2 className="text-base sm:text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            Summary at a Glance
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-2xs">
              <span className="font-bold text-foreground block mb-1">No Mandatory Signups</span>
              <p className="text-muted-foreground text-xs leading-relaxed">
                You can browse and search any department routine without creating an account or logging in.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-2xs">
              <span className="font-bold text-foreground block mb-1">Client-Side Storage</span>
              <p className="text-muted-foreground text-xs leading-relaxed">
                Your selected batch and section are stored locally in your browser for instant offline convenience.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-2xs">
              <span className="font-bold text-foreground block mb-1">Zero Commercial Data Sale</span>
              <p className="text-muted-foreground text-xs leading-relaxed">
                We will never sell or monetize your individual student identity or personal routine habits.
              </p>
            </div>
          </div>
        </section>

        {/* Section 1: Overview */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <FileText className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              1. Overview & Scope
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the platform&rdquo;) is an independent, community-driven academic scheduling utility built by students for Daffodil International University (DIU).
            </p>
            <p>
              This Privacy Policy describes what information is collected, how it is processed, and your privacy choices when using <span className="text-foreground font-semibold">diusync.com</span>, its progressive web app (PWA), and associated services.
            </p>
            <p className="text-xs bg-secondary/50 p-3.5 rounded-xl border border-border/60">
              <strong>Disclaimer:</strong> DIUSync is an unofficial student-developed tool and is not officially operated by Daffodil International University administration. All routine schedules are parsed from publicly released university documents.
            </p>
          </div>
        </section>

        {/* Section 2: Information Collected */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 border border-blue-500/20">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              2. Information We Collect
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <h3 className="text-sm font-bold text-foreground">A. Information You Provide Voluntarily</h3>
            <ul className="list-disc list-inside space-y-1.5 ml-2">
              <li>
                <strong>Routine Preferences:</strong> When you select your Department, Batch, and Section (or Teacher Initial), these choices are stored in your device&apos;s <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">localStorage</code>.
              </li>
              <li>
                <strong>Contact & Feedback Messages:</strong> If you reach out to our team via the <Link href="/contact" className="text-primary hover:underline">Contact page</Link> or email, we receive your provided name, email address, and message content solely to respond to your inquiry.
              </li>
            </ul>

            <h3 className="text-sm font-bold text-foreground pt-2">B. Automatically Collected Technical Data</h3>
            <ul className="list-disc list-inside space-y-1.5 ml-2">
              <li>
                <strong>Aggregate Analytics:</strong> We record aggregate metrics (e.g. general page views, browser type, operating system) to optimize parsing speed and UI rendering.
              </li>
              <li>
                <strong>Device Notifications (Optional):</strong> If you explicitly grant browser push notification permission, Firebase Cloud Messaging (FCM) generates an anonymized token to send you important class routine and examination schedule updates. You can revoke this anytime in your browser settings.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3: Cookies & Local Storage */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/20">
              <Cookie className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              3. Cookies & Local Storage
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync utilizes HTML5 LocalStorage to give students a lightning-fast experience. LocalStorage remains directly on your personal device and is not transmitted with every HTTP request.
            </p>
            <p>
              <strong>What is stored locally:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Your saved batch & section for 1-click routine loading.</li>
              <li>Your preferred color theme (Light / Dark / System).</li>
              <li>Your language preferences (English / Bengali).</li>
            </ul>

            {/* Interactive LocalStorage Reset Box */}
            <div className="mt-4 p-4 rounded-2xl border border-border bg-card/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-foreground block">Manage Your Stored Preferences</span>
                <span className="text-xs text-muted-foreground">
                  You can purge your saved routine and browser settings from this device anytime.
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearLocalStorage}
                disabled={clearing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-destructive/30 text-destructive hover:bg-destructive/10 transition-all shadow-xs shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearing ? "Clearing..." : "Clear My Stored Data"}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Section 4: Advertising & Google AdSense */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 border border-purple-500/20">
              <ExternalLink className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              4. Advertising & Google AdSense
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              To cover server hosting and parsing infrastructure costs, DIUSync may display non-intrusive advertisements served by <span className="text-foreground font-semibold">Google AdSense</span>.
            </p>
            <p>
              Google uses cookies to serve ads based on a user&apos;s prior visits to this website or other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads based on your visit to our site and/or other sites on the Internet.
            </p>
            <p>
              Users may opt out of personalized advertising by visiting{" "}
              <a
                href="https://www.google.com/settings/ads"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold"
              >
                Google Ads Settings
              </a>{" "}
              or through{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold"
              >
                aboutads.info
              </a>.
            </p>
          </div>
        </section>

        {/* Section 5: Security */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <Lock className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              5. Data Security & Hosting
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              We implement industry-standard security measures, including 256-bit SSL encryption (HTTPS) across all connections, hardened database access rules via Firebase, and zero exposed administrative secrets.
            </p>
            <p>
              No method of internet transmission or electronic storage is 100% secure, but we maintain proactive security practices to keep DIUSync resilient and safe.
            </p>
          </div>
        </section>

        {/* Section 6: Contact & Questions */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              6. Questions & Contact
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              If you have any questions or feedback regarding our privacy practices or wish to request data clearance, please contact our team:
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-xs"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Contact Page</span>
              </Link>
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-foreground font-semibold text-xs hover:bg-secondary transition-all shadow-xs"
                >
                  <span>{contactEmail}</span>
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
