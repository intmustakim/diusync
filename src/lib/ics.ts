import { ClassEntry } from "./types";

export function generateICS(classes: ClassEntry[], batch: string, section: string): string {
  const now = new Date();
  
  let ics = "BEGIN:VCALENDAR\n";
  ics += "VERSION:2.0\n";
  ics += `PRODID:-//DIUSync//Batch ${batch} Section ${section}//EN\n`;

  for (const entry of classes) {
    if (!entry.startTime || !entry.endTime) continue;
    if (!entry.day && !entry.date) continue;

    ics += "BEGIN:VEVENT\n";
    
    // Generate a unique ID
    const uid = `${entry.id}-${now.getTime()}@diuroutine.com`;
    ics += `UID:${uid}\n`;
    ics += `DTSTAMP:${formatICSDate(now)}\n`;

    const summary = `${entry.courseCode || "Class"} ${entry.courseName || ""}`.trim();
    ics += `SUMMARY:${escapeICS(summary)}\n`;

    if (entry.room) {
      ics += `LOCATION:${escapeICS(entry.room)}\n`;
    }

    let description = "";
    if (entry.teacher) description += `Teacher: ${entry.teacher}\\n`;
    else if (entry.teacherInitials) description += `Teacher Initials: ${entry.teacherInitials}\\n`;
    
    if (entry.section) description += `Section: ${entry.section}\\n`;
    if (entry.batch) description += `Batch: ${entry.batch}\\n`;
    
    if (description) {
      ics += `DESCRIPTION:${description}\n`;
    }

    if (entry.date) {
      // Specific date event (e.g., Exam)
      const startDate = parseDateString(entry.date);
      if (!startDate) continue;
      
      const startDateTime = applyTimeToDate(startDate, entry.startTime);
      const endDateTime = applyTimeToDate(startDate, entry.endTime);
      
      ics += `DTSTART:${formatICSDate(startDateTime)}\n`;
      ics += `DTEND:${formatICSDate(endDateTime)}\n`;
    } else {
      // Weekly class routine
      const startDate = getNextDayOfWeek(now, String(entry.day));
      const startDateTime = applyTimeToDate(startDate, entry.startTime);
      const endDateTime = applyTimeToDate(startDate, entry.endTime);
      
      ics += `DTSTART:${formatICSDate(startDateTime)}\n`;
      ics += `DTEND:${formatICSDate(endDateTime)}\n`;
      ics += "RRULE:FREQ=WEEKLY;COUNT=16\n"; // Repeat for ~16 weeks (typical semester)
    }

    ics += "BEGIN:VALARM\n";
    ics += "TRIGGER:-PT30M\n";
    ics += "ACTION:DISPLAY\n";
    ics += `DESCRIPTION:${escapeICS(summary)} starts in 30 minutes${entry.room ? ` (Room ${escapeICS(entry.room)})` : ""}\n`;
    ics += "END:VALARM\n";
    ics += "END:VEVENT\n";
  }

  ics += "END:VCALENDAR";
  return ics;
}

function escapeICS(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function formatICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function getNextDayOfWeek(date: Date, dayName: string): Date {
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const targetDay = days.indexOf(dayName.toLowerCase());
  
  if (targetDay === -1) return date; // fallback

  const currentDay = date.getDay();
  let diff = targetDay - currentDay;
  if (diff < 0) {
    diff += 7;
  }
  
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + diff);
  return nextDate;
}

function parseDateString(dateStr: string): Date | null {
  // Try parsing common formats. Assuming YYYY-MM-DD or standard JS readable
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d;
}

function applyTimeToDate(date: Date, timeStr: string): Date {
  // timeStr is usually like "08:30 AM" or "02:30 PM" or "14:30"
  const newDate = new Date(date);
  
  // Extract hours and minutes
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM|am|pm)?/);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const period = match[3]?.toLowerCase();

    if (period === 'pm' && hours < 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;

    newDate.setHours(hours, minutes, 0, 0);
  } else {
    // Fallback if it's just HH:MM
    const parts = timeStr.split(":");
    if (parts.length >= 2) {
      newDate.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0, 0);
    }
  }
  
  return newDate;
}
