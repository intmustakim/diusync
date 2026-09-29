import { useState, useEffect, useMemo } from "react";
import { Teacher, ClassEntry, DAY_ORDER } from "@/lib/types";
import { teacherKey, entryInitials, classesForTeacher } from "@/lib/teachers";
import { formatTime } from "@/lib/normalize";
import { db } from "@/lib/firebase";
import { ref, get, set } from "firebase/database";
import { useGlobalLiveVersionIds, useAllGlobalClasses } from "@/lib/db";
import { Loader2, Save, FileText, Search, Clock, Calendar as CalendarIcon, MapPin, Edit3 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface Props {
  faculty: Teacher;
}

export default function FacultyRoutineManager({ faculty }: Props) {
  const { versionIds } = useGlobalLiveVersionIds();
  const { classes: allGlobalClasses, loading: globalLoading } = useAllGlobalClasses(versionIds);

  const [activeTab, setActiveTab] = useState<"routine" | "notes">("routine");
  const [personalNotes, setPersonalNotes] = useState<Record<string, string>>({});
  
  // Edit note state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const routineClasses = useMemo(() => {
    return classesForTeacher(allGlobalClasses, faculty.initial, faculty.department || null);
  }, [allGlobalClasses, faculty.initial, faculty.department]);

  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const notesRef = ref(db, `teachers/${faculty.id}/personalNotes`);
        const notesSnap = await get(notesRef);
        if (notesSnap.exists()) {
          setPersonalNotes(notesSnap.val());
        }
      } catch (error) {
        console.error("Error fetching personal notes:", error);
      }
    };
    fetchNotes();
  }, [faculty.id]);



  const handleSaveNote = async () => {
    if (!editingClassId) return;
    setIsSaving(true);
    try {
      const noteRef = ref(db, `teachers/${faculty.id}/personalNotes/${editingClassId}`);
      await set(noteRef, editingNote);
      setPersonalNotes(prev => ({ ...prev, [editingClassId]: editingNote }));
      setEditingClassId(null);
    } catch (error) {
      console.error("Error saving note:", error);
      alert("Failed to save note.");
    } finally {
      setIsSaving(false);
    }
  };

  // Group by day
  const groupedClasses = routineClasses.reduce((acc, cls) => {
    const day = cls.day.toString();
    if (!acc[day]) acc[day] = [];
    acc[day].push(cls);
    return acc;
  }, {} as Record<string, ClassEntry[]>);

  // Sort days
  const sortedDays = Object.keys(groupedClasses).sort((a, b) => DAY_ORDER.indexOf(a as any) - DAY_ORDER.indexOf(b as any));

  if (globalLoading) {
    return (
      <div className="bg-card border border-border/40 rounded-[24px] p-12 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading your routine...</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border/40 rounded-[24px] p-6 shadow-sm overflow-hidden flex flex-col h-full min-h-[600px]">
      
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-border/40 pb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">My Routine</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {routineClasses.length} {routineClasses.length === 1 ? "class" : "classes"} found across all active routines.
          </p>
        </div>
      </div>

      {routineClasses.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Search className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold text-foreground">No Classes Found</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            We couldn't find any classes assigned to your initial ({faculty.initial}) in the active routines.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-2 space-y-8 custom-scrollbar">
          {sortedDays.map(day => (
            <div key={day}>
              <div className="flex items-center gap-3 mb-4 sticky top-0 bg-card z-10 py-2 border-b border-border/40">
                <CalendarIcon className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-bold text-foreground">{day}</h3>
                <div className="ml-auto bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold">
                  {groupedClasses[day].length} Classes
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedClasses[day]
                  .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""))
                  .map(cls => (
                  <div key={cls.id} className="bg-background border border-border rounded-xl p-4 flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-bold text-foreground leading-tight">{cls.courseCode}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-1">{cls.courseName}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-black px-2 py-1 rounded text-xs">
                          {cls.batch} - {cls.section}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTime(cls.startTime)} - {formatTime(cls.endTime)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{cls.room || "TBA"}</span>
                      </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-border/40">
                      {editingClassId === cls.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editingNote}
                            onChange={(e) => setEditingNote(e.target.value)}
                            placeholder="Add a personal note..."
                            className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary min-h-[80px]"
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => setEditingClassId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleSaveNote}
                              disabled={isSaving}
                              className="px-3 py-1.5 text-xs font-bold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-1 disabled:opacity-50"
                            >
                              {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between group cursor-pointer" onClick={() => {
                          setEditingClassId(cls.id);
                          setEditingNote(personalNotes[cls.id] || "");
                        }}>
                          {personalNotes[cls.id] ? (
                            <div className="flex-1 flex items-start gap-2">
                              <FileText className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-sm text-foreground line-clamp-2 italic">
                                {personalNotes[cls.id]}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic group-hover:text-foreground transition-colors">
                              + Add personal note
                            </p>
                          )}
                          <Edit3 className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
