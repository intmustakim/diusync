"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Cookie,
  ShieldCheck,
  Trash2,
  ExternalLink,
  Settings,
  Sliders,
  CheckCircle2,
  Info,
  Clock,
  HelpCircle,
  Database,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function CookiePolicyPage() {
  useTrackVisit();
  const { config, loading } = useSiteConfig();
  const [clearing, setClearing] = useState(false);
  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return <PageLoader />;
  }

  const handleClearCookiesAndStorage = () => {
    setClearing(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("saved_routine");
        localStorage.removeItem("saved_teacher");
        localStorage.removeItem("favorite_teachers");
        localStorage.removeItem("routine_theme");
        localStorage.removeItem("app_preferences");
        localStorage.removeItem("diusync_lang");
        toast.success("All locally stored preferences have been cleared successfully.");
      }
    } catch {
      toast.error("Could not clear local preferences.");
    } finally {
      setTimeout(() => setClearing(false), 400);
    }
  };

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
              <pattern id="cookie-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cookie-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold tracking-wider uppercase mb-5 border border-amber-500/20 shadow-xs"
          >
            <Cookie className="h-3.5 w-3.5" />
            <span>Data Transparency & Privacy</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            Cookie Policy
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            This Cookie Policy explains how DIUSync uses cookies and local device storage, why we use them, and how you can control your tracking preferences.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Last Revised: October 2026</span>
            </span>
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Google AdSense Compliant</span>
            </span>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-12 sm:py-16 space-y-12">
        {/* Section 1: What Are Cookies & LocalStorage */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Info className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              1. What Are Cookies and Local Storage?
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              Cookies are small text files that are stored on your computer or mobile device when you visit a website. They are widely used to make websites work efficiently, remember your preferences, and provide analytical or advertising insights.
            </p>
            <p>
              In addition to standard HTTP cookies, <span className="text-foreground font-semibold">DIUSync</span> extensively utilizes HTML5 <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">localStorage</code>. Unlike traditional cookies, local storage does not transmit your personal preferences across the network with every web request, ensuring faster performance, low data usage, and greater privacy for students browsing on mobile connections.
            </p>
          </div>
        </section>

        {/* Section 2: Categories of Cookies We Use */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 border border-blue-500/20">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              2. Categories of Cookies & Storage We Use
            </h2>
          </div>

          <div className="space-y-6 pl-1 sm:pl-12">
            {/* Table: Types */}
            <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-muted/50 border-b border-border/80 font-bold text-foreground">
                  <tr>
                    <th className="p-3 sm:p-4">Category</th>
                    <th className="p-3 sm:p-4">Purpose</th>
                    <th className="p-3 sm:p-4">Lifespan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-muted-foreground">
                  <tr>
                    <td className="p-3 sm:p-4 font-semibold text-foreground">
                      Strictly Necessary & Functional Storage
                    </td>
                    <td className="p-3 sm:p-4 leading-relaxed">
                      Saves your selected Department, Batch, and Section so your class routine opens instantly without retyping every day. Saves your preferred Dark/Light appearance and language setting.
                    </td>
                    <td className="p-3 sm:p-4 whitespace-nowrap">Persistent until cleared by user</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-4 font-semibold text-foreground">
                      Security & Authentication
                    </td>
                    <td className="p-3 sm:p-4 leading-relaxed">
                      Used solely when faculty members or authorized Class Representatives log in to maintain secure session authentication tokens.
                    </td>
                    <td className="p-3 sm:p-4 whitespace-nowrap">Session / Auth expiry</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-4 font-semibold text-foreground">
                      Google AdSense & Advertising Cookies
                    </td>
                    <td className="p-3 sm:p-4 leading-relaxed">
                      Third-party cookies placed by Google to serve relevant, non-intrusive advertisements based on previous web interactions and measure ad efficacy to fund our free platform.
                    </td>
                    <td className="p-3 sm:p-4 whitespace-nowrap">Up to 24 months (Google managed)</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-4 font-semibold text-foreground">
                      Push Notification Tokens (FCM)
                    </td>
                    <td className="p-3 sm:p-4 leading-relaxed">
                      Only activated if you explicitly click &ldquo;Allow Notifications&rdquo; to receive instant alerts when a new semester routine, midterm seat plan, or holiday notice is published.
                    </td>
                    <td className="p-3 sm:p-4 whitespace-nowrap">Until revoked in browser settings</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 3: Google AdSense & DoubleClick Cookie */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 border border-purple-500/20">
              <ExternalLink className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              3. Google AdSense & Third-Party Advertising
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              Google is a third-party vendor on DIUSync. It uses cookies, commonly known as DoubleClick/DART cookies, to serve ads to our visitors based on their visit to diusync.com and other sites on the web.
            </p>
            <p>
              These cookies allow Google and its certified ad partners to provide advertisements that are contextually relevant without collecting personally identifiable information such as your student ID, official phone number, or academic grades.
            </p>
            <div className="p-4 rounded-2xl bg-secondary/60 border border-border/80 space-y-2">
              <span className="text-xs font-bold text-foreground block">How to Opt Out of Personalized Ads:</span>
              <p className="text-xs text-muted-foreground">
                You can opt out of personalized ad targeting by visiting Google&apos;s ad preference manager:
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="https://myadcenter.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-xs"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Google My Ad Center</span>
                </a>
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-foreground text-xs font-semibold hover:bg-secondary transition-all shadow-xs"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Network Advertising Initiative</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: How to Manage or Disable Cookies in Your Browser */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <Sliders className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              4. How to Manage Cookies in Your Browser
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              You have the right to decide whether to accept or reject cookies. Most web browsers automatically accept cookies, but you can modify your browser settings to decline cookies or alert you when a cookie is placed.
            </p>
            <ul className="list-disc list-inside space-y-1.5 ml-2 text-xs sm:text-sm">
              <li>
                <strong>Google Chrome:</strong> Settings &rarr; Privacy and security &rarr; Third-party cookies.
              </li>
              <li>
                <strong>Mozilla Firefox:</strong> Settings &rarr; Privacy & Security &rarr; Enhanced Tracking Protection.
              </li>
              <li>
                <strong>Apple Safari:</strong> Settings &rarr; Safari &rarr; Advanced &rarr; Block All Cookies.
              </li>
              <li>
                <strong>Microsoft Edge:</strong> Settings &rarr; Cookies and site permissions &rarr; Manage and delete cookies.
              </li>
            </ul>
            <p className="text-xs text-muted-foreground pt-1">
              <em>Note: If you disable all cookies, some convenience features (like automatic routine remembering) will require you to reselect your batch each time you visit.</em>
            </p>
          </div>
        </section>

        {/* Section 5: Reset Local Storage Preferences */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0 border border-destructive/20">
              <Trash2 className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              5. Reset Local Storage on This Device
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              Want a clean slate? You can immediately wipe all your saved batch routines, favorite faculty members, and theme preferences from this browser with a single click:
            </p>

            <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <span className="text-sm font-bold text-foreground block">Reset Local Preferences</span>
                <span className="text-xs text-muted-foreground">
                  Permanently deletes stored batch, section, and teacher selections on this browser.
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearCookiesAndStorage}
                disabled={clearing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-destructive/40 text-destructive hover:bg-destructive/10 transition-all shadow-xs shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearing ? "Clearing Data..." : "Clear My Local Data"}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Section 6: Contact Regarding Cookies */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <HelpCircle className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              6. Questions About This Policy
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              If you have any questions about our use of cookies, tracking technologies, or advertising standards, please visit our{" "}
              <Link href="/contact" className="text-primary hover:underline font-semibold">
                Contact Page
              </Link>{" "}
              or review our{" "}
              <Link href="/privacy" className="text-primary hover:underline font-semibold">
                Privacy Policy
              </Link>.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
