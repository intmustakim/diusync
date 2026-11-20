import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clock, BookOpen, School, Presentation } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { DAY_ORDER } from "@/lib/types";
import { dayIndex, formatTime, timeToMinutes, todayName } from "@/lib/normalize";
import { usePreferences } from "@/lib/preferences";

function groupByDay(classes: ClassEntry[]) {
  const groups = new Map<string, ClassEntry[]>();
  for (const entry of classes) {
    const key = String(entry.day);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()]
    .sort((a, b) => dayIndex(a[0]) - dayIndex(b[0]))
    .map(([day, items]) => ({
      day,
      items: items.sort(
        (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
      ),
    }));
}

export function RoutineView({
  classes,
  emptyMessage,
  freeTodayMessage,
}: {
  classes: ClassEntry[];
  emptyMessage: string;
  freeTodayMessage: string;
}) {
  const [mode, setMode] = useState<"today" | "weekly">("weekly");
  const today = todayName();
  const { minimalMode } = usePreferences();

  const uniqueClasses = useMemo(() => {
    const seen = new Set<string>();
    return classes.filter((c) => {
      const d = (c.date || (c as any).raw?.date || String(c.day)).trim().toLowerCase();
      const sStart = (c.startTime || "").trim();
      const sEnd = (c.endTime || "").trim();
      const code = (c.courseCode || "").replace(/\s+/g, "").toUpperCase();
      const b = (c.batch || "").trim();
      const maj = ((c as any).major || "").trim();
      const key = `${code}_${d}_${sStart}_${sEnd}_${b}_${maj}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [classes]);

  const visible = useMemo(
    () =>
      mode === "today"
        ? uniqueClasses.filter((entry) => String(entry.day) === today)
        : uniqueClasses,
    [uniqueClasses, mode, today],
  );

  const grouped = useMemo(() => groupByDay(visible), [visible]);

  return (
    <section>
      <div className="mb-5 inline-flex p-1 bg-[var(--sub)] border border-[var(--border)] rounded-[8px] gap-1">
        {(["today", "weekly"] as const).map((option) => (
          <button
            key={option}
            onClick={() => setMode(option)}
            aria-pressed={mode === option}
            className={`rounded-[6px] px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
              mode === option
                ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {classes.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-[var(--border)] p-10 text-center text-xs sm:text-sm text-[var(--muted)]">
          {emptyMessage}
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-[var(--border)] p-10 text-center text-xs sm:text-sm text-[var(--muted)]">
          {freeTodayMessage}
        </p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden md:block rounded-[18px] border border-[var(--border)] bg-[var(--card)] shadow-xs">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--sub)] text-[var(--muted)]">
                  <th className="px-5 py-3.5 text-[11px] font-extrabold tracking-wider uppercase">
                    Day
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-extrabold tracking-wider uppercase">
                    Time
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-extrabold tracking-wider uppercase">
                    Course
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-extrabold tracking-wider uppercase">
                    Room No.
                  </th>
                </tr>
              </thead>
              <tbody>
                {grouped.map((group) =>
                  group.items.map((entry, index) => {
                    const isWarning = entry.status && entry.status !== "approved" && entry.status !== "pending";
                    return (
                    <tr
                      key={`${entry.id}-${index}`}
                      className={`border-b border-[var(--border)] align-top transition-colors hover:bg-[var(--sub)]/40 ${
                        String(entry.day) === today ? "bg-[var(--sub)]/60 font-semibold" : ""
                      } ${isWarning ? "bg-red-500/10" : ""}`}
                    >
                      <td className="px-5 py-4">
                        {index === 0 ? (
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--fg)]">
                            <CalendarDays className="h-4 w-4 text-[var(--fg)]" />
                            {group.day}
                          </span>
                        ) : null}
                        {entry.date ? (
                          <span className="mt-1 block text-xs text-[var(--muted)]">
                            {entry.date}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--fg)]">
                          <Clock className="h-4 w-4 text-[var(--muted)]" />
                          {formatTime(entry.startTime)} – {formatTime(entry.endTime)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`block text-xs sm:text-sm font-bold text-[var(--fg)] ${isWarning ? "text-red-600 dark:text-red-400" : ""}`}>
                          {entry.courseCode ?? "—"}
                          {entry.labSection ? ` (${entry.section}${entry.labSection})` : ""}
                          {isWarning ? " ⚠️" : ""}
                        </span>
                        <span className="block text-xs sm:text-sm text-[var(--muted)]">
                          {entry.courseName ?? ""}
                        </span>
                        <span className="mt-1 block text-xs text-[var(--muted)]">
                          Section: {entry.batch}-{entry.section}
                          {(() => {
                            const fac = (entry as any).facultyCode ?? entry.teacherInitials ?? entry.teacher;
                            return fac ? ` · Faculty: ${fac}` : '';
                          })()}
                        </span>
                        {isWarning && (
                           <span className="mt-1 block text-xs text-red-500 font-semibold">
                               Status: {entry.status}
                           </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-[6px] border border-[var(--border)] ${isWarning ? "bg-red-500/20 text-red-600" : "bg-[var(--sub)] text-[var(--fg)]"}`}>
                          <School className="h-3.5 w-3.5 text-[var(--muted)]" />
                          {(() => {
                            const r = entry.rawRoom || entry.room;
                            if (!r || r === "—") return "—";
                            if (/^\d+$/.test(r)) return `Room ${r}`;
                            return r;
                          })()}
                        </span>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-6 md:hidden">
            {grouped.map((group) => (
              <div key={group.day}>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] text-[var(--muted)] uppercase">
                  <CalendarDays className="h-4 w-4 text-[var(--fg)]" />
                  {group.day}
                </h3>
                <div className="space-y-3">
                  {group.items.map((entry, index) => (
                    <motion.article
                      key={`${entry.id}-${index}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.03 }}
                      className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-xs"
                    >
                      <p className="flex items-center gap-2 text-xs font-bold text-[var(--fg)]">
                        <Clock className="h-4 w-4 text-[var(--muted)]" />
                        {formatTime(entry.startTime)} – {formatTime(entry.endTime)}
                      </p>
                      {entry.date ? (
                        <p className="mt-1 text-xs text-[var(--muted)]">{entry.date}</p>
                      ) : null}
                      <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
                        <BookOpen className="h-4 w-4 text-[var(--muted)]" />
                        {entry.courseCode ?? "—"}
                        {entry.labSection ? ` (${entry.section}${entry.labSection})` : ""}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {entry.courseName ?? ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {(() => {
                          const fac = (entry as any).facultyCode ?? entry.teacherInitials ?? entry.teacher;
                          return fac ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold rounded-[6px] border border-[var(--border)] bg-[var(--sub)] text-[var(--fg)]">
                              <Presentation className="h-3.5 w-3.5 text-[var(--muted)]" />
                              {fac}
                            </span>
                          ) : null;
                        })()}
                        {(() => {
                          const r = entry.rawRoom || entry.room;
                          if (!r || r === "—") return null;
                          const display = /^\d+$/.test(r) ? `Room ${r}` : r;
                          return (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold rounded-[6px] border border-[var(--border)] bg-[var(--sub)] text-[var(--fg)]">
                              <School className="h-3.5 w-3.5 text-[var(--muted)]" />
                              {display}
                            </span>
                          );
                        })()}
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="sr-only">
        Days are ordered {DAY_ORDER.join(", ")} and classes sorted by start time.
      </p>
    </section>
  );
}
