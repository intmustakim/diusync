"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Cloud, FileEdit } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useNotes } from "@/lib/db";
import { formatDistanceToNow } from "date-fns";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";

const NOTE_COLORS = [
  "border-pink-500/30 hover:border-pink-500/50",
  "border-violet-500/30 hover:border-violet-500/50",
  "border-blue-500/30 hover:border-blue-500/50",
  "border-emerald-500/30 hover:border-emerald-500/50",
  "border-amber-500/30 hover:border-amber-500/50",
];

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
    <div className="flex flex-col min-h-screen pb-24 relative bg-background">
      {/* Header */}
      <div className="px-5 pt-10 pb-4 flex items-center justify-between sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/10">
        <div className="flex items-center gap-3">
          <Link href="/menu" className="w-10 h-10 rounded-full bg-secondary/50 hover:bg-secondary flex items-center justify-center transition-colors active:scale-95">
             <ArrowLeft className="h-5 w-5 text-foreground" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground leading-tight">Notes</h1>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Your personal workspace</p>
          </div>
        </div>
        <div>
          {/* Sync Status Icon */}
          <div className="bg-emerald-500/10 w-10 h-10 flex items-center justify-center rounded-[14px] border border-emerald-500/20 shadow-sm">
            <Cloud className="h-5 w-5 text-emerald-500" />
          </div>
        </div>
      </div>

      {/* Prominent Search Bar */}
      <div className="px-5 mt-6 mb-8">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-muted-foreground/70 group-focus-within:text-primary transition-colors" />
          </div>
          <input
            type="text"
            className="w-full bg-card/40 backdrop-blur-xl border border-border/40 focus:border-primary/50 focus:bg-card/60 focus:shadow-md rounded-[20px] py-4 pl-12 pr-4 text-sm font-medium outline-none transition-all placeholder:text-muted-foreground/50 shadow-sm"
            placeholder="Search your notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Note List / Empty State */}
      <div className="px-5 flex-1 flex flex-col">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 -mt-10">
            <NotesEmptyMascot />
            <h2 className="text-xl font-black mt-6 text-foreground tracking-tight">No notes yet</h2>
            <p className="text-sm text-muted-foreground font-medium mt-2">Tap the button below to capture an idea.</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center bg-card/20 rounded-[32px] border border-dashed border-border/40 p-8">
            <Search className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-foreground font-bold">No results found</p>
            <p className="text-muted-foreground text-sm font-medium mt-1">Try adjusting your search query for "{searchQuery}"</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note, index) => {
              const colorClass = NOTE_COLORS[index % NOTE_COLORS.length];
              
              return (
                <Link 
                  key={note.id} 
                  href={`/notes/${note.id}`}
                  className={`bg-card/40 backdrop-blur-md border-t-[3px] border-x border-b border-x-border/30 border-b-border/30 ${colorClass} rounded-[24px] p-5 hover:shadow-md hover:bg-card/60 transition-all flex flex-col gap-3 group active:scale-[0.98]`}
                >
                  <h3 className="font-bold text-[17px] text-foreground leading-tight line-clamp-1">
                    {note.title || "Untitled Note"}
                  </h3>
                  <div 
                    className="text-[13px] text-muted-foreground/90 line-clamp-3 font-medium leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: note.content || "Empty note" }} 
                  />
                  <div className="mt-auto pt-3 flex items-center justify-between border-t border-border/30">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/70">
                      {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                    </span>
                    <div className="w-6 h-6 rounded-full bg-secondary/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* FAB */}
      <div className="fixed bottom-8 right-6 z-50">
        <Link 
          href="/notes/new"
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-[20px] px-5 py-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)] shadow-primary/20 flex items-center justify-center gap-2.5 transition-all active:scale-95 hover:shadow-primary/30"
        >
          <FileEdit className="h-5 w-5" />
          <span className="font-extrabold text-[15px] tracking-wide">New Note</span>
        </Link>
      </div>
    </div>
  );
}

// Just adding a quick ChevronRight component here since it was used above
function ChevronRight(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
