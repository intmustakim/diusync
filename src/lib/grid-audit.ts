/**
 * Rule-based checker for extracted routines.
 *
 * The AI readers say what they saw; this file proves it against the original
 * document text with plain algorithms — no AI credits are used. Anything the
 * document does not actually contain is pushed back to manual review, and
 * course codes that exist in the document but never reached the routine are
 * reported so nothing is silently lost.
 */

import type { DraftClass } from "./routine-build";

function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!match) return 0;
  let [, h, m, p] = match;
  let hours = parseInt(h, 10);
  const minutes = parseInt(m, 10);
  if (p && p.toUpperCase() === 'PM' && hours < 12) hours += 12;
  if (p && p.toUpperCase() === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

const COURSE_CODE = /\b([A-Z]{2,4})[\s-]?(\d{3}[A-Z]?)\b/g;
const LAB_GROUP = /\b([A-Z])\s?([12])\b/;

/** Uppercase, punctuation-free version of the source used for lookups. */
function haystackOf(source: string): string {
  return source.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function squash(value: string | null | undefined): string {
  return (value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export interface AuditResult {
  classes: DraftClass[];
  /** Course codes printed in the document that no class uses. */
  missingCodes: string[];
  /** Classes whose details could not be found in the document. */
  unverified: number;
}

/** Every course code printed anywhere in the document. */
export function sourceCourseCodes(source: string): string[] {
  const found = new Set<string>();
  for (const match of source.toUpperCase().matchAll(COURSE_CODE)) {
    found.add(`${match[1]}${match[2]}`);
  }
  return [...found];
}

/**
 * Verifies each class against the document and adjusts its confidence.
 * Confirmed classes are approved; anything unproven is sent to review.
 */
export function auditDraftClasses(classes: DraftClass[], source: string): AuditResult {
  const haystack = haystackOf(source);
  const lines = source.split("\n");
  const used = new Set<string>();
  let unverified = 0;

  const audited = classes.map((entry) => {
    const code = squash(entry.courseCode);
    if (code) used.add(code);

    const checks: boolean[] = [];
    if (code) checks.push(haystack.includes(code));
    const room = squash(entry.room);
    if (room) checks.push(haystack.includes(room));
    const teacher = squash(entry.teacherInitials || entry.teacher);
    if (teacher.length >= 2) checks.push(haystack.includes(teacher));

    const proven = checks.length > 0 && checks.every(Boolean);
    const partly = checks.some(Boolean);

    // Recover a lab group the reader missed: look at the document line that
    // carries this course code and room, and read the printed group from it.
    let labSection = entry.labSection ?? null;
    if (!labSection && code) {
      const line = lines.find(
        (item) =>
          squash(item).includes(code) && (!room || squash(item).includes(room)),
      );
      const match = line ? LAB_GROUP.exec(line.toUpperCase()) : null;
      if (match && match[1] === entry.section) labSection = `${match[1]}${match[2]}`;
    }

    let confidence = entry.confidence;
    if (proven) confidence = Math.min(1, confidence + 0.08);
    else if (partly) confidence = Math.max(0.4, confidence - 0.15);
    else {
      confidence = Math.min(confidence, 0.45);
      unverified += 1;
    }
    confidence = Math.round(confidence * 100) / 100;
    
    // Conflict detection
    let isConflict = false;
    if (entry.day && entry.startTime && entry.endTime) {
      const startMinutes = timeToMinutes(entry.startTime);
      const endMinutes = timeToMinutes(entry.endTime);
      
      for (const other of classes) {
        if (other.id === entry.id) continue;
        if (other.day !== entry.day) continue;
        if (!other.startTime || !other.endTime) continue;
        
        const otherStart = timeToMinutes(other.startTime);
        const otherEnd = timeToMinutes(other.endTime);
        
        const overlap = Math.max(startMinutes, otherStart) < Math.min(endMinutes, otherEnd);
        if (overlap) {
          const sameRoom = entry.room && other.room && squash(entry.room) === squash(other.room);
          const sameTeacher = (entry.teacherInitials && other.teacherInitials && squash(entry.teacherInitials) === squash(other.teacherInitials)) || 
                              (entry.teacher && other.teacher && squash(entry.teacher) === squash(other.teacher));
          
          if (sameRoom || sameTeacher) {
            isConflict = true;
            break;
          }
        }
      }
    }

    let status: DraftClass["status"] | "CONFLICT" = entry.status === "rejected"
      ? entry.status
      : confidence >= 0.9
        ? "approved"
        : "pending";
        
    if (isConflict) {
      status = "CONFLICT";
    }

    return {
      ...entry,
      labSection,
      confidence,
      status: status as DraftClass["status"],
    };
  });

  const missingCodes = sourceCourseCodes(source).filter((code) => !used.has(code));

  return { classes: audited, missingCodes, unverified };
}
