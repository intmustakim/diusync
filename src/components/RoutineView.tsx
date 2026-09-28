import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clock, BookOpen, School, Presentation, Bell } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { DAY_ORDER } from "@/lib/types";
import { dayIndex, formatTime, timeToMinutes, todayName } from "@/lib/normalize";
import { usePreferences } from "@/lib/preferences";
import { triggerLocalNotification, downloadICS } from "@/lib/notifications";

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

  const visible = useMemo(
    () =>
      mode === "today"
        ? classes.filter((entry) => String(entry.day) === today)
        : classes,
    [classes, mode, today],
  );

  const grouped = useMemo(() => groupByDay(visible), [visible]);

  const handleSetClassReminder = async (entry: ClassEntry, day: string) => {
    // Generate next occurrence of this day
    const getNextOccurrence = (dayName: string) => {
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const today = new Date();
      const currentDay = today.getDay();
      const targetDay = days.indexOf(dayName);
      let daysUntilTarget = targetDay - currentDay;
      if (daysUntilTarget < 0) {
        daysUntilTarget += 7;
      }
      const nextDate = new Date(today);
      nextDate.setDate(today.getDate() + daysUntilTarget);
      return nextDate;
    };

    const classDate = getNextOccurrence(day);
    const [startHour, startMinute] = entry.startTime.split(':').map(Number);
    const [endHour, endMinute] = entry.endTime.split(':').map(Number);
    
    const startDate = new Date(classDate);
    startDate.setHours(startHour, startMinute, 0, 0);
    
    const endDate = new Date(classDate);
    endDate.setHours(endHour, endMinute, 0, 0);

    const title = `${entry.courseCode || 'Class'}`;
    const description = `${entry.courseName || ''} - Room ${entry.rawRoom || entry.room || 'TBA'}`;

    downloadICS(title, description, startDate, endDate);
    
    await triggerLocalNotification("Class Reminder Activated", {
      body: `You will be reminded before ${title} starts.`,
      tag: `class-reminder-${entry.id || new Date().getTime()}`
    });
  };

  return (
    <section>
      <div className={`mb-5 inline-flex ${minimalMode ? 'border-b border-border space-x-4' : 'rounded-xl border border-border bg-card p-1'}`}>
        {(["today", "weekly"] as const).map((option) => (
          <button
            key={option}
            onClick={() => setMode(option)}
            aria-pressed={mode === option}
            className={`${minimalMode ? 'pb-2 border-b-2 text-sm font-semibold capitalize transition-colors ' + (mode === option ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground') : 'rounded-lg px-5 py-2 text-sm font-semibold capitalize transition-colors ' + (mode === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}`}
          >
            {option}
          </button>
        ))}
      </div>

      {classes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {freeTodayMessage}
        </p>
      ) : (
        <>
          {/* Desktop table */}
          <div className={`hidden overflow-hidden md:block ${minimalMode ? 'border-y border-border' : 'rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]'}`}>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className={minimalMode ? 'border-b border-border bg-muted/30 text-muted-foreground' : 'bg-navy text-navy-foreground'}>
                  <th className="px-5 py-4 text-xs font-semibold tracking-widest uppercase">
                    Day
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-widest uppercase">
                    Time
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-widest uppercase">
                    Course
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold tracking-widest uppercase">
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
                      className={`border-b border-border align-top ${
                        String(entry.day) === today ? (minimalMode ? "bg-muted/10 font-bold" : "bg-accent/40") : ""
                      } ${isWarning ? "bg-red-500/10" : ""}`}
                    >
                      <td className="px-5 py-4">
                        {index === 0 ? (
                          <span className="inline-flex items-center gap-2 text-sm font-semibold">
                            <CalendarDays className="h-4 w-4 text-primary" />
                            {group.day}
                          </span>
                        ) : null}
                        {entry.date ? (
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {entry.date}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-primary" />
                          {formatTime(entry.startTime)} – {formatTime(entry.endTime)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`block text-sm font-semibold ${isWarning ? "text-red-600 dark:text-red-400" : ""}`}>
                          {entry.courseCode ?? "—"}
                          {entry.labSection ? ` (${entry.section}${entry.labSection})` : ""}
                          {isWarning ? " ⚠️" : ""}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {entry.courseName ?? ""}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Section: {entry.batch}-{entry.section}
                          {(() => {
                            // V2 parser: teacher=null (from DB), facultyCode/teacherInitials = raw Excel Teacher cell
                            const fac = (entry as any).facultyCode ?? entry.teacherInitials ?? entry.teacher;
                            return fac ? ` · Faculty: ${fac}` : '';
                          })()}
                        </span>
                        {isWarning && (
                           <span className="mt-1 block text-xs text-red-500 font-semibold">
                               Status: {entry.status}
                           </span>
                        )}
                        <button
                          onClick={() => handleSetClassReminder(entry, group.day)}
                          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors"
                        >
                          <Bell className="h-3 w-3" />
                          Set Reminder
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold rounded-lg ${isWarning ? "bg-red-500/20 text-red-600" : "bg-secondary"}`}>
                          <School className="h-4 w-4 text-primary" />
                          {entry.rawRoom || entry.room || "—"}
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
                <h3 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-muted-foreground uppercase">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  {group.day}
                </h3>
                <div className="space-y-3">
                  {group.items.map((entry, index) => (
                    <motion.article
                      key={`${entry.id}-${index}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.03 }}
                      className={minimalMode ? 'border-b border-border py-4' : 'rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]'}
                    >
                      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                        <Clock className="h-4 w-4" />
                        {formatTime(entry.startTime)} – {formatTime(entry.endTime)}
                      </p>
                      {entry.date ? (
                        <p className="mt-1 text-xs text-muted-foreground">{entry.date}</p>
                      ) : null}
                      <p className="mt-2 flex items-center gap-2 text-base font-semibold">
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                        {entry.courseCode ?? "—"}
                        {entry.labSection ? ` (${entry.section}${entry.labSection})` : ""}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {entry.courseName ?? ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        {(() => {
                          const fac = (entry as any).facultyCode ?? entry.teacherInitials ?? entry.teacher;
                          return fac ? (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-medium rounded-md bg-secondary`}>
                              <Presentation className="h-3.5 w-3.5" />
                              {fac}
                            </span>
                          ) : null;
                        })()}
                        {(entry.rawRoom || entry.room) ? (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-medium rounded-md bg-secondary`}>
                            <School className="h-3.5 w-3.5" />
                            Room {entry.rawRoom || entry.room}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3">
                        <button
                          onClick={() => handleSetClassReminder(entry, group.day)}
                          className="inline-flex w-full justify-center items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors border border-primary/20"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          Set Class Reminder
                        </button>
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
