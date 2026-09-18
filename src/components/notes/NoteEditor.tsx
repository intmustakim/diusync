"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { TextAlign } from "@tiptap/extension-text-align";
import { Link as TiptapLink } from "@tiptap/extension-link";
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  Code,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Palette
} from "lucide-react";
import { useState, useEffect } from "react";

interface NoteEditorProps {
  content: string;
  onChange: (html: string) => void;
}

const COLORS = [
  { label: 'Default', value: '' },
  { label: 'Red', value: '#ef4444' },
  { label: 'Orange', value: '#f97316' },
  { label: 'Yellow', value: '#eab308' },
  { label: 'Green', value: '#10b981' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Purple', value: '#8b5cf6' },
  { label: 'Pink', value: '#ec4899' }
];

export function NoteEditor({ content, onChange }: NoteEditorProps) {
  const [showColors, setShowColors] = useState(false);
  
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      Underline,
      TextStyle,
      Color,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TiptapLink.configure({
        openOnClick: false,
        autolink: true,
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose dark:prose-invert prose-sm sm:prose-base focus:outline-none max-w-none min-h-[400px]',
      },
    },
  });

  // Update editor content if external content changes and editor hasn't loaded it yet
  // We only do this initially or if we need to force sync, mostly handled by initial load
  useEffect(() => {
    if (editor && content !== editor.getHTML() && editor.getHTML() === '<p></p>') {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  const handlePreventFocusLoss = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  return (
    <div className="flex flex-col h-full w-full relative">
      <div className="flex-1 overflow-y-auto px-6 pb-40">
        <EditorContent editor={editor} className="h-full w-full" />
      </div>

      {/* Formatting Toolbar Container */}
      <div className="fixed bottom-0 left-0 right-0 z-40">
        
        {/* Color Tray */}
        {showColors && (
          <div className="mx-auto max-w-2xl bg-background/95 backdrop-blur-xl border-t border-border/50 p-2 shadow-lg flex items-center gap-2 overflow-x-auto hide-scrollbar">
            {COLORS.map((color) => (
              <button
                key={color.label}
                onMouseDown={handlePreventFocusLoss}
                onClick={() => {
                  if (color.value) {
                    editor.chain().focus().setColor(color.value).run();
                  } else {
                    editor.chain().focus().unsetColor().run();
                  }
                  setShowColors(false);
                }}
                className={`w-8 h-8 rounded-full flex-shrink-0 border-2 transition-transform active:scale-95 ${
                  editor.isActive("textStyle", { color: color.value }) 
                    ? "border-primary scale-110" 
                    : "border-transparent"
                }`}
                style={{ backgroundColor: color.value || 'var(--foreground)' }}
                aria-label={color.label}
              />
            ))}
          </div>
        )}

        {/* Main Toolbar */}
        <div className="bg-background/95 backdrop-blur-xl border-t border-border/50 p-2 sm:p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] pb-safe">
          <div className="max-w-2xl mx-auto overflow-x-auto hide-scrollbar flex items-center gap-1 sm:gap-2">
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("bold") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <Bold className="w-5 h-5" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("italic") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <Italic className="w-5 h-5" />
            </button>

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("underline") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <UnderlineIcon className="w-5 h-5" />
            </button>

            <div className="w-px h-8 bg-border/50 mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => setShowColors(!showColors)}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                showColors || editor.isActive("textStyle") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <Palette className="w-5 h-5" />
            </button>
            
            <div className="w-px h-8 bg-border/50 mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive({ textAlign: 'left' }) ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <AlignLeft className="w-5 h-5" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive({ textAlign: 'center' }) ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <AlignCenter className="w-5 h-5" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive({ textAlign: 'right' }) ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <AlignRight className="w-5 h-5" />
            </button>

            <div className="w-px h-8 bg-border/50 mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("bulletList") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <List className="w-5 h-5" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("orderedList") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <ListOrdered className="w-5 h-5" />
            </button>

            <div className="w-px h-8 bg-border/50 mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => {
                if (editor.isActive('link')) {
                  editor.chain().focus().unsetLink().run();
                } else {
                  const url = window.prompt('Enter URL:');
                  if (url) editor.chain().focus().setLink({ href: url }).run();
                }
              }}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("link") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <LinkIcon className="w-5 h-5" />
            </button>

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={`p-2 sm:p-3 flex-shrink-0 rounded-xl transition-colors ${
                editor.isActive("code") ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary/50"
              }`}
            >
              <Code className="w-5 h-5" />
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}
