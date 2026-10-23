"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Scale,
  ShieldCheck,
  AlertTriangle,
  Mail,
  FileCheck,
  Clock,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  FileText,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function DmcaPolicyPage() {
  useTrackVisit();
  const { config, loading } = useSiteConfig();
  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return <PageLoader />;
  }

  const contactEmail = config.contact?.email || "dmca@diusync.com";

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
              <pattern id="dmca-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dmca-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-5 border border-primary/20 shadow-xs"
          >
            <Scale className="h-3.5 w-3.5" />
            <span>Intellectual Property Protection</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            DMCA & Copyright Policy
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            DIUSync respects the intellectual property rights of educators, institutions, and authors. We adhere strictly to the Digital Millennium Copyright Act (DMCA) and provide prompt takedown procedures.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Fast 24–48h Turnaround</span>
            </span>
            <span className="flex items-center gap-1.5 bg-secondary/80 px-3 py-1.5 rounded-full border border-border/60">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Dedicated Copyright Agent</span>
            </span>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-12 sm:py-16 space-y-12">
        {/* Section 1: Overview & Fair Use */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <BookOpen className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              1. Academic Fair Use & Archival Purpose
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              DIUSync is an independent, non-profit academic platform built to organize daily class routines, university transport schedules, and past student examination questions.
            </p>
            <p>
              Materials shared on our platform—such as previous semester examination papers and course outlines—are submitted by students and class representatives or indexed from publicly accessible departmental notices. These materials are hosted strictly for <strong>transformative, non-commercial educational study, review, and personal revision</strong> under the Fair Use provisions of copyright law (17 U.S.C. &sect; 107 and equivalent international copyright doctrines).
            </p>
            <p>
              We do not sell past papers, charge subscription fees to access routines, or claim proprietary authorship of university-issued examination questions.
            </p>
          </div>
        </section>

        {/* Section 2: Notice & Takedown Procedure */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 border border-blue-500/20">
              <FileCheck className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              2. DMCA Notice & Takedown Procedure
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              If you are a copyright owner, authorized legal agent, or university course instructor and you believe that any material available on DIUSync infringes upon your copyright, you may submit a formal notification under the DMCA.
            </p>
            <p>
              To ensure prompt action, your notice must include the following information:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2 text-xs sm:text-sm">
              <li>
                <strong>Identification of the Copyrighted Work:</strong> A description or link to the copyrighted work you claim has been infringed (e.g., examination question sheet, course syllabus, or lecture slide).
              </li>
              <li>
                <strong>Identification of the Infringing Material:</strong> The specific URL(s) on DIUSync where the alleged infringing material is located (e.g., <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">https://diusync.com/questionbank/...</code>).
              </li>
              <li>
                <strong>Contact Information:</strong> Your full name, institutional title or affiliation, physical address, telephone number, and valid email address.
              </li>
              <li>
                <strong>Good Faith Statement:</strong> A statement that you have a good faith belief that the disputed use of the material is not authorized by the copyright owner, its agent, or the law.
              </li>
              <li>
                <strong>Accuracy & Perjury Statement:</strong> A statement, made under penalty of perjury, that the information in your notification is accurate and that you are the copyright owner or authorized to act on the owner&apos;s behalf.
              </li>
              <li>
                <strong>Signature:</strong> An electronic or physical signature of the copyright holder or authorized representative.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3: Dedicated Copyright Agent & Contact Channel */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/20">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              3. Designated DMCA Agent Contact
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-4 pl-1 sm:pl-12">
            <p>
              Please send all formal copyright takedown requests and notices to our designated contact email address:
            </p>

            <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/80 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider block">
                    DMCA Compliance & Rights Team
                  </span>
                  <span className="text-base sm:text-lg font-bold text-foreground">
                    DIUSync Academic Maintainers
                  </span>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Direct Email: <a href={`mailto:${contactEmail}`} className="text-foreground hover:underline font-medium">{contactEmail}</a>
                  </p>
                </div>
                <a
                  href={`mailto:${contactEmail}?subject=DMCA%20Takedown%20Notice%20-%20DIUSync`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all shadow-xs shrink-0"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Submit DMCA Request</span>
                </a>
              </div>
              <div className="pt-2 border-t border-border/60 text-xs text-muted-foreground">
                <p>
                  <strong>Turnaround Time:</strong> Upon receiving a compliant notice, our maintainers typically review the file and disable public access within <strong>24 to 48 business hours</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Counter-Notification Policy */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 border border-purple-500/20">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              4. Counter-Notification Procedure
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              If a student or contributor believes that material they uploaded was removed or disabled by mistake or misidentification (e.g., the material is public domain or authorized under fair use), they may file a counter-notification with our DMCA agent containing their identification, URL of removed content, and a statement under penalty of perjury agreeing to resolve the dispute.
            </p>
          </div>
        </section>

        {/* Section 5: Repeat Infringers */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0 border border-destructive/20">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              5. Repeat Infringer Policy
            </h2>
          </div>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pl-1 sm:pl-12">
            <p>
              In accordance with the DMCA and other applicable intellectual property laws, DIUSync maintains a policy of terminating or restricting community upload privileges for users who are found to repeatedly infringe copyright protections.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
