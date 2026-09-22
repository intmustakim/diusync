import { useState, useEffect, useMemo } from "react";
import { Teacher, ClassEntry, CounselingHour, DAY_ORDER } from "@/lib/types";
import { teacherKey, entryInitials, classesForTeacher } from "@/lib/teachers";
import { useGlobalLiveVersionIds, useAllGlobalClasses } from "@/lib/db";
import { db } from "@/lib/firebase";
import { ref, update, get } from "firebase/database";
import { Clock, Plus, Trash2, Loader2, Save, Edit } from "lucide-react";

interface Props {
  faculty: Teacher;
}

const ALL_TIME_SLOTS = [
  "08:30 AM - 10:00 AM",
  "10:00 AM - 11:30 AM",
  "11:30 AM - 01:00 PM",
  "01:00 PM - 02:30 PM",
  "02:30 PM - 04:00 PM",
  "04:00 PM - 05:30 PM",
];

// Helper to convert time like "08:30 AM" to minutes from midnight
function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const match = timeStr.trim().match(/(\d+):(\d+)\s*(AM|PM|am|pm)/);
  if (!match) return 0;
  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === "PM" && hours < 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function doesOverlap(slotStart: number, slotEnd: number, classStart: number, classEnd: number) {
  return Math.max(slotStart, classStart) < Math.min(slotEnd, classEnd);
}

const parseHours = (raw: any): CounselingHour[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return Object.values(raw);
};

export default function CounselingManager({ faculty }: Props) {
  const [enabled, setEnabled] = useState(faculty.counselingEnabled || false);
  const [hours, setHours] = useState<CounselingHour[]>(parseHours(faculty.counselingHours));
  const [isSaving, setIsSaving] = useState(false);
  const { versionIds } = useGlobalLiveVersionIds();
  const { classes: allGlobalClasses } = useAllGlobalClasses(versionIds);

  // Form state
  const [selectedDay, setSelectedDay] = useState<string>("Saturday");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [room, setRoom] = useState<string>("");
  const [hasChanges, setHasChanges] = useState(false);

  const routineClasses = useMemo(() => {
    return classesForTeacher(allGlobalClasses, faculty.initial, faculty.department || null);
  }, [allGlobalClasses, faculty.initial, faculty.department]);

  const availableSlots = useMemo(() => {
    // Get classes for selected day
    const dayClasses = routineClasses.filter(c => c.day === selectedDay);
    
    // Parse class times
    const busyIntervals = dayClasses.map(c => {
      const start = parseTimeToMinutes(c.startTime || "");
      const end = parseTimeToMinutes(c.endTime || "");
      return { start, end };
    });

    // Filter ALL_TIME_SLOTS
    return ALL_TIME_SLOTS.filter(slot => {
      const [slotStartStr, slotEndStr] = slot.split(" - ");
      const slotStart = parseTimeToMinutes(slotStartStr);
      const slotEnd = parseTimeToMinutes(slotEndStr);

      // Check against all busy intervals
      const hasConflict = busyIntervals.some(busy => doesOverlap(slotStart, slotEnd, busy.start, busy.end));
      
      // Check if already added
      const isAlreadyAdded = hours.some(h => h.day === selectedDay && h.time === slot);

      return !hasConflict && !isAlreadyAdded;
    });
  }, [routineClasses, selectedDay, hours]);

  // Set default time when day changes
  useEffect(() => {
    if (availableSlots.length > 0) {
      setSelectedTime(availableSlots[0]);
    } else {
      setSelectedTime("");
    }
  }, [availableSlots]);

  const handleToggle = (newVal: boolean) => {
    setEnabled(newVal);
    setHasChanges(true);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const teacherRef = ref(db, `teachers/${faculty.id}`);
      const dataToUpdate: any = {
        counselingEnabled: enabled,
      };
      if (hours.length === 0) {
        dataToUpdate.counselingHours = null;
      } else {
        dataToUpdate.counselingHours = hours;
      }
      
      await update(teacherRef, dataToUpdate);
      setHasChanges(false);
    } catch (err) {
      console.error(err);
      alert("Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const addHour = () => {
    if (!selectedTime) return;
    // Extra safety check for duplicates
    if (hours.some(h => h.day === selectedDay && h.time === selectedTime)) {
      alert("This time slot is already added for this day.");
      return;
    }
    const newId = Math.random().toString(36).substring(7);
    const newHours = [...hours, { id: newId, day: selectedDay, time: selectedTime, room: room.trim() }];
    setHours(newHours);
    setRoom("");
    setHasChanges(true);
  };

  const removeHour = (id: string) => {
    const newHours = hours.filter(h => h.id !== id);
    setHours(newHours);
    setHasChanges(true);
  };

  // Group hours by day
  const groupedHours = hours.reduce((acc, h) => {
    if (!acc[h.day]) acc[h.day] = [];
    acc[h.day].push(h);
    return acc;
  }, {} as Record<string, CounselingHour[]>);

  const sortedActiveDays = Object.keys(groupedHours).sort((a, b) => DAY_ORDER.indexOf(a as any) - DAY_ORDER.indexOf(b as any));

  return (
    <div className="bg-card border border-border/40 rounded-[24px] p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Counseling Hours</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage your availability for students.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground">{enabled ? "Available" : "Hidden"}</span>
          <button
            onClick={() => handleToggle(!enabled)}
            className={`w-12 h-6 rounded-full transition-colors relative flex items-center ${enabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute transition-transform ${enabled ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      <div className={`transition-opacity duration-300 ${enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
        
        {/* Add New Form */}
        <div className="bg-muted/30 border border-border/50 rounded-xl p-4 mb-6">
          <h3 className="text-sm font-bold text-foreground mb-3 uppercase tracking-wider">Add Time Slot</h3>
          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="flex-1 min-w-0 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary truncate"
            >
              {DAY_ORDER.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            
            <select
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="flex-[2] min-w-0 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary truncate"
              disabled={availableSlots.length === 0}
            >
              {availableSlots.length === 0 ? (
                <option value="">No free slots available</option>
              ) : (
                availableSlots.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))
              )}
            </select>
            
            <input
              type="text"
              placeholder="Room No (e.g. 502)"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="flex-1 min-w-[100px] bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
            />

            <button
              onClick={addHour}
              disabled={isSaving || !selectedTime}
              className="shrink-0 sm:w-auto w-full flex items-center justify-center gap-1 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 italic">
            * Time slots conflicting with your routine classes are hidden.
          </p>
        </div>

        {/* Existing Hours */}
        <div className="flex flex-col gap-4">
          {hours.length === 0 ? (
            <div className="text-center py-6 border-2 border-dashed border-border/50 rounded-xl">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No counseling hours added yet.</p>
            </div>
          ) : (
            sortedActiveDays.map(day => (
              <div key={day} className="group relative flex flex-col sm:flex-row gap-4 transition-all bg-card/50 border border-border/50 rounded-2xl p-4">
                {/* Day Box (Fixed) */}
                <div className="relative z-10 flex items-center justify-center w-full sm:w-28 shrink-0 bg-primary/10 border border-primary/20 py-3 rounded-xl shadow-sm">
                  <span className="font-bold tracking-widest text-primary uppercase text-sm sm:text-base text-center">
                    {day}
                  </span>
                </div>

                {/* Time Slots (Vertical Stack) */}
                <div className="relative z-10 flex-1 flex flex-col gap-2">
                  {[...groupedHours[day]]
                    .sort((a, b) => ALL_TIME_SLOTS.indexOf(a.time) - ALL_TIME_SLOTS.indexOf(b.time))
                    .map(h => (
                    <div key={h.id} className="w-full flex items-center justify-between bg-secondary/60 px-4 py-3 rounded-xl border border-border/50 shadow-sm transition-all hover:bg-primary/5 cursor-default">
                      <div className="flex items-center gap-3 font-semibold text-foreground text-sm tracking-tight flex-wrap">
                        <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary opacity-80" /> {h.time}</span>
                        {h.room && <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-md border border-primary/20">Room: {h.room}</span>}
                      </div>
                      <button
                        onClick={() => removeHour(h.id)}
                        className="text-red-500 p-2 bg-red-500/10 hover:bg-red-500 hover:text-white rounded-lg transition-colors"
                        title="Remove slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Save Button Container */}
      <div className="mt-8 pt-6 border-t border-border/50">
        <button
          onClick={handleSaveAll}
          disabled={!hasChanges || isSaving}
          className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:hover:bg-primary shadow-[0_0_20px_rgba(var(--primary),0.2)]"
        >
          {isSaving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          {isSaving ? "Saving Changes..." : hasChanges ? "Save Changes" : "Saved"}
        </button>
      </div>

    </div>
  );
}
