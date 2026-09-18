"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Plus, Cloud, CloudOff, FileEdit } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useNotes } from "@/lib/db";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";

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
    <div className="flex flex-col min-h-screen bg-background text-foreground pb-24 relative">
      {/* Header */}
      <div className="px-6 pt-10 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/menu" className="p-2 -ml-2 rounded-full hover:bg-secondary/50 transition-colors">
             <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight leading-tight">Notes</h1>
            <p className="text-xs text-muted-foreground">Everything you've noted down</p>
          </div>
        </div>
        <div>
          {/* Sync Status Icon */}
          <div className="bg-green-500/10 p-2 rounded-full">
            <Cloud className="h-5 w-5 text-green-500" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-6 mb-8">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>
          <input
            type="text"
            className="w-full bg-secondary/30 border border-transparent focus:bg-secondary/50 focus:border-border rounded-full py-3 pl-10 pr-4 text-sm outline-none transition-all"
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
            <h2 className="text-lg font-bold mb-1 text-foreground">No notes yet</h2>
            <p className="text-sm text-muted-foreground">Create your first note now!</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center">
            <p className="text-muted-foreground text-sm">No notes found matching "{searchQuery}"</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note) => (
              <Link 
                key={note.id} 
                href={`/notes/${note.id}`}
                className="bg-card border border-border/50 rounded-2xl p-5 hover:border-primary/40 transition-colors flex flex-col gap-2"
              >
                <h3 className="font-bold text-base leading-tight truncate">
                  {note.title || "Untitled Note"}
                </h3>
                <div 
                  className="text-sm text-muted-foreground line-clamp-2 opacity-80"
                  dangerouslySetInnerHTML={{ __html: note.content || "Empty note" }} 
                />
                <span className="text-[10px] uppercase font-bold text-muted-foreground/60 mt-2">
                  {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <div className="fixed bottom-6 right-6 z-50">
        <Link 
          href="/notes/new"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-2xl px-5 py-3.5 shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-transform active:scale-95"
        >
          <FileEdit className="h-5 w-5" />
          <span className="font-semibold text-sm">New Note</span>
        </Link>
      </div>
    </div>
  );
}
