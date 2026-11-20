"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, Check } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { dbWrite, useNotes } from "@/lib/db";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { use } from "react";

export default function NoteEditPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const isNew = id === "new";
  const { deviceId, isLoaded } = usePersonalization();
  const { notes, loading } = useNotes(deviceId);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isNew && !loading && notes.length > 0) {
      const note = notes.find((n) => n.id === id);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
      } else {
        router.push("/notes"); // Note not found
      }
    }
  }, [isNew, loading, notes, id, router]);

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
        createdAt: isNew ? Date.now() : notes.find((n) => n.id === id)?.createdAt || Date.now(),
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
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen w-full items-center relative bg-[var(--bg)] text-[var(--fg)]">
      {/* Header */}
      <div className="w-full px-4 py-3.5 flex items-center justify-between z-10 bg-[var(--card)] border-b border-[var(--border)] shadow-xs">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.back()} 
              className="p-2 -ml-2 rounded-[8px] hover:bg-[var(--sub)] text-[var(--fg)] transition-colors cursor-pointer"
              aria-label="Go back"
            >
               <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="text-sm font-bold font-display text-[var(--fg)]">
               {isNew ? "Create New Note" : "Edit Note"}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isNew && (
              <button 
                onClick={handleDelete}
                className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-[8px] transition-colors cursor-pointer"
                aria-label="Delete note"
                title="Delete note"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button 
              onClick={handleSave}
              disabled={isSaving || (!title && !content) || (content === "<p></p>")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-90 transition-opacity disabled:opacity-40 cursor-pointer shadow-xs"
              aria-label="Save note"
            >
              <Check className="h-4 w-4" />
              <span>{isSaving ? "Saving..." : "Save Note"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 flex flex-col pt-4 max-w-4xl mx-auto w-full px-4 sm:px-6">
        <div className="mb-3">
          <input
            type="text"
            placeholder="Note title..."
            className="w-full bg-transparent font-display text-2xl sm:text-3xl font-extrabold border-none outline-none placeholder:text-[var(--muted)] text-[var(--fg)] py-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        
        <div className="flex-1 relative rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6 shadow-xs">
          <NoteEditor 
            content={content} 
            onChange={setContent} 
          />
        </div>
      </div>
    </div>
  );
}
