// @ts-nocheck
"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Code2, Search, Building2, LayoutGrid, ArrowRight, CalendarClock, ShieldCheck, Smartphone, Zap, UserCircle2, Bookmark, GraduationCap, Sparkles } from "lucide-react";

import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { SearchBox } from "@/components/SearchBox";
import { PromotionSection } from "@/components/PromotionSection";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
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
import { PageLoader } from "@/components/PageLoader";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";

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

  const isDataLoading = useMinLoadingTime(!config || !departments.length || !isLoaded);

  if (isDataLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": config?.branding?.siteName || "University Routine",
            "url": config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://routine.example.com/",
            "potentialAction": {
              "@type": "SearchAction",
              "target": `${config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://routine.example.com/"}/batches`,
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
            "name": config?.branding?.siteName || "University Routine",
            "url": config?.branding?.logoUrl ? new URL(config.branding.logoUrl).origin : "https://routine.example.com/",
            "logo": config?.branding?.logoUrl || "",
            "sameAs": []
          }),
        }}
      />


      <main className="flex-1">
        <section className="relative border-b border-border/60 overflow-hidden bg-background pt-[20px] font-['Geist_Mono',monospace]">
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

            {/* Floating background icon doodles brought towards the middle content */}
            <div className="hidden md:block absolute left-[8%] lg:left-[15%] xl:left-[20%] top-12 space-y-8 opacity-[0.08] dark:opacity-[0.12] pointer-events-none">
              <Code2 className="w-7 h-7 text-blue-500 rotate-[-12deg]" />
              <Search className="w-8 h-8 text-primary rotate-[8deg] translate-x-3" />
              <CalendarClock className="w-7 h-7 text-emerald-500 rotate-[-6deg]" />
            </div>
            <div className="hidden md:block absolute right-[8%] lg:right-[15%] xl:right-[20%] top-12 space-y-8 opacity-[0.08] dark:opacity-[0.12] pointer-events-none">
              <LayoutGrid className="w-7 h-7 text-primary rotate-[14deg]" />
              <ShieldCheck className="w-8 h-8 text-amber-500 rotate-[-10deg] -translate-x-3" />
              <GraduationCap className="w-7 h-7 text-blue-500 rotate-[6deg]" />
            </div>
          </div>

          <div className="relative z-10 mx-auto max-w-5xl px-3 sm:px-6 pt-[20px] pb-10 sm:pb-16 text-center">
            {/* Pill Badge */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ fontFamily: "'Geist Mono', monospace" }}
              className="inline-flex max-w-[95%] items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-[10px] sm:text-[11px] font-semibold text-primary shadow-xs backdrop-blur-md mb-2 hover:border-primary/40 transition-colors uppercase tracking-wider"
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
              className="text-balance-title mt-2 sm:mt-3 text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold tracking-[-0.03em] leading-[1.22] sm:leading-[1.18] text-foreground max-w-4xl mx-auto break-words"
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
              className="mx-auto mt-2.5 sm:mt-3.5 max-w-xl text-xs sm:text-sm md:text-[15px] text-muted-foreground/90 font-normal leading-relaxed px-1 sm:px-0"
            >
              {config.homepage.subtitle}
            </motion.p>

            {isLoaded && (savedRoutine || savedTeacher) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="mx-auto mt-6 sm:mt-8 flex max-w-2xl flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-4 px-1 sm:px-0"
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
                className="mx-auto mt-7 sm:mt-10 max-w-3xl text-left"
              >
              <SearchBox
                placeholder={config.search.placeholder}
                examples={config.search.examples ?? []}
                ctaText={config.homepage.ctaText}
                directory={directory}
                departments={departments}
                department={department.id}
                teachers={teachers}
                globalTeachers={globalTeachers}
                onDepartmentChange={setSelected}
              />
            </motion.div>

            {kind === "exam" ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mx-auto mt-4 sm:mt-6 flex max-w-2xl items-center justify-center gap-2 rounded-xl sm:rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-2 sm:px-4 sm:py-3 text-xs sm:text-sm text-center"
              >
                <CalendarClock className="h-4 w-4 text-warning shrink-0" />
                <span>
                  <span className="font-semibold">{examLabel} schedule</span> is live for{" "}
                  {department?.name ?? "the university"}
                  {examEndsAt
                    ? ` until ${new Date(examEndsAt).toLocaleDateString()}`
                    : ""}
                  .
                </span>
              </motion.div>
            ) : null}

            {!minimalMode && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mx-auto mt-6 sm:mt-10 grid max-w-2xl grid-cols-3 gap-1.5 xs:gap-2 sm:gap-4 px-1 sm:px-0"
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
                    className="group relative rounded-xl sm:rounded-2xl border border-border/60 bg-card/40 px-1.5 py-3 xs:px-2.5 xs:py-4 sm:px-4 sm:py-6 backdrop-blur-md shadow-xs transition-all hover:border-primary/40 hover:bg-card/70 overflow-hidden"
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

            {batches.length > 0 && !minimalMode ? (
              <Link
                href="/batches"
                className="mt-6 sm:mt-8 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary hover:border-primary/40 hover:bg-card/80 transition-all shadow-xs max-w-[95%] text-center"
              >
                <span className="truncate">{t('browseAllBatches')} {batches.length} batches {department ? `in ${department.name}` : ""}</span>
                <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />
              </Link>
            ) : null}
            </MaintenanceOverlay>
          </div>
        </section>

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
      </main>

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
