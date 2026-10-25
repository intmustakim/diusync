// @ts-nocheck
"use client";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, Search, Building2, LayoutGrid, ArrowRight, CalendarClock, ShieldCheck, Smartphone, Zap, UserCircle2, Bookmark, GraduationCap, Sparkles, BookOpen, Compass } from "lucide-react";

import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { SearchBox } from "@/components/SearchBox";
import { PromotionSection } from "@/components/PromotionSection";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { QuickServicesGrid } from "@/components/home/QuickServicesGrid";
import { AcademicFaqSection } from "@/components/home/AcademicFaqSection";
import {
  useActiveVersionId,
  useActiveExamVersionId,
  useAllClasses,
  useDepartments,
  useDirectory,
  useSiteConfig,
  useGlobalStats,
  useTeachers,
  useDbValue,
} from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { collectTeachers } from "@/lib/teachers";
import { usePersonalization } from "@/hooks/use-personalization";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import type { RoutineVersionMeta } from "@/lib/types";
import { useSweExamDirectory } from "@/hooks/use-swe-exam";

const ICONS = [Code2, Search, Building2, ShieldCheck, Smartphone, Zap];

export default function Home({ initialTab = "class" }: { initialTab?: "class" | "exam" }) {
  const { config } = useSiteConfig();
  useTrackVisit();
  const { departments } = useDepartments();
  const [selected, setSelected] = useState<string | null>("");
  const department = findDepartment(departments, selected);

  // Active Tab state ("class" vs "exam") with /exams URL synchronization
  const [activeTab, setActiveTab] = useState<"class" | "exam">(initialTab);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.pathname === "/exams") {
        setActiveTab("exam");
      } else if (window.location.pathname === "/") {
        setActiveTab("class");
      }
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === "/exams") {
        setActiveTab("exam");
      } else if (window.location.pathname === "/") {
        setActiveTab("class");
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleTabChange = (tab: "class" | "exam") => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    if (tab === "exam") {
      window.history.pushState(null, "", "/exams");
    } else {
      window.history.pushState(null, "", "/");
    }
  };

  // 1. Class Routine Data
  const { versionId: classVersionId } = useActiveVersionId(department.id);
  const { directory: classDirectory } = useDirectory(classVersionId);
  const { classes: classClasses } = useAllClasses(classVersionId);
  const classTeachers = useMemo(() => collectTeachers(classClasses), [classClasses]);
  const classBatches = Object.keys(classDirectory);

  // 2. Exam Routine Data
  const { versionId: examVersionId } = useActiveExamVersionId(department.id);
  const { directory: examDirectory } = useDirectory(examVersionId);
  const { directory: sweExamDir } = useSweExamDirectory();
  const effectiveExamDirectory = department.id.toLowerCase() === "swe" ? sweExamDir : examDirectory;
  const { data: examMeta } = useDbValue<RoutineVersionMeta>(
    examVersionId ? `routines/versions/${examVersionId}/metadata` : null,
  );
  const examLabel = examMeta?.examTerm === "final" ? "Final exam" : "Mid exam";
  const examBatches = Object.keys(effectiveExamDirectory).length > 0
    ? Object.keys(effectiveExamDirectory).sort((a, b) => (parseInt(b.replace(/[^0-9]/g, "")) || 0) - (parseInt(a.replace(/[^0-9]/g, "")) || 0))
    : classBatches;

  const { teachers: globalTeachers } = useTeachers();
  const { totalBatches, totalSections } = useGlobalStats();
  const { savedRoutine, savedTeacher, isLoaded } = usePersonalization();
  const { minimalMode } = usePreferences();
  const { t } = useLanguage();

  const batchCount = (activeTab === "exam" ? examBatches : classBatches).length || 11;

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": config?.branding?.siteName || "DIU Sync",
            "url": "https://diusync.com",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://diusync.com/batches?q={search_term_string}",
              "query-input": "required name=search_term_string"
            }
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": config?.branding?.siteName || "DIU Sync",
            "url": "https://diusync.com",
            "logo": "https://diusync.com/icon-512x512.png",
            "sameAs": [
              "https://www.facebook.com/diusync"
            ]
          }),
        }}
      />


      <main className="flex-1">
        <section className="relative border-b border-border/60 bg-background min-h-[calc(100vh-4rem)] min-h-[calc(100dvh-4rem)] flex flex-col justify-start font-['Geist_Mono',monospace]">
          {/* Pure React & SVG Dashed Grid Background (No static images) */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
            {/* Ambient center top glow spotlight */}
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] sm:w-[850px] h-[340px] bg-gradient-to-b from-primary/15 via-primary/5 to-transparent blur-3xl rounded-full" />
            
            {/* Razor-sharp top hairline border highlight */}
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent" />

            {/* Resolution-independent SVG Dashed Grid with Radial Fade Mask */}
            <svg
              className="absolute inset-0 h-full w-full stroke-neutral-900/[0.08] dark:stroke-white/[0.12] [mask-image:radial-gradient(ellipse_80%_65%_at_50%_0%,#000_20%,transparent_90%)]"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id="hero-dashed-grid"
                  width="100"
                  height="100"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 100 0 L 0 0 0 100"
                    fill="none"
                    strokeWidth="1"
                    strokeDasharray="2 3"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#hero-dashed-grid)" />
            </svg>

            {/* Scattered Organic Animated Icons across Hero Section */}
            <div className="hidden xl:block absolute inset-0 pointer-events-none z-0">
              {/* Left Top Outer: Code2 */}
              <motion.div
                className="absolute top-[8%] left-[5%] xl:left-[8%]"
                animate={{
                  y: [0, -12, 0],
                  rotate: [-14, 4, -14],
                  x: [0, 4, 0],
                }}
                transition={{
                  duration: 5.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Code2 className="w-7 h-7 text-blue-500 opacity-30 dark:opacity-45" />
              </motion.div>

              {/* Left Top Inner (near title shoulder): Smartphone */}
              <motion.div
                className="absolute top-[14%] left-[16%] xl:left-[22%]"
                animate={{
                  y: [0, 10, 0],
                  rotate: [6, -6, 6],
                }}
                transition={{
                  duration: 4.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.8,
                }}
              >
                <Smartphone className="w-5 h-5 text-amber-400 opacity-25 dark:opacity-35" />
              </motion.div>

              {/* Left Upper-Mid: Search */}
              <motion.div
                className="absolute top-[28%] left-[9%] xl:left-[13%]"
                animate={{
                  y: [0, 14, 0],
                  rotate: [8, 18, 8],
                  x: [0, -5, 0],
                }}
                transition={{
                  duration: 5.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.3,
                }}
              >
                <Search className="w-8 h-8 text-primary opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Left Mid-Inner (beside subtitle): Sparkles */}
              <motion.div
                className="absolute top-[42%] left-[18%] xl:left-[24%]"
                animate={{
                  y: [0, -11, 0],
                  rotate: [-8, 8, -8],
                  scale: [1, 1.12, 1],
                }}
                transition={{
                  duration: 4.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.2,
                }}
              >
                <Sparkles className="w-6 h-6 text-purple-400 opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Left Mid-Outer: CalendarClock */}
              <motion.div
                className="absolute top-[56%] left-[6%] xl:left-[10%]"
                animate={{
                  y: [0, -13, 0],
                  rotate: [-6, 6, -6],
                }}
                transition={{
                  duration: 5.0,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.5,
                }}
              >
                <CalendarClock className="w-7 h-7 text-emerald-500 opacity-30 dark:opacity-45" />
              </motion.div>

              {/* Left Lower-Inner (beside search box/batch tags): BookOpen */}
              <motion.div
                className="absolute top-[68%] left-[15%] xl:left-[21%]"
                animate={{
                  y: [0, 12, 0],
                  rotate: [4, -10, 4],
                }}
                transition={{
                  duration: 4.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5,
                }}
              >
                <BookOpen className="w-7 h-7 text-cyan-400 opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Left Bottom-Outer (beside stats): Compass */}
              <motion.div
                className="absolute top-[82%] left-[8%] xl:left-[12%]"
                animate={{
                  y: [0, -10, 0],
                  rotate: [-12, 6, -12],
                  x: [0, 6, 0],
                }}
                transition={{
                  duration: 5.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.8,
                }}
              >
                <Compass className="w-6 h-6 text-indigo-400 opacity-30 dark:opacity-40" />
              </motion.div>

              {/* Right Top Outer: LayoutGrid */}
              <motion.div
                className="absolute top-[9%] right-[6%] xl:right-[9%]"
                animate={{
                  y: [0, 11, 0],
                  rotate: [14, 2, 14],
                  x: [0, -4, 0],
                }}
                transition={{
                  duration: 4.9,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.2,
                }}
              >
                <LayoutGrid className="w-7 h-7 text-primary opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Right Top Inner (near title shoulder): UserCircle2 */}
              <motion.div
                className="absolute top-[16%] right-[16%] xl:right-[22%]"
                animate={{
                  y: [0, -8, 0],
                  rotate: [-6, 6, -6],
                }}
                transition={{
                  duration: 4.3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.7,
                }}
              >
                <UserCircle2 className="w-5 h-5 text-sky-400 opacity-25 dark:opacity-35" />
              </motion.div>

              {/* Right Upper-Mid: ShieldCheck */}
              <motion.div
                className="absolute top-[30%] right-[10%] xl:right-[15%]"
                animate={{
                  y: [0, -14, 0],
                  rotate: [-10, 4, -10],
                  x: [0, 5, 0],
                }}
                transition={{
                  duration: 5.3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.0,
                }}
              >
                <ShieldCheck className="w-8 h-8 text-amber-500 opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Right Mid-Inner (beside subtitle): Zap */}
              <motion.div
                className="absolute top-[44%] right-[18%] xl:right-[24%]"
                animate={{
                  y: [0, 12, 0],
                  rotate: [6, -8, 6],
                  scale: [1, 1.12, 1],
                }}
                transition={{
                  duration: 5.1,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.4,
                }}
              >
                <Zap className="w-6 h-6 text-amber-400 opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Right Mid-Outer: GraduationCap */}
              <motion.div
                className="absolute top-[58%] right-[7%] xl:right-[11%]"
                animate={{
                  y: [0, 10, 0],
                  rotate: [8, 18, 8],
                }}
                transition={{
                  duration: 4.7,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.4,
                }}
              >
                <GraduationCap className="w-7 h-7 text-blue-500 opacity-30 dark:opacity-45" />
              </motion.div>

              {/* Right Lower-Inner (beside search box/batch tags): Building2 */}
              <motion.div
                className="absolute top-[70%] right-[15%] xl:right-[21%]"
                animate={{
                  y: [0, -12, 0],
                  rotate: [-6, 6, -6],
                }}
                transition={{
                  duration: 5.0,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.9,
                }}
              >
                <Building2 className="w-7 h-7 text-emerald-400 opacity-35 dark:opacity-50" />
              </motion.div>

              {/* Right Bottom-Outer (beside stats): Bookmark */}
              <motion.div
                className="absolute top-[84%] right-[8%] xl:right-[13%]"
                animate={{
                  y: [0, 11, 0],
                  rotate: [10, -6, 10],
                  x: [0, -5, 0],
                }}
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1.9,
                }}
              >
                <Bookmark className="w-6 h-6 text-rose-400 opacity-30 dark:opacity-40" />
              </motion.div>
            </div>
          </div>

          {/* Top Fixed Row for Two-Tab Switcher (Anchored in identical position on both tabs) */}
          <div className="relative z-20 w-full flex justify-center pt-4 sm:pt-5 md:pt-6 px-3 shrink-0">
            <div className="inline-flex items-center p-1 sm:p-1.5 rounded-full bg-card/85 dark:bg-card/60 border border-border/80 backdrop-blur-xl shadow-xs gap-1 sm:gap-1.5 font-['Geist_Mono',monospace]">
              <button
                type="button"
                onClick={() => handleTabChange("class")}
                className={cn(
                  "relative flex items-center gap-1.5 sm:gap-2 rounded-full px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer select-none",
                  activeTab === "class" ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {activeTab === "class" && (
                  <motion.div
                    layoutId="hero-active-tab-pill"
                    className="absolute inset-0 rounded-full bg-primary shadow-sm shadow-primary/25"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <BookOpen className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="relative z-10">Class Routine</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange("exam")}
                className={cn(
                  "relative flex items-center gap-1.5 sm:gap-2 rounded-full px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer select-none",
                  activeTab === "exam" ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {activeTab === "exam" && (
                  <motion.div
                    layoutId="hero-active-tab-pill"
                    className="absolute inset-0 rounded-full bg-primary shadow-sm shadow-primary/25"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <CalendarClock className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="relative z-10">Exam Routine</span>
                <span className={cn(
                  "relative z-10 flex h-2 w-2 rounded-full",
                  activeTab === "exam" ? "bg-primary-foreground" : "bg-primary"
                )}>
                  <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", activeTab === "exam" ? "bg-primary-foreground/70" : "bg-primary/70")}></span>
                </span>
              </button>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-5xl px-3 sm:px-6 flex-1 flex flex-col items-center justify-center text-center pt-4 sm:pt-6 pb-20 sm:pb-28 my-auto">
            {/* Pill Badge */}
            <motion.div
              key={`eyebrow-${activeTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="inline-flex max-w-[95%] items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-[10px] sm:text-[11px] font-semibold text-primary shadow-xs backdrop-blur-md mb-1.5 sm:mb-2 hover:border-primary/40 transition-colors uppercase tracking-wider"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-primary"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="truncate">
                {activeTab === "exam" ? "DIU EXAM ROUTINE & SEAT PLAN HUB" : config.homepage.eyebrow}
              </span>
            </motion.div>

            {/* Heading with Geist Mono and refined compact font size */}
            <motion.h1
              key={`heading-${activeTab}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.25 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="text-balance-title mt-1.5 sm:mt-2.5 text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold tracking-[-0.03em] leading-[1.22] sm:leading-[1.18] text-foreground max-w-4xl mx-auto break-words"
            >
              {activeTab === "exam" ? (
                <>
                  <span>Find Your Exam Routine</span>
                  <span className="block mt-1 sm:mt-2 text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500 font-bold tracking-[-0.03em]">
                    Routine & Seat Plan
                  </span>
                </>
              ) : (
                <>
                  <span>{config.homepage.heading}</span>
                  <span className="block mt-1 sm:mt-2 text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500 font-bold tracking-[-0.03em]">
                    {config.homepage.highlight}
                  </span>
                </>
              )}
            </motion.h1>

            {/* Subtitle with Geist Mono and refined compact font size */}
            <motion.p
              key={`subtitle-${activeTab}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.25 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="mx-auto mt-2 sm:mt-2.5 max-w-xl text-xs sm:text-sm md:text-[15px] text-muted-foreground/90 font-normal leading-relaxed px-1 sm:px-0"
            >
              {activeTab === "exam"
                ? "Search your batch or department to find exam dates, slot timings, room allocations, and seat plans."
                : config.homepage.subtitle}
            </motion.p>

            {activeTab === "class" && isLoaded && (savedRoutine || savedTeacher) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="mx-auto mt-3 sm:mt-4 flex max-w-2xl flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-4 px-1 sm:px-0"
              >
                {savedRoutine && (
                  <Link 
                    href={`/routine/my-routine`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-xl sm:rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2 sm:px-5 sm:py-2.5 hover:bg-primary/10 transition-colors hover:border-primary/50 shadow-sm"
                  >
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] sm:text-[11px] font-semibold text-primary">{t('jumpToMyRoutine')}</p>
                      <p className="text-xs sm:text-sm font-bold text-foreground">
                        {t('batch')} {savedRoutine.batch} • {savedRoutine.section.replace('-', ' ')}
                      </p>
                    </div>
                  </Link>
                )}
                {savedTeacher && (
                  <Link 
                    href={`/teacher/${savedTeacher.department ? `${savedTeacher.department}/` : ''}${savedTeacher.initials}`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-xl sm:rounded-2xl border border-accent/30 bg-accent/5 px-4 py-2 sm:px-5 sm:py-2.5 hover:bg-accent/10 transition-colors hover:border-accent/50 shadow-sm"
                  >
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                      <UserCircle2 className="h-4 w-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] sm:text-[11px] font-semibold text-accent-foreground">{t('jumpToMyProfile')}</p>
                      <p className="text-xs sm:text-sm font-bold text-foreground">
                        {savedTeacher.name || `Teacher ${savedTeacher.initials}`}
                      </p>
                    </div>
                  </Link>
                )}
              </motion.div>
            )}

            <MaintenanceOverlay
              enabled={config.maintenance?.enabled ?? false}
              title={config.maintenance?.title ?? "Under Maintenance"}
              message={config.maintenance?.message ?? ""}
              timerEndsAt={config.maintenance?.timerEndsAt}
            >
              <AnimatePresence mode="wait">
                {activeTab === "class" ? (
                  <motion.div
                    key="class-tab-content"
                    initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="relative z-40 w-full"
                  >
                    <div className="relative z-40 mx-auto mt-4 sm:mt-5 w-full max-w-3xl text-left">
                      <SearchBox
                        placeholder={config.search.placeholder}
                        examples={config.search.examples ?? []}
                        ctaText={config.homepage.ctaText}
                        directory={classDirectory}
                        departments={departments}
                        department={department.id}
                        teachers={classTeachers}
                        globalTeachers={globalTeachers}
                        onDepartmentChange={setSelected}
                        isExam={false}
                      />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="exam-tab-content"
                    initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="relative z-40 w-full"
                  >
                    <div className="relative z-40 mx-auto mt-4 sm:mt-5 w-full max-w-3xl text-left">
                      <SearchBox
                        placeholder="Type your batch number (e.g. 45, 46, 47, 48)"
                        examples={examBatches.slice(0, 5)}
                        ctaText="Find Exam Routine"
                        directory={effectiveExamDirectory}
                        departments={departments}
                        department={department.id}
                        teachers={[]}
                        globalTeachers={[]}
                        onDepartmentChange={setSelected}
                        isExam={true}
                        examLabel={examLabel}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            {activeTab === "class" && !minimalMode && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="relative z-10 mx-auto mt-4 sm:mt-5 md:mt-6 grid max-w-2xl grid-cols-3 gap-1.5 xs:gap-2 sm:gap-4 px-1 sm:px-0"
              >
                {[
                  [t('departments'), departments.length],
                  [t('batch'), totalBatches],
                  [t('sections'), totalSections],
                ].map(([label, value], i) => (
                  <motion.div
                    key={String(label)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    whileHover={{ y: -4 }}
                    className="group relative rounded-xl sm:rounded-2xl border border-border/60 bg-card/40 px-1.5 py-2.5 xs:px-2.5 xs:py-3.5 sm:px-4 sm:py-4 md:py-5 backdrop-blur-md shadow-xs transition-all hover:border-primary/40 hover:bg-card/70 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <p className="relative text-xl xs:text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                      {value}
                    </p>
                    <p className="relative mt-1 sm:mt-2 text-[9px] xs:text-[10px] sm:text-xs font-medium tracking-wider text-muted-foreground uppercase truncate">
                      {label}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {activeTab === "class" && !minimalMode ? (
              <Link
                href="/batches"
                className="relative z-10 mt-4 sm:mt-5 md:mt-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary hover:border-primary/40 hover:bg-card/80 transition-all shadow-xs max-w-[95%] text-center"
              >
                <span className="whitespace-normal sm:whitespace-nowrap">{t('browseAllBatches')} {batchCount} batches {department ? `in ${department.name}` : ""}</span>
                <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />
              </Link>
            ) : null}
            </MaintenanceOverlay>
          </div>
        </section>

        {!minimalMode && <QuickServicesGrid />}

        {!minimalMode && (
          <section className="mx-auto max-w-6xl px-4 pt-8 pb-14 sm:pt-10 sm:pb-16 mt-[20px]">
            <Carousel
              opts={{
                align: "start",
              }}
              className="w-full"
            >
              <CarouselContent className="-ml-4">
                {(config.features ?? []).map((feature, index) => {
                  const Icon = ICONS[index % ICONS.length] ?? Sparkles;
                  return (
                    <CarouselItem key={feature.title} className="pl-4 md:basis-1/2 lg:basis-1/3 py-4">
                      <motion.article
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.05 }}
                        whileHover={{ y: -6 }}
                        className="group relative rounded-2xl border border-border/60 bg-card/80 p-6 sm:p-7 shadow-xs transition-all hover:shadow-lg hover:shadow-primary/5 hover:border-primary/40 h-full overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground shadow-xs">
                          <Icon className="h-5 w-5" />
                        </span>
                        <h2 className="relative mt-4 text-base sm:text-lg font-bold tracking-tight group-hover:text-primary transition-colors">{feature.title}</h2>
                        <p className="relative mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {feature.description}
                        </p>
                      </motion.article>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
            </Carousel>
          </section>
        )}

        {config.promotion ? (
          <PromotionSection promotion={config.promotion} />
        ) : null}

        <AcademicFaqSection />
      </main>

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
