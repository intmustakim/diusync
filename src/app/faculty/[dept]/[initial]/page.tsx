"use client";
import { useMemo, use } from "react";
import Link from "next/link";
import { GraduationCap, AlertTriangle, Users, Mail, Phone, Building, ArrowLeft, BookOpen, CalendarDays } from "lucide-react";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { RoutineView } from "@/components/RoutineView";
import { RoutineGrid } from "@/components/RoutineGrid";
import { ExportBar } from "@/components/ExportBar";
import { FacultyAvatar } from "@/components/faculty/FacultyAvatar";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { FacultyProfileSkeleton } from "@/components/skeletons/FacultyProfileSkeleton";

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

export default function FacultyProfilePage({ params }: { params: Promise<{ dept: string, initial: string }> }) {
  const unwrappedParams = use(params);
  
  const deptParam = unwrappedParams.dept;
  const initialsParam = unwrappedParams.initial;
  
  const actualInitials = initialsParam.includes('-') ? initialsParam.split('-').pop()! : initialsParam;
  const key = teacherKey(actualInitials, deptParam);

  const { config } = useSiteConfig();
  useTrackVisit();
  
  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes: allClasses, loading: classesLoading } = useAllGlobalClasses(versionIds);
  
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
    if (!effectiveDept) return true;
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

    const isCSE = (s: string) => ["cse", "computerscience", "computerscienceandengineering"].includes(s);
    const isSWE = (s: string) => ["swe", "software", "softwareengineering"].includes(s);
    
    if (isCSE(a) && isCSE(b)) return true;
    if (isSWE(a) && isSWE(b)) return true;

    return false;
  });

  if (!dbTeacher && matchingDbTeachers.length === 1) {
    dbTeacher = matchingDbTeachers[0];
  }
  
  const rawClasses = useMemo(() => classesForTeacher(allClasses, actualInitials, deptParam), [allClasses, actualInitials, deptParam]);
  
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
        teacherInitials: dbTeacher!.initial,
        room: h.room || dbTeacher!.department || "",
        day: h.day,
        startTime: start,
        endTime: end,
        departmentId: dbTeacher!.department || "",
        isLab: false,
        isCounseling: true,
      };
    });
  }, [dbTeacher]);

  const classes = useMemo(() => [...rawClasses, ...counselingClasses], [rawClasses, counselingClasses]);

  const uniqueBatches = useMemo(() => {
    const batchMap = new Map<string, { batch: string, dept: string }>();
    classes.forEach(c => {
      if (c.isCounseling) return;
      const key = `${c.departmentId}-${c.batch}`;
      if (!batchMap.has(key)) {
        batchMap.set(key, { batch: c.batch, dept: c.departmentId });
      }
    });
    return Array.from(batchMap.values()).sort((a, b) => a.batch.localeCompare(b.batch));
  }, [classes]);

  const uniqueCourses = useMemo(() => {
    const courseMap = new Map<string, { code: string, title: string, isLab: boolean }>();
    classes.forEach(c => {
      if (c.isCounseling) return;
      const key = c.courseCode;
      if (!courseMap.has(key)) {
        courseMap.set(key, { code: c.courseCode, title: c.courseTitle, isLab: !!c.isLab });
      }
    });
    return Array.from(courseMap.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [classes]);


  const initials = summaryTeacher?.initials ?? dbTeacher?.initial ?? initialsParam.toUpperCase();
  const name = dbTeacher?.name ?? summaryTeacher?.name ?? "";
  const designation = dbTeacher?.designation ?? "";
  const email = dbTeacher?.email ?? "";
  const phone = dbTeacher?.number ?? "";
  const teacherDept = dbTeacher?.department ?? summaryTeacher?.department ?? (deptParam ? deptParam.toUpperCase() : "");
  
  const semester = meta?.semester ?? "";
  const busy = classesLoading || versionLoading || teachersLoading;
  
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

  const isLoading = useMinLoadingTime(busy || !isLoaded);

  if (isLoading) {
    return <FacultyProfileSkeleton />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12 flex flex-col gap-8">
        <Link href="/faculty" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="w-4 h-4" /> Back to Faculty
        </Link>
        
        {notFound ? (
          <div className="rounded-3xl border border-border bg-card p-10 text-center shadow-sm">
            <AlertTriangle className="mx-auto h-10 w-10 text-warning" />
            <h2 className="mt-4 text-xl font-bold">Faculty Not Found</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              No classes or profile found for {initials}{deptParam ? ` in ${deptParam}` : ""}.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {teachers.slice(0, 15).map((item) => (
                <Link
                  key={item.key}
                  href={`/faculty/${item.department || deptParam}/${item.initials}`}
                  className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-sm font-semibold hover:border-primary hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  {item.initials}
                </Link>
              ))}
              {teachers.length > 15 && (
                <Link href="/faculty" className="rounded-lg border border-transparent px-3 py-1.5 text-sm font-semibold text-primary hover:underline">
                  View all
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Profile Header */}
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="h-32 bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 sm:h-48" />
              <div className="relative px-6 pb-8 sm:px-10 sm:pb-10">
                <div className="-mt-16 sm:-mt-20 flex flex-col sm:flex-row items-center sm:items-end gap-6">
                  <div className="relative shrink-0">
                    <FacultyAvatar 
                      teacher={dbTeacher || { initial: initials, name, designation, department: teacherDept }} 
                      className="h-32 w-32 rounded-full border-4 border-card bg-card shadow-md sm:h-40 sm:w-40"
                      fallbackClassName="bg-gradient-to-br from-primary/20 to-accent/20 text-4xl font-bold text-primary"
                    />
                    <div className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground shadow-sm">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="flex-1 text-center sm:text-left pt-2 sm:pt-0 pb-2">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                      {name && name !== initials ? name : `Teacher ${initials}`}
                    </h1>
                    {designation && <p className="mt-1.5 text-lg font-medium text-primary/80">{designation}</p>}
                  </div>
                  <div className="flex flex-wrap justify-center sm:justify-end gap-3 w-full sm:w-auto mt-2 sm:mt-0 pb-2">
                    {isLoaded && (
                      <button
                        onClick={toggleSave}
                        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                          isSaved
                            ? "bg-primary/10 text-primary hover:bg-primary/20"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                        {isSaved ? "Saved" : "Save Profile"}
                      </button>
                    )}
                    <a
                      href="#routine"
                      className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                    >
                      <CalendarDays className="h-4 w-4" />
                      View Routine
                    </a>
                  </div>
                </div>
                
                {/* Contact & Meta Info */}
                <div className="mt-8 flex flex-wrap justify-center sm:justify-start gap-4 sm:gap-6 text-sm">
                  {email && (
                    <a href={`mailto:${email}`} className="flex items-center gap-2.5 text-muted-foreground hover:text-foreground transition-colors">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"><Mail className="h-4 w-4" /></span>
                      <span className="font-medium">{email}</span>
                    </a>
                  )}
                  {phone && (
                    <a href={`tel:${phone}`} className="flex items-center gap-2.5 text-muted-foreground hover:text-foreground transition-colors">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"><Phone className="h-4 w-4" /></span>
                      <span className="font-medium">{phone}</span>
                    </a>
                  )}
                  {teacherDept && (
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"><Building className="h-4 w-4" /></span>
                      <span className="font-medium">{teacherDept}</span>
                    </div>
                  )}
                  {semester && (
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"><BookOpen className="h-4 w-4" /></span>
                      <span className="font-medium">{semester}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Assigned Batches */}
            {uniqueBatches.length > 0 && (
              <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" /> Assigned Batches
                  </h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  {uniqueBatches.map(b => (
                    <Link 
                      key={`${b.dept}-${b.batch}`}
                      href={`/routine/${(b.dept || deptParam || "all").toLowerCase()}/${b.batch}`}
                      className="group flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/30 px-4 py-2.5 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"
                    >
                      <span className="font-bold text-foreground group-hover:text-primary transition-colors">{b.batch}</span>
                      <span className="text-xs font-bold uppercase text-muted-foreground bg-background px-2 py-0.5 rounded-md border border-border/50">{b.dept || deptParam}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Routine Section */}
            <section id="routine" className="scroll-mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-primary" /> Weekly Routine
                </h2>
                <div className="flex flex-wrap items-center gap-3">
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
                  <Link 
                    href={`/routine-matcher?p=TEACHER:${initials}-${teacherDept || (deptParam ? deptParam.toUpperCase() : "")}`}
                    className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 sm:py-2 text-sm font-semibold hover:bg-secondary hover:text-foreground transition-colors shadow-sm"
                  >
                    <Users className="h-4 w-4" /> Match
                  </Link>
                </div>
              </div>

              {classes.length > 0 ? (
                <div className="space-y-8">
                  <RoutineGrid classes={classes} showSection />
                  <RoutineView
                    classes={classes}
                    emptyMessage={config.messages.noRoutine}
                    freeTodayMessage={config.messages.freeToday}
                  />
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
                  <CalendarDays className="mx-auto h-12 w-12 opacity-20 mb-4" />
                  <p className="text-lg font-medium">No classes assigned for this semester.</p>
                </div>
              )}
            </section>
          </>
        )}

        {config.routine.notice ? (
          <p className="mx-auto max-w-2xl text-center text-sm text-muted-foreground opacity-80 mt-4">
            {config.routine.notice}
          </p>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
