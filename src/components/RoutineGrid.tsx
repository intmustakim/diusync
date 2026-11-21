import { CalendarDays, Clock } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { courseLabel, POSTER_DAYS, posterCells, posterSlots } from "@/lib/poster";

/**
 * On-screen version of the routine timetable grid.
 * Strict monochrome styling adhering to the DIU Sync design system.
 */
export function RoutineGrid({
  classes,
  showSection = false,
}: {
  classes: ClassEntry[];
  showSection?: boolean;
}) {
  const slots = posterSlots(classes);
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

  if (slots.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-3 shadow-xs">
      <div className="min-w-[1100px] sm:min-w-[1380px] lg:min-w-[1540px]">
        <div className="grid grid-cols-[100px_repeat(7,minmax(140px,1fr))] gap-2 sm:grid-cols-[120px_repeat(7,minmax(175px,1fr))] sm:gap-2.5 lg:grid-cols-[140px_repeat(7,minmax(195px,1fr))]">
          <div className="sticky left-0 z-10 flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--sub)] px-2 py-2.5 text-xs font-bold text-[var(--fg)]">
            <Clock className="h-3.5 w-3.5 text-[var(--fg)]" />
            Time
          </div>
          {POSTER_DAYS.map((day) => {
            const isToday = day.toLowerCase() === todayName.toLowerCase();
            return (
              <div
                key={day}
                className={`flex flex-col items-center rounded-[8px] px-1 py-1.5 sm:px-2 sm:py-2.5 border transition-all ${
                  isToday
                    ? "border-[var(--fg)] bg-[var(--sub)] text-[var(--fg)] font-bold shadow-xs"
                    : "border-[var(--border)] bg-[var(--sub)] text-[var(--muted)] font-semibold"
                }`}
              >
                <span className="flex items-center gap-1 text-[11px] sm:gap-1.5 sm:text-xs text-[var(--fg)]">
                  <CalendarDays className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">{day}</span>
                  <span className="sm:hidden">{day.slice(0, 3)}</span>
                </span>
                <span className="hidden text-[10px] font-mono font-bold text-[var(--muted)] sm:block">
                  {day.slice(0, 3).toUpperCase()}
                </span>
              </div>
            );
          })}

          {slots.map((slot) => (
            <FragmentRow key={slot.label} slotLabel={slot.label.replace(" – ", " - ")}>
              {POSTER_DAYS.map((day) => {
                const entries = posterCells(classes, day, slot);
                const entry = entries[0];
                if (!entry) {
                  return (
                    <div
                      key={day}
                      className="flex items-center justify-center rounded-[8px] border border-dashed border-[var(--border)]/60 bg-[var(--sub)]/30 py-4 text-xs text-[var(--muted)] sm:py-6"
                    >
                      —
                    </div>
                  );
                }
                const isCounselingCell = entries.some((item) => item.isCounseling);
                return (
                  <div
                    key={day}
                    className="relative overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-1.5 py-2 sm:px-3 sm:py-3 shadow-xs"
                  >
                    {!isCounselingCell && (
                      <span className="absolute top-1.5 bottom-1.5 left-0 w-1 rounded-full sm:top-2 sm:bottom-2 sm:w-1 bg-[var(--fg)] opacity-40" />
                    )}
                    <div className={`flex h-full flex-col ${isCounselingCell ? "items-center justify-center text-center" : "justify-center"}`}>
                      {entries.map((item, position) => {
                        const isWarning = item.status && item.status !== "approved" && item.status !== "pending";
                        return (
                          <div
                            key={item.id ?? position}
                            className={`${position > 0 ? "mt-1.5 border-t border-[var(--border)] pt-1.5" : ""} ${isWarning ? "border border-red-500/30 bg-red-500/5 p-1 rounded" : ""} ${item.isCounseling ? "w-full" : ""}`}
                          >
                            {item.isCounseling ? (
                              <>
                                <p className="text-[11px] font-bold text-[var(--fg)] break-words sm:text-sm">
                                  {item.courseCode}
                                </p>
                                <p className="mt-0.5 text-[10px] text-[var(--muted)] break-words sm:mt-1 sm:text-[11px] font-semibold">
                                  Room: {item.room || "N/A"}
                                </p>
                              </>
                            ) : (
                              <>
                                <p className={`pl-1.5 text-[11px] font-bold text-[var(--fg)] break-words sm:pl-2 sm:text-sm`}>
                                  {courseLabel(item)} {isWarning ? " ⚠️" : ""}
                                </p>
                                {item.courseName && (
                                  <p className="pl-1.5 text-[10px] sm:text-xs break-words text-[var(--muted)] sm:pl-2">
                                    {item.courseName}
                                  </p>
                                )}
                                <p className="mt-0.5 pl-1.5 text-[10px] break-words sm:mt-1 sm:pl-2 sm:text-[11px] font-mono text-[var(--muted)]">
                                  {showSection
                                    ? `${item.batch}-${item.section}`
                                    : ((item as any).facultyCode ?? item.teacherInitials ?? item.teacher ?? null)}
                                </p>
                                {(item.rawRoom || item.room || isWarning) && (
                                  <p className="pl-1.5 text-[10px] break-words sm:pl-2 sm:text-[11px] font-mono text-[var(--fg)] font-semibold">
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
      <div className="sticky left-0 z-10 flex items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--sub)] px-1 py-3 text-center text-[10px] font-mono font-bold text-[var(--fg)] sm:px-2 sm:py-4 sm:text-xs tabular-nums">
        {slotLabel}
      </div>
      {children}
    </>
  );
}
