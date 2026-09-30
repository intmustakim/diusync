"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Code2, Search, Building2, LayoutGrid, ArrowRight, CalendarClock, ShieldCheck, Smartphone, Zap, UserCircle2, Bookmark, GraduationCap } from "lucide-react";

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
import { HomeSkeleton } from "@/components/skeletons/HomeSkeleton";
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
    return <HomeSkeleton />;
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
        <section className="relative border-b border-border overflow-hidden">

          <div className="relative mx-auto max-w-5xl px-4 py-10 text-center sm:py-28">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[10px] sm:text-xs font-bold sm:font-black tracking-widest sm:tracking-[0.3em] text-primary uppercase"
            >
              {config.homepage.eyebrow}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-balance-title mt-4 sm:mt-6 text-3xl leading-[1.2] sm:leading-[1.15] font-black tracking-tight text-foreground/90 sm:text-6xl md:text-[5rem]"
            >
              {config.homepage.heading}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-br from-primary via-blue-500 to-purple-600">
                {config.homepage.highlight}
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mx-auto mt-4 sm:mt-6 max-w-2xl text-sm sm:text-lg md:text-xl text-foreground/75 font-medium leading-relaxed px-2 sm:px-0"
            >
              {config.homepage.subtitle}
            </motion.p>

            {isLoaded && (savedRoutine || savedTeacher) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="mx-auto mt-8 flex max-w-2xl flex-col sm:flex-row items-center justify-center gap-4"
              >
                {savedRoutine && (
                  <Link 
                    href={`/routine/my-routine`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-5 py-3 hover:bg-primary/10 transition-colors hover:border-primary/50 shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-semibold text-primary">{t('jumpToMyRoutine')}</p>
                      <p className="text-sm font-bold text-foreground">
                        {t('batch')} {savedRoutine.batch} • {savedRoutine.section.replace('-', ' ')}
                      </p>
                    </div>
                  </Link>
                )}
                {savedTeacher && (
                  <Link 
                    href={`/teacher/${savedTeacher.department ? `${savedTeacher.department}/` : ''}${savedTeacher.initials}`}
                    className="group flex w-full sm:w-auto items-center gap-3 rounded-2xl border border-accent/30 bg-accent/5 px-5 py-3 hover:bg-accent/10 transition-colors hover:border-accent/50 shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                      <UserCircle2 className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-semibold text-accent-foreground">{t('jumpToMyProfile')}</p>
                      <p className="text-sm font-bold text-foreground">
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
              className="mx-auto mt-10 max-w-3xl text-left"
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
                className="mx-auto mt-6 flex max-w-2xl items-center justify-center gap-2 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm"
              >
                <CalendarClock className="h-4 w-4 text-warning" />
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
                className="mx-auto mt-8 sm:mt-10 grid max-w-2xl grid-cols-3 gap-2 sm:gap-4"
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
                    whileHover={{ y: -8, scale: 1.05 }}
                    className="group relative rounded-2xl sm:rounded-3xl border border-border/40 bg-card/40 px-2 py-4 sm:px-4 sm:py-6 backdrop-blur-xl shadow-lg transition-all hover:border-primary/50 hover:shadow-primary/20 hover:bg-card/90 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <p className="relative text-2xl sm:text-4xl lg:text-5xl font-black text-primary drop-shadow-md group-hover:scale-110 transition-transform duration-500">
                      {value}
                    </p>
                    <p className="relative mt-2 sm:mt-3 text-[9px] sm:text-[11px] font-extrabold tracking-[0.1em] sm:tracking-[0.2em] text-muted-foreground uppercase">
                      {label}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {batches.length > 0 && !minimalMode ? (
              <Link
                href="/batches"
                className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                {t('browseAllBatches')} {batches.length} batches {department ? `in ${department.name}` : ""}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
            </MaintenanceOverlay>
          </div>
        </section>

        {!minimalMode && (
          <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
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
                        className="group relative rounded-2xl border border-border/60 bg-card/80 p-7 shadow-sm transition-all hover:shadow-lg hover:shadow-primary/5 hover:border-primary/40 h-full overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground shadow-sm">
                          <Icon className="h-6 w-6" />
                        </span>
                        <h2 className="relative mt-5 text-xl font-bold tracking-tight group-hover:text-primary transition-colors">{feature.title}</h2>
                        <p className="relative mt-2.5 text-sm text-muted-foreground leading-relaxed">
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
