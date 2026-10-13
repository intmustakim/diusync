"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Code2,
  ExternalLink,
  Users,
  Search,
  Heart,
  GitPullRequest,
  Crown,
  GraduationCap,
  Terminal,
  ArrowRight,
  Send,
  Building2,
  CheckCircle2,
  Award,
  Layers,
  X,
  Bug,
  Zap,
  Smartphone,
  Database,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig, useContributors } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import type { Contributor } from "@/lib/types";

function GithubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function LinkedinIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

const DEFAULT_FALLBACK_CONTRIBUTORS: Contributor[] = [
  {
    id: "lead-mustakim",
    name: "Mustakim Rahman",
    role: "Founder & Lead Architect",
    designation: "Full Stack & Systems Engineer",
    department: "Software Engineering",
    batch: "58th",
    description:
      "Engineered DIUSync's routine parser algorithms, real-time sync architecture, responsive interface, and campus data pipelines to make academic schedules frictionless for university students.",
    isLead: true,
    isAdvisor: false,
    active: true,
    githubUrl: "https://github.com/mustakim-error",
    imageUrl: "https://github.com/mustakim-error.png",
  },
  {
    id: "advisor-community",
    name: "Academic Mentors & Faculty",
    role: "Advisory & Guidance",
    designation: "Faculty of FSIT",
    department: "All Faculty Departments",
    batch: "Faculty",
    description:
      "Providing guidance on university schedule architecture, counseling hours structure, and academic calendar coordination.",
    isLead: false,
    isAdvisor: true,
    active: true,
  },
  {
    id: "team-crs",
    name: "Class Representatives & Student Ambassadors",
    role: "Routine Verifiers & Ambassadors",
    designation: "Campus Community Network",
    department: "SWE, CSE, EEE & BBA",
    batch: "Batches 45–62",
    description:
      "Class representatives and student volunteers validating class timings, verifying room allocations, and helping students stay up to date.",
    isLead: false,
    isAdvisor: false,
    active: true,
  },
];

export default function ContributorPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const { contributors, loading: contributorsLoading } = useContributors();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "leads" | "advisors" | "team">("all");

  const isLoading = useMinLoadingTime(configLoading || contributorsLoading);

  // Active contributors (use DB contributors if any, otherwise fallback to defaults)
  const activeContributors = useMemo(() => {
    const pool = contributors && contributors.length > 0 ? contributors : DEFAULT_FALLBACK_CONTRIBUTORS;
    return pool.filter((c) => c.active !== false);
  }, [contributors]);

  // Categorized groups
  const leads = useMemo(() => activeContributors.filter((c) => c.isLead), [activeContributors]);
  const advisors = useMemo(() => activeContributors.filter((c) => c.isAdvisor), [activeContributors]);
  const team = useMemo(() => activeContributors.filter((c) => !c.isLead && !c.isAdvisor), [activeContributors]);

  // Filtered contributors based on search & tab
  const filteredContributors = useMemo(() => {
    let pool = activeContributors;
    if (activeTab === "leads") pool = leads;
    else if (activeTab === "advisors") pool = advisors;
    else if (activeTab === "team") pool = team;

    if (!searchQuery.trim()) return pool;
    const q = searchQuery.toLowerCase().trim();
    return pool.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.role && c.role.toLowerCase().includes(q)) ||
        (c.department && c.department.toLowerCase().includes(q)) ||
        (c.batch && c.batch.toLowerCase().includes(q)) ||
        (c.designation && c.designation.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [activeContributors, leads, advisors, team, activeTab, searchQuery]);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20 font-sans">
      {/* =========================================================================
          HERO SECTION (MINIMAL & REFINED)
          ========================================================================= */}
      <section className="relative overflow-hidden border-b border-border/60 bg-background pt-16 pb-12 sm:pt-24 sm:pb-16">
        {/* Subtle grid background */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[260px] bg-primary/10 blur-[100px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.05] dark:stroke-white/[0.07] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="contributor-dashed-grid" width="64" height="64" patternUnits="userSpaceOnUse">
                <path d="M 64 0 L 0 0 0 64" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#contributor-dashed-grid)" />
          </svg>

          {/* Discreet Monochromatic Floating SVG Icons */}
          <div className="hidden lg:block absolute inset-0">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-16 left-[14%] text-muted-foreground/30"
            >
              <Code2 className="w-6 h-6" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute top-28 left-[9%] text-muted-foreground/25"
            >
              <Terminal className="w-5 h-5" />
            </motion.div>
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              className="absolute top-14 right-[14%] text-muted-foreground/30"
            >
              <GitPullRequest className="w-6 h-6" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 7.2, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
              className="absolute top-32 right-[9%] text-muted-foreground/25"
            >
              <Layers className="w-5 h-5" />
            </motion.div>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 relative z-10 text-center">
          {/* Eyebrow Pill */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/80 border border-border/70 text-xs font-medium text-muted-foreground mb-4"
          >
            <Users className="w-3.5 h-3.5 text-primary" />
            <span>Contributors & Maintainers</span>
          </motion.div>

          {/* Heading (Clean & High Contrast) */}
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
          >
            The People Behind <span className="text-primary">{config?.branding?.siteName || "DIUSync"}</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            An open community initiative by students and faculty mentors dedicated to making university schedules and academic tools clean, fast, and accessible.
          </motion.p>

          {/* Minimal Stat Strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto"
          >
            <div className="p-3.5 rounded-xl bg-card/50 border border-border/70 text-center">
              <div className="text-xl sm:text-2xl font-bold text-foreground">{activeContributors.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Contributors</div>
            </div>
            <div className="p-3.5 rounded-xl bg-card/50 border border-border/70 text-center">
              <div className="text-xl sm:text-2xl font-bold text-foreground">{leads.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Project Leads</div>
            </div>
            <div className="p-3.5 rounded-xl bg-card/50 border border-border/70 text-center">
              <div className="text-xl sm:text-2xl font-bold text-foreground">{advisors.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Advisors</div>
            </div>
            <div className="p-3.5 rounded-xl bg-card/50 border border-border/70 text-center">
              <div className="text-xl sm:text-2xl font-bold text-foreground">100%</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Student Powered</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =========================================================================
          MAIN CONTENT AREA
          ========================================================================= */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Minimal Control & Filter Bar */}
        <div className="mb-10 p-2 rounded-xl bg-card/50 border border-border/70">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Category Tabs */}
            <div className="flex items-center p-1 rounded-lg bg-secondary/50 border border-border/50 overflow-x-auto scrollbar-none gap-1">
              {[
                { id: "all", label: "All", count: activeContributors.length, icon: Users },
                { id: "leads", label: "Leads", count: leads.length, icon: Crown },
                { id: "advisors", label: "Advisors", count: advisors.length, icon: GraduationCap },
                { id: "team", label: "Contributors", count: team.length, icon: Code2 },
              ].map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 select-none ${
                      isActive
                        ? "bg-card text-foreground font-semibold shadow-xs border border-border/60"
                        : "text-muted-foreground hover:text-foreground hover:bg-card/30"
                    }`}
                  >
                    <IconComponent className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                        isActive ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contributors..."
                className="w-full pl-9 pr-8 py-1.5 text-xs rounded-lg border border-input bg-background/50 focus:bg-background focus:border-primary outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content Renderers */}
        {filteredContributors.length === 0 ? (
          /* Empty Search State */
          <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-border/70 bg-card/20">
            <Users className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-base font-semibold text-foreground">No contributors found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              No matching contributor for &ldquo;{searchQuery}&rdquo;. Try another name or clear filter.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="mt-4 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-secondary hover:bg-secondary/80 text-foreground transition-all border border-border/60"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-12 sm:space-y-16">
            {/* 1. Project Leads Section */}
            {(activeTab === "all" || activeTab === "leads") &&
              filteredContributors.filter((c) => c.isLead).length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-5">
                    <Crown className="h-4 w-4 text-primary" />
                    <h2 className="text-lg font-bold text-foreground">Project Leads & Architects</h2>
                  </div>

                  <div className="grid gap-6">
                    {filteredContributors
                      .filter((c) => c.isLead)
                      .map((lead) => (
                        <LeadCard key={lead.id} contributor={lead} />
                      ))}
                  </div>
                </section>
              )}

            {/* 2. Advisors & Mentors Section */}
            {(activeTab === "all" || activeTab === "advisors") &&
              filteredContributors.filter((c) => c.isAdvisor).length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-5">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    <h2 className="text-lg font-bold text-foreground">Advisors & Mentors</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredContributors
                      .filter((c) => c.isAdvisor)
                      .map((advisor) => (
                        <AdvisorCard key={advisor.id} contributor={advisor} />
                      ))}
                  </div>
                </section>
              )}

            {/* 3. Core Contributors & Team Section */}
            {(activeTab === "all" || activeTab === "team") &&
              filteredContributors.filter((c) => !c.isLead && !c.isAdvisor).length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-5">
                    <Code2 className="h-4 w-4 text-primary" />
                    <h2 className="text-lg font-bold text-foreground">Contributors & Ambassadors</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredContributors
                      .filter((c) => !c.isLead && !c.isAdvisor)
                      .map((member) => (
                        <TeamCard key={member.id} contributor={member} />
                      ))}
                  </div>
                </section>
              )}
          </div>
        )}

        {/* =========================================================================
            VALUES (MINIMAL 3 COLUMNS)
            ========================================================================= */}
        <section className="mt-16 sm:mt-20 border-t border-border/60 pt-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl border border-border/60 bg-card/30">
              <div className="flex items-center gap-2.5 mb-2 text-foreground font-semibold text-sm">
                <Code2 className="h-4 w-4 text-primary" />
                <span>Open Source Spirit</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Built transparently for students by students. No paywalls, no clutter, strictly focused on campus utilities.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border/60 bg-card/30">
              <div className="flex items-center gap-2.5 mb-2 text-foreground font-semibold text-sm">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>Verified Routines</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Class representatives help verify section shifts, room updates, and counseling hours to keep routines reliable.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border/60 bg-card/30">
              <div className="flex items-center gap-2.5 mb-2 text-foreground font-semibold text-sm">
                <Award className="h-4 w-4 text-primary" />
                <span>Community Recognition</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Every developer, contributor, and tester is permanently credited on this directory.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================================
            MINIMAL CTA BANNER
            ========================================================================= */}
        <section className="mt-12 sm:mt-16 rounded-2xl border border-border/70 bg-card/40 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <GitPullRequest className="h-3.5 w-3.5" />
                <span>Get Involved</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-foreground">
                Want to build with DIUSync?
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Whether you write code, design interfaces, or lead as a batch CR, your contributions make university life easier for thousands of students.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Contact Team</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/bug"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border/60 transition-all"
              >
                <Bug className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Report an Issue</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/* =========================================================================
   MINIMAL LEAD DEVELOPER CARD
   ========================================================================= */
function LeadCard({ contributor }: { contributor: Contributor }) {
  return (
    <div className="group rounded-2xl border border-border/70 hover:border-border bg-card/40 hover:bg-card/60 p-6 sm:p-7 transition-all duration-200">
      <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-6">
        {/* Minimal Avatar */}
        <div className="relative shrink-0">
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl overflow-hidden border border-border/80 bg-secondary">
            {contributor.imageUrl ? (
              <img
                src={contributor.imageUrl}
                alt={contributor.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                }}
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
                {(contributor.name || "D").charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          {/* Subtle Online/Active Dot */}
          <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-background"></span>
          </span>
        </div>

        {/* Info Container */}
        <div className="flex-1 w-full">
          {/* Top Row: Name & Role Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-foreground">
                {contributor.name}
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-secondary text-foreground text-xs font-medium border border-border/60">
                <Crown className="h-3 w-3 text-primary" />
                <span>{contributor.role || "Lead Architect"}</span>
              </span>
            </div>

            {contributor.designation && (
              <span className="text-xs text-muted-foreground font-normal">
                {contributor.designation}
              </span>
            )}
          </div>

          {/* Department & Batch Chips */}
          {(contributor.department || contributor.batch) && (
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-muted-foreground">
              {contributor.department && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{contributor.department}</span>
                </span>
              )}
              {contributor.department && contributor.batch && <span>·</span>}
              {contributor.batch && (
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Batch {contributor.batch}</span>
                </span>
              )}
            </div>
          )}

          {/* Description */}
          {contributor.description && (
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4">
              {contributor.description}
            </p>
          )}

          {/* Minimal Key Focus Tags (Using Pure SVG Icons - NO EMOJIS) */}
          <div className="flex flex-wrap items-center gap-2 mb-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/60 border border-border/50">
              <Zap className="h-3 w-3 text-primary" />
              <span>Routine Engine</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/60 border border-border/50">
              <Layers className="h-3 w-3 text-primary" />
              <span>UI Architecture</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/60 border border-border/50">
              <Database className="h-3 w-3 text-primary" />
              <span>Realtime DB</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/60 border border-border/50">
              <Smartphone className="h-3 w-3 text-primary" />
              <span>Mobile PWA</span>
            </span>
          </div>

          {/* Minimal Social Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/50">
            {contributor.githubUrl && (
              <a
                href={contributor.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-medium border border-border/60 transition-colors"
              >
                <GithubIcon className="h-3.5 w-3.5" />
                <span>GitHub</span>
              </a>
            )}
            {contributor.linkedinUrl && (
              <a
                href={contributor.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-medium border border-border/60 transition-colors"
              >
                <LinkedinIcon className="h-3.5 w-3.5 text-blue-500" />
                <span>LinkedIn</span>
              </a>
            )}
            {contributor.portfolioUrl && (
              <a
                href={contributor.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-medium border border-border/60 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Portfolio</span>
              </a>
            )}
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors ml-auto"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Message</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   MINIMAL ADVISOR CARD
   ========================================================================= */
function AdvisorCard({ contributor }: { contributor: Contributor }) {
  return (
    <div className="group rounded-xl border border-border/70 hover:border-border bg-card/40 hover:bg-card/60 p-5 transition-all flex flex-col">
      <div className="flex items-center gap-3.5 mb-3.5">
        <div className="h-12 w-12 rounded-xl overflow-hidden border border-border/80 bg-secondary shrink-0">
          {contributor.imageUrl ? (
            <img
              src={contributor.imageUrl}
              alt={contributor.name}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
              }}
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-sm font-bold text-muted-foreground">
              {(contributor.name || "A").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-foreground truncate">{contributor.name}</h3>
          <p className="text-[11px] text-muted-foreground truncate">{contributor.role || "Advisor"}</p>
        </div>
      </div>

      {contributor.designation && (
        <p className="text-xs text-foreground/80 font-medium mb-1.5">
          {contributor.designation}
        </p>
      )}

      {(contributor.department || contributor.batch) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground mb-2.5">
          {contributor.department && <span>{contributor.department}</span>}
          {contributor.department && contributor.batch && <span>·</span>}
          {contributor.batch && <span>{contributor.batch}</span>}
        </div>
      )}

      {contributor.description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-4">
          {contributor.description}
        </p>
      )}

      {/* Social Dock */}
      <div className="flex items-center gap-2 mt-auto pt-3 border-t border-border/50">
        {contributor.githubUrl && (
          <a
            href={contributor.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="GitHub"
          >
            <GithubIcon className="h-3.5 w-3.5" />
          </a>
        )}
        {contributor.linkedinUrl && (
          <a
            href={contributor.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="LinkedIn"
          >
            <LinkedinIcon className="h-3.5 w-3.5" />
          </a>
        )}
        {contributor.portfolioUrl && (
          <a
            href={contributor.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="Website"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   MINIMAL TEAM / CONTRIBUTOR CARD
   ========================================================================= */
function TeamCard({ contributor }: { contributor: Contributor }) {
  return (
    <div className="group rounded-xl border border-border/70 hover:border-border bg-card/40 hover:bg-card/60 p-5 transition-all flex flex-col">
      <div className="flex items-center gap-3.5 mb-3.5">
        <div className="h-12 w-12 rounded-xl overflow-hidden border border-border/80 bg-secondary shrink-0">
          {contributor.imageUrl ? (
            <img
              src={contributor.imageUrl}
              alt={contributor.name}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
              }}
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-sm font-bold text-muted-foreground">
              {(contributor.name || "C").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-foreground truncate">{contributor.name}</h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Code2 className="h-3 w-3 text-primary" />
            <span>{contributor.role || "Contributor"}</span>
          </span>
        </div>
      </div>

      {contributor.designation && (
        <p className="text-xs text-foreground/80 font-medium mb-1.5">
          {contributor.designation}
        </p>
      )}

      {(contributor.department || contributor.batch) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground mb-2.5">
          {contributor.department && <span>{contributor.department}</span>}
          {contributor.department && contributor.batch && <span>·</span>}
          {contributor.batch && <span>Batch {contributor.batch}</span>}
        </div>
      )}

      {contributor.description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-4">
          {contributor.description}
        </p>
      )}

      {/* Social Dock */}
      <div className="flex items-center gap-2 mt-auto pt-3 border-t border-border/50">
        {contributor.githubUrl && (
          <a
            href={contributor.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="GitHub"
          >
            <GithubIcon className="h-3.5 w-3.5" />
          </a>
        )}
        {contributor.linkedinUrl && (
          <a
            href={contributor.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="LinkedIn"
          >
            <LinkedinIcon className="h-3.5 w-3.5" />
          </a>
        )}
        {contributor.portfolioUrl && (
          <a
            href={contributor.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="Website"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
