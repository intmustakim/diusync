import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Megaphone, ChevronDown, Check, Loader2, Lightbulb } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, push, set, update } from "firebase/database";
import { useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";
import { resolveCourseTitle } from "@/lib/course-catalog";

interface Course {
  courseCode: string;
  courseTitle: string;
  section?: string;
  credits: number;
}

interface AnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  department?: string;
  batch?: string;
  section?: string;
  editTask?: any;
}

export function AnnouncementModal({ isOpen, onClose, department, batch, section, editTask }: AnnouncementModalProps) {
  const [message, setMessage] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<Course | "General" | null>(null);
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { versionId } = useLiveVersionId(department);
  const { classes } = useClasses(versionId, batch || null, section || null);
  const { mappings } = useCourseMappings(department);

  const routineCourses = React.useMemo(() => {
    if (!classes || classes.length === 0) return [];
    const unique = new Map<string, Course>();
    classes.forEach(c => {
      if (c.courseCode) {
        unique.set(c.courseCode, {
          courseCode: c.courseCode,
          courseTitle: resolveCourseTitle(c.courseCode, mappings, c.courseName),
          section: section || c.section,
          credits: 3,
        });
      }
    });
    return Array.from(unique.values()).sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [classes, section, mappings]);

  useEffect(() => {
    if (isOpen && editTask) {
      setMessage(editTask.description || "");
      if (editTask.courseCode === "GENERAL") {
        setSelectedCourse("General");
      } else if (editTask.courseCode) {
        setSelectedCourse({
          courseCode: editTask.courseCode,
          courseTitle: editTask.courseTitle,
          section: editTask.section,
          credits: 3,
        });
      } else {
        setSelectedCourse(null);
      }
    } else if (isOpen && !editTask) {
      setMessage("");
      setSelectedCourse(null);
    }
  }, [isOpen, editTask]);

  const handleSave = async () => {
    if (!message || !selectedCourse) {
      alert("Please enter a message and select a course.");
      return;
    }

    setIsSaving(true);
    try {
      const courseData = selectedCourse === "General" 
        ? { courseCode: "GENERAL", courseTitle: "General Announcement" } 
        : { courseCode: selectedCourse.courseCode, courseTitle: selectedCourse.courseTitle };

      if (editTask?.id) {
        await update(ref(db, `academicTasks/${editTask.id}`), {
          title: "Announcement",
          description: message,
          type: "ANNOUNCEMENT",
          ...courseData
        });
      } else {
        const taskRef = push(ref(db, "academicTasks"));
        await set(taskRef, {
          title: "Announcement",
          description: message,
          type: "ANNOUNCEMENT",
          dueDate: new Date().toISOString().split('T')[0], // Give it a current date so it displays correctly, or handle announcement without date
          department: department || "",
          batch: batch || "",
          section: section || "",
          createdAt: new Date().toISOString(),
          ...courseData
        });

        // Send Push Notification
        try {
          fetch("/api/fcm/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: `New Announcement`,
              description: `${courseData.courseTitle}: ${message.substring(0, 100)}${message.length > 100 ? '...' : ''}`,
              link: 'https://diusync.com/academic'
            })
          }).catch(console.error);
        } catch (e) {
          console.error("Failed to send push notification:", e);
        }
      }
      
      onClose();
    } catch (e) {
      console.error(e);
      alert("Failed to send announcement");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pointer-events-none">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-background/80 backdrop-blur-md pointer-events-auto"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="relative z-10 w-full max-h-[90vh] max-w-2xl bg-card flex flex-col overflow-hidden rounded-[20px] border border-border pointer-events-auto shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-card sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-secondary border border-border rounded-[8px] flex items-center justify-center text-foreground">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-display font-bold text-foreground">{editTask ? "Edit Announcement" : "New Announcement"}</h2>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Send an important message to your section</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-8 h-8 bg-secondary hover:bg-secondary/80 rounded-[8px] flex items-center justify-center transition-colors border border-border cursor-pointer"
              >
                <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
              </button>
            </div>

            {/* Scrollable Form Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 hide-scrollbar relative">
              
              {/* Tip Banner */}
              <div className="bg-secondary/30 border border-border/50 rounded-2xl p-3 flex items-start gap-3">
                <Lightbulb className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                <div className="text-[13px] font-medium text-foreground leading-relaxed">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span><span className="font-bold">*text*</span> for bold</span>
                    <span><span className="italic">_text_</span> for italic</span>
                    <span><span className="line-through">~text~</span> for strikethrough</span>
                    <span><span className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 px-1 rounded">=text=</span> for highlight</span>
                    <span><span className="font-mono text-xs bg-secondary px-1 rounded">```text```</span> for code</span>
                  </div>
                  <div className="mt-1 text-muted-foreground">Links are auto-detected.</div>
                </div>
              </div>

              {/* Send to */}
              <div className="space-y-2 relative z-30">
                <label className="text-sm font-bold text-foreground ml-1">Send to</label>
                <button
                  onClick={() => setIsCourseDropdownOpen(!isCourseDropdownOpen)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-2xl px-5 py-4 text-sm font-medium text-left flex items-center justify-between transition-colors hover:bg-secondary/50"
                >
                  <span className={selectedCourse ? "text-foreground" : "text-muted-foreground/50"}>
                    {selectedCourse === "General" ? "General (No specific course)" : 
                     selectedCourse ? `${selectedCourse.courseTitle} (${selectedCourse.courseCode})` : "Select a course"}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isCourseDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {isCourseDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-60"
                    >
                      <div className="overflow-y-auto hide-scrollbar">
                        <button
                          onClick={() => {
                            setSelectedCourse("General");
                            setIsCourseDropdownOpen(false);
                          }}
                          className={`w-full text-left px-5 py-4 flex items-center justify-between border-b border-border/50 last:border-0 hover:bg-secondary/50 transition-colors ${
                            selectedCourse === "General" ? "bg-primary/5" : ""
                          }`}
                        >
                          <span className="text-sm font-medium text-foreground">General (No specific course)</span>
                        </button>

                        {routineCourses.map((course) => (
                          <button
                            key={course.courseCode}
                            onClick={() => {
                              setSelectedCourse(course);
                              setIsCourseDropdownOpen(false);
                            }}
                            className={`w-full text-left px-5 py-4 flex items-center justify-between border-b border-border/50 last:border-0 hover:bg-secondary/50 transition-colors ${
                              selectedCourse !== "General" && selectedCourse?.courseCode === course.courseCode ? "bg-primary/5" : ""
                            }`}
                          >
                            <span className="text-sm font-medium text-foreground line-clamp-1 pr-4">{course.courseTitle} ({course.courseCode})</span>
                            <span className="text-[10px] font-bold text-muted-foreground shrink-0 bg-secondary/80 px-2 py-1 rounded-md border border-border/50 uppercase tracking-wider">{batch}-{course.section || "N/A"}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Message */}
              <div className="space-y-2 relative z-10">
                <label className="text-sm font-bold text-foreground ml-1">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your announcement here..."
                  className="w-full h-48 resize-none bg-secondary/30 border border-border/50 rounded-2xl px-5 py-4 text-sm font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/50 hide-scrollbar"
                />
                <div className="flex justify-between items-center px-2">
                  <p className="text-xs text-muted-foreground font-medium">
                    {message.length} characters
                  </p>
                </div>
              </div>
              
              {/* Add spacing at the bottom so scroll works smoothly */}
              <div className="h-10"></div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-border bg-card flex items-center gap-3 sticky bottom-0 z-20">
              <button 
                onClick={onClose}
                className="flex-[0.8] py-2.5 px-4 rounded-[8px] border border-border font-medium text-sm text-foreground bg-secondary hover:bg-secondary/80 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-2.5 px-4 rounded-[8px] font-medium text-sm text-background bg-foreground hover:bg-foreground/90 transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editTask ? "Save Changes" : "Send Announcement")}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
