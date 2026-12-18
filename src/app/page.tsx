"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { SearchBox } from "@/components/SearchBox";
import { PromotionSection } from "@/components/PromotionSection";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { QuickServicesGrid } from "@/components/home/QuickServicesGrid";
import { StatCount } from "@/components/home/StatCount";
import "@/components/home/home-v2.css";
import { FeatureBand } from "@/components/home/FeatureBand";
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
import type { RoutineVersionMeta } from "@/lib/types";
import { useSweExamDirectory } from "@/hooks/use-swe-exam";
import { useBbaClassDirectory, useBbaExamDirectory } from "@/hooks/use-bba-routine";
import { useDeptRoutineDirectory, isLiveDeptId } from "@/hooks/use-dept-routine";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";

export default function Home({
  initialTab = "class",
  initialDept,
}: {
  initialTab?: "class" | "exam";
  initialDept?: string;
}) {
  const { config, loading: configLoading } = useSiteConfig();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  useTrackVisit();
  const { departments, loading: deptsLoading } = useDepartments();
  const [selected, setSelected] = useState<string | null>(initialDept || "");
  const department = findDepartment(departments, selected);

  const isExamEnabled = Boolean(config?.examMode?.enabled);

  // Active Tab state ("class" vs "exam") with /exams URL synchronization
  const [activeTab, setActiveTab] = useState<"class" | "exam">(initialTab);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.pathname === "/exams") {
        if (isExamEnabled) {
          setActiveTab("exam");
        } else {
          window.history.replaceState(null, "", "/");
          setActiveTab("class");
        }
      } else if (window.location.pathname === "/") {
        setActiveTab("class");
      }
    }
  }, [isExamEnabled]);

  useEffect(() => {
    if (!isExamEnabled && activeTab === "exam") {
      setActiveTab("class");
      if (typeof window !== "undefined" && window.location.pathname === "/exams") {
        window.history.replaceState(null, "", "/");
      }
    }
  }, [isExamEnabled, activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === "/exams") {
        if (isExamEnabled) {
          setActiveTab("exam");
        } else {
          window.history.replaceState(null, "", "/");
          setActiveTab("class");
        }
      } else if (window.location.pathname === "/") {
        setActiveTab("class");
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isExamEnabled]);

  const handleTabChange = (tab: "class" | "exam") => {
    if (!isExamEnabled && tab === "exam") return;
    if (tab === activeTab) return;
    setActiveTab(tab);
    if (tab === "exam") {
      window.history.pushState(null, "", "/exams");
    } else {
      window.history.pushState(null, "", "/");
    }
  };

  // 1. Class Routine Data
  const isBbaDept = department.id.toLowerCase() === "bba";
  const isLiveDept = isLiveDeptId(department.id);
  const { versionId: classVersionId } = useActiveVersionId(
    isBbaDept || isLiveDept ? "" : department.id
  );
  const { directory: firebaseClassDirectory } = useDirectory(classVersionId);
  const { classes: firebaseClassClasses } = useAllClasses(classVersionId);
  const {
    directory: bbaClassDir,
    classes: bbaClassList,
  } = useBbaClassDirectory();
  const deptLower = department.id.toLowerCase();
  const { directory: nfeClassDir } = useDeptRoutineDirectory("nfe", {
    enabled: deptLower === "nfe",
  });
  const { directory: engClassDir } = useDeptRoutineDirectory("eng", {
    enabled: deptLower === "eng" || deptLower === "english",
  });
  const { directory: agsClassDir } = useDeptRoutineDirectory("ags", {
    enabled: deptLower === "ags",
  });
  const { directory: bphClassDir } = useDeptRoutineDirectory("bph", {
    enabled: deptLower === "bph",
  });
  const { directory: mctClassDir } = useDeptRoutineDirectory("mct", {
    enabled: deptLower === "mct",
  });
  const { directory: jmcClassDir } = useDeptRoutineDirectory("jmc", {
    enabled: deptLower === "jmc",
  });
  const { directory: cisClassDir } = useDeptRoutineDirectory("cis", {
    enabled: deptLower === "cis",
  });
  const classDirectory = isBbaDept
    ? bbaClassDir
    : deptLower === "nfe"
    ? nfeClassDir
    : deptLower === "eng" || deptLower === "english"
    ? engClassDir
    : deptLower === "ags"
    ? agsClassDir
    : deptLower === "bph"
    ? bphClassDir
    : deptLower === "mct"
    ? mctClassDir
    : deptLower === "jmc"
    ? jmcClassDir
    : deptLower === "cis"
    ? cisClassDir
    : firebaseClassDirectory;
  const classClasses = isBbaDept ? bbaClassList : isLiveDept ? [] : firebaseClassClasses;
  const classTeachers = useMemo(() => collectTeachers(classClasses), [classClasses]);
  const classBatches = Object.keys(classDirectory);

  // 2. Exam Routine Data (strictly isolated & guarded by examMode)
  const { versionId: examVersionId } = useActiveExamVersionId(department.id);
  const { directory: examDirectory } = useDirectory(isExamEnabled ? examVersionId : null);
  const { directory: sweExamDir, examTerm: sweExamTerm } = useSweExamDirectory({ enabled: isExamEnabled });
  const { directory: bbaExamDir, examTerm: bbaExamTerm } = useBbaExamDirectory({
    enabled: isExamEnabled && isBbaDept,
  });
  const isSweDept = department.id.toLowerCase() === "swe";
  const effectiveExamDirectory =
    isExamEnabled && isSweDept
      ? sweExamDir
      : isExamEnabled && isBbaDept
      ? bbaExamDir
      : examDirectory;
  const { data: examMeta } = useDbValue<RoutineVersionMeta>(
    isExamEnabled && examVersionId ? `routines/versions/${examVersionId}/metadata` : null
  );
  const examLabel = isSweDept
    ? sweExamTerm === "mid"
      ? "Mid exam"
      : sweExamTerm === "final"
      ? "Final exam"
      : "Exam"
    : isBbaDept
    ? bbaExamTerm === "mid"
      ? "Mid exam"
      : "Final exam"
    : examMeta?.examTerm === "final"
    ? "Final exam"
    : "Mid exam";
  const examBatches =
    isExamEnabled && Object.keys(effectiveExamDirectory).length > 0
      ? Object.keys(effectiveExamDirectory).sort(
          (a, b) =>
            (parseInt(b.replace(/[^0-9]/g, "")) || 0) -
            (parseInt(a.replace(/[^0-9]/g, "")) || 0)
        )
      : classBatches;

  const { teachers: globalTeachers } = useTeachers();
  const { totalBatches, totalSections } = useGlobalStats();
  const { savedRoutine, savedTeacher } = usePersonalization();
  const { minimalMode } = usePreferences();

  const bbaBatchesCount = Object.keys(bbaClassDir).length;
  const bbaSectionsCount = useMemo(
    () => Object.values(bbaClassDir).reduce((sum, secs) => sum + secs.length, 0),
    [bbaClassDir]
  );
  const extraLiveDirs = [nfeClassDir, engClassDir, agsClassDir, bphClassDir, mctClassDir, jmcClassDir];
  const extraLiveBatches = extraLiveDirs.reduce((sum, d) => sum + Object.keys(d).length, 0);
  const extraLiveSections = useMemo(
    () =>
      extraLiveDirs.reduce(
        (sum, d) => sum + Object.values(d).reduce((s2, secs) => s2 + secs.length, 0),
        0
      ),
    [nfeClassDir, engClassDir, agsClassDir, bphClassDir, mctClassDir, jmcClassDir]
  );
  const displayTotalBatches = (totalBatches || 50) + bbaBatchesCount + extraLiveBatches;
  const displayTotalSections = (totalSections || 355) + bbaSectionsCount + extraLiveSections;

  const isEffectiveExam = isExamEnabled && activeTab === "exam";
  const batchCount = (isEffectiveExam ? examBatches : classBatches).length || 11;

  // Data Loading with Skeleton State
  const isCoreDataLoading = deptsLoading || configLoading;
  const isDataLoading = useMinLoadingTime(isCoreDataLoading, 500);

  if (!mounted || isDataLoading) {
    return (
      <div className="flex min-h-screen w-full max-w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
        <main id="top">
          <HomeSkeleton isExam={mounted && isEffectiveExam} isExamEnabled={mounted && isExamEnabled} />
        </main>
        <SiteFooter showVisitorStats={true} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: config?.branding?.siteName || "DIU Sync",
            url: "https://www.diusync.com",
            potentialAction: {
              "@type": "SearchAction",
              target: "https://www.diusync.com/batches?q={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: config?.branding?.siteName || "DIU Sync",
            url: "https://www.diusync.com",
            logo: "https://www.diusync.com/icon-512x512.png",
            sameAs: ["https://www.facebook.com/diusync"],
          }),
        }}
      />

      <main id="top">
        <MaintenanceOverlay
          enabled={config.maintenance?.enabled ?? false}
          title={config.maintenance?.title ?? "Under Maintenance"}
          message={config.maintenance?.message ?? ""}
          timerEndsAt={config.maintenance?.timerEndsAt}
        >
          {/* Hero Section (Home v2) */}
          <div className="w">
            <div className="hm-hero">
              <span className="hm-pill">
                <i />
                Daffodil International University
              </span>

              <div className="hm-hero-top">
                <h1>
                  <span className="hm-h1-1">
                    {isEffectiveExam ? "Your exam routine," : "Your class routine,"}
                  </span>
                  <span className="hm-h1-2">
                    <mark>found instantly.</mark>
                  </span>
                </h1>

                <p className="hm-sub">
                  {isEffectiveExam
                    ? "Search your batch or department to find exam dates, slot timings and seat plans."
                    : "Search any department, section or teacher routine from one place."}
                </p>
              </div>

              <SearchBox
                activeTab={isEffectiveExam ? "exam" : "class"}
                onTabChange={handleTabChange}
                placeholder={
                  isEffectiveExam
                    ? "Batch or section (e.g. 48, 48_K)"
                    : "Batch, section or teacher"
                }
                ctaText="Find routine"
                directory={isEffectiveExam ? effectiveExamDirectory : classDirectory}
                departments={departments}
                department={department.id}
                teachers={classTeachers}
                globalTeachers={globalTeachers}
                onDepartmentChange={setSelected}
                isExam={isEffectiveExam}
                isExamEnabled={isExamEnabled}
                examLabel={examLabel}
                savedRoutine={savedRoutine}
                savedTeacher={savedTeacher}
              />

              {/* Stats Bar & Browse Link */}
              <div className="hm-st">
                <div>
                  <StatCount value={departments.length || 5} />
                  <span>Departments</span>
                </div>
                <div>
                  <StatCount value={displayTotalBatches} />
                  <span>Batches</span>
                </div>
                <div>
                  <StatCount value={displayTotalSections} />
                  <span>Sections</span>
                </div>
              </div>

              <div className="hm-brw">
                <Link href="/batches">
                  Browse all {batchCount} batches in {department?.name || "Software Engineering"}
                  <ArrowRight className="i" strokeWidth={1.7} />
                </Link>
              </div>
            </div>
          </div>
        </MaintenanceOverlay>

        {/* Quick Services Grid matching reference.html */}
        {!minimalMode && <QuickServicesGrid />}

        {/* Feature Band Carousel matching reference.html */}
        {!minimalMode && <FeatureBand />}

        {config.promotion ? <PromotionSection promotion={config.promotion} /> : null}

        {/* Academic FAQ Section matching reference.html */}
        <AcademicFaqSection />

        {/* Found an issue CTA matching reference.html */}
        <section>
          <div className="w">
            <div className="cta">
              <div>
                <h2>Found an issue?</h2>
                <p>
                  Our student maintainers keep improving the routine parsers and student tools. Let us know if you find an issue or need assistance.
                </p>
              </div>
              <div className="r">
                <Link className="btn p" href="/contact">
                  Contact maintainers
                </Link>
                <Link className="btn" href="/feedback">
                  Community feedback
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
