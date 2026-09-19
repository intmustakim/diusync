"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, Check, PenTool } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { dbWrite, useNotes } from "@/lib/db";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { use } from "react";
import { format } from "date-fns";

export default function NoteEditPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const isNew = id === "new";
  const { deviceId, isLoaded } = usePersonalization();
  const { notes, loading } = useNotes(deviceId);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  
  const currentNote = isNew ? null : notes.find((n) => n.id === id);

  useEffect(() => {
    if (!isNew && !loading && notes.length > 0) {
      if (currentNote) {
        setTitle(currentNote.title);
        setContent(currentNote.content);
      } else {
        router.push("/notes"); // Note not found
      }
    }
  }, [isNew, loading, notes, id, router, currentNote]);

  const handleSave = async () => {
    if (!deviceId) return;
    setIsSaving(true);
    try {
      const noteId = isNew ? undefined : id;
      await dbWrite.saveNote(deviceId, {
        id: noteId,
        title,
        content,
        updatedAt: Date.now(),
        createdAt: isNew ? Date.now() : currentNote?.createdAt || Date.now(),
      });
      router.push("/notes");
    } catch (e) {
      console.error("Failed to save note:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deviceId || isNew) return;
    try {
      await dbWrite.deleteNote(deviceId, id);
      router.push("/notes");
    } catch (e) {
      console.error("Failed to delete note:", e);
    }
  };

  if (!isLoaded || (loading && !isNew)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen relative bg-background selection:bg-primary/20">
      {/* Header - Super transparent, distraction free */}
      <div className="px-4 pt-8 pb-4 flex items-center justify-between z-10 sticky top-0 bg-gradient-to-b from-background via-background/90 to-transparent">
        <div className="flex items-center gap-1">
          <button 
            onClick={() => router.back()} 
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary/60 transition-colors active:scale-95 text-muted-foreground hover:text-foreground"
          >
             <ArrowLeft className="h-5 w-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && (
            <button 
              onClick={handleDelete}
              className="w-10 h-10 flex items-center justify-center text-destructive hover:bg-destructive/10 rounded-full transition-colors active:scale-95"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
          <button 
            onClick={handleSave}
            disabled={isSaving || (!title && !content) || (content === "<p></p>")}
            className="w-10 h-10 flex items-center justify-center bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground rounded-full transition-all active:scale-95 disabled:opacity-30 disabled:hover:bg-primary/10 disabled:hover:text-primary"
          >
            {isSaving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Check className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Distraction-Free Editor Area */}
      <div className="flex-1 flex flex-col pt-4 max-w-3xl mx-auto w-full px-6">
        
        {/* Date / Metadata tag */}
        <div className="flex items-center gap-2 mb-4">
          <span className="bg-secondary/50 px-2.5 py-1 rounded-md text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
            <PenTool className="w-3 h-3" />
            {isNew ? "Drafting" : format(currentNote?.updatedAt || Date.now(), "MMM d, yyyy")}
          </span>
        </div>

        {/* Massive Title Input */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Note Title"
            className="w-full bg-transparent text-4xl sm:text-5xl font-black text-foreground border-none outline-none placeholder:text-muted-foreground/30 py-2 tracking-tight leading-tight"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        
        {/* Rich Text Editor */}
        <div className="flex-1 relative pb-12 prose prose-neutral dark:prose-invert max-w-none">
          <NoteEditor 
            content={content} 
            onChange={setContent} 
          />
        </div>
      </div>
    </div>
  );
}
