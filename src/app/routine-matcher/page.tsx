"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { useGlobalLiveVersionIds, useAllGlobalClasses, useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { DAY_ORDER, ClassEntry } from "@/lib/types";
import { timeToMinutes } from "@/lib/normalize";
import { collectTeachers, teacherKey } from "@/lib/teachers";
import { Users, X, Plus, CalendarClock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIME_RANGES = [
  { label: "08:30 AM - 10:00 AM", start: "08:30 AM", end: "10:00 AM" },
  { label: "10:00 AM - 11:30 AM", start: "10:00 AM", end: "11:30 AM" },
  { label: "11:30 AM - 01:00 PM", start: "11:30 AM", end: "01:00 PM" },
  { label: "01:00 PM - 02:30 PM", start: "01:00 PM", end: "02:30 PM" },
  { label: "02:30 PM - 04:00 PM", start: "02:30 PM", end: "04:00 PM" },
  { label: "04:00 PM - 05:30 PM", start: "04:00 PM", end: "05:30 PM" },
  { label: "05:30 PM - 07:00 PM", start: "05:30 PM", end: "07:00 PM" },
];

function RoutineMatcherContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes, loading: classesLoading } = useAllGlobalClasses(versionIds);
  const { departments } = useDepartments();

  const [participants, setParticipants] = useState<string[]>([]);
  const [openCombobox, setOpenCombobox] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  // Initialize participants from URL
  useEffect(() => {
    const pParam = searchParams.get("p");
    if (pParam) {
      const parts = pParam.split(",");
      setParticipants((prev) => {
        const newSet = new Set(prev);
        parts.forEach(p => newSet.add(p));
        return Array.from(newSet);
      });
    }
  }, [searchParams]);

  const { options, optionsMap, allDepartments } = useMemo(() => {
    const deptsSet = new Set<string>();
    // 1. Always include all departments from configured departments
    departments.forEach(d => {
      if (d.id) deptsSet.add(d.id.toLowerCase());
    });

    const uniqueDepts = new Set<string>();
    const sections = new Set<string>();
    classes.forEach(c => {
      const d = (c.department || "").toLowerCase();
      if (d) {
        uniqueDepts.add(d);
        deptsSet.add(d);
      }
      if (d && c.batch && c.section) {
        sections.add(`SECTION:${d}-${c.batch}-${c.section}`);
      }
    });

    const teachers = collectTeachers(classes);
    const teacherSet = new Set<string>();
    teachers.forEach(t => {
      const d = (t.department || "").toLowerCase();
      teacherSet.add(`TEACHER:${t.initials}-${d}`);
    });

    const opts = [
      ...Array.from(sections).map(s => {
        const payload = s.replace("SECTION:", "");
        const firstDash = payload.indexOf("-");
        const dept = firstDash !== -1 ? payload.slice(0, firstDash).toLowerCase() : "";
        return {
          value: s,
          label: payload,
          type: "Section",
          department: dept,
        };
      }),
      ...Array.from(teacherSet).map(t => {
        const payload = t.replace("TEACHER:", "");
        const lastDash = payload.lastIndexOf("-");
        const initials = lastDash !== -1 ? payload.slice(0, lastDash) : payload;
        const dept = lastDash !== -1 ? payload.slice(lastDash + 1).toLowerCase() : "";
        return {
          value: t,
          label: dept ? `${initials} (${dept.toUpperCase()})` : initials,
          type: "Teacher",
          department: dept,
        };
      })
    ];
    
    // Sort options alphabetically by label
    opts.sort((a, b) => a.label.localeCompare(b.label));
    
    const map = new Map();
    opts.forEach(o => map.set(o.value, o));
    
    const depts = Array.from(deptsSet).sort((a, b) => {
      if (a === "swe" && b !== "swe") return -1;
      if (b === "swe" && a !== "swe") return 1;
      if (a === "cse" && b !== "cse") return -1;
      if (b === "cse" && a !== "cse") return 1;
      return a.localeCompare(b);
    });

    return { options: opts, optionsMap: map, allDepartments: depts };
  }, [classes, departments]);

  const filteredOptions = useMemo(() => {
    if (selectedDepartment === "all") return options;
    const target = selectedDepartment.toLowerCase();
    return options.filter(o => o.department?.toLowerCase() === target);
  }, [options, selectedDepartment]);

  const toggleParticipant = (val: string) => {
    setParticipants(prev => 
      prev.includes(val) ? prev.filter(p => p !== val) : [...prev, val]
    );
  };

  const removeParticipant = (val: string) => {
    setParticipants(prev => prev.filter(p => p !== val));
  };

  const freeTimes = useMemo(() => {
    if (participants.length < 2 || classesLoading) return null;

    // Build schedules for selected participants
    const schedules = participants.map(p => {
      if (p.startsWith("SECTION:")) {
        const payload = p.replace("SECTION:", "");
        const firstDash = payload.indexOf("-");
        const dept = firstDash !== -1 ? payload.slice(0, firstDash).toLowerCase() : "";
        const rest = firstDash !== -1 ? payload.slice(firstDash + 1) : "";
        const secondDash = rest.indexOf("-");
        const batch = secondDash !== -1 ? rest.slice(0, secondDash) : rest;
        const section = secondDash !== -1 ? rest.slice(secondDash + 1) : "";
        return classes.filter(c => 
          (c.department || "").toLowerCase() === dept && c.batch === batch && c.section === section
        );
      } else if (p.startsWith("TEACHER:")) {
        const payload = p.replace("TEACHER:", "");
        const lastDash = payload.lastIndexOf("-");
        const initials = lastDash !== -1 ? payload.slice(0, lastDash) : payload;
        const dept = lastDash !== -1 ? payload.slice(lastDash + 1).toLowerCase() : "";
        const tKey = teacherKey(initials);
        return classes.filter(c => {
          if (dept && (c.department || "").toLowerCase() !== dept) return false;
          return teacherKey(c.teacherInitials) === tKey || teacherKey(c.teacher) === tKey;
        });
      }
      return [];
    });

    const results: Record<string, typeof TIME_RANGES> = {};

    DAY_ORDER.forEach(day => {
      const freeSlots = TIME_RANGES.filter(slot => {
        const slotStart = timeToMinutes(slot.start);
        const slotEnd = timeToMinutes(slot.end);

        // A slot is free if EVERY participant has NO class overlapping this slot
        return schedules.every(participantClasses => {
          // Find any class on this day that overlaps
          const hasConflict = participantClasses.some(c => {
            if (c.day !== day || !c.startTime || !c.endTime) return false;
            const cStart = timeToMinutes(c.startTime);
            const cEnd = timeToMinutes(c.endTime);
            // Overlap condition
            return Math.max(slotStart, cStart) < Math.min(slotEnd, cEnd);
          });
          return !hasConflict;
        });
      });

      if (freeSlots.length > 0) {
        results[day] = freeSlots;
      }
    });

    return results;
  }, [participants, classes, classesLoading]);

  const loading = versionLoading || classesLoading;
  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <PageLoader />
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center">
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">
        <div className="text-center mb-8 sm:mb-10 flex flex-col items-center justify-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] mb-3 shadow-xs">
            <Users className="h-3.5 w-3.5 text-[var(--fg)]" />
            Schedule synchronization
          </span>
          <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fg)]">
            Routine Matcher
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)] max-w-xl mx-auto leading-relaxed">
            Find common free times across multiple sections or teachers for group study or meetings.
          </p>
        </div>

        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 shadow-xs mb-8">
          <h2 className="mb-4 text-sm font-bold flex items-center gap-2 text-[var(--fg)]">
            <Users className="h-4 w-4 text-[var(--muted)]" />
            Participants
          </h2>
          
          <div className="flex flex-wrap gap-2 mb-4">
            <AnimatePresence>
              {participants.map(p => (
                <motion.div
                  key={p}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <span className="px-3 py-1 text-xs font-semibold flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--fld)] text-[var(--fg)]">
                    {optionsMap.get(p)?.label || p}
                    <button
                      onClick={() => removeParticipant(p)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[var(--card)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
            {participants.length === 0 && (
              <span className="text-xs text-[var(--muted)] py-1">No participants added yet. Search below to add sections or teachers.</span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="w-full sm:w-[220px] shrink-0">
              <SearchableDropdown
                value={selectedDepartment}
                onChange={setSelectedDepartment}
                options={[
                  { value: "all", label: "All Departments" },
                  ...allDepartments.map((dept) => {
                    const fullDept = departments.find(
                      (d) => d.id.toLowerCase() === dept.toLowerCase()
                    );
                    const name = fullDept ? formatDeptName(fullDept) : dept.toUpperCase();
                    return { value: dept, label: name };
                  }),
                ]}
                placeholder="All Departments"
                searchPlaceholder="Search departments..."
                triggerClassName="h-11 rounded-[12px]"
              />
            </div>
            
            <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full sm:flex-1 justify-start h-11 text-xs font-semibold rounded-[12px] border-[var(--fbd)] bg-[var(--fld)] text-[var(--fg)] hover:border-[var(--fg)]/40" disabled={loading}>
                  <Plus className="mr-2 h-4 w-4 text-[var(--muted)]" />
                  Search Section or Teacher...
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[calc(100vw-3rem)] sm:w-[400px] p-0 shadow-xl rounded-[14px] border-[var(--border)] bg-[var(--card)] overflow-hidden" align="start">
                <Command>
                  <CommandInput placeholder="Search section or teacher..." className="text-xs" />
                  <CommandList>
                    <CommandEmpty className="p-4 text-xs text-[var(--muted)] text-center">No results found.</CommandEmpty>
                    {["Section", "Teacher"].map(type => {
                      const groupOptions = filteredOptions.filter(o => o.type === type);
                      if (groupOptions.length === 0) return null;
                      return (
                        <CommandGroup key={type} heading={type + "s"}>
                          {groupOptions.map((opt) => (
                            <CommandItem
                              key={opt.value}
                              value={opt.label}
                              onSelect={() => {
                                toggleParticipant(opt.value);
                              }}
                              className="text-xs text-[var(--fg)] cursor-pointer"
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <span>{opt.label}</span>
                              </div>
                              {participants.includes(opt.value) && (
                                <X className="h-3.5 w-3.5 opacity-50" />
                              )}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      );
                    })}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div>
          {participants.length < 2 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--card)] p-12 text-center shadow-xs">
              <div className="mx-auto h-12 w-12 rounded-full bg-[var(--fld)] flex items-center justify-center mb-4">
                <CalendarClock className="h-6 w-6 text-[var(--muted)]" />
              </div>
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold tracking-tight text-[var(--fg)]">Select more participants</h3>
              <p className="text-[var(--muted)] mt-2 text-xs sm:text-sm max-w-sm mx-auto">
                Add at least two sections or teachers to find their common free times.
              </p>
            </div>
          ) : freeTimes && Object.keys(freeTimes).length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--card)] p-10 text-center shadow-xs">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-[var(--fg)]">No Common Free Time</h3>
              <p className="mt-2 text-xs text-[var(--muted)] max-w-sm mx-auto">
                There are no 1.5-hour slots where all selected participants are free.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {DAY_ORDER.map(day => {
                const slots = freeTimes?.[day];
                if (!slots || slots.length === 0) return null;

                return (
                  <div key={day} className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-xs">
                    <div className="bg-[var(--fld)] px-5 py-3 border-b border-[var(--border)] flex items-center justify-between">
                      <h3 className="font-['Bricolage_Grotesque',sans-serif] font-bold text-sm text-[var(--fg)]">{day}</h3>
                      <span className="text-xs font-mono tabular-nums text-[var(--muted)]">{slots.length} {slots.length === 1 ? 'Slot' : 'Slots'} Free</span>
                    </div>
                    <div className="p-4 flex flex-wrap gap-2.5">
                      {slots.map(slot => (
                        <div 
                          key={slot.label} 
                          className="rounded-[8px] border border-[var(--border)] bg-[var(--fld)] px-3 py-2 text-[var(--fg)] font-mono font-semibold text-xs flex items-center gap-2 tabular-nums"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)] shrink-0" />
                          {slot.label}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function RoutineMatcherPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <RoutineMatcherContent />
    </Suspense>
  );
}
