import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight, Layers, Building2, UserRound, AlertCircle } from "lucide-react";
import { parseSearchQuery } from "@/lib/normalize";
import { type Department, formatDeptName } from "@/lib/departments";
import { matchTeachers, type TeacherSummary } from "@/lib/teachers";

import type { Teacher } from "@/lib/types";

type Suggestion =
  | { kind: "batch"; batch: string; section: string | null; sections: string[] }
  | { kind: "teacher"; teacher: TeacherSummary }
  | { kind: "global_teacher"; teacher: Teacher };

export function SearchBox({
  placeholder,
  examples,
  ctaText,
  directory,
  departments,
  department,
  teachers = [],
  globalTeachers = [],
  onDepartmentChange,
  isExam = false,
  examLabel,
}: {
  placeholder: string;
  examples: string[];
  ctaText: string;
  directory: Record<string, string[]>;
  departments: Department[];
  department: string;
  teachers?: TeacherSummary[];
  globalTeachers?: Teacher[];
  onDepartmentChange: (department: string) => void;
  isExam?: boolean;
  examLabel?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (errorMsg) setErrorMsg(null);
  }, [value, department]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!department || department === "All" || department === "") {
      return [];
    }

    const out: Suggestion[] = [];
    for (const teacher of matchTeachers(teachers, value, 5)) {
      out.push({ kind: "teacher", teacher });
    }

    const q = value.trim().toLowerCase();
    if (globalTeachers.length > 0 && q) {
      const localKeys = new Set(out.filter(s => s.kind === "teacher").map(s => (s as any).teacher.key));
      
      // Filter global teachers by the selected department
      const deptObj = departments.find(d => d.id === department);
      const targetGlobalTeachers = globalTeachers.filter(t => {
        if (!t.department || !deptObj) return false;
        const tDept = t.department.toLowerCase();
        return tDept === deptObj.id.toLowerCase() || 
               tDept === deptObj.name.toLowerCase() || 
               (deptObj.shortName && tDept === deptObj.shortName.toLowerCase());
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
        .sort((a, b) => a.score - b.score || (a.teacher.initial || "").localeCompare(b.teacher.initial || ""));
        
      for (const item of scoredGlobal.slice(0, 5)) {
        out.push({ kind: "global_teacher", teacher: item.teacher });
      }
    }

    const parsed = parseSearchQuery(value);
    if (parsed.batch) {
      const batches = Object.keys(directory).filter((b) =>
        b.startsWith(parsed.batch as string),
      );
      for (const batch of batches) {
        const sections = directory[batch] ?? [];
        if (isExam) {
          // In exam mode, exam routine is batch-wide!
          const targetSection = (sections.length > 0 ? sections[0] : "all") || "all";
          out.push({ kind: "batch", batch, section: targetSection, sections });
        } else if (parsed.section) {
          const qSec = (parsed.section as string).replace(/[^a-zA-Z]/g, "").toUpperCase();
          const matches = sections.filter((s) => {
            const normS = s.replace(/[^a-zA-Z]/g, "").toUpperCase();
            return normS === qSec || normS.startsWith(qSec) || normS.endsWith(qSec);
          });
          
          for (const section of matches) {
            out.push({ kind: "batch", batch, section, sections });
          }
          if (matches.length === 0) {
            out.push({ kind: "batch", batch, section: null, sections });
          }
        } else {
          out.push({ kind: "batch", batch, section: null, sections });
        }
      }
    }
    return out.slice(0, 8);
  }, [value, directory, teachers, globalTeachers, isExam]);

  const dynamicChips = useMemo<string[]>(() => {
    const q = value.trim().toUpperCase();

    // 0. If in exam mode, display available batches directly
    if (isExam) {
      const allBatches = Object.keys(directory).sort((a, b) => {
        const numA = parseInt(a.replace(/[^0-9]/g, "")) || 0;
        const numB = parseInt(b.replace(/[^0-9]/g, "")) || 0;
        return numB - numA;
      });
      if (!q) {
        return allBatches.slice(0, 6);
      }
      return allBatches.filter((b) => b.includes(q)).slice(0, 6);
    }

    // 1. If empty, show recent batches for the department
    if (!q) {
      if (!department || department === "All" || Object.keys(directory).length === 0) {
        return examples.length > 0 ? examples : ["49", "48", "47", "46", "45"];
      }
      const batches = Object.keys(directory).sort((a, b) => {
         const numA = parseInt(a.replace(/[^0-9]/g, "")) || 0;
         const numB = parseInt(b.replace(/[^0-9]/g, "")) || 0;
         return numB - numA;
      });
      return batches.slice(0, 5);
    }

    // 2. If typing, derive from suggestions
    const chips = new Set<string>();

    const batchSugs = suggestions.filter(s => s.kind === "batch") as Array<{kind: "batch", batch: string, section: string | null, sections: string[]}>;
    if (batchSugs.length > 0) {
      for (const b of batchSugs) {
        if (b.sections && b.sections.length > 0) {
           for (const sec of b.sections) {
             const chipStr = `${b.batch}${sec}`;
             if (chipStr.toUpperCase().includes(q) || q === b.batch.toUpperCase()) {
                chips.add(chipStr);
             }
           }
        } else {
           chips.add(b.batch);
        }
      }
    }

    const teacherSugs = suggestions.filter(s => s.kind === "teacher" || s.kind === "global_teacher") as Array<{kind: "teacher" | "global_teacher", teacher: any}>;
    if (teacherSugs.length > 0) {
      for (const t of teacherSugs) {
        if (t.teacher.initial) {
          chips.add(t.teacher.initial);
        }
      }
    }

    const arr = Array.from(chips);
    if (arr.length > 0) {
      return arr.slice(0, 5);
    }

    return examples;
  }, [value, department, directory, suggestions, examples, isExam]);

  const go = (suggestion?: Suggestion) => {
    const picked = suggestion ?? suggestions[highlight] ?? suggestions[0];
    
    if (!department || department === "All" || department === "") {
      setErrorMsg("Please select a department to get data.");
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
      
      // If a specific department is selected, try to respect it or the teacher's own department
      let targetDeptId = department;
      if (picked.teacher.department) {
        const dStr = picked.teacher.department.toLowerCase();
        const found = departments.find(d => 
          d.id.toLowerCase() === dStr || 
          d.name.toLowerCase() === dStr || 
          (d.shortName && d.shortName.toLowerCase() === dStr)
        );
        if (found) {
          targetDeptId = found.id;
        } else {
          targetDeptId = dStr.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");
        }
      }
      
      router.push(`/teacher/${targetDeptId}/${key}`);
      return;
    }

    const parsed = parseSearchQuery(value);
    const batch = picked?.batch ?? parsed.batch;
    if (!batch) return;
    let section = picked?.section ?? parsed.section;
    
    // In exam mode, if no section was specified, default to directory section or "all"
    if (isExam && !section) {
      const availableSections = directory[batch] ?? [];
      section = availableSections[0] || "all";
    }

    setOpen(false);
    if (section) {
      const parts = section.split('-');
      if (parts.length === 2) {
        router.push(`/routine/${department}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`);
      } else {
        router.push(`/routine/${department}/${batch}/${section.toLowerCase()}`);
      }
    } else {
      router.push(`/batches#${batch}`); // Note: since /batch route doesn't exist but /batches does
    }
  };

  return (
    <div className="relative w-full font-['Geist_Mono',monospace]">
      <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)] md:flex-row md:items-center md:gap-2 md:p-2">
        <div className="flex items-center gap-2 md:w-52 lg:w-56 min-w-0 shrink-0">
          <Select value={department || "All"} onValueChange={(val) => onDepartmentChange(val === "All" ? "" : val)}>
            <SelectTrigger aria-label="Select department" className="w-full h-11 md:h-12 bg-secondary/60 border-none font-semibold focus:ring-0">
              <div className="flex items-center gap-2 overflow-hidden flex-1">
                <Building2 className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate text-left text-xs sm:text-sm">
                  <SelectValue placeholder="All Departments" />
                </span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Departments</SelectItem>
              {departments.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {formatDeptName(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-1 items-center gap-2 md:gap-3 px-2 md:px-3 min-w-0">
          <Search className="h-4 w-4 md:h-5 md:w-5 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={value}
            aria-label="Search batch and section"
            placeholder={placeholder}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
              setHighlight(0);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setHighlight((h) => Math.max(h - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go();
              } else if (event.key === "Escape") {
                setOpen(false);
              }
            }}
            className="h-11 md:h-12 w-full bg-transparent text-sm sm:text-base outline-none placeholder:text-muted-foreground truncate"
          />
        </div>
        <button
          onClick={() => go()}
          className="inline-flex h-11 md:h-12 w-full md:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-5 md:px-6 text-xs sm:text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 shrink-0"
        >
          {ctaText}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      
      <AnimatePresence>
        {errorMsg ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 overflow-hidden text-left"
          >
            <p className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
        {dynamicChips.map((chip) => (
          <button
            key={chip}
            onClick={() => {
              setValue(chip);
              setOpen(true);
              inputRef.current?.focus();
            }}
            className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
          >
            {chip}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {open && suggestions.length > 0 ? (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 left-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-border bg-popover shadow-[var(--shadow-lift)]"
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={
                  suggestion.kind === "teacher"
                    ? `teacher-${suggestion.teacher.key}`
                    : suggestion.kind === "global_teacher"
                      ? `global-teacher-${suggestion.teacher.id}`
                      : `${suggestion.batch}-${suggestion.section ?? "all"}`
                }
              >
                <button
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => go(suggestion)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                    index === highlight ? "bg-secondary" : ""
                  }`}
                >
                  {suggestion.kind === "teacher" ? (
                    <>
                      <UserRound className="mt-0.5 h-4 w-4 text-primary" />
                      <span>
                        <span className="block text-sm font-semibold">
                          {suggestion.teacher.initials}
                          {suggestion.teacher.name !== suggestion.teacher.initials
                            ? ` — ${suggestion.teacher.name}`
                            : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Teacher routine · {suggestion.teacher.classCount} classes
                        </span>
                      </span>
                    </>
                  ) : suggestion.kind === "global_teacher" ? (
                    <>
                      <UserRound className="mt-0.5 h-4 w-4 text-primary" />
                      <span>
                        <span className="block text-sm font-semibold">
                          {suggestion.teacher.initial}
                          {suggestion.teacher.name && suggestion.teacher.name !== suggestion.teacher.initial
                            ? ` — ${suggestion.teacher.name}`
                            : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {suggestion.teacher.department ? `Department of ${suggestion.teacher.department}` : "Teacher profile"}
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      <Layers className={`mt-0.5 h-4 w-4 ${isExam ? "text-amber-500" : "text-primary"}`} />
                      <span>
                        <span className="block text-sm font-semibold">
                          Batch {suggestion.batch}
                          {isExam ? ` — ${examLabel || "Exam Routine"}` : suggestion.section ? ` — Section ${suggestion.section}` : ""}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {isExam
                            ? "View examination schedule"
                            : suggestion.section
                              ? "Open routine"
                              : `Sections: ${suggestion.sections.join(" ") || "none yet"}`}
                        </span>
                      </span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
