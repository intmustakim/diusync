import { CounselingHour } from "@/lib/types";
import { Clock, Calendar as CalendarIcon } from "lucide-react";

export function CounselingViewer({
  enabled,
  hours,
}: {
  enabled?: boolean;
  hours?: any;
}) {
  const safeHours: CounselingHour[] = Array.isArray(hours) 
    ? hours 
    : (hours ? Object.values(hours) : []);

  if (!enabled || safeHours.length === 0) return null;

  const DAY_ORDER: Record<string, number> = {
    Saturday: 1,
    Sunday: 2,
    Monday: 3,
    Tuesday: 4,
    Wednesday: 5,
    Thursday: 6,
    Friday: 7,
  };

  const groupedHours = safeHours.reduce((acc, hour) => {
    if (!acc[hour.day]) {
      acc[hour.day] = [];
    }
    // ensure no duplicates just in case
    if (!acc[hour.day].includes(hour.time)) {
      acc[hour.day].push(hour.time);
    }
    return acc;
  }, {} as Record<string, string[]>);

  const sortedDays = Object.entries(groupedHours).sort(
    ([dayA], [dayB]) => (DAY_ORDER[dayA] || 99) - (DAY_ORDER[dayB] || 99)
  );

  const ALL_TIME_SLOTS = [
    "08:30 AM - 09:30 AM",
    "09:30 AM - 10:30 AM",
    "10:30 AM - 11:30 AM",
    "11:30 AM - 12:30 PM",
    "12:30 PM - 01:30 PM",
    "01:30 PM - 02:30 PM",
    "02:30 PM - 03:30 PM",
    "03:30 PM - 04:30 PM",
    "04:30 PM - 05:30 PM",
  ];

  return (
    <div className="mt-8 relative overflow-hidden rounded-[2rem] border border-border/40 bg-card/40 shadow-xl backdrop-blur-md">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10 opacity-50" />
      
      <div className="relative p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg">
            <div className="absolute inset-0 rounded-2xl bg-black/10" />
            <Clock className="relative z-10 h-7 w-7 text-white drop-shadow-md" />
          </div>
          <div>
            <h3 className="bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent">
              Counseling Hours
            </h3>
            <p className="text-sm font-medium text-muted-foreground mt-1">
              Available time slots for student consultations
            </p>
          </div>
        </div>
        
        <div className="flex flex-col gap-4 mt-4">
          {sortedDays.map(([day, times]) => (
            <div 
              key={day} 
              className="group relative flex items-center gap-4 transition-all"
            >
              {/* Day Box (Fixed) */}
              <div className="relative z-10 flex items-center justify-center w-20 sm:w-24 shrink-0 bg-primary/10 border border-primary/20 py-2.5 rounded-xl shadow-sm">
                <span className="font-bold tracking-widest text-primary uppercase text-sm sm:text-base text-center">
                  {day.substring(0, 3)}
                </span>
              </div>

              {/* Time Slots (Scrollable) */}
              <div className="relative z-10 flex-1 flex items-center gap-3 overflow-x-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent pb-1 pt-1">
                {[...times]
                  .sort((a, b) => ALL_TIME_SLOTS.indexOf(a) - ALL_TIME_SLOTS.indexOf(b))
                  .map((time, idx) => (
                  <div key={idx} className="shrink-0 font-semibold text-foreground text-xs sm:text-sm tracking-tight flex items-center gap-1.5 bg-secondary/60 px-3.5 py-2.5 rounded-xl border border-border/50 shadow-sm transition-all hover:bg-primary hover:text-primary-foreground hover:shadow-md cursor-default">
                    <Clock className="h-3.5 w-3.5 opacity-70" />
                    {time}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
