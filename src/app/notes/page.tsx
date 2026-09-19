"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Plus, Cloud, CloudOff, FileEdit } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useNotes } from "@/lib/db";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";
import { TypoBackground } from "@/components/ui/TypoBackground";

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
    <div className="flex flex-col min-h-screen pb-24 relative overflow-hidden bg-background">
      <TypoBackground text="NOTES" />
      
      <div className="relative z-10">
        {/* Header */}
        <div className="px-6 pt-10 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/menu" className="p-2 -ml-2 rounded-2xl hover:bg-foreground/5 transition-colors">
               <ArrowLeft className="h-5 w-5 text-foreground" />
            </Link>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight leading-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70">Notes</h1>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">Everything you've noted down</p>
            </div>
          </div>
          <div>
            {/* Sync Status Icon */}
            <div className="bg-green-500/10 p-2.5 rounded-full border border-green-500/20 shadow-inner">
              <Cloud className="h-5 w-5 text-green-500" />
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="px-6 mb-8 mt-2">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <input
              type="text"
              className="w-full bg-foreground/[0.03] backdrop-blur-xl border border-border/30 focus:bg-foreground/[0.05] focus:border-border/60 rounded-[20px] py-3.5 pl-11 pr-4 text-sm font-medium outline-none transition-all shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Note List / Empty State */}
        <div className="px-6 flex-1 flex flex-col">
          {notes.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 -mt-10">
              <NotesEmptyMascot />
              <h2 className="text-xl font-extrabold mb-1 text-foreground mt-4 tracking-tight">No notes yet</h2>
              <p className="text-sm text-muted-foreground font-medium">Create your first note now!</p>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 text-center">
              <p className="text-muted-foreground text-sm font-medium">No notes found matching "{searchQuery}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((note) => (
                <Link 
                  key={note.id} 
                  href={`/notes/${note.id}`}
                  className="bg-foreground/[0.03] backdrop-blur-xl border border-border/30 rounded-[28px] p-6 hover:border-border/60 hover:bg-foreground/[0.05] transition-all shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col gap-3 group active:scale-[0.98]"
                >
                  <h3 className="font-extrabold text-foreground text-base leading-tight truncate">
                    {note.title || "Untitled Note"}
                  </h3>
                  <div 
                    className="text-sm text-muted-foreground line-clamp-2 font-medium leading-relaxed opacity-80"
                    dangerouslySetInnerHTML={{ __html: note.content || "Empty note" }} 
                  />
                  <div className="mt-2 flex items-center">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground/60 bg-foreground/5 px-2 py-1 rounded-md">
                      {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* FAB */}
        <div className="fixed bottom-6 right-6 z-50">
          <Link 
            href="/notes/new"
            className="bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-[20px] px-5 py-3.5 shadow-[0_8px_20px_-6px_rgba(99,102,241,0.5)] flex items-center justify-center gap-2.5 transition-transform active:scale-95 border border-white/10"
          >
            <FileEdit className="h-5 w-5" />
            <span className="font-bold text-sm tracking-wide">New Note</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
