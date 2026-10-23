"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileText,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Sparkles,
  ExternalLink,
  BookOpen,
  Mail,
  HelpCircle,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function TermsOfServicePage() {
  useTrackVisit();
  const { config, loading } = useSiteConfig();
  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return <PageLoader />;
  }

  const contactEmail = config.contact?.email || "support@diusync.com";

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
              <pattern id="terms-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#terms-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-5 border border-primary/20 shadow-xs"
          >
            <Scale className="h-3.5 w-3.5" />
            <span>Platform Agreement & Rules</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            Terms of Service
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            Please read these Terms carefully before using DIUSync. By accessing our routine search engine, question bank, or student utilities, you agree to comply with these terms.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Effective Date: October 2026</span>
            </span>
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Public Student Edition</span>
            </span>
          </motion.div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="mx-auto max-w-4xl px-4 py-12 sm:py-16 space-y-12">
        {/* Section 1: Acceptance & Overview */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <FileText className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              1. Acceptance of Terms
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of <span className="text-foreground font-semibold">DIUSync</span> (accessible at diusync.com, progressive web apps, and connected subdomains).
            </p>
            <p>
              By accessing, browsing, or using any feature—including class schedule lookup, past examination papers, transport schedules, or CGPA estimation tools—you confirm that you have read, understood, and agreed to be bound by these Terms and our{" "}
              <Link href="/privacy" className="text-primary hover:underline font-semibold">
                Privacy Policy
              </Link>. If you do not agree with any part of these Terms, you must discontinue using the platform immediately.
            </p>
          </div>
        </section>

        {/* Section 2: Platform Nature & Non-Affiliation */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/20">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              2. Independent Academic Initiative & Non-Affiliation
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-foreground">
              <h3 className="font-bold text-sm flex items-center gap-2 mb-1.5 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-4 w-4" />
                Unofficial Student Platform Notice
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                DIUSync is an independent, non-profit community utility built and maintained by university students. DIUSync is <strong>not officially owned, maintained, or operated by Daffodil International University (DIU)</strong> administration. Any logos, trademarks, and department names are used solely for descriptive, nominative identification and student convenience.
              </p>
            </div>
            <p>
              All routines, room allocations, teacher initials, and exam schedules provided through DIUSync are converted and structured from publicly published routine notices and PDF spreadsheets. While our algorithmic parsing aims for deterministic accuracy, official university notices and registrar publications always supersede any schedule presented on this site.
            </p>
          </div>
        </section>

        {/* Section 3: Permitted Use & User Guidelines */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 border border-blue-500/20">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              3. Permitted Academic Use & User Guidelines
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync is provided strictly for academic, informational, and personal productivity use by university students, class representatives (CRs), and faculty members.
            </p>
            <h3 className="text-sm font-bold text-foreground">A. Permitted Activities</h3>
            <ul className="list-disc list-inside space-y-1.5 ml-2">
              <li>Searching for your department, batch, and section schedule.</li>
              <li>Saving favorite routines and teacher consultation hours in local storage.</li>
              <li>Downloading past examination question papers for personal revision and exam preparation.</li>
              <li>Submitting bug reports, routine correction notices, or community feedback.</li>
            </ul>

            <h3 className="text-sm font-bold text-foreground pt-2">B. Prohibited Activities</h3>
            <ul className="list-disc list-inside space-y-1.5 ml-2">
              <li>Attempting to disrupt server availability through denial-of-service (DoS/DDoS) attacks or automated scraping loops that degrade performance for other students.</li>
              <li>Bypassing or manipulating authentication mechanisms on administrative, faculty, or CR verification portals.</li>
              <li>Using automated bots to harvest contact emails, teacher initials, or student donor information for commercial solicitation.</li>
              <li>Uploading malicious files, illegal materials, or deceptive content through community upload endpoints.</li>
            </ul>
          </div>
        </section>

        {/* Section 4: Advertising, Monetization & Google AdSense */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 border border-purple-500/20">
              <ExternalLink className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              4. Advertising Policies & Google AdSense
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync is free to all university students. To support real-time server hosting, bandwidth, Firebase database infrastructure, and domain renewal, we display advertisements provided by <span className="text-foreground font-semibold">Google AdSense</span> and verified student-community sponsors.
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>
                <strong>Third-Party Ad Networks:</strong> Google and other third-party vendors use cookies to serve ads based on your visit to DIUSync and other websites across the internet.
              </li>
              <li>
                <strong>No Deceptive Placements:</strong> We strictly follow Google Publisher Policies. Advertisements are clearly separated from academic schedules, search boxes, and download triggers. We do not encourage accidental clicks or use deceptive ad formats.
              </li>
              <li>
                <strong>User Ad Preferences:</strong> You can manage or disable personalized advertising at any time by visiting{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold"
                >
                  Google Ads Settings
                </a>{" "}
                or{" "}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold"
                >
                  aboutads.info
                </a>.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 5: Question Bank & Fair Use Intellectual Property */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <BookOpen className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              5. Intellectual Property & Fair Use Policy
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              The code, design system, user interface, and proprietary algorithmic routine parsers of DIUSync are copyrighted by the DIUSync engineering team.
            </p>
            <p>
              Past examination question papers, academic syllabi, and routine schedules indexed on this site are collected from student submissions and publicly distributed university archives. These resources are made available under the principles of <strong>Transformative Academic Fair Use</strong> solely for non-profit educational study and research.
            </p>
            <p>
              If you are a copyright owner, department head, or faculty member who believes any content violates your intellectual property rights, please refer to our dedicated{" "}
              <Link href="/dmca" className="text-primary hover:underline font-semibold">
                DMCA & Copyright Takedown Policy
              </Link>{" "}
              for immediate resolution within 24–48 business hours.
            </p>
          </div>
        </section>

        {/* Section 6: Disclaimer of Warranties & Limitation of Liability */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-neutral-500/10 text-neutral-500 flex items-center justify-center shrink-0 border border-neutral-500/20">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              6. Disclaimer of Warranties & Limitation of Liability
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis without warranties of any kind, either express or implied.
            </p>
            <p>
              While we make every effort to maintain 99.9% uptime and parse schedule spreadsheets with algorithmic precision, we cannot guarantee that:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>The service will be uninterrupted, timely, or error-free during peak semester registration periods.</li>
              <li>A teacher or room reallocation announced verbally in class will be instantly mirrored in the central database before the university publishes an official update.</li>
              <li>Downloaded past questions represent an exhaustive archive of all academic terms.</li>
            </ul>
            <p className="pt-2 text-xs">
              Under no circumstances shall DIUSync maintainers, student contributors, or affiliates be liable for any direct, indirect, incidental, or consequential damages resulting from schedule misunderstandings, exam missed timings, or connectivity interruptions.
            </p>
          </div>
        </section>

        {/* Section 7: Updates to Terms & Contact */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              7. Changes to Terms & Contact Information
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              We reserve the right to revise or update these Terms periodically as our platform grows. Any changes will be posted on this page with an updated &ldquo;Effective Date&rdquo;. Continued use of DIUSync following changes signifies your acceptance of the updated terms.
            </p>
            <p>
              For legal inquiries, feedback, or routine clarifications, please reach out via our{" "}
              <Link href="/contact" className="text-primary hover:underline font-semibold">
                Contact Page
              </Link>{" "}
              or send an email to <span className="text-foreground font-medium">{contactEmail}</span>.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
