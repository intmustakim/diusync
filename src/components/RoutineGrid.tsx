import { CalendarDays, Clock } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { courseLabel, DAY_STYLE, POSTER_DAYS, posterCells, posterSlots } from "@/lib/poster";

/**
 * On-screen version of the downloadable routine poster — same grid, same
 * colours, so what students see is what they download.
 *
 * Responsive: on phones/tablets the grid scrolls sideways with the Time
 * column pinned, and typography/padding scale down so it stays readable.
 */
export function RoutineGrid({
  classes,
  showSection = false,
}: {
  classes: ClassEntry[];
  /** Teacher routines show the batch-section instead of the teacher name. */
  showSection?: boolean;
}) {
  const slots = posterSlots(classes);

  if (slots.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-soft)] sm:rounded-3xl sm:p-3">
      <div className="min-w-[900px] sm:min-w-[1200px] lg:min-w-[1400px]">
        <div className="grid grid-cols-[100px_repeat(7,minmax(110px,1fr))] gap-2 sm:grid-cols-[120px_repeat(7,minmax(140px,1fr))] sm:gap-3 lg:grid-cols-[140px_repeat(7,minmax(180px,1fr))]">
          <div className="sticky left-0 z-10 flex items-center justify-center gap-1.5 rounded-xl bg-secondary px-1.5 py-2 text-[11px] font-semibold sm:gap-2 sm:px-2 sm:py-3 sm:text-sm">
            <Clock className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
            Time
          </div>
          {POSTER_DAYS.map((day) => {
            const style = DAY_STYLE[day]!;
            return (
              <div
                key={day}
                className="flex flex-col items-center rounded-xl px-1 py-1.5 sm:px-2 sm:py-2.5"
                style={{ backgroundColor: style.bg, color: style.text }}
              >
                <span className="flex items-center gap-1 text-[11px] font-bold sm:gap-1.5 sm:text-sm">
                  <CalendarDays className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">{day}</span>
                  <span className="sm:hidden">{day.slice(0, 3)}</span>
                </span>
                <span className="hidden text-[10px] font-semibold tracking-[0.18em] opacity-75 sm:block">
                  {day.slice(0, 3).toUpperCase()}
                </span>
              </div>
            );
          })}

          {slots.map((slot) => (
            <FragmentRow key={slot.label} slotLabel={slot.label}>
              {POSTER_DAYS.map((day) => {
                const entries = posterCells(classes, day, slot);
                const entry = entries[0];
                const style = DAY_STYLE[day]!;
                if (!entry) {
                  return (
                    <div
                      key={day}
                      className="flex items-center justify-center rounded-xl bg-secondary/50 py-4 text-xs text-muted-foreground sm:py-6 sm:text-sm"
                    >
                      —
                    </div>
                  );
                }
                const isCounselingCell = entries.some((item) => item.isCounseling);
                return (
                  <div
                    key={day}
                    className={`relative overflow-hidden rounded-xl border px-1.5 py-2 sm:px-3 sm:py-3 ${
                      isCounselingCell
                        ? ""
                        : "border-border bg-background"
                    }`}
                    style={isCounselingCell ? { backgroundColor: style.bar + "15", borderColor: style.bar + "40" } : undefined}
                  >
                    {!isCounselingCell && (
                      <span
                        className="absolute top-1.5 bottom-1.5 left-0 w-1 rounded-full sm:top-2 sm:bottom-2 sm:w-1.5"
                        style={{ backgroundColor: style.bar }}
                      />
                    )}
                    <div className={`flex h-full flex-col ${isCounselingCell ? "items-center justify-center text-center" : "justify-center"}`}>
                      {entries.map((item, position) => {
                        const isWarning = item.status && item.status !== "approved" && item.status !== "pending";
                        return (
                          <div
                            key={item.id ?? position}
                            className={`${position > 0 ? "mt-1.5 border-t border-border/70 pt-1.5" : ""} ${isWarning ? "border-red-500/50 bg-red-500/5 p-1 rounded" : ""} ${item.isCounseling ? "w-full" : ""}`}
                          >
                            {item.isCounseling ? (
                              <>
                                <p 
                                  className="text-[11px] font-extrabold break-words sm:text-sm"
                                  style={{ color: style.bar }}
                                >
                                  {item.courseCode}
                                </p>
                                <p 
                                  className="mt-0.5 text-[10px] break-words sm:mt-1 sm:text-[11px] font-semibold"
                                  style={{ color: style.bar }}
                                >
                                  Room: {item.room || "N/A"}
                                </p>
                              </>
                            ) : (
                              <>
                                <p className={`pl-1.5 text-[11px] font-bold break-words sm:pl-2 sm:text-sm ${isWarning ? "text-red-600 dark:text-red-400" : ""}`}>
                                  {courseLabel(item)} {isWarning ? " ⚠️" : ""}
                                </p>
                                {item.courseName && (
                                  <p className="pl-1.5 text-[10px] sm:text-xs break-words text-muted-foreground sm:pl-2">
                                    {item.courseName}
                                  </p>
                                )}
                                <p className={`mt-0.5 pl-1.5 text-[10px] break-words sm:mt-1 sm:pl-2 sm:text-[11px] font-medium ${isWarning ? "text-red-500/90" : "text-slate-600 dark:text-slate-400"}`}>
                                  {showSection
                                    ? `${item.batch}-${item.section}`
                                    : ((item as any).facultyCode ?? item.teacherInitials ?? item.teacher ?? null)}
                                </p>
                                {(item.rawRoom || item.room || isWarning) && (
                                  <p className={`pl-1.5 text-[10px] break-words sm:pl-2 sm:text-[11px] ${isWarning ? "text-red-500/80 font-bold" : "text-primary font-semibold"}`}>
                                    {[
                                      (item.rawRoom || item.room) ? `Room: ${item.rawRoom || item.room}` : null,
                                      isWarning ? `[${item.status}]` : null
                                    ].filter(Boolean).join(" | ")}
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </FragmentRow>
          ))}
        </div>
      </div>
    </div>
  );
}

function FragmentRow({
  slotLabel,
  children,
}: {
  slotLabel: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="sticky left-0 z-10 flex items-center justify-center rounded-xl bg-secondary px-1 py-3 text-center text-[10px] font-semibold sm:px-2 sm:py-4 sm:text-sm">
        {slotLabel}
      </div>
      {children}
    </>
  );
}
