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
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background shadow-sm">
        
        {/* Color Tray */}
        {showColors && (
          <div className="mx-auto max-w-2xl bg-card border-b border-border p-2 flex items-center gap-2 overflow-x-auto hide-scrollbar">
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
                className={`w-7 h-7 rounded-[6px] flex-shrink-0 border transition-transform active:scale-95 ${
                  editor.isActive("textStyle", { color: color.value }) 
                    ? "border-foreground scale-105" 
                    : "border-border"
                }`}
                style={{ backgroundColor: color.value || 'var(--foreground)' }}
                aria-label={color.label}
              />
            ))}
          </div>
        )}

        {/* Main Toolbar */}
        <div className="p-2 sm:p-3 pb-safe bg-background">
          <div className="max-w-2xl mx-auto overflow-x-auto hide-scrollbar flex items-center gap-1">
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("bold") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Bold"
            >
              <Bold className="w-4 h-4" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("italic") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Italic"
            >
              <Italic className="w-4 h-4" />
            </button>

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("underline") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Underline"
            >
              <UnderlineIcon className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => setShowColors(!showColors)}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                showColors || editor.isActive("textStyle") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Colors"
            >
              <Palette className="w-4 h-4" />
            </button>
            
            <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive({ textAlign: 'left' }) ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Align left"
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive({ textAlign: 'center' }) ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Align center"
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive({ textAlign: 'right' }) ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Align right"
            >
              <AlignRight className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("bulletList") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Bullet list"
            >
              <List className="w-4 h-4" />
            </button>
            
            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("orderedList") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Numbered list"
            >
              <ListOrdered className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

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
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("link") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Link"
            >
              <LinkIcon className="w-4 h-4" />
            </button>

            <button
              onMouseDown={handlePreventFocusLoss}
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={`p-2 flex-shrink-0 rounded-[8px] transition-colors ${
                editor.isActive("code") ? "bg-foreground text-background font-semibold" : "text-foreground hover:bg-secondary"
              }`}
              aria-label="Code block"
            >
              <Code className="w-4 h-4" />
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}
