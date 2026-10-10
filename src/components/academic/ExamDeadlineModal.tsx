import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar, Clock, ChevronDown, Check, Loader2, FileText, MonitorPlay, Users, BookOpen, CalendarPlus, Clock3 } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, push, set, update } from "firebase/database";
import { useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";

export type ExamDeadlineType = 
  | "QUIZ" 
  | "ASSIGNMENT" 
  | "PRESENTATION" 
  | "LAB ASSESSMENT" 
  | "LAB FINAL" 
  | "LAB REPORT" 
  | "LAB PROJECT" 
  | "LAB TASK" 
  | "PROJECT";

interface Course {
  courseCode: string;
  courseTitle: string;
  section?: string;
  credits: number;
}

interface ExamDeadlineModalProps {
  isOpen: boolean;
  onClose: () => void;
  facultyTeacherId?: string; // used for identifying the author/context
  department?: string;
  batch?: string;
  section?: string;
  editTask?: any;
}

const TYPE_OPTIONS: { type: ExamDeadlineType, icon: React.ElementType }[] = [
  { type: "QUIZ", icon: FileText },
  { type: "ASSIGNMENT", icon: BookOpen },
  { type: "PRESENTATION", icon: Users },
  { type: "LAB ASSESSMENT", icon: MonitorPlay },
  { type: "LAB FINAL", icon: MonitorPlay },
  { type: "LAB REPORT", icon: FileText },
  { type: "LAB PROJECT", icon: MonitorPlay },
  { type: "LAB TASK", icon: MonitorPlay },
  { type: "PROJECT", icon: Users },
];

export function ExamDeadlineModal({ isOpen, onClose, department, batch, section, editTask }: ExamDeadlineModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedType, setSelectedType] = useState<ExamDeadlineType>("QUIZ");
  const [dueDate, setDueDate] = useState<string>("");
  const [dueTime, setDueTime] = useState<string>("");

  useEffect(() => {
    if (isOpen && editTask) {
      setTitle(editTask.title || "");
      setDescription(editTask.description || "");
      setSelectedCourse({
        courseCode: editTask.courseCode,
        courseTitle: editTask.courseTitle,
        section: editTask.section,
        credits: 3,
      });
      setSelectedType(editTask.type || "QUIZ");
      setDueDate(editTask.dueDate || "");
      setDueTime(editTask.dueTime || "");
    } else if (isOpen && !editTask) {
      setTitle("");
      setDescription("");
      setSelectedCourse(null);
      setSelectedType("QUIZ");
      setDueDate("");
      setDueTime("");
    }
  }, [isOpen, editTask]);

  const { versionId } = useLiveVersionId(department);
  const { classes } = useClasses(versionId ?? null, batch || null, section || null);
  const { mappings } = useCourseMappings(department);

  const routineCourses = React.useMemo(() => {
    if (!classes || classes.length === 0) return [];
    const unique = new Map<string, Course>();
    classes.forEach(c => {
      if (c.courseCode) {
        unique.set(c.courseCode, {
          courseCode: c.courseCode,
          courseTitle: mappings[c.courseCode] || c.courseName || "Unknown Course Name",
          section: section || c.section,
          credits: 3,
        });
      }
    });
    return Array.from(unique.values()).sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [classes, section, mappings]);

  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!title || !selectedCourse || !dueDate) {
      alert("Please fill in the required fields: Title, Course, and Date");
      return;
    }

    setIsSaving(true);
    try {
      if (editTask?.id) {
        await update(ref(db, `academicTasks/${editTask.id}`), {
          title,
          description,
          courseCode: selectedCourse.courseCode,
          courseTitle: selectedCourse.courseTitle,
          type: selectedType,
          dueDate,
          dueTime: dueTime || null,
        });
      } else {
        const taskRef = push(ref(db, "academicTasks"));
        await set(taskRef, {
          title,
          description,
          courseCode: selectedCourse.courseCode,
          courseTitle: selectedCourse.courseTitle,
          type: selectedType,
          dueDate,
          dueTime: dueTime || null,
          department: department || "",
          batch: batch || "",
          section: section || "",
          createdAt: new Date().toISOString(),
        });

        // Send Push Notification
        try {
          fetch("/api/fcm/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: `New ${selectedType}: ${selectedCourse.courseCode}`,
              description: title,
              link: 'https://diusync.com/academic'
            })
          }).catch(console.error);
        } catch (e) {
          console.error("Failed to send push notification:", e);
        }
      }
      
      setTitle("");
      setDescription("");
      setSelectedCourse(null);
      setSelectedType("QUIZ");
      setDueDate("");
      setDueTime("");
      onClose();
    } catch (e) {
      console.error(e);
      alert("Failed to add deadline");
    } finally {
      setIsSaving(false);
    }
  };

  const SelectedTypeIcon = TYPE_OPTIONS.find(t => t.type === selectedType)?.icon || FileText;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-background/80 backdrop-blur-md pointer-events-auto"
          />
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative z-10 w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-2xl bg-background flex flex-col overflow-hidden sm:rounded-3xl sm:border sm:border-border/50 pointer-events-auto shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">{editTask ? "Edit Deadline" : "New Exam / Deadline"}</h2>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{editTask ? "Update existing task" : "Schedule exams, quizzes, or assignment deadlines"}</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-9 h-9 bg-secondary/50 hover:bg-secondary rounded-full flex items-center justify-center transition-colors border border-border/50"
              >
                <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
              </button>
            </div>

            {/* Scrollable Form Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 hide-scrollbar relative">
              
              {/* Title */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground ml-1">Deadline Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Data Structures Quiz 1"
                  className="w-full bg-secondary/30 border border-border/50 rounded-2xl px-5 py-4 text-sm font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/50"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground ml-1">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add any additional details..."
                  className="w-full h-32 resize-none bg-secondary/30 border border-border/50 rounded-2xl px-5 py-4 text-sm font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/50 hide-scrollbar"
                />
              </div>

              {/* Related Course */}
              <div className="space-y-2 relative">
                <label className="text-sm font-bold text-foreground ml-1">Related Course</label>
                <button
                  onClick={() => setIsCourseDropdownOpen(!isCourseDropdownOpen)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-2xl px-5 py-4 text-sm font-medium text-left flex items-center justify-between transition-colors hover:bg-secondary/50"
                >
                  <span className={selectedCourse ? "text-foreground" : "text-muted-foreground/50"}>
                    {selectedCourse ? `${selectedCourse.courseTitle} (${selectedCourse.courseCode})` : "Select a course"}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isCourseDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {isCourseDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-xl z-30 overflow-hidden flex flex-col max-h-60"
                    >
                      <div className="overflow-y-auto hide-scrollbar">
                        {routineCourses.length > 0 ? routineCourses.map((course) => (
                          <button
                            key={course.courseCode}
                            onClick={() => {
                              setSelectedCourse(course);
                              setIsCourseDropdownOpen(false);
                            }}
                            className={`w-full text-left px-5 py-4 flex items-center justify-between border-b border-border/50 last:border-0 hover:bg-secondary/50 transition-colors ${
                              selectedCourse?.courseCode === course.courseCode ? "bg-primary/5" : ""
                            }`}
                          >
                            <span className="text-sm font-medium text-foreground line-clamp-1 pr-4">{course.courseTitle} ({course.courseCode})</span>
                            <span className="text-[10px] font-bold text-muted-foreground shrink-0 bg-secondary/80 px-2 py-1 rounded-md border border-border/50 uppercase tracking-wider">{batch}-{course.section || "N/A"}</span>
                          </button>
                        )) : (
                          <div className="p-5 text-center text-sm text-muted-foreground">
                            No courses found in routine for this section.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Deadline Type */}
              <div className="space-y-2 relative z-20">
                <label className="text-sm font-bold text-foreground ml-1">Deadline Type</label>
                <button
                  onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-2xl px-5 py-3 text-sm font-bold text-foreground flex items-center justify-between transition-colors hover:bg-secondary/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <SelectedTypeIcon className="w-5 h-5" />
                    </div>
                    {selectedType}
                  </div>
                  <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isTypeDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {isTypeDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-xl z-30 overflow-hidden flex flex-col max-h-72"
                    >
                      <div className="overflow-y-auto hide-scrollbar">
                        {TYPE_OPTIONS.map((option) => {
                          const Icon = option.icon;
                          const isSelected = selectedType === option.type;
                          return (
                            <button
                              key={option.type}
                              onClick={() => {
                                setSelectedType(option.type);
                                setIsTypeDropdownOpen(false);
                              }}
                              className={`w-full text-left px-5 py-4 flex items-center justify-between border-b border-border/50 last:border-0 hover:bg-secondary/50 transition-colors ${
                                isSelected ? "bg-primary/5" : ""
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <Icon className="w-4 h-4 text-muted-foreground" />
                                <span className={`text-sm font-bold ${isSelected ? "text-primary" : "text-foreground"}`}>
                                  {option.type}
                                </span>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-primary" />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Date & Time */}
              <div className="space-y-2 relative z-10">
                <label className="text-sm font-bold text-foreground ml-1">Date & Time</label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Due Date */}
                  <div className="relative group cursor-pointer">
                    <input 
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      onClick={(e) => {
                        try { (e.target as HTMLInputElement).showPicker?.(); } catch(err) {}
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    />
                    <div className="bg-secondary/30 border border-border/50 rounded-2xl p-3.5 flex items-center gap-3 transition-all duration-300 group-hover:border-primary/50 group-hover:bg-primary/5 relative z-10 pointer-events-none">
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                        <CalendarPlus className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Date</span>
                        <span className={`text-sm font-semibold truncate ${dueDate ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {dueDate ? new Date(dueDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Select Date'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Time */}
                  <div className="relative group cursor-pointer">
                    <input 
                      type="time"
                      value={dueTime}
                      onChange={(e) => setDueTime(e.target.value)}
                      onClick={(e) => {
                        try { (e.target as HTMLInputElement).showPicker?.(); } catch(err) {}
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    />
                    <div className="bg-secondary/30 border border-border/50 rounded-2xl p-3.5 flex items-center gap-3 transition-all duration-300 group-hover:border-primary/50 group-hover:bg-primary/5 relative z-10 pointer-events-none">
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                        <Clock3 className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Time</span>
                        <span className={`text-sm font-semibold truncate ${dueTime ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {dueTime ? new Date(`2000-01-01T${dueTime}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'Optional'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Add spacing at the bottom so scroll works smoothly */}
              <div className="h-10"></div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-border/50 bg-card/80 backdrop-blur-xl flex items-center gap-3 sticky bottom-0 z-20">
              <button 
                onClick={onClose}
                className="flex-[0.8] py-3.5 px-6 rounded-full border border-border/50 font-bold text-sm text-foreground bg-secondary/50 hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3.5 px-6 rounded-full font-bold text-sm text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:scale-100"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editTask ? "Save Changes" : "Add Deadline")}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
