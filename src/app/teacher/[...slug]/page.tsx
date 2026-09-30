"use client";
import { useMemo, use } from "react";
import Link from "next/link";
import { GraduationCap, AlertTriangle } from "lucide-react";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { RoutineView } from "@/components/RoutineView";
import { RoutineGrid } from "@/components/RoutineGrid";
import { ExportBar } from "@/components/ExportBar";
import { Card, CardContent } from "@/components/ui/card";
import { FacultyAvatar } from "@/components/faculty/FacultyAvatar";
import { Mail, Phone, Building, Users } from "lucide-react";
import { AnimatedIcon } from "@/components/AnimatedIcon";
import mailAnim from "react-useanimations/lib/mail";

import {
  useGlobalLiveVersionIds,
  useAllGlobalClasses,
  useDbValue,
  useSiteConfig,
  useTeachers,
} from "@/lib/db";
import { classesForTeacher, collectTeachers, teacherKey } from "@/lib/teachers";
import type { RoutineVersionMeta, Teacher } from "@/lib/types";
import { usePersonalization } from "@/hooks/use-personalization";
import { Bookmark, BookmarkCheck } from "lucide-react";

export default function UnifiedTeacherRoutinePage({ params }: { params: Promise<{ slug: string[] }> }) {
  const unwrappedParams = use(params);
  
  // slug[0] = dept, slug[1] = initials (if length == 2)
  // slug[0] = initials (if length == 1)
  const isGlobal = unwrappedParams.slug.length === 1;
  const deptParam = isGlobal ? null : unwrappedParams.slug[0];
  const initialsParam = isGlobal ? unwrappedParams.slug[0] : unwrappedParams.slug[1];
  
  // Try to extract initial if it was passed as dept-initials
  const actualInitials = initialsParam.includes('-') ? initialsParam.split('-').pop()! : initialsParam;
  
  // We use actualInitials for filtering, not the combined key
  const key = teacherKey(actualInitials, deptParam);

  const { config } = useSiteConfig();
  useTrackVisit();
  
  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes: allClasses, loading } = useAllGlobalClasses(versionIds);
  
  // Just take the first version meta for semester info if needed
  const { data: meta } = useDbValue<RoutineVersionMeta>(
    versionIds.length > 0 ? `routines/versions/${versionIds[0]}/metadata` : null,
  );

  const { teachers: fullTeachers, loading: teachersLoading } = useTeachers();
  const teachers = useMemo(() => collectTeachers(allClasses), [allClasses]);
  const summaryTeacher = teachers.find((item) => item.key === key || teacherKey(item.initials) === teacherKey(actualInitials));
  
  const matchingDbTeachers = fullTeachers.filter((item) => {
    const itemInitialKey = item.initial?.replace(/[^a-z0-9]+/gi, "").toLowerCase();
    const wantedInitialKey = teacherKey(actualInitials);
    return itemInitialKey === wantedInitialKey;
  }) as Teacher[];

  const effectiveDept = deptParam || summaryTeacher?.department;
  
  let dbTeacher = matchingDbTeachers.find(item => {
    if (!effectiveDept) return true; // Fallback if no department context exists
    if (!item.department) return false;
    
    const a = item.department.toLowerCase().replace(/[^a-z0-9]/g, "");
    const b = effectiveDept.toLowerCase().replace(/[^a-z0-9]/g, "");
    
    if (a === b) return true;
    if (a.includes(b) || b.includes(a)) return true;
    
    const getAcronym = (s: string) => s.split(/[\s_-]+/).filter(w=>w).map(w => w[0]).join('').toLowerCase();
    const acA = getAcronym(item.department);
    const acB = getAcronym(effectiveDept);
    
    if (acA && acA === b) return true;
    if (acB && acB === a) return true;
    if (acA && acB && acA === acB) return true;

    // specific common fallbacks
    const isCSE = (s: string) => ["cse", "computerscience", "computerscienceandengineering"].includes(s);
    const isSWE = (s: string) => ["swe", "software", "softwareengineering"].includes(s);
    
    if (isCSE(a) && isCSE(b)) return true;
    if (isSWE(a) && isSWE(b)) return true;

    return false;
  });

  // If strict matching failed but there is only ONE teacher with this initial in the DB, 
  // it is highly likely to be the correct one (database and routine department names just didn't align at all).
  if (!dbTeacher && matchingDbTeachers.length === 1) {
    dbTeacher = matchingDbTeachers[0];
  }
  
  // Filter classes if dept is provided, else get all
  const rawClasses = useMemo(() => classesForTeacher(allClasses, actualInitials, deptParam), [allClasses, actualInitials, deptParam]);
  
  const counselingClasses = useMemo(() => {
    if (!dbTeacher?.counselingEnabled || !dbTeacher.counselingHours) return [];
    
    // Parse hours to array safely whether it's an array or object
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

  const classes = useMemo(() => [...rawClasses, ...counselingClasses], [rawClasses, counselingClasses]);

  const initials = summaryTeacher?.initials ?? dbTeacher?.initial ?? initialsParam.toUpperCase();
  const name = dbTeacher?.name ?? summaryTeacher?.name ?? "";
  const designation = dbTeacher?.designation ?? "";
  const email = dbTeacher?.email ?? "";
  const phone = dbTeacher?.number ?? "";
  const teacherDept = dbTeacher?.department ?? summaryTeacher?.department ?? (deptParam ? deptParam.toUpperCase() : "");
  
  const semester = meta?.semester ?? "";
  const busy = loading || versionLoading || teachersLoading;
  const notFound = !busy && classes.length === 0 && !dbTeacher;

  const { savedTeacher, saveTeacher, isLoaded } = usePersonalization();
  const isSaved = isLoaded && 
    savedTeacher?.initials === initials && 
    savedTeacher?.department === (teacherDept || null);
    
  const toggleSave = () => {
    if (isSaved) {
      saveTeacher(null);
    } else {
      saveTeacher({
        department: teacherDept || null,
        initials,
        name
      });
    }
  };

  return (
    <div className="flex min-h-screen flex-col">


      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-8 sm:px-4 sm:py-10">
        <section className="overflow-hidden rounded-3xl border border-border bg-navy text-navy-foreground shadow-[var(--shadow-lift)]">
          <div className="hero-glow px-4 py-8 text-center sm:px-6 sm:py-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              {config.branding.logoUrl ? (
                <img
                  src={config.branding.logoUrl}
                  alt={`${config.branding.university} logo`}
                  className="h-8 w-8 object-contain"
                />
              ) : (
                <GraduationCap className="h-6 w-6" />
              )}
            </span>
            <h1 className="mt-4 text-xl font-bold sm:text-3xl">
              {config.branding.university}
            </h1>
            <p className="mt-1 text-sm opacity-80">{teacherDept ? `Department of ${teacherDept}` : "Faculty Member"}</p>
            <p className="mt-6 text-2xl font-bold sm:text-4xl">
              Teacher Routine{semester ? `, ${semester}` : ""}
            </p>
            <p className="mt-5 text-[11px] font-semibold tracking-[0.3em] opacity-75 sm:text-xs">
              {config.branding.motto}
            </p>
          </div>
        </section>

        {/* Premium Faculty Profile Card */}
        <div className="mt-8">
          <Card className="group relative overflow-hidden border-border/40 bg-card/40 shadow-xl backdrop-blur-md transition-all hover:border-border/60 hover:shadow-2xl sm:rounded-[2rem]">
            {/* Subtle Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10 opacity-50" />
            
            <CardContent className="relative p-8 sm:p-10">
              <div className="flex flex-col items-center gap-8 md:flex-row md:items-start md:gap-10">
                
                {/* Avatar with Ring */}
                <div className="relative shrink-0">
                  <div className="absolute -inset-0.5 animate-pulse rounded-full bg-gradient-to-tr from-primary to-accent opacity-30 blur" />
                  <FacultyAvatar 
                    teacher={dbTeacher || { initial: initials, name, designation, department: teacherDept }} 
                    className="relative h-28 w-28 border-4 border-background shadow-lg sm:h-36 sm:w-36"
                    fallbackClassName="bg-gradient-to-br from-primary/20 to-accent/20 text-3xl font-extrabold text-primary sm:text-5xl"
                  />
                  <div className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                </div>

                {/* Info Section */}
                <div className="flex flex-1 flex-col items-center text-center md:items-start md:text-left">
                  <h2 className="bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                    {name && name !== initials ? name : `Teacher ${initials}`}
                  </h2>
                  
                  {designation && (
                    <p className="mt-2 text-base font-medium text-primary/80 sm:text-lg">
                      {designation}
                    </p>
                  )}
                  
                  <div className="mt-6 flex w-full flex-wrap justify-center gap-3 md:justify-start">
                    {email && (
                      <div className="group/item flex items-center gap-2.5 rounded-full border border-border/50 bg-background/50 px-4 py-2 text-sm backdrop-blur transition-colors hover:border-primary/30 hover:bg-primary/5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary group-hover/item:scale-110 transition-transform">
                          <AnimatedIcon lottieAnimation={mailAnim} lucideIcon={Mail} size={14} className="text-current" />
                        </span>
                        <a href={`mailto:${email}`} className="truncate font-medium hover:text-primary">
                          {email}
                        </a>
                      </div>
                    )}
                    {phone && (
                      <div className="group/item flex items-center gap-2.5 rounded-full border border-border/50 bg-background/50 px-4 py-2 text-sm backdrop-blur transition-colors hover:border-primary/30 hover:bg-primary/5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary group-hover/item:scale-110 transition-transform">
                          <AnimatedIcon lucideIcon={Phone} size={14} className="text-current" />
                        </span>
                        <a href={`tel:${phone}`} className="font-medium hover:text-primary">
                          {phone}
                        </a>
                      </div>
                    )}
                    {teacherDept && (
                      <div className="flex items-center gap-2.5 rounded-full border border-border/50 bg-background/50 px-4 py-2 text-sm backdrop-blur">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-accent-foreground hover:scale-110 transition-transform cursor-default">
                          <AnimatedIcon lucideIcon={Building} size={14} className="text-current" />
                        </span>
                        <span className="truncate font-medium">{teacherDept}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Metadata Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
          {[
            ["Department", teacherDept || (deptParam ? deptParam.toUpperCase() : "All")],
            ["Teacher", initials],
            ["Classes", String(classes.length)],
            ["Semester", semester || "—"],
          ].map(([label, value]) => (
            <span
              key={label}
              className="rounded-lg border border-border bg-card px-3 py-1.5 shadow-sm"
            >
              <span className="text-muted-foreground">{label}: </span>
              <span className="font-semibold">{value}</span>
            </span>
          ))}
        </div>

        {/* Action Bar (Matches Section Routine) */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex-1 w-full">
            <ExportBar
              classes={classes}
              batch="All"
              section="All"
              semester={semester}
              university={config.branding.university}
              department={teacherDept ? `Department of ${teacherDept}` : "Faculty Member"}
              motto={config.branding.motto}
              notice={config.routine.notice}
              teacher={initials}
              teacherDetails={{ name, designation, email, number: phone, department: teacherDept }}
              creditText={config.branding.creditText}
              logoUrl={config.branding.posterLogoUrl || config.branding.logoUrl}
              {...(meta?.effectiveFrom ? { effectiveFrom: meta.effectiveFrom } : {})}
            />
          </div>
          
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-center gap-3">
            <Link 
              href={`/routine-matcher?p=TEACHER:${initials}-${teacherDept || (deptParam ? deptParam.toUpperCase() : "")}`}
              className="w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:border-primary/50 px-4 py-2.5 text-sm font-semibold transition-all shadow-sm"
            >
              <Users className="h-4 w-4" />
              Routine Matcher
            </Link>
            {isLoaded && (
              <button
                onClick={toggleSave}
                className={`w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  isSaved
                    ? "border-primary bg-primary/10 text-primary hover:bg-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.1)]"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground shadow-sm"
                }`}
              >
                {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                {isSaved ? "Saved as My Profile" : "Save as My Profile"}
              </button>
            )}
          </div>
        </div>

        <div className="mt-8">
          {busy ? (
            <p className="text-sm text-muted-foreground">{config.messages.loading}</p>
          ) : notFound ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <AlertTriangle className="mx-auto h-6 w-6 text-warning" />
              <p className="mt-3 text-sm font-semibold">
                No classes found for {initials}{deptParam ? ` in ${deptParam}` : ""}.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Available teachers:</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {teachers.map((item) => (
                  <Link
                    key={item.key}
                    href={`/teacher/${item.key}`}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-primary hover:bg-secondary"
                  >
                    {item.initials}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {classes.length > 0 && <RoutineGrid classes={classes} showSection />}
              {classes.length > 0 ? (
                <RoutineView
                  classes={classes}
                  emptyMessage={config.messages.noRoutine}
                  freeTodayMessage={config.messages.freeToday}
                />
              ) : (
                <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
                  <p>No classes assigned for this semester.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {config.routine.notice ? (
          <p className="mt-8 rounded-xl border border-border bg-secondary/50 p-4 text-sm text-muted-foreground">
            {config.routine.notice}
          </p>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
