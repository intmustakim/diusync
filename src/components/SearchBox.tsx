import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight, Layers, Building2, UserRound, AlertCircle, ChevronRight } from "lucide-react";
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
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (errorMsg) setErrorMsg(null);
  }, [value, department]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!department || department === "All" || department === "") {
      return [];
    }

    const out: Suggestion[] = [];
    if (!isExam) {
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

        if (isExam) {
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
              out.push({ kind: "batch", batch, section: (parsed.section as string).toUpperCase(), sections: sortedSections });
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
            out.push({ kind: "batch", batch, section: (parsed.section as string).toUpperCase(), sections: sortedSections });
          }
        } else {
          // In normal class routine, there is NO "ALL" routine!
          // Directly show all individual sections for the batch so students can select their exact section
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
  }, [value, directory, teachers, globalTeachers, isExam, department, departments]);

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
        return allBatches.slice(0, 5);
      }
      return allBatches.filter((b) => b.includes(q)).slice(0, 5);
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
    
    // In exam mode, route to clean /exams/${department}/${batch}/${section}
    if (isExam) {
      setOpen(false);
      const availableSections = directory[batch] ?? [];
      const targetSec = section || availableSections[0] || "all";
      if (targetSec && targetSec.toLowerCase() !== "all") {
        const parts = targetSec.split('-');
        if (parts.length === 2) {
          router.push(`/exams/${department}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`);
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
      const parts = targetSec.split('-');
      if (parts.length === 2) {
        router.push(`/routine/${department}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`);
      } else {
        router.push(`/routine/${department}/${batch}/${targetSec.toLowerCase()}`);
      }
    } else {
      router.push(`/batches#${batch}`);
    }
  };

  return (
    <div className="relative w-full font-['Geist_Mono',monospace]">
      <div className="relative">
        <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)] md:flex-row md:items-center md:gap-2 md:p-2 w-full">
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
          {open && suggestions.length > 0 ? (
            <motion.ul
              ref={listRef}
              initial={{ opacity: 0, y: -4, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.99 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="absolute right-0 left-0 top-full z-50 mt-2 max-h-60 sm:max-h-64 overflow-y-auto rounded-2xl border border-border/80 bg-popover/95 p-1.5 shadow-2xl backdrop-blur-xl"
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
                    className={`flex w-full items-center gap-3 px-3.5 py-2.5 sm:py-3 text-left transition-colors rounded-xl ${
                      index === highlight ? "bg-secondary text-foreground" : "hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {suggestion.kind === "teacher" ? (
                      <>
                        <UserRound className="h-4 w-4 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-foreground truncate">
                            {suggestion.teacher.initials}
                            {suggestion.teacher.name !== suggestion.teacher.initials
                              ? ` — ${suggestion.teacher.name}`
                              : ""}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground truncate">
                            Teacher routine · {suggestion.teacher.classCount} classes
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                      </>
                    ) : suggestion.kind === "global_teacher" ? (
                      <>
                        <UserRound className="h-4 w-4 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-foreground truncate">
                            {suggestion.teacher.initial}
                            {suggestion.teacher.name && suggestion.teacher.name !== suggestion.teacher.initial
                              ? ` — ${suggestion.teacher.name}`
                              : ""}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground truncate">
                            {suggestion.teacher.department ? `Department of ${suggestion.teacher.department}` : "Teacher profile"}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                      </>
                    ) : (
                      <>
                        <Layers className={`h-4 w-4 shrink-0 ${isExam ? "text-amber-500" : "text-primary"}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-foreground truncate">
                            Batch {suggestion.batch}
                            {suggestion.section && suggestion.section.toLowerCase() !== "all"
                              ? ` — Section ${suggestion.section}${isExam ? ` (${examLabel || "Exam"})` : ""}`
                              : isExam
                                ? ` — ${examLabel || "Exam Routine"}`
                                : ""}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground truncate">
                            {isExam
                              ? suggestion.section && suggestion.section.toLowerCase() !== "all"
                                ? `View Section ${suggestion.section} seat plan & routine`
                                : "View batch examination schedule"
                              : suggestion.section
                                ? "Open class routine"
                                : `Sections: ${suggestion.sections.join(" ") || "none yet"}`}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                      </>
                    )}
                  </button>
                </li>
              ))}
            </motion.ul>
          ) : null}
        </AnimatePresence>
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
    </div>
  );
}
