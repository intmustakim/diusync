import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Megaphone, FileText, Clock, Bell } from 'lucide-react';
import { format } from 'date-fns';

interface TaskDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: any | null;
  renderFormattedText: (text: string) => React.ReactNode;
}

export function TaskDetailsModal({ isOpen, onClose, task, renderFormattedText }: TaskDetailsModalProps) {
  if (!task) return null;

  const isAnnouncement = task.type === "ANNOUNCEMENT";
  
  const handleSetReminder = () => {
    if (!task.dueDate || !task.dueTime) return;
    
    const [year, month, day] = task.dueDate.split('T')[0].split('-');
    const [hour, minute] = task.dueTime.split(':');
    
    const startDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute));
    const endDate = new Date(startDate.getTime() + 90 * 60000); // 1.5 hours later

    const formatICSDate = (d: Date) => {
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    };

    const dtstart = formatICSDate(startDate);
    const dtend = formatICSDate(endDate);
    
    const icsData = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DIU Sync//Routine App//EN',
      'BEGIN:VEVENT',
      `UID:${new Date().getTime()}@diusync.com`,
      `DTSTAMP:${dtstart}`,
      `DTSTART:${dtstart}`,
      `DTEND:${dtend}`,
      `SUMMARY:${task.courseCode ? task.courseCode + ' - ' : ''}${task.title}`,
      `DESCRIPTION:${(task.description || '').replace(/\n/g, '\\n')}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder for ${task.title}',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n');

    const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${task.title.replace(/\s+/g, '_')}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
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
            className="relative z-10 w-full sm:max-w-lg h-auto max-h-[90vh] bg-background flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border-t sm:border border-border/50 pointer-events-auto shadow-2xl pb-safe"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
                  {isAnnouncement ? (
                    <Megaphone className="w-5 h-5 text-primary" />
                  ) : (
                    <Calendar className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {isAnnouncement ? "Announcement Details" : "Task Details"}
                  </h2>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-9 h-9 bg-secondary/50 hover:bg-secondary rounded-full flex items-center justify-center transition-colors border border-border/50"
              >
                <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 hide-scrollbar relative">
              
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold tracking-wider uppercase">
                    {task.type}
                  </span>
                  {!isAnnouncement && task.courseCode && (
                    <span className="px-2.5 py-1 rounded-md bg-secondary text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                      {task.courseCode}
                    </span>
                  )}
                </div>

                {!isAnnouncement && (
                  <div>
                    <h3 className="text-2xl font-bold text-foreground">{task.title}</h3>
                    {task.courseTitle && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {task.courseTitle}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 py-4 border-y border-border/50">
                  {!isAnnouncement ? (
                    <>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">
                          {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : "No date"}
                        </span>
                      </div>
                      {task.dueTime && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">
                            {format(new Date(`2000-01-01T${task.dueTime}`), "h:mm a")}
                          </span>
                        </div>
                      )}
                      {task.dueTime && (
                        <button
                          onClick={handleSetReminder}
                          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors border border-primary/20"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          Set Reminder
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">
                        {task.createdAt ? format(new Date(task.createdAt), "MMM d, yyyy 'at' h:mm a") : "Just now"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" />
                    {isAnnouncement ? "Message" : "Syllabus"}
                  </h4>
                  <div className="bg-secondary/20 p-4 rounded-2xl border border-border/50 text-sm leading-relaxed whitespace-pre-wrap">
                    {task.description ? renderFormattedText(task.description) : (
                      <span className="text-muted-foreground italic">No details provided.</span>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
