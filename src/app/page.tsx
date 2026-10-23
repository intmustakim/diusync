// @ts-nocheck
"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  useLiveRoutine,
  useAllClasses,
  useDepartments,
  useDirectory,
  useSiteConfig,
  useGlobalStats,
  useTeachers,
} from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { collectTeachers } from "@/lib/teachers";
import { usePersonalization } from "@/hooks/use-personalization";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";

const ICONS = [Code2, Search, Building2, ShieldCheck, Smartphone, Zap];

export default function Home() {
  const { config } = useSiteConfig();
  useTrackVisit();
  const { departments } = useDepartments();
  const [selected, setSelected] = useState<string | null>("");
  const department = findDepartment(departments, selected);
  const { versionId, kind, examLabel, examEndsAt } = useLiveRoutine(department.id);
  const { directory } = useDirectory(versionId);
  const { classes } = useAllClasses(versionId);
  const teachers = useMemo(() => collectTeachers(classes), [classes]);
  const { teachers: globalTeachers } = useTeachers();
  const batches = Object.keys(directory);
  
  const { totalBatches, totalSections } = useGlobalStats();
  const { savedRoutine, savedTeacher, isLoaded } = usePersonalization();
  const { minimalMode } = usePreferences();
  const { t } = useLanguage();

  const batchCount = batches.length > 0 ? batches.length : 11;

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": config?.branding?.siteName || "DIU Sync",
            "url": config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://diusync.com",
            "potentialAction": {
              "@type": "SearchAction",
              "target": `${config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://diusync.com"}/batches?q={search_term_string}`,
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
            "url": config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://diusync.com",
            "logo": config?.branding?.logoUrl || "https://diusync.com/logo.png",
            "sameAs": [
              "https://www.facebook.com/diusync"
            ]
          }),
        }}
      />


      <main className="flex-1">
        <section className="relative border-b border-border/60 overflow-hidden bg-background min-h-[calc(100vh-4rem)] min-h-[calc(100dvh-4rem)] flex flex-col justify-center font-['Geist_Mono',monospace]">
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

          <div className="relative z-10 mx-auto w-full max-w-5xl px-3 sm:px-6 py-5 sm:py-6 md:py-8 lg:py-10 text-center my-auto flex flex-col items-center justify-center">
            {/* Pill Badge */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="inline-flex max-w-[95%] items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-[10px] sm:text-[11px] font-semibold text-primary shadow-xs backdrop-blur-md mb-1.5 sm:mb-2 hover:border-primary/40 transition-colors uppercase tracking-wider"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="truncate">
                {config.homepage.eyebrow}
              </span>
            </motion.div>

            {/* Heading with Geist Mono and refined compact font size */}
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="text-balance-title mt-1.5 sm:mt-2.5 text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold tracking-[-0.03em] leading-[1.22] sm:leading-[1.18] text-foreground max-w-4xl mx-auto break-words"
            >
              <span>{config.homepage.heading}</span>
              <span className="block mt-1 sm:mt-2 text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500 font-bold tracking-[-0.03em]">
                {config.homepage.highlight}
              </span>
            </motion.h1>

            {/* Subtitle with Geist Mono and refined compact font size */}
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="mx-auto mt-2 sm:mt-2.5 max-w-xl text-xs sm:text-sm md:text-[15px] text-muted-foreground/90 font-normal leading-relaxed px-1 sm:px-0"
            >
              {config.homepage.subtitle}
            </motion.p>

            {isLoaded && (savedRoutine || savedTeacher) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="mx-auto mt-4 sm:mt-6 flex max-w-2xl flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-4 px-1 sm:px-0"
              >
                {savedRoutine && (
                  <Link 
                    href={`/routine/my-routine`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-xl sm:rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2.5 sm:px-5 sm:py-3 hover:bg-primary/10 transition-colors hover:border-primary/50 shadow-sm"
                  >
                    <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                      <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-[11px] sm:text-xs font-semibold text-primary">{t('jumpToMyRoutine')}</p>
                      <p className="text-xs sm:text-sm font-bold text-foreground">
                        {t('batch')} {savedRoutine.batch} • {savedRoutine.section.replace('-', ' ')}
                      </p>
                    </div>
                  </Link>
                )}
                {savedTeacher && (
                  <Link 
                    href={`/teacher/${savedTeacher.department ? `${savedTeacher.department}/` : ''}${savedTeacher.initials}`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-xl sm:rounded-2xl border border-accent/30 bg-accent/5 px-4 py-2.5 sm:px-5 sm:py-3 hover:bg-accent/10 transition-colors hover:border-accent/50 shadow-sm"
                  >
                    <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                      <UserCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-[11px] sm:text-xs font-semibold text-accent-foreground">{t('jumpToMyProfile')}</p>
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
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mx-auto mt-5 sm:mt-6 md:mt-7 max-w-3xl text-left"
              >
              <SearchBox
                placeholder={kind === "exam" ? "Type your batch number (e.g. 48, 49)" : config.search.placeholder}
                examples={config.search.examples ?? []}
                ctaText={kind === "exam" ? "Find Exam Routine" : config.homepage.ctaText}
                directory={directory}
                departments={departments}
                department={department.id}
                teachers={teachers}
                globalTeachers={globalTeachers}
                onDepartmentChange={setSelected}
                isExam={kind === "exam"}
                examLabel={examLabel}
              />
            </motion.div>

            {kind === "exam" ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mx-auto mt-3 sm:mt-5 flex max-w-2xl items-center justify-center gap-2 rounded-xl sm:rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-2 sm:px-4 sm:py-3 text-xs sm:text-sm text-center"
              >
                <CalendarClock className="h-4 w-4 text-warning shrink-0" />
                <span>
                  <span className="font-semibold">{examLabel || "Exam"} Schedule</span> is live for{" "}
                  {department?.name ?? "the university"}
                  {examEndsAt
                    ? ` until ${new Date(examEndsAt).toLocaleDateString()}`
                    : ""}
                  {config.examMode?.notice ? ` · ${config.examMode.notice}` : "."}
                </span>
              </motion.div>
            ) : null}

            {!minimalMode && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mx-auto mt-4 sm:mt-5 md:mt-6 grid max-w-2xl grid-cols-3 gap-1.5 xs:gap-2 sm:gap-4 px-1 sm:px-0"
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

            {!minimalMode ? (
              <Link
                href="/batches"
                className="mt-4 sm:mt-5 md:mt-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary hover:border-primary/40 hover:bg-card/80 transition-all shadow-xs max-w-[95%] text-center"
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
