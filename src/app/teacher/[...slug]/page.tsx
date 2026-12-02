"use client";

import { useMemo, use } from "react";
import Link from "next/link";
import { Mail, Phone, Building, AlertTriangle } from "lucide-react";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { RoutineHeaderCard } from "@/components/routine/RoutineHeaderCard";
import { RoutineActionBar } from "@/components/routine/RoutineActionBar";
import { WeeklyGrid } from "@/components/routine/WeeklyGrid";
import { RoutineListTabs } from "@/components/routine/RoutineListTabs";
import { FacultyAvatar } from "@/components/faculty/FacultyAvatar";
import {
  useGlobalLiveVersionIds,
  useAllGlobalClasses,
  useDbValue,
  useSiteConfig,
  useTeachers,
  useCourseMappings,
  useAllCourseMappings,
} from "@/lib/db";
import { classesForTeacher, collectTeachers, enrichTeacherClasses, teacherKey } from "@/lib/teachers";
import type { RoutineVersionMeta, Teacher } from "@/lib/types";
import { usePersonalization } from "@/hooks/use-personalization";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { RoutineSkeleton } from "@/components/routine/RoutineSkeleton";

export default function UnifiedTeacherRoutinePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const unwrappedParams = use(params);

  // slug[0] = dept, slug[1] = initials (if length == 2)
  // slug[0] = initials (if length == 1)
  const isGlobal = unwrappedParams.slug.length === 1;
  const deptParam = isGlobal ? null : unwrappedParams.slug[0];
  const initialsParam = isGlobal ? unwrappedParams.slug[0] : unwrappedParams.slug[1];

  // Try to extract initial if it was passed as dept-initials
  const actualInitials = initialsParam.includes("-")
    ? initialsParam.split("-").pop()!
    : initialsParam;

  const key = teacherKey(actualInitials, deptParam);

  const { config } = useSiteConfig();
  useTrackVisit();

  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes: allClasses, loading } = useAllGlobalClasses(versionIds);

  const { data: meta } = useDbValue<RoutineVersionMeta>(
    versionIds.length > 0 ? `routines/versions/${versionIds[0]}/metadata` : null
  );

  const { teachers: fullTeachers, loading: teachersLoading } = useTeachers();
  const teachers = useMemo(() => collectTeachers(allClasses), [allClasses]);
  const summaryTeacher = teachers.find(
    (item) => item.key === key || teacherKey(item.initials) === teacherKey(actualInitials)
  );

  const matchingDbTeachers = fullTeachers.filter((item) => {
    const itemInitialKey = item.initial?.replace(/[^a-z0-9]+/gi, "").toLowerCase();
    const wantedInitialKey = teacherKey(actualInitials);
    return itemInitialKey === wantedInitialKey;
  }) as Teacher[];

  const effectiveDept = deptParam || summaryTeacher?.department;

  let dbTeacher = matchingDbTeachers.find((item) => {
    if (!effectiveDept) return true;
    if (!item.department) return false;

    const a = item.department.toLowerCase().replace(/[^a-z0-9]/g, "");
    const b = effectiveDept.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (a === b) return true;
    if (a.includes(b) || b.includes(a)) return true;

    const getAcronym = (s: string) =>
      s
        .split(/[\s_-]+/)
        .filter((w) => w)
        .map((w) => w[0])
        .join("")
        .toLowerCase();
    const acA = getAcronym(item.department);
    const acB = getAcronym(effectiveDept);

    if (acA && acA === b) return true;
    if (acB && acB === a) return true;
    if (acA && acB && acA === acB) return true;

    const isCSE = (s: string) =>
      ["cse", "computerscience", "computerscienceandengineering"].includes(s);
    const isSWE = (s: string) => ["swe", "software", "softwareengineering"].includes(s);

    if (isCSE(a) && isCSE(b)) return true;
    if (isSWE(a) && isSWE(b)) return true;

    return false;
  });

  if (!dbTeacher && matchingDbTeachers.length === 1) {
    dbTeacher = matchingDbTeachers[0];
  }

  // Filter classes if dept is provided, else get all
  const rawClasses = useMemo(
    () => classesForTeacher(allClasses, actualInitials, deptParam),
    [allClasses, actualInitials, deptParam]
  );

  const counselingClasses = useMemo(() => {
    if (!dbTeacher?.counselingEnabled || !dbTeacher.counselingHours) return [];

    const hoursArray = Array.isArray(dbTeacher.counselingHours)
      ? dbTeacher.counselingHours
      : Object.values(dbTeacher.counselingHours);

    return hoursArray.map((h: any) => {
      const [start, end] = h.time.split(" - ");
      return {
        courseCode: "Counseling Hour",
        courseTitle: "Student Counseling",
        teacherInitials: dbTeacher.initial,
        room: h.room || dbTeacher.department || "",
        day: h.day,
        startTime: start,
        endTime: end,
        departmentId: dbTeacher.department || "",
        isLab: false,
        isCounseling: true,
      };
    });
  }, [dbTeacher]);

  const deptCourseKey = (deptParam || dbTeacher?.department || summaryTeacher?.department || "")
    .trim()
    .toLowerCase();
  const { mappings: deptMappings } = useCourseMappings(deptCourseKey || undefined);
  const { mappings: allMappings } = useAllCourseMappings();

  const classes = useMemo(
    () => enrichTeacherClasses([...rawClasses, ...counselingClasses], deptMappings, allMappings),
    [rawClasses, counselingClasses, deptMappings, allMappings]
  );

  const initials = summaryTeacher?.initials ?? dbTeacher?.initial ?? initialsParam.toUpperCase();
  const name = dbTeacher?.name ?? summaryTeacher?.name ?? "";
  const designation = dbTeacher?.designation ?? "";
  const email = dbTeacher?.email ?? "";
  const phone = dbTeacher?.number ?? "";
  const teacherDept =
    dbTeacher?.department ?? summaryTeacher?.department ?? (deptParam ? deptParam.toUpperCase() : "");

  const semester = meta?.semester ?? "";
  const busy = loading || versionLoading || teachersLoading;
  const notFound = !busy && classes.length === 0 && !dbTeacher;

  const { savedTeacher, saveTeacher, isLoaded } = usePersonalization();
  const isSaved =
    isLoaded &&
    savedTeacher?.initials === initials &&
    savedTeacher?.department === (teacherDept || null);

  const toggleSave = () => {
    if (isSaved) {
      saveTeacher(null);
    } else {
      saveTeacher({
        department: teacherDept || null,
        initials,
        name,
      });
    }
  };

  const isLoading = useMinLoadingTime(busy || !isLoaded);

  if (isLoading) {
    return <RoutineSkeleton />;
  }

  const matcherUrl = `/routine-matcher?p=TEACHER:${initials}-${
    teacherDept || (deptParam ? deptParam.toUpperCase() : "")
  }`;

  const lastUpdated = meta?.uploadedAt
    ? new Date(meta.uploadedAt).toLocaleDateString()
    : undefined;

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="w-full flex-1">
        <div className="w">
          <div className="ph" />

          {/* 1. ROUTINE HEADER CARD (Matching reference routine.html) */}
          {/* Back link */}
          <div className="mb-3">
            <Link
              href="/faculty"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mut)] hover:text-[var(--fg)] transition-colors"
            >
              <span aria-hidden="true">←</span>
              <span>Back to faculty directory</span>
            </Link>
          </div>

          {/* 1. ROUTINE HEADER CARD */}
          <RoutineHeaderCard
            university={config.branding.university}
            department={
              teacherDept
                ? teacherDept.startsWith("Department of")
                  ? teacherDept
                  : `Department of ${teacherDept}`
                : "Faculty Member"
            }
            title={`Teacher Routine${semester ? `, ${semester}` : ""}`}
            pillLabel={`Teacher ${initials}${name && name !== initials ? ` · ${name}` : ""}`}
            lastUpdated={lastUpdated}
            motto={config.branding.motto}
          />

          {/* 2. TEACHER PROFILE CARD (Matching reference faculty.html & contributors.html) */}
          <div className="fpc rounded-[18px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <FacultyAvatar
                  teacher={dbTeacher || { initial: initials, name, designation, department: teacherDept }}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-[14px] border border-[var(--bd)] object-cover shadow-xs"
                  fallbackClassName="bg-[var(--sub)] font-display text-xl sm:text-2xl font-extrabold text-[var(--fg)]"
                />
              </div>

              <div className="flex-1 text-center sm:text-left min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
                    {name && name !== initials ? name : `Teacher ${initials}`}
                  </h2>
                  <span className="rounded-full bg-[var(--sub)] border border-[var(--bd)] px-2.5 py-0.5 text-xs font-bold text-[var(--fg)]">
                    {initials}
                  </span>
                </div>

                {designation && (
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-[var(--mut)]">
                    {designation}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                  {teacherDept && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bd)] bg-[var(--sub)] px-3 py-1 text-[var(--fg)] font-medium">
                      <Building className="h-3 w-3 text-[var(--mut)]" />
                      {teacherDept}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bd)] bg-[var(--sub)] px-3 py-1 text-[var(--fg)] font-medium">
                    <span className="font-bold text-[var(--fg)]">{classes.length}</span> Classes
                  </span>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bd)] bg-[var(--sub)] px-3 py-1 text-[var(--fg)] font-medium hover:border-[var(--fg)] transition-colors"
                    >
                      <Mail className="h-3 w-3 text-[var(--mut)]" />
                      <span className="truncate max-w-[200px]">{email}</span>
                    </a>
                  )}
                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bd)] bg-[var(--sub)] px-3 py-1 text-[var(--fg)] font-medium hover:border-[var(--fg)] transition-colors"
                    >
                      <Phone className="h-3 w-3 text-[var(--mut)]" />
                      {phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. ACTION BAR */}
          <RoutineActionBar
            classes={classes as any}
            batch="Teacher"
            section={initials}
            teacher={initials}
            semester={semester}
            university={config.branding.university}
            department={teacherDept ? `Department of ${teacherDept}` : "Faculty Member"}
            motto={config.branding.motto}
            notice={config.routine.notice}
            effectiveFrom={meta?.effectiveFrom}
            matcherUrl={matcherUrl}
            isSaved={Boolean(isSaved)}
            onToggleSave={toggleSave}
          />

          {/* 4. MAIN TIMETABLE DISPLAY */}
          {notFound ? (
            <div className="emp mt-8">
              <b>No classes found for {initials}{deptParam ? ` in ${deptParam}` : ""}</b>
              <span>No classes or routine schedules were found for this faculty member.</span>
              <p className="mt-3 text-xs text-[var(--mut)]">Available teachers:</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {teachers.map((item) => (
                  <Link
                    key={item.key}
                    href={`/teacher/${item.key}`}
                    className="btn"
                  >
                    {item.initials}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <RoutineListTabs
              classes={classes as any}
              section={initials}
              isTeacherView={true}
            />
          )}

          {config.routine.notice ? (
            <p className="mt-8 rounded-[12px] border border-[var(--border)] bg-[var(--sub)] p-4 text-xs sm:text-sm text-[var(--muted)]">
              {config.routine.notice}
            </p>
          ) : null}

          <div style={{ height: "72px" }} />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
