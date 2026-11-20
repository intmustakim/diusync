"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Plus, Cloud, FileEdit, FileText, ArrowRight } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useNotes } from "@/lib/db";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHeader } from "@/components/shared/PageHeader";

export default function NotesPage() {
  const { deviceId, isLoaded } = usePersonalization();
  const { notes, loading } = useNotes(deviceId);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredNotes = notes.filter((note) => {
    const q = searchQuery.toLowerCase();
    return note.title.toLowerCase().includes(q) || note.content.toLowerCase().includes(q);
  });

  if (!isLoaded || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--fg)] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full">
        <div className="w">
          <PageHeader
            eyebrow="Personal workspace"
            eyebrowIcon={FileText}
            title="Notes & Reminders"
            description="Your private lecture notes, exam drafts, and task reminders saved on this device."
            actions={
              <Link
                href="/notes/new"
                className="h-10 px-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold hover:opacity-90 transition-opacity shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>New Note</span>
              </Link>
            }
          />

          {/* Search Bar */}
          <div className="mt-6">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)] pointer-events-none" />
              <input
                type="text"
                className="w-full h-11 rounded-[12px] border border-[var(--fbd)] bg-[var(--fld)] pl-10 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--fg)] transition-colors"
                placeholder="Search your notes by title or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Notes Grid */}
          <div className="mt-6 pb-12">
            <AnimatePresence mode="popLayout">
              {notes.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="flex flex-col items-center justify-center py-16 px-4 bg-[var(--card)] rounded-[18px] border border-[var(--border)] border-dashed text-center"
                >
                  <NotesEmptyMascot />
                  <h2 className="text-lg font-bold font-display text-[var(--fg)] mt-6 mb-1">No notes yet</h2>
                  <p className="text-xs text-[var(--muted)] max-w-sm mb-5">
                    Keep your assignment briefs, lab notes, and personal checklists organized right here.
                  </p>
                  <Link
                    href="/notes/new"
                    className="h-9 px-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold hover:opacity-90 transition-opacity shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Your First Note</span>
                  </Link>
                </motion.div>
              ) : filteredNotes.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 text-center px-4 bg-[var(--card)] rounded-[18px] border border-[var(--border)] border-dashed"
                >
                  <p className="text-xs font-medium text-[var(--muted)]">
                    No notes found matching &quot;{searchQuery}&quot;
                  </p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredNotes.map((note, idx) => (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <Link 
                        href={`/notes/${note.id}`}
                        className="group bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-5 hover:border-[var(--fg)]/30 transition-all flex flex-col justify-between h-full shadow-xs active:scale-[0.99]"
                      >
                        <div>
                          <div className="flex justify-between items-start gap-3 mb-2">
                            <h3 className="font-bold text-base text-[var(--fg)] leading-snug line-clamp-1 flex-1 font-display">
                              {note.title || "Untitled Note"}
                            </h3>
                            <div className="bg-[var(--sub)] border border-[var(--border)] px-2 py-0.5 rounded-[6px] shrink-0">
                              <span className="text-[10px] font-mono font-medium text-[var(--muted)] tabular-nums">
                                {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                              </span>
                            </div>
                          </div>
                          
                          <p className="text-xs text-[var(--muted)] line-clamp-3 leading-relaxed mt-1">
                            {(note.content || "Empty note").replace(/<[^>]*>/g, "")}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted)]">
                          <span className="font-medium">Click to edit</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors" />
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
