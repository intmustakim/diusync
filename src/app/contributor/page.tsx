"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code,
  Briefcase,
  ExternalLink,
  Sparkles,
  Users,
  Search,
  Heart,
  GitPullRequest,
  Crown,
  GraduationCap,
  Terminal,
  ShieldCheck,
  ArrowRight,
  Send,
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

export default function ContributorPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const { contributors, loading: contributorsLoading } = useContributors();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "leads" | "advisors" | "team">("all");

  const isLoading = useMinLoadingTime(configLoading || contributorsLoading);

  // Filter active contributors
  const activeContributors = useMemo(() => {
    return contributors.filter((c) => c.active !== false);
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
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/40 via-background to-background pt-20 pb-16 sm:pt-28 sm:pb-20">
        {/* Subtle grid pattern mask in background */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-primary/10 blur-[130px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="contributor-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#contributor-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-5xl px-4 relative z-10 text-center">
          {/* Eyebrow Badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-5 border border-primary/20 shadow-xs"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Community & Open Source Contributors
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            Meet the Minds Behind{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
              {config.branding?.siteName || "DIU Sync"}
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2"
          >
            An incredible team of students, developers, and mentors dedicating their time and craft to make campus routines and academic life seamless for everyone.
          </motion.p>

          {/* Stat Chips */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-medium"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-card/80 border border-border/70 shadow-xs backdrop-blur">
              <Users className="h-4 w-4 text-primary" />
              <span className="text-foreground font-bold">{activeContributors.length}</span>
              <span className="text-muted-foreground">Active Contributors</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-card/80 border border-border/70 shadow-xs backdrop-blur">
              <Crown className="h-4 w-4 text-amber-500" />
              <span className="text-foreground font-bold">{leads.length}</span>
              <span className="text-muted-foreground">Project Lead{leads.length > 1 ? "s" : ""}</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-card/80 border border-border/70 shadow-xs backdrop-blur">
              <Heart className="h-4 w-4 text-red-500 fill-red-500/20" />
              <span className="text-muted-foreground">100% Student-Driven</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Filter Bar & Search */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-10 pb-6 border-b border-border/60">
          {/* Category Tabs */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-secondary/60 border border-border/60 shadow-xs overflow-x-auto scrollbar-none">
            {[
              { id: "all", label: "All Members", count: activeContributors.length },
              { id: "leads", label: "Leads", count: leads.length },
              { id: "advisors", label: "Advisors", count: advisors.length },
              { id: "team", label: "Team & Devs", count: team.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 shrink-0 flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "bg-card text-foreground shadow-sm font-bold border border-border/70"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                    activeTab === tab.id
                      ? "bg-primary/10 text-primary font-bold"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, role, batch..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-input bg-card/60 backdrop-blur focus:bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground px-1"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Content Renderers */}
        {filteredContributors.length === 0 ? (
          /* Empty Search State */
          <div className="text-center py-20 px-4 rounded-3xl border border-dashed border-border/80 bg-card/20">
            <div className="h-14 w-14 rounded-2xl bg-secondary/80 flex items-center justify-center mx-auto mb-4 text-muted-foreground">
              <Users className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-foreground">No contributors found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              We couldn&apos;t find anyone matching &ldquo;{searchQuery}&rdquo;. Try another name or clear your search query.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="mt-5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-14 sm:space-y-16">
            {/* 1. Project Leads Section (when tab is all or leads) */}
            {(activeTab === "all" || activeTab === "leads") &&
              filteredContributors.filter((c) => c.isLead).length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-8">
                    <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                        Project Leads & Architects
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        Visionaries driving product architecture, core algorithms, and UI engineering.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-8">
                    {filteredContributors
                      .filter((c) => c.isLead)
                      .map((lead) => (
                        <LeadCard key={lead.id} contributor={lead} />
                      ))}
                  </div>
                </section>
              )}

            {/* 2. Guidance & Mentorship (Advisors) Section (when tab is all or advisors) */}
            {(activeTab === "all" || activeTab === "advisors") &&
              filteredContributors.filter((c) => c.isAdvisor).length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-8">
                    <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                        Advisors & Mentorship
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        Mentors providing vital guidance, strategic direction, and academic alignment.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredContributors
                      .filter((c) => c.isAdvisor)
                      .map((advisor) => (
                        <AdvisorCard key={advisor.id} contributor={advisor} />
                      ))}
                  </div>
                </section>
              )}

            {/* 3. Core Team & Contributors Section (when tab is all or team) */}
            {(activeTab === "all" || activeTab === "team") &&
              filteredContributors.filter((c) => !c.isLead && !c.isAdvisor).length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-8">
                    <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                        Core Developers & Contributors
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        The brilliant minds shipping features, resolving issues, and maintaining modules.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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

        {/* Join as Contributor CTA Card */}
        <section className="mt-16 sm:mt-24 relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card/70 to-card p-8 sm:p-12 shadow-md">
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-bold uppercase tracking-wider">
                <GitPullRequest className="h-3.5 w-3.5" />
                Want to Build With Us?
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                Become a Contributor
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Whether you&apos;re skilled in Next.js, UI/UX, routine algorithms, or community advocacy, we welcome fellow DIU students to contribute and get recognized.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm group"
              >
                <Send className="h-4 w-4" />
                <span>Contact Team</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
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
   CARD COMPONENTS
   ========================================================================= */

/** Featured Lead Developer Card */
function LeadCard({ contributor }: { contributor: Contributor }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative overflow-hidden rounded-3xl border border-border/70 hover:border-primary/50 bg-card/70 backdrop-blur-xl p-7 sm:p-10 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-300"
    >
      {/* Top subtle highlight line */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-primary to-indigo-500 opacity-90" />

      <div className="flex flex-col md:flex-row items-center md:items-start gap-7 sm:gap-10">
        {/* Avatar with status ring */}
        <div className="relative shrink-0">
          <div className="h-36 w-36 sm:h-44 sm:w-44 rounded-full overflow-hidden border-4 border-background bg-secondary shadow-lg ring-4 ring-primary/20 group-hover:ring-primary/40 transition-all duration-500 group-hover:scale-[1.03]">
            {contributor.imageUrl ? (
              <img
                src={contributor.imageUrl}
                alt={contributor.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                }}
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-4xl font-extrabold text-muted-foreground bg-secondary">
                {contributor.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <span className="absolute bottom-2 right-2 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-background"></span>
          </span>
        </div>

        {/* Info Area */}
        <div className="flex-1 text-center md:text-left flex flex-col justify-center">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider border border-primary/20">
              <Crown className="h-3.5 w-3.5 text-amber-500" />
              {contributor.role || "Lead Developer & UI/UX"}
            </span>
            {contributor.designation && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-xs font-medium">
                {contributor.designation}
              </span>
            )}
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight group-hover:text-primary transition-colors">
            {contributor.name}
          </h3>

          {(contributor.department || contributor.batch) && (
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-2 mb-4 text-xs font-semibold text-muted-foreground">
              {contributor.department && (
                <span className="px-2.5 py-0.5 rounded-lg bg-secondary/80 border border-border/50 text-foreground/90">
                  {contributor.department}
                </span>
              )}
              {contributor.batch && (
                <span className="px-2.5 py-0.5 rounded-lg bg-secondary/80 border border-border/50 text-foreground/90">
                  Batch {contributor.batch}
                </span>
              )}
            </div>
          )}

          {contributor.description && (
            <p className="text-sm text-muted-foreground/90 leading-relaxed max-w-2xl mb-6">
              {contributor.description}
            </p>
          )}

          {/* Social Links */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-auto pt-4 border-t border-border/40">
            {contributor.githubUrl && (
              <a
                href={contributor.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-secondary/70 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 hover:border-primary/40 transition-all shadow-xs"
              >
                <GithubIcon className="h-3.5 w-3.5 text-primary" />
                <span>GitHub</span>
              </a>
            )}
            {contributor.linkedinUrl && (
              <a
                href={contributor.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0077b5]/10 hover:bg-[#0077b5]/20 text-[#0077b5] text-xs font-semibold border border-[#0077b5]/20 transition-all shadow-xs"
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span>LinkedIn</span>
              </a>
            )}
            {contributor.portfolioUrl && (
              <a
                href={contributor.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold border border-primary/20 transition-all shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Portfolio</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/** Advisor / Mentorship Card */
function AdvisorCard({ contributor }: { contributor: Contributor }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5 }}
      className="group relative flex flex-col items-center text-center overflow-hidden rounded-3xl border border-blue-500/20 hover:border-blue-500/50 bg-card/60 backdrop-blur-lg p-7 shadow-xs hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300"
    >
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-500 opacity-80 group-hover:opacity-100 transition-opacity" />

      {/* Avatar */}
      <div className="relative mb-5">
        <div className="h-28 w-28 rounded-full overflow-hidden border-4 border-background bg-secondary shadow-md ring-4 ring-blue-500/15 group-hover:ring-blue-500/30 transition-all duration-300 group-hover:scale-105">
          {contributor.imageUrl ? (
            <img
              src={contributor.imageUrl}
              alt={contributor.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
              }}
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-3xl font-extrabold text-muted-foreground bg-secondary">
              {contributor.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>

      <span className="inline-block px-3 py-0.5 rounded-full bg-blue-500/10 text-blue-500 text-[11px] font-bold uppercase tracking-wider border border-blue-500/20 mb-3">
        {contributor.role || "Advisor"}
      </span>

      <h3 className="text-xl font-bold text-foreground group-hover:text-blue-500 transition-colors">
        {contributor.name}
      </h3>

      {contributor.designation && (
        <p className="text-xs font-medium text-blue-500/90 mt-1 mb-2">
          {contributor.designation}
        </p>
      )}

      {(contributor.department || contributor.batch) && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1 mb-3 text-[11px] font-semibold text-muted-foreground">
          {contributor.department && (
            <span className="px-2 py-0.5 rounded bg-secondary border border-border/50">
              {contributor.department}
            </span>
          )}
          {contributor.batch && (
            <span className="px-2 py-0.5 rounded bg-secondary border border-border/50">
              Batch {contributor.batch}
            </span>
          )}
        </div>
      )}

      {contributor.description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-6">
          {contributor.description}
        </p>
      )}

      {/* Social links */}
      <div className="flex items-center justify-center gap-2.5 mt-auto pt-4 border-t border-border/40 w-full">
        {contributor.githubUrl && (
          <a
            href={contributor.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs"
            title="GitHub"
          >
            <GithubIcon className="h-4 w-4" />
          </a>
        )}
        {contributor.linkedinUrl && (
          <a
            href={contributor.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-[#0077b5]/10 hover:bg-[#0077b5]/20 text-[#0077b5] transition-all shadow-xs"
            title="LinkedIn"
          >
            <Briefcase className="h-4 w-4" />
          </a>
        )}
        {contributor.portfolioUrl && (
          <a
            href={contributor.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 transition-all shadow-xs"
            title="Portfolio / Website"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </motion.div>
  );
}

/** Core Contributor Card */
function TeamCard({ contributor }: { contributor: Contributor }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5 }}
      className="group relative flex flex-col items-center text-center overflow-hidden rounded-3xl border border-border/70 hover:border-primary/50 bg-card/60 backdrop-blur-lg p-7 shadow-xs hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
    >
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-blue-500 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Avatar */}
      <div className="relative mb-5">
        <div className="h-28 w-28 rounded-full overflow-hidden border-4 border-background bg-secondary shadow-md ring-4 ring-primary/10 group-hover:ring-primary/25 transition-all duration-300 group-hover:scale-105">
          {contributor.imageUrl ? (
            <img
              src={contributor.imageUrl}
              alt={contributor.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23999"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
              }}
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-3xl font-extrabold text-muted-foreground bg-secondary">
              {contributor.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>

      <span className="inline-block px-3 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider border border-primary/20 mb-3">
        {contributor.role || "Contributor"}
      </span>

      <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
        {contributor.name}
      </h3>

      {(contributor.department || contributor.batch) && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2 mb-3 text-[11px] font-semibold text-muted-foreground">
          {contributor.department && (
            <span className="px-2 py-0.5 rounded bg-secondary border border-border/50">
              {contributor.department}
            </span>
          )}
          {contributor.batch && (
            <span className="px-2 py-0.5 rounded bg-secondary border border-border/50">
              Batch {contributor.batch}
            </span>
          )}
        </div>
      )}

      {contributor.description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-6">
          {contributor.description}
        </p>
      )}

      {/* Social links */}
      <div className="flex items-center justify-center gap-2.5 mt-auto pt-4 border-t border-border/40 w-full">
        {contributor.githubUrl && (
          <a
            href={contributor.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs"
            title="GitHub"
          >
            <GithubIcon className="h-4 w-4" />
          </a>
        )}
        {contributor.linkedinUrl && (
          <a
            href={contributor.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-[#0077b5]/10 hover:bg-[#0077b5]/20 text-[#0077b5] transition-all shadow-xs"
            title="LinkedIn"
          >
            <Briefcase className="h-4 w-4" />
          </a>
        )}
        {contributor.portfolioUrl && (
          <a
            href={contributor.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary transition-all shadow-xs"
            title="Portfolio / Website"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </motion.div>
  );
}
