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
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen relative">
      {/* Header */}
      <div className="px-4 pt-2 pb-4 flex items-center justify-between z-10 bg-background/80 backdrop-blur-md sticky top-0 border-b border-border/10">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => router.back()} 
              className="p-2 -ml-2 rounded-full hover:bg-secondary/50 transition-colors"
            >
               <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-muted-foreground">
               {isNew ? "New Note" : "Edit Note"}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {!isNew && (
              <button 
                onClick={handleDelete}
                className="p-2 text-destructive hover:bg-destructive/10 rounded-full transition-colors"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            )}
            <button 
              onClick={handleSave}
              disabled={isSaving || (!title && !content) || (content === "<p></p>")}
              className="p-2 text-primary hover:bg-primary/10 rounded-full transition-colors disabled:opacity-50"
            >
              <Check className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 flex flex-col pt-2 max-w-4xl mx-auto w-full">
        <div className="px-6 mb-2">
          <input
            type="text"
            placeholder="Note title"
            className="w-full bg-transparent text-2xl font-bold border-none outline-none placeholder:text-muted-foreground/50 py-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        
        <div className="flex-1 relative">
          <NoteEditor 
            content={content} 
            onChange={setContent} 
          />
        </div>
      </div>
    </div>
  );
}
