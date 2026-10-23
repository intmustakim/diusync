"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Plus, Cloud, CloudOff, FileEdit, FileText } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useNotes } from "@/lib/db";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";
import { TypoBackground } from "@/components/ui/TypoBackground";
import { SiteFooter } from "@/components/SiteFooter";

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
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen pb-32 bg-background relative">
      {/* Header */}
      <div className="px-6 pt-2 pb-4 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-xl z-20 border-b border-border/10">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-[28px] font-black tracking-tight leading-none text-foreground">Notes</h1>
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Your thoughts</p>
            </div>
          </div>
          <div>
            {/* Sync Status Icon */}
            <div className="bg-primary/10 p-2.5 rounded-full border border-primary/20">
              <Cloud className="h-4 w-4 text-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-6 py-4 sticky top-[72px] bg-background/80 backdrop-blur-xl z-10 max-w-4xl mx-auto w-full">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          </div>
          <input
            type="text"
            className="w-full bg-secondary/50 border border-transparent focus:bg-secondary focus:border-primary/30 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium outline-none transition-all shadow-sm"
            placeholder="Search your notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Note List / Empty State */}
      <div className="px-6 flex-1 flex flex-col pt-2 max-w-4xl mx-auto w-full">
        <AnimatePresence mode="popLayout">
          {notes.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center flex-1 py-10"
            >
              <NotesEmptyMascot />
              <h2 className="text-xl font-black mb-1 text-foreground tracking-tight mt-6">No notes yet</h2>
              <p className="text-sm font-medium text-muted-foreground">Create your first note now!</p>
            </motion.div>
          ) : filteredNotes.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center flex-1 text-center py-20"
            >
              <p className="text-muted-foreground font-medium text-sm">No notes found matching "{searchQuery}"</p>
            </motion.div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredNotes.map((note, idx) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Link 
                    href={`/notes/${note.id}`}
                    className="group bg-card border border-border/40 rounded-[20px] p-5 hover:border-primary/50 hover:shadow-md transition-all flex flex-col gap-3 active:scale-[0.98] relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="flex justify-between items-start gap-4">
                      <h3 className="font-bold text-[17px] text-foreground leading-tight line-clamp-1 flex-1">
                        {note.title || "Untitled Note"}
                      </h3>
                      <div className="bg-secondary px-2.5 py-1 rounded-md shrink-0">
                        <span className="text-[10px] uppercase font-black text-muted-foreground">
                          {formatDistanceToNow(note.updatedAt, { addSuffix: false })}
                        </span>
                      </div>
                    </div>
                    
                    <div 
                      className="text-[13px] text-muted-foreground line-clamp-2 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: note.content || "Empty note" }} 
                    />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* FAB */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <Link 
          href="/notes/new"
          className="relative group flex items-center justify-center active:scale-95 transition-transform"
        >
          <div className="absolute inset-0 bg-primary rounded-full blur-lg opacity-40 group-hover:opacity-60 transition-opacity" />
          <div className="relative bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-6 py-4 shadow-xl flex items-center gap-2">
            <FileEdit className="h-5 w-5" />
            <span className="font-bold text-[15px]">Write Note</span>
          </div>
        </Link>
      </div>

      <SiteFooter />
    </div>
  );
}
