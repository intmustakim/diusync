import { useEffect, useMemo, useState, useRef } from "react";
import { useLanguage } from "./i18n/context";
import {
  ref,
  onValue,
  set,
  update,
  remove,
  push,
  get,
  serverTimestamp,
} from "firebase/database";
import { db } from "./firebase";
import { getFriendlyErrorMessage } from "./friendly-errors";
import { DEFAULT_SITE_CONFIG } from "./defaults";
import type {
  ClassEntry,
  RoutineVersion,
  RoutineVersionMeta,
  SiteConfig,
  UploadedDocument,
  Contributor,
  MenuSection,
  MenuLink,
  Note,
  ContactMessage,
  PromotionRequest,
  FeedbackItem,
  FeedbackStatus,
  FeedbackCategory,
} from "./types";
import { dayIndex, sortBatches, sortSections, timeToMinutes } from "./normalize";
import { DEFAULT_DEPARTMENT, DEFAULT_DEPARTMENTS, type Department } from "./departments";

function deepMerge<T>(base: T, override: unknown): T {
  if (override === null || override === undefined) return base;
  if (Array.isArray(base) || typeof base !== "object") return override as T;
  if (typeof override !== "object") return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
    const baseValue = (base as Record<string, unknown>)[key];
    out[key] =
      baseValue && typeof baseValue === "object" && !Array.isArray(baseValue)
        ? deepMerge(baseValue, value)
        : value;
  }
  return out as T;
}

/** Generic realtime subscription to a database path. */
export function useDbValue<T>(path: string | null): {
  data: T | null;
  loading: boolean;
  error: string | null;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const prevPathRef = useRef<string | null>(path);

  // Synchronously compute loading state if path changes to avoid 1-frame skeleton disappearance
  const isPathChanged = prevPathRef.current !== path;
  if (isPathChanged) {
    prevPathRef.current = path;
  }

  const actualLoading = isPathChanged ? !!path : loading;
  const actualData = isPathChanged ? null : data;
  const actualError = isPathChanged ? null : error;

  useEffect(() => {
    if (!path) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = onValue(
      ref(db, path),
      (snapshot) => {
        setData((snapshot.val() as T) ?? null);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(getFriendlyErrorMessage(err, "Unable to load data at this time."));
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [path]);

  return { data: actualData, loading: actualLoading, error: actualError };
}

export function useSiteConfig(): { config: SiteConfig; loading: boolean; error: string | null } {
  const { data, loading, error } = useDbValue<Partial<SiteConfig>>("siteConfig");
  const { t } = useLanguage();
  
  const config = useMemo(() => {
    const merged = deepMerge(DEFAULT_SITE_CONFIG, data);
    
    // Auto-migrate legacy AI wording
    if (merged.features) {
      merged.features = merged.features.map(f => {
        if (f.title === "AI-Powered" || f.title.includes("AI")) {
          return {
            title: "Algorithm-Powered Parsing",
            description: "Routine documents are read, structured, and verified automatically by our advanced parsing algorithms."
          };
        }
        return f;
      });
    }

    // Enforce official PWA app logo across all pages, routines, and branding
    merged.branding.logoUrl = "/icon-512x512.png";
    merged.branding.posterLogoUrl = "/icon-512x512.png";
    merged.branding.faviconUrl = "/icon-512x512.png";

    // Translate texts if available in translations
    merged.branding.university = t(merged.branding.university);
    merged.branding.motto = t(merged.branding.motto);
    merged.homepage.heading = t(merged.homepage.heading);
    merged.homepage.subtitle = t(merged.homepage.subtitle);
    merged.homepage.ctaText = t(merged.homepage.ctaText);
    merged.homepage.highlight = t(merged.homepage.highlight);
    merged.search.placeholder = t(merged.search.placeholder);
    merged.about.description = t(merged.about.description);
    
    // Auto-migrate legacy theme
    if (merged.theme && typeof (merged.theme as any).primary === "string") {
      const legacyTheme = merged.theme as any;
      merged.theme = {
        light: {
          primary: legacyTheme.primary || "",
          secondary: legacyTheme.secondary || "",
          accent: legacyTheme.accent || "",
          background: legacyTheme.background || "",
          foreground: legacyTheme.foreground || "",
        },
        dark: {
          primary: legacyTheme.primary || "",
          secondary: legacyTheme.secondary || "",
          accent: legacyTheme.accent || "",
          background: legacyTheme.background || "",
          foreground: legacyTheme.foreground || "",
        },
        radius: legacyTheme.radius || "",
      };
    }

    // Fallback any empty strings to DEFAULT_SITE_CONFIG
    if (merged.theme) {
      if (merged.theme.light) {
        for (const key of Object.keys(merged.theme.light) as (keyof typeof merged.theme.light)[]) {
          if (!merged.theme.light[key]) {
            merged.theme.light[key] = DEFAULT_SITE_CONFIG.theme.light[key];
          }
        }
      }
      if (merged.theme.dark) {
        for (const key of Object.keys(merged.theme.dark) as (keyof typeof merged.theme.dark)[]) {
          if (!merged.theme.dark[key]) {
            merged.theme.dark[key] = DEFAULT_SITE_CONFIG.theme.dark[key];
          }
        }
      }
      if (!merged.theme.radius) {
        merged.theme.radius = DEFAULT_SITE_CONFIG.theme.radius;
      }
    }

    return merged as SiteConfig;
  }, [data, t]);

  return { config, loading, error };
}

const KNOWN_DEPARTMENTS: Record<string, string> = {
  swe: "Software Engineering",
  cse: "Computer Science and Engineering",
  eee: "Electrical and Electronic Engineering",
  ce: "Civil Engineering",
  te: "Textile Engineering",
  thm: "Tourism and Hospitality Management",
  "f-b": "Food & Beverage",
  fnb: "Food & Beverage",
  english: "English",
  law: "Law",
  bba: "Business Administration",
  pharmacy: "Pharmacy",
  jmc: "Journalism and Mass Communication",
  nfe: "Nutrition and Food Engineering",
  architecture: "Architecture",
};

/** Every department that has been added in the control room. */
export function useDepartments(): { departments: Department[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Omit<Department, "id">>>(
    "departments",
  );
  const departments = useMemo(() => {
    const list = Object.entries(data ?? {}).map(([id, value]) => {
      const short = (value?.shortName || id).toUpperCase();
      let name = value?.name ?? id;
      
      const known = KNOWN_DEPARTMENTS[id.toLowerCase()];
      if (name.toLowerCase() === id.toLowerCase() && known) {
        name = known;
      }
      
      return {
        id,
        name: name,
        shortName: short,
        order: value?.order ?? 0,
      };
    });
    if (list.length === 0) return DEFAULT_DEPARTMENTS;
    return list.sort((a, b) => {
      if (a.id.toLowerCase() === "swe" && b.id.toLowerCase() !== "swe") return -1;
      if (b.id.toLowerCase() === "swe" && a.id.toLowerCase() !== "swe") return 1;
      return (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);
    });
  }, [data]);
  return { departments, loading };
}

export function useActiveVersionId(
  department: string = DEFAULT_DEPARTMENT.id,
): { versionId: string | null; loading: boolean } {
  const { data, loading } = useDbValue<string>(department ? `routines/active/${department}` : null);
  const { data: legacy, loading: legacyLoading } = useDbValue<string>(
    "routines/activeVersion",
  );
  const isDefault = department === DEFAULT_DEPARTMENT.id;
  
  if (!department) {
    return { versionId: null, loading: false };
  }

  return {
    versionId: data ?? (isDefault ? legacy : null),
    loading: loading || (isDefault && legacyLoading),
  };
}

/** The exam routine currently pinned for a department (if any). */
export function useActiveExamVersionId(
  department: string = DEFAULT_DEPARTMENT.id,
): { versionId: string | null; loading: boolean } {
  const { data, loading } = useDbValue<string>(department ? `routines/activeExam/${department}` : null);
  if (!department) return { versionId: null, loading: false };
  return { versionId: data ?? null, loading };
}

/** A clock that ticks every minute, so the exam window can expire on its own. */
function useNow(intervalMs = 30000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/**
 * What the public site should show for a department.
 *
 * While an exam routine is pinned and its last exam has not finished yet, the
 * exam routine wins. The moment the last exam ends, the class routine comes
 * back automatically.
 */
export function useLiveRoutine(department: string = DEFAULT_DEPARTMENT.id): {
  versionId: string | null;
  kind: "class" | "exam";
  examEndsAt: number | null;
  examLabel: string | null;
  loading: boolean;
} {
  const { versionId: classId, loading } = useActiveVersionId(department);
  const { versionId: examId, loading: examLoading } = useActiveExamVersionId(department);
  const { data: examMeta } = useDbValue<RoutineVersionMeta>(
    examId ? `routines/versions/${examId}/metadata` : null,
  );
  const { data: classMeta } = useDbValue<RoutineVersionMeta>(
    classId ? `routines/versions/${classId}/metadata` : null,
  );
  const { data: examModeConfig } = useDbValue<{ enabled: boolean; term?: string; notice?: string }>("siteConfig/examMode");
  const now = useNow();

  const isExamMode = examModeConfig?.enabled === true;

  if (isExamMode && examId && examMeta?.hidden !== true) {
    return {
      versionId: examId,
      kind: "exam",
      examEndsAt: examMeta?.examEndsAt ?? null,
      examLabel: examMeta?.examTerm === "final" ? "Final exam" : "Mid exam",
      loading: examLoading,
    };
  }

  // When Exam Mode is OFF, or if no exam routine is found for this department, show normal class routine
  return {
    versionId: classMeta?.hidden === true ? null : classId,
    kind: "class",
    examEndsAt: null,
    examLabel: null,
    loading: loading || examLoading,
  };
}

/**
 * The version the public site should show: the active one, unless an admin
 * has hidden it. Exam routines take over automatically while they are running.
 */
export function useLiveVersionId(
  department: string = DEFAULT_DEPARTMENT.id,
): { versionId: string | null; loading: boolean } {
  const { versionId, loading } = useLiveRoutine(department);
  return { versionId, loading };
}

export function useVersionsMeta(department?: string): {
  versions: RoutineVersionMeta[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, RoutineVersion>>(
    "routines/versions",
  );
  const versions = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, version]) => ({ ...(version.metadata ?? {}), id }) as RoutineVersionMeta)
      .filter((version) =>
        department
          ? (version.department ?? DEFAULT_DEPARTMENT.id) === department
          : true,
      )
      .sort((a, b) => (b.uploadedAt ?? 0) - (a.uploadedAt ?? 0));
  }, [data, department]);
  return { versions, loading };
}

export function useBroadcasts(): {
  broadcasts: any[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, any>>("broadcasts");
  const broadcasts = useMemo(() => {
    if (!data) return [];
    return Object.values(data).sort((a, b) => b.createdAt - a.createdAt);
  }, [data]);
  return { broadcasts, loading };
}

/** Global statistics calculated from all active routines across all departments. */
export function useGlobalStats(): {
  totalBatches: number;
  totalSections: number;
  loading: boolean;
} {
  const { data: activeData, loading: activeLoading } = useDbValue<Record<string, string>>("routines/active");
  const { data: activeExamData, loading: examLoading } = useDbValue<Record<string, string>>("routines/activeExam");
  const { data: versionsData, loading: versionsLoading } = useDbValue<Record<string, RoutineVersion>>("routines/versions");
  
  const stats = useMemo(() => {
    let totalBatches = 0;
    let totalSections = 0;
    
    if (versionsData) {
      // Find all live version IDs (combining active and activeExam, similar to useLiveRoutine logic)
      const liveVersionIds = new Set<string>();
      
      // Default department legacy support
      const legacyActive = (activeData as any)?.activeVersion as string | undefined;
      if (legacyActive && !activeData?.[DEFAULT_DEPARTMENT.id]) {
        liveVersionIds.add(legacyActive);
      }
      
      if (activeData) {
        Object.values(activeData).forEach(id => {
          if (typeof id === 'string') liveVersionIds.add(id);
        });
      }
      
      if (activeExamData) {
        Object.values(activeExamData).forEach(id => {
          if (typeof id === 'string') {
             const meta = versionsData[id]?.metadata;
             // If exam is live and not expired
             if (meta && !meta.hidden && (!meta.examEndsAt || Date.now() < meta.examEndsAt)) {
                 liveVersionIds.add(id);
             }
          }
        });
      }
      
      for (const id of liveVersionIds) {
        const meta = versionsData[id]?.metadata;
        if (meta && !meta.hidden) {
           totalBatches += (meta.batchCount || 0);
           totalSections += (meta.sectionCount || 0);
        }
      }
    }
    
    return { totalBatches, totalSections };
  }, [activeData, activeExamData, versionsData]);

  const isLoading = activeLoading || examLoading || versionsLoading;
  return { 
    totalBatches: isLoading && stats.totalBatches === 0 ? 50 : stats.totalBatches, 
    totalSections: isLoading && stats.totalSections === 0 ? 355 : stats.totalSections, 
    loading: isLoading 
  };
}

export function useGlobalLiveVersionIds(): {
  versionIds: string[];
  loading: boolean;
} {
  const { data: activeData, loading: activeLoading } = useDbValue<Record<string, string>>("routines/active");
  const { data: activeExamData, loading: examLoading } = useDbValue<Record<string, string>>("routines/activeExam");
  const { data: versionsData, loading: versionsLoading } = useDbValue<Record<string, RoutineVersion>>("routines/versions");
  const { data: examModeConfig } = useDbValue<{ enabled: boolean }>("siteConfig/examMode");

  const isExamMode = examModeConfig?.enabled === true;

  const versionIds = useMemo(() => {
    const liveVersionIds = new Set<string>();

    if (isExamMode && activeExamData) {
      Object.values(activeExamData).forEach(id => {
        if (typeof id === 'string') {
          const meta = versionsData?.[id]?.metadata;
          if (meta && !meta.hidden) {
            liveVersionIds.add(id);
          }
        }
      });
    }

    // If not in exam mode or no exam versions found, use class routines
    if (!isExamMode || liveVersionIds.size === 0) {
      // Default department legacy support
      const legacyActive = (activeData as any)?.activeVersion as string | undefined;
      if (legacyActive && !activeData?.[DEFAULT_DEPARTMENT.id]) {
        liveVersionIds.add(legacyActive);
      }
      
      if (activeData) {
        Object.values(activeData).forEach(id => {
          if (typeof id === 'string') liveVersionIds.add(id);
        });
      }
    }

    const finalIds = [];
    for (const id of liveVersionIds) {
      const meta = versionsData?.[id]?.metadata;
      if (meta && !meta.hidden) {
        finalIds.push(id);
      }
    }
    return finalIds;
  }, [activeData, activeExamData, versionsData, isExamMode]);

  return {
    versionIds,
    loading: activeLoading || examLoading || versionsLoading,
  };
}

/** Directory of batches -> sections for a version. */
export function useDirectory(versionId: string | null): {
  directory: Record<string, string[]>;
  loading: boolean;
} {
  const { data, loading } = useDbValue<
    Record<string, { sections: Record<string, unknown> }>
  >(versionId ? `routines/versions/${versionId}/batches` : null);

  const directory = useMemo(() => {
    const out: Record<string, string[]> = {};
    if (!data) return out;
    for (const batch of sortBatches(Object.keys(data))) {
      out[batch] = sortSections(Object.keys(data[batch]?.sections ?? {}));
    }
    return out;
  }, [data]);

  return { directory, loading };
}

export function useTeachers(): { teachers: any[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, any>>("teachers");
  const teachers = useMemo(() => {
    if (!data) return [];
    return Object.entries(data).map(([id, value]) => ({ ...value, id }));
  }, [data]);
  return { teachers, loading };
}

export function useCourseMappings(departmentId?: string): { mappings: Record<string, string>; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, string>>(departmentId ? `courses/${departmentId}` : null);
  const mappings = useMemo(() => data ?? {}, [data]);
  return { mappings, loading };
}

export function useAllCourseMappings(): { mappings: Record<string, string>; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Record<string, string>>>("courses");
  const mappings = useMemo(() => {
    if (!data) return {};
    const flat: Record<string, string> = {};
    for (const deptMappings of Object.values(data)) {
      if (typeof deptMappings === 'object' && deptMappings !== null) {
        for (const [code, name] of Object.entries(deptMappings)) {
          flat[code] = name as string;
        }
      }
    }
    return flat;
  }, [data]);
  return { mappings, loading };
}

export function useContributors(): { contributors: Contributor[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Omit<Contributor, "id">>>("contributors");
  const contributors = useMemo(() => {
    if (!data) return [];
    return Object.entries(data).map(([id, value]) => ({ ...value, id }) as Contributor);
  }, [data]);
  return { contributors, loading };
}

export function useContactMessages(): { messages: ContactMessage[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Omit<ContactMessage, "id">>>("contactMessages");
  const messages = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, value]) => ({ ...value, id }) as ContactMessage)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [data]);
  return { messages, loading };
}

export function useFeedbacks(onlyApproved: boolean = false): { feedbacks: FeedbackItem[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Omit<FeedbackItem, "id">>>("feedbacks");
  const feedbacks = useMemo(() => {
    if (!data) return [];
    const list = Object.entries(data)
      .map(([id, value]) => ({ ...value, id }) as FeedbackItem);
    
    const filtered = onlyApproved ? list.filter((f) => f.status === "approved") : list;
    
    return filtered.sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [data, onlyApproved]);
  return { feedbacks, loading };
}

export function useClasses(
  versionId: string | null,
  batch: string | null,
  section: string | null,
): { classes: ClassEntry[]; loading: boolean; exists: boolean } {
  const path =
    versionId && batch && section
      ? `routines/versions/${versionId}/batches/${batch}/sections/${section}/classes`
      : null;
  const allPath =
    versionId && batch && section && section !== "ALL"
      ? `routines/versions/${versionId}/batches/${batch}/sections/ALL/classes`
      : null;
  const { data, loading: loadingSpecific } = useDbValue<Record<string, ClassEntry>>(path);
  const { data: allData, loading: loadingAll } = useDbValue<Record<string, ClassEntry>>(allPath);

  const classes = useMemo(() => {
    if (!data && !allData) return [];
    const merged: Record<string, ClassEntry> = { ...(allData ?? {}), ...(data ?? {}) };
    const rawList = Object.entries(merged).map(([id, value]) => ({ ...value, id }));

    // Deduplicate identical classes (e.g. if an exam exists in both ALL and specific section)
    const seen = new Set<string>();
    const deduped: ClassEntry[] = [];
    for (const item of rawList) {
      const code = (item.courseCode || "").replace(/\s+/g, "").toUpperCase();
      const day = (item.day || "").trim().toLowerCase();
      const date = (item.date || (item as any).raw?.date || "").trim();
      const sStart = (item.startTime || "").trim();
      const sEnd = (item.endTime || "").trim();
      const b = (item.batch || "").trim();
      const maj = ((item as any).major || "").trim();
      const key = `${code}_${date || day}_${sStart}_${sEnd}_${b}_${maj}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(item);
      }
    }

    return deduped.sort(
      (a, b) =>
        dayIndex(a.day) - dayIndex(b.day) ||
        timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
    );
  }, [data, allData]);

  return { classes, loading: loadingSpecific || (allPath ? loadingAll : false), exists: !!data || !!allData };
}

/** Every class in a version, across all batches and sections. */
export function useAllClasses(versionId: string | null): {
  classes: ClassEntry[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<
    Record<string, { sections?: Record<string, { classes?: Record<string, ClassEntry> }> }>
  >(versionId ? `routines/versions/${versionId}/batches` : null);

  const classes = useMemo(() => {
    if (!data) return [];
    const out: ClassEntry[] = [];
    for (const [batch, batchNode] of Object.entries(data)) {
      for (const [section, sectionNode] of Object.entries(batchNode?.sections ?? {})) {
        for (const [id, entry] of Object.entries(sectionNode?.classes ?? {})) {
          out.push({ ...entry, id, batch: entry.batch ?? batch, section: entry.section ?? section });
        }
      }
    }
    return out.sort(
      (a, b) =>
        dayIndex(a.day) - dayIndex(b.day) ||
        timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
    );
  }, [data]);

  return { classes, loading };
}

/** Every class across multiple versions. */
export function useAllGlobalClasses(versionIds: string[]): {
  classes: ClassEntry[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, RoutineVersion>>("routines/versions");

  const classes = useMemo(() => {
    if (!data) return [];
    const out: ClassEntry[] = [];
    for (const vid of versionIds) {
      const version = data[vid];
      if (!version) continue;
      const batches = version.batches ?? {};
      for (const [batch, batchNode] of Object.entries(batches)) {
        for (const [section, sectionNode] of Object.entries((batchNode as any)?.sections ?? {})) {
          for (const [id, entry] of Object.entries((sectionNode as any)?.classes ?? {})) {
            out.push({ 
              ...(entry as any), 
              id, 
              batch: (entry as any).batch ?? batch, 
              section: (entry as any).section ?? section,
              department: version.metadata?.department || undefined
            });
          }
        }
      }
    }
    return out.sort(
      (a, b) =>
        dayIndex(a.day) - dayIndex(b.day) ||
        timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
    );
  }, [data, versionIds]);

  return { classes, loading };
}

export function useDocuments(): { documents: UploadedDocument[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, UploadedDocument>>("documents");
  const documents = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, value]) => ({ ...value, id }))
      .sort((a, b) => (b.uploadedAt ?? 0) - (a.uploadedAt ?? 0));
  }, [data]);
  return { documents, loading };
}

export function useCollection<T extends { id: string }>(path: string): {
  items: T[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, Omit<T, "id">>>(path);
  const items = useMemo(() => {
    if (!data) return [];
    return Object.entries(data).map(([id, value]) => ({ ...(value as object), id }) as T);
  }, [data]);
  return { items, loading };
}

export function useMenuSections(): { menuSections: MenuSection[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, Omit<MenuSection, "id">>>("menuSections");
  const menuSections = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, value]) => ({ ...(value as object), id }) as MenuSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [data]);
  return { menuSections, loading };
}

export interface AdminUserRecord {
  id: string;
  email?: string;
  canManageAdmins?: boolean;
  fullControl?: boolean;
  departments?: string[];
  permissions?: string[];
  createdAt?: number;
  updatedAt?: number;
}

export function useAdminUsers(): { admins: AdminUserRecord[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, any>>("admins");
  const admins = useMemo(() => {
    if (!data) return [];
    return Object.entries(data).map(([id, value]) => {
      if (typeof value === "object" && value !== null) {
        return {
          ...value,
          id,
          departments: Array.isArray(value.departments) ? value.departments : [],
          permissions: Array.isArray(value.permissions) ? value.permissions : [],
        } as AdminUserRecord;
      }
      // Legacy true value
      return {
        id,
        canManageAdmins: true,
        fullControl: true,
        departments: [],
        permissions: [],
      } as AdminUserRecord;
    });
  }, [data]);
  return { admins, loading };
}

export interface AppUserRecord {
  uid: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  role: "Admin" | "Faculty" | "CR" | "Other";
  department?: string;
  designation?: string;
  initial?: string;
  batch?: string;
  section?: string;
  phone?: string;
  creationTime?: string | number;
  lastSignInTime?: string | number;
  status?: string;
  source?: string;
}

export function useAppUsers(): { users: AppUserRecord[]; loading: boolean } {
  const { data, loading } = useDbValue<Record<string, AppUserRecord>>("app_users");
  const users = useMemo(() => {
    if (!data) return [];
    return Object.values(data);
  }, [data]);
  return { users, loading };
}

/* ------------------------------ writers ------------------------------ */

export function useNotes(deviceId: string | null): {
  notes: Note[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, Note>>(deviceId ? `notes/${deviceId}` : null);
  const notes = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, value]) => ({ ...(value as object), id }) as Note)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [data]);
  return { notes, loading };
}

export function usePromotionRequests(): {
  requests: PromotionRequest[];
  loading: boolean;
} {
  const { data, loading } = useDbValue<Record<string, PromotionRequest>>("promotionRequests");
  const requests = useMemo(() => {
    if (!data) return [];
    return Object.entries(data)
      .map(([id, value]) => ({ ...(value as object), id }) as PromotionRequest)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [data]);
  return { requests, loading };
}

export const dbWrite = {
  setSiteConfig: (partial: Record<string, unknown>) =>
    update(ref(db, "siteConfig"), partial),
  setSiteSection: (section: string, value: unknown) =>
    set(ref(db, `siteConfig/${section}`), value),
  setActiveVersion: async (
    versionId: string,
    department: string = DEFAULT_DEPARTMENT.id,
  ) => {
    await set(ref(db, `routines/active/${department}`), versionId);
    if (department === DEFAULT_DEPARTMENT.id) {
      await set(ref(db, "routines/activeVersion"), versionId);
    }
  },
  clearActiveVersion: async (department: string = DEFAULT_DEPARTMENT.id) => {
    await remove(ref(db, `routines/active/${department}`));
    if (department === DEFAULT_DEPARTMENT.id) {
      await remove(ref(db, "routines/activeVersion"));
    }
  },
  setActiveExamVersion: (
    versionId: string,
    department: string = DEFAULT_DEPARTMENT.id,
  ) => set(ref(db, `routines/activeExam/${department}`), versionId),
  clearActiveExamVersion: (department: string = DEFAULT_DEPARTMENT.id) =>
    remove(ref(db, `routines/activeExam/${department}`)),
  saveDepartment: (id: string, value: Omit<Department, "id">) =>
    set(ref(db, `departments/${id}`), value),
  deleteDepartment: (id: string) => remove(ref(db, `departments/${id}`)),
  setVersionHidden: (versionId: string, hidden: boolean) =>
    update(ref(db, `routines/versions/${versionId}/metadata`), { hidden }),
  updateVersionMeta: (versionId: string, partial: Partial<RoutineVersionMeta>) =>
    update(ref(db, `routines/versions/${versionId}/metadata`), partial),
  deleteVersion: (versionId: string) => remove(ref(db, `routines/versions/${versionId}`)),
  saveClass: (
    versionId: string,
    batch: string,
    section: string,
    entry: Omit<ClassEntry, "id"> & { id?: string },
  ) => {
    const base = `routines/versions/${versionId}/batches/${batch}/sections/${section}/classes`;
    const id = entry.id ?? (push(ref(db, base)).key as string);
    const { id: _ignored, ...rest } = entry;
    void _ignored;
    // Missing values must be stored as null — the database rejects undefined.
    const clean = Object.fromEntries(
      Object.entries({ ...rest, batch, section }).map(([key, value]) => [
        key,
        value === undefined ? null : value,
      ]),
    );
    return set(ref(db, `${base}/${id}`), clean);
  },
  deleteClass: (versionId: string, batch: string, section: string, id: string) =>
    remove(
      ref(
        db,
        `routines/versions/${versionId}/batches/${batch}/sections/${section}/classes/${id}`,
      ),
    ),
  addSection: (versionId: string, batch: string, section: string) =>
    update(
      ref(db, `routines/versions/${versionId}/batches/${batch}/sections/${section}`),
      { createdAt: serverTimestamp() },
    ),
  deleteSection: (versionId: string, batch: string, section: string) =>
    remove(ref(db, `routines/versions/${versionId}/batches/${batch}/sections/${section}`)),
  deleteBatch: (versionId: string, batch: string) =>
    remove(ref(db, `routines/versions/${versionId}/batches/${batch}`)),
  upsertItem: (path: string, id: string | null, value: Record<string, unknown>) => {
    const key = id ?? (push(ref(db, path)).key as string);
    return set(ref(db, `${path}/${key}`), value);
  },
  deleteItem: (path: string, id: string) => remove(ref(db, `${path}/${id}`)),
  saveDocument: (id: string, value: Partial<UploadedDocument>) =>
    update(ref(db, `documents/${id}`), value),
  /** Stores an extracted (not yet published) routine so nothing is re-read by AI. */
  saveDraft: (documentId: string, draft: unknown) =>
    set(ref(db, `drafts/${documentId}`), { savedAt: Date.now(), draft }),
  deleteDraft: (documentId: string) => remove(ref(db, `drafts/${documentId}`)),
  /** Reading jobs survive a page close: progress is stored and picked up again. */
  saveJob: (documentId: string, value: unknown) =>
    set(ref(db, `jobs/${documentId}`), value),
  updateJob: (documentId: string, partial: Record<string, unknown>) =>
    update(ref(db, `jobs/${documentId}`), partial),
  deleteJob: (documentId: string) => remove(ref(db, `jobs/${documentId}`)),
  newKey: (path: string) => push(ref(db, path)).key as string,
  saveTeachers: (teachers: { initial: string; name: string; email?: string; department?: string; number?: string; designation?: string }[]) => {
    const updates: Record<string, unknown> = {};
    teachers.forEach((t) => {
        if (!t.initial) return;
        const initial = t.initial.replace(/\./g, "").toUpperCase();
        const deptStr = (t.department || "unknown").toLowerCase().replace(/[^a-z0-9]/g, "");
        const id = `${deptStr}_${initial}`;
        updates[`teachers/${id}`] = t;
    });
    return update(ref(db), updates);
  },
  deleteTeachers: (ids: string[]) => {
    const updates: Record<string, unknown> = {};
    ids.forEach((id) => {
      updates[`teachers/${id}`] = null;
    });
    return update(ref(db), updates);
  },
  readOnce: async <T>(path: string): Promise<T | null> => {
    const snapshot = await get(ref(db, path));
    return (snapshot.val() as T) ?? null;
  },
  saveContributor: (contributor: Omit<Contributor, "id"> & { id?: string }) => {
    const id = contributor.id || (push(ref(db, "contributors")).key as string);
    const { id: _, ...rest } = contributor;
    void _;
    
    // Missing values must be stored as null — the database rejects undefined.
    const clean = Object.fromEntries(
      Object.entries({ ...rest, id }).map(([key, value]) => [
        key,
        value === undefined ? null : value,
      ]),
    );
    
    return set(ref(db, `contributors/${id}`), clean);
  },
  deleteContributor: (id: string) => remove(ref(db, `contributors/${id}`)),

  saveMenuSection: (section: Omit<MenuSection, "id"> & { id?: string }) => {
    const id = section.id || (push(ref(db, "menuSections")).key as string);
    const { id: _, ...rest } = section;
    void _;
    
    const clean = Object.fromEntries(
      Object.entries({ ...rest, id }).map(([key, value]) => [
        key,
        value === undefined ? null : value,
      ]),
    );
    
    return set(ref(db, `menuSections/${id}`), clean);
  },
  deleteMenuSection: (id: string) => remove(ref(db, `menuSections/${id}`)),

  saveNote: (deviceId: string, note: Omit<Note, "id"> & { id?: string }) => {
    const id = note.id || (push(ref(db, `notes/${deviceId}`)).key as string);
    const { id: _, ...rest } = note;
    void _;

    const clean = Object.fromEntries(
      Object.entries({ ...rest, id }).map(([key, value]) => [
        key,
        value === undefined ? null : value,
      ]),
    );

    return set(ref(db, `notes/${deviceId}/${id}`), clean);
  },
  deleteNote: (deviceId: string, id: string) => remove(ref(db, `notes/${deviceId}/${id}`)),
  saveAdmin: (uid: string, data: Record<string, unknown>) => {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        clean[key] = value;
      }
    }
    return update(ref(db, `admins/${uid}`), clean);
  },
  saveAppUser: (uid: string, data: Record<string, unknown>) => {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        clean[key] = value;
      }
    }
    return update(ref(db, `app_users/${uid}`), clean);
  },
  deleteAppUser: (uid: string) => {
    return remove(ref(db, `app_users/${uid}`));
  },
  saveBroadcast: (broadcast: Omit<any, "id"> & { id?: string }) => {
    const id = broadcast.id || (push(ref(db, "broadcasts")).key as string);
    const { id: _, ...rest } = broadcast;
    void _;

    const clean = Object.fromEntries(
      Object.entries({ ...rest, id }).map(([key, value]) => [
        key,
        value === undefined ? null : value,
      ]),
    );

    return set(ref(db, `broadcasts/${id}`), clean);
  },
  deleteBroadcast: (id: string) => remove(ref(db, `broadcasts/${id}`)),
  deleteAdmin: (uid: string) => {
    return remove(ref(db, `admins/${uid}`));
  },
  saveCourseMappings: (departmentId: string, mappings: Record<string, string>) => {
    return set(ref(db, `courses/${departmentId}`), mappings);
  },
  deleteCourseMappings: (departmentId: string) => {
    return remove(ref(db, `courses/${departmentId}`));
  },

  saveContactMessage: (
    msg: Omit<ContactMessage, "id" | "createdAt"> & { id?: string; createdAt?: number }
  ) => {
    const id = msg.id || (push(ref(db, "contactMessages")).key as string);
    const { id: _, ...rest } = msg;
    void _;

    const clean = Object.fromEntries(
      Object.entries({
        ...rest,
        id,
        createdAt: rest.createdAt || Date.now(),
        read: rest.read ?? false,
      }).map(([key, value]) => [key, value === undefined ? null : value])
    );

    return set(ref(db, `contactMessages/${id}`), clean);
  },
  deleteContactMessage: (id: string) => remove(ref(db, `contactMessages/${id}`)),
  markContactMessageRead: (id: string, read: boolean = true) =>
    update(ref(db, `contactMessages/${id}`), { read }),

  savePromotionRequest: (
    req: Omit<PromotionRequest, "id" | "status" | "createdAt"> & {
      id?: string;
      status?: PromotionRequest["status"];
      createdAt?: number;
    }
  ) => {
    const id = req.id || (push(ref(db, "promotionRequests")).key as string);
    const { id: _, ...rest } = req;
    void _;

    const clean = Object.fromEntries(
      Object.entries({
        ...rest,
        id,
        status: rest.status || "pending",
        createdAt: rest.createdAt || Date.now(),
      }).map(([key, value]) => [key, value === undefined ? null : value])
    );

    return set(ref(db, `promotionRequests/${id}`), clean);
  },
  updatePromotionRequestStatus: (
    id: string,
    status: PromotionRequest["status"]
  ) =>
    update(ref(db, `promotionRequests/${id}`), {
      status,
      reviewedAt: Date.now(),
    }),
  deletePromotionRequest: (id: string) =>
    remove(ref(db, `promotionRequests/${id}`)),
  approveAndLaunchPromotion: async (req: PromotionRequest) => {
    await update(ref(db, `promotionRequests/${req.id}`), {
      status: "approved",
      reviewedAt: Date.now(),
    });
    // Immediately apply to active homepage banner
    await update(ref(db, "siteConfig/promotion"), {
      enabled: true,
      imageUrl: req.imageUrl || "",
      title: req.brandName,
      description: req.notes || `Official promotion for ${req.brandName}`,
      buttonText: "Visit " + req.brandName,
      buttonLink: req.websiteUrl || "",
      primaryBadge: "Campus Partner",
      secondaryBadge: req.packageName || "Sponsored",
    });
  },

  saveFeedback: (item: Omit<FeedbackItem, "id"> & { id?: string }) => {
    const id = item.id || (push(ref(db, "feedbacks")).key as string);
    const { id: _, ...rest } = item;
    void _;

    const clean = Object.fromEntries(
      Object.entries({
        ...rest,
        id,
        status: rest.status || "pending",
        rating: typeof rest.rating === "number" ? rest.rating : 5,
        createdAt: rest.createdAt || Date.now(),
      }).map(([key, value]) => [key, value === undefined ? null : value])
    );

    return set(ref(db, `feedbacks/${id}`), clean);
  },
  updateFeedbackStatus: (
    id: string,
    status: FeedbackStatus,
    reviewedBy?: string
  ) =>
    update(ref(db, `feedbacks/${id}`), {
      status,
      reviewedAt: Date.now(),
      ...(reviewedBy ? { reviewedBy } : {}),
    }),
  updateFeedbackReply: (
    id: string,
    adminReply: string,
    adminRepliedBy?: string
  ) =>
    update(ref(db, `feedbacks/${id}`), {
      adminReply,
      adminRepliedAt: Date.now(),
      ...(adminRepliedBy ? { adminRepliedBy } : {}),
    }),
  toggleFeedbackFeatured: (id: string, isFeatured: boolean) =>
    update(ref(db, `feedbacks/${id}`), { isFeatured }),
  deleteFeedback: (id: string) => remove(ref(db, `feedbacks/${id}`)),
};
