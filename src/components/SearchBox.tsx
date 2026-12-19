"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  GraduationCap,
  Bookmark,
  ChevronRight,
  UserRound,
  Layers,
} from "lucide-react";
import { parseSearchQuery } from "@/lib/normalize";
import { type Department } from "@/lib/departments";
import { matchTeachers, type TeacherSummary } from "@/lib/teachers";
import type { Teacher } from "@/lib/types";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";
import "@/components/home/home-v2.css";

type Suggestion =
  | { kind: "batch"; batch: string; section: string | null; sections: string[] }
  | { kind: "teacher"; teacher: TeacherSummary }
  | { kind: "global_teacher"; teacher: Teacher };

export function SearchBox({
  placeholder = "Batch, section or teacher",
  ctaText = "Find routine",
  directory,
  departments,
  department,
  teachers = [],
  globalTeachers = [],
  onDepartmentChange,
  isExam = false,
  isExamEnabled = true,
  examLabel,
  activeTab = "class",
  onTabChange,
  savedRoutine,
  savedTeacher,
}: {
  placeholder?: string;
  ctaText?: string;
  directory: Record<string, string[]>;
  departments: Department[];
  department: string;
  teachers?: TeacherSummary[];
  globalTeachers?: Teacher[];
  onDepartmentChange: (department: string) => void;
  isExam?: boolean;
  isExamEnabled?: boolean;
  examLabel?: string;
  activeTab?: "class" | "exam";
  onTabChange?: (tab: "class" | "exam") => void;
  savedRoutine?: any;
  savedTeacher?: any;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [emptyError, setEmptyError] = useState(false);
  const [invalidError, setInvalidError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLFormElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);

  const effectiveIsExam = Boolean(isExam && isExamEnabled);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!department || department === "All" || department === "") {
      return [];
    }

    const out: Suggestion[] = [];
    if (!effectiveIsExam) {
      for (const teacher of matchTeachers(teachers, value, 5)) {
        out.push({ kind: "teacher", teacher });
      }

      const q = value.trim().toLowerCase();
      if (globalTeachers.length > 0 && q) {
        const localKeys = new Set(
          out.filter((s) => s.kind === "teacher").map((s) => (s as any).teacher.key)
        );

        const deptObj = departments.find((d) => d.id === department);
        const targetGlobalTeachers = globalTeachers.filter((t) => {
          if (!t.department || !deptObj) return false;
          const tDept = t.department.toLowerCase();
          return (
            tDept === deptObj.id.toLowerCase() ||
            tDept === deptObj.name.toLowerCase() ||
            (deptObj.shortName && tDept === deptObj.shortName.toLowerCase())
          );
        });

        const scoredGlobal = targetGlobalTeachers
          .map((t) => {
            if (!t.initial) return { teacher: t, score: -1 };
            const initialKey = t.initial.replace(/[^a-z0-9]+/gi, "").toLowerCase();
            if (localKeys.has(initialKey)) return { teacher: t, score: -1 };

            const initials = t.initial.toLowerCase();
            const name = (t.name || "").toLowerCase();
            let score = -1;
            if (initials === q) score = 0;
            else if (initials.startsWith(q)) score = 1;
            else if (name.startsWith(q)) score = 2;
            else if (name.includes(q)) score = 3;
            else if (initials.includes(q)) score = 4;
            return { teacher: t, score };
          })
          .filter((item) => item.score >= 0)
          .sort(
            (a, b) =>
              a.score - b.score || (a.teacher.initial || "").localeCompare(b.teacher.initial || "")
          );

        for (const item of scoredGlobal.slice(0, 5)) {
          out.push({ kind: "global_teacher", teacher: item.teacher });
        }
      }
    }

    const parsed = parseSearchQuery(value);
    if (parsed.batch) {
      const batches = Object.keys(directory)
        .filter((b) => b.startsWith(parsed.batch as string))
        .sort((a, b) => {
          if (a === parsed.batch) return -1;
          if (b === parsed.batch) return 1;
          const numA = parseInt(a.replace(/[^0-9]/g, "")) || 0;
          const numB = parseInt(b.replace(/[^0-9]/g, "")) || 0;
          return numB - numA;
        });

      for (const batch of batches) {
        const sections = directory[batch] ?? [];
        const sortedSections = [...sections].sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
        );

        if (effectiveIsExam) {
          if (parsed.section) {
            const qSec = (parsed.section as string).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
            const matches = sortedSections.filter((s) => {
              const normS = s.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
              return normS === qSec || normS.startsWith(qSec) || normS.endsWith(qSec);
            });
            for (const section of matches) {
              out.push({ kind: "batch", batch, section, sections: sortedSections });
            }
            if (matches.length === 0) {
              out.push({
                kind: "batch",
                batch,
                section: (parsed.section as string).toUpperCase(),
                sections: sortedSections,
              });
            }
          } else {
            out.push({ kind: "batch", batch, section: "all", sections: sortedSections });
            for (const section of sortedSections) {
              out.push({ kind: "batch", batch, section, sections: sortedSections });
            }
          }
        } else if (parsed.section) {
          const qSec = (parsed.section as string).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
          const matches = sortedSections.filter((s) => {
            const normS = s.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
            return normS === qSec || normS.startsWith(qSec) || normS.endsWith(qSec);
          });

          for (const section of matches) {
            out.push({ kind: "batch", batch, section, sections: sortedSections });
          }
          if (matches.length === 0) {
            out.push({
              kind: "batch",
              batch,
              section: (parsed.section as string).toUpperCase(),
              sections: sortedSections,
            });
          }
        } else {
          for (const section of sortedSections) {
            out.push({ kind: "batch", batch, section, sections: sortedSections });
          }
          if (sortedSections.length === 0) {
            out.push({ kind: "batch", batch, section: null, sections: sortedSections });
          }
        }
      }
    }
    return out.slice(0, 30);
  }, [value, directory, teachers, globalTeachers, effectiveIsExam, department, departments]);

  const dynamicChips = useMemo<string[]>(() => {
    const allBatches = Object.keys(directory).sort((a, b) => {
      const numA = parseInt(a.replace(/[^0-9]/g, "")) || 0;
      const numB = parseInt(b.replace(/[^0-9]/g, "")) || 0;
      return numB - numA;
    });

    if (allBatches.length > 0) {
      return allBatches.slice(0, 5);
    }
    return ["49", "48", "47", "46", "45"];
  }, [directory]);

  const parsedBadge = useMemo<string | null>(() => {
    const q = value.trim();
    if (!q) return null;
    const parsed = parseSearchQuery(q);
    if (parsed.batch) {
      return parsed.section
        ? `Batch ${parsed.batch} · Section ${parsed.section}`
        : `Batch ${parsed.batch}`;
    }
    if (!effectiveIsExam && /^[A-Za-z]{2,5}$/.test(q)) {
      return `Teacher ${q.toUpperCase()}`;
    }
    return `Search \u201c${q}\u201d`;
  }, [value, effectiveIsExam]);

  useEffect(() => {
    const el = metaRef.current;
    if (!el || typeof el.scrollTo !== "function") return;
    if (parsedBadge && el.scrollWidth > el.clientWidth) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    } else if (!parsedBadge && el.scrollLeft > 0) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    }
  }, [parsedBadge]);

  const go = (suggestion?: Suggestion) => {
    if (!suggestion && !value.trim()) {
      setEmptyError(true);
      setInvalidError(null);
      setOpen(false);
      inputRef.current?.focus();
      return;
    }
    setEmptyError(false);
    setInvalidError(null);

    const picked = suggestion ?? suggestions[highlight] ?? suggestions[0];

    if (!department || department === "All" || department === "") {
      return;
    }

    if (picked?.kind === "teacher") {
      setOpen(false);
      router.push(`/teacher/${department}/${picked.teacher.key}`);
      return;
    }
    if (picked?.kind === "global_teacher") {
      setOpen(false);
      const key = picked.teacher.initial?.replace(/[^a-z0-9]+/gi, "").toLowerCase() || "";
      let targetDeptId = department;
      if (picked.teacher.department) {
        const dStr = picked.teacher.department.toLowerCase();
        const found = departments.find(
          (d) =>
            d.id.toLowerCase() === dStr ||
            d.name.toLowerCase() === dStr ||
            (d.shortName && d.shortName.toLowerCase() === dStr)
        );
        if (found) targetDeptId = found.id;
        else targetDeptId = dStr.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");
      }
      router.push(`/teacher/${targetDeptId}/${key}`);
      return;
    }

    const parsed = parseSearchQuery(value);
    const batch = picked?.batch ?? parsed.batch;
    if (!batch || (!picked && Object.keys(directory).length > 0 && !directory[batch])) {
      setInvalidError(
        `No matching batch or teacher found for "${value.trim()}". Try e.g. ${dynamicChips[0] || "48"}_A or teacher initials.`
      );
      setOpen(false);
      inputRef.current?.focus();
      return;
    }
    const section = picked?.section ?? parsed.section;

    if (effectiveIsExam) {
      setOpen(false);
      const availableSections = directory[batch] ?? [];
      const targetSec = section || availableSections[0] || "all";
      if (targetSec && targetSec.toLowerCase() !== "all") {
        const parts = targetSec.split("-");
        if (parts.length === 2) {
          router.push(
            `/exams/${department}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`
          );
        } else {
          router.push(`/exams/${department}/${batch}/${targetSec.toLowerCase()}`);
        }
      } else {
        router.push(`/exams/${department}/${batch}/all`);
      }
      return;
    }

    setOpen(false);
    const availableSections = directory[batch] ?? [];
    const targetSec = section || availableSections[0];
    if (targetSec) {
      const parts = targetSec.split("-");
      if (parts.length === 2) {
        router.push(
          `/routine/${department}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`
        );
      } else {
        router.push(`/routine/${department}/${batch}/${targetSec.toLowerCase()}`);
      }
    } else {
      router.push(`/batches#${batch}`);
    }
  };

  return (
    <form
      ref={containerRef}
      className="hm-find"
      id="find"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      role="search"
    >
      {/* Segmented Tab Switcher (Only visible when examMode is enabled) */}
      {isExamEnabled && (
        <div className="seg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "class"}
            onClick={() => onTabChange?.("class")}
          >
            Class routine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "exam"}
            onClick={() => onTabChange?.("exam")}
          >
            Exam routine
          </button>
        </div>
      )}

      {/* Inputs Row with Department Select, Search Input, and Submit Button */}
      <div className="relative">
        <div className="hm-row">
          <div className="hm-sel">
            <SearchableDropdown
              value={department}
              onChange={(val) => {
                setEmptyError(false);
                onDepartmentChange(val);
              }}
              options={departments.map((d) => ({
                value: d.id,
                label: `${d.id.toUpperCase()} – ${d.name}`,
              }))}
              placeholder="Department"
              searchPlaceholder="Search departments..."
              triggerClassName="hm-sel-btn"
            />
          </div>

          <label className="hm-q">
            <Search className="i" strokeWidth={1.7} />
            <input
              ref={inputRef}
              autoComplete="off"
              placeholder={placeholder}
              aria-label={placeholder}
              value={value}
              onChange={(e) => {
                setEmptyError(false);
                setValue(e.target.value);
                setOpen(true);
                setHighlight(0);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlight((h) => Math.max(h - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  go();
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
            />
          </label>

          <button className="hm-go" type="submit" aria-label={ctaText}>
            <span className="hm-go-tx">{ctaText}</span>
            <ArrowRight className="i" strokeWidth={1.7} />
          </button>
        </div>

        {/* Autocomplete Dropdown List */}
        {open && suggestions.length > 0 && (
          <ul
            className="absolute left-0 right-0 top-full mt-2 z-50 max-h-64 overflow-y-auto rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-1.5 shadow-2xl backdrop-blur-xl"
            role="listbox"
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={
                  suggestion.kind === "teacher"
                    ? `t-${suggestion.teacher.key}`
                    : suggestion.kind === "global_teacher"
                    ? `gt-${suggestion.teacher.id}`
                    : `b-${suggestion.batch}-${suggestion.section ?? "all"}`
                }
              >
                <button
                  type="button"
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => go(suggestion)}
                  className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left rounded-xl transition-colors cursor-pointer ${
                    index === highlight
                      ? "bg-[var(--sub)] text-[var(--fg)]"
                      : "text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--sub)]"
                  }`}
                >
                  {suggestion.kind === "teacher" ? (
                    <>
                      <UserRound className="i" strokeWidth={1.7} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[var(--fg)] truncate">
                          {suggestion.teacher.initials}
                          {suggestion.teacher.name !== suggestion.teacher.initials
                            ? ` — ${suggestion.teacher.name}`
                            : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--mut)] truncate">
                          Teacher routine · {suggestion.teacher.classCount} classes
                        </span>
                      </span>
                      <ChevronRight className="i opacity-40" strokeWidth={1.7} />
                    </>
                  ) : suggestion.kind === "global_teacher" ? (
                    <>
                      <UserRound className="i" strokeWidth={1.7} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[var(--fg)] truncate">
                          {suggestion.teacher.initial}
                          {suggestion.teacher.name &&
                          suggestion.teacher.name !== suggestion.teacher.initial
                            ? ` — ${suggestion.teacher.name}`
                            : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--mut)] truncate">
                          {suggestion.teacher.department
                            ? `Department of ${suggestion.teacher.department}`
                            : "Teacher profile"}
                        </span>
                      </span>
                      <ChevronRight className="i opacity-40" strokeWidth={1.7} />
                    </>
                  ) : (
                    <>
                      <Layers className="i" strokeWidth={1.7} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[var(--fg)] truncate">
                          Batch {suggestion.batch}
                          {suggestion.section && suggestion.section.toLowerCase() !== "all"
                            ? ` — Section ${suggestion.section}${effectiveIsExam ? ` (${examLabel || "Exam"})` : ""}`
                            : effectiveIsExam
                            ? ` — ${examLabel || "Exam Routine"}`
                            : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--mut)] truncate">
                          {effectiveIsExam
                            ? suggestion.section && suggestion.section.toLowerCase() !== "all"
                              ? `View Section ${suggestion.section} seat plan & routine`
                              : "View batch examination schedule"
                            : suggestion.section
                            ? "Open class routine"
                            : `Sections: ${suggestion.sections.join(" ") || "none yet"}`}
                        </span>
                      </span>
                      <ChevronRight className="i opacity-40" strokeWidth={1.7} />
                    </>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="hm-er" hidden={!emptyError && !invalidError}>
        {invalidError
          ? invalidError
          : effectiveIsExam
          ? "Type a batch or section to search."
          : "Type a batch, section or teacher to search."}
      </p>

      {/* Quick Batch Chips & Live Parse Badge */}
      <div ref={metaRef} className="hm-meta" id="ch">
        <span className="l">Batch</span>
        {dynamicChips.map((chip) => (
          <button
            type="button"
            key={chip}
            className="hm-b"
            aria-pressed={value.trim() === chip}
            onClick={() => {
              setEmptyError(false);
              setValue(chip);
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            {chip}
          </button>
        ))}
        <span className="hm-int" hidden={!parsedBadge}>
          {parsedBadge ?? ""}
        </span>
        <span className="hm-hint">
          {effectiveIsExam
            ? "Try 48 or 48_K for exam schedule"
            : "Try 48_K or a teacher\u2019s initials like SD"}
        </span>
      </div>

      {/* Jump to My Routine Anchor */}
      {savedRoutine?.batch ? (
        <Link className="my" href="/routine/my-routine">
          <GraduationCap className="i" strokeWidth={1.7} />
          <span className="mt">
            <small>Jump to my routine</small>
            <b>
              Batch {savedRoutine.batch} · Section {savedRoutine.section?.replace("-", " ")}
            </b>
          </span>
          <span className="st">
            <Bookmark className="i" strokeWidth={1.7} />
            Saved in this browser
          </span>
          <ArrowRight className="i" strokeWidth={1.7} />
        </Link>
      ) : savedTeacher?.initials ? (
        <Link
          className="my"
          href={`/teacher/${savedTeacher.department ? `${savedTeacher.department}/` : ""}${
            savedTeacher.initials
          }`}
        >
          <GraduationCap className="i" strokeWidth={1.7} />
          <span className="mt">
            <small>Jump to my profile</small>
            <b>
              Teacher {savedTeacher.initials}
              {savedTeacher.name ? ` · ${savedTeacher.name}` : ""}
            </b>
          </span>
          <span className="st">
            <Bookmark className="i" strokeWidth={1.7} />
            Saved in this browser
          </span>
          <ArrowRight className="i" strokeWidth={1.7} />
        </Link>
      ) : null}
    </form>
  );
}
