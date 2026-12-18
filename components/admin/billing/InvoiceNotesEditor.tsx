"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, ListOrdered, Quote, Undo2, Redo2 } from "lucide-react";

export default function InvoiceNotesEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit],
    content: value || "",
    editorProps: { attributes: { class: "invoice-notes-canvas", "aria-label": "Invoice notes editor" } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== (value || "")) editor.commands.setContent(value || "", { emitUpdate: false });
  }, [editor, value]);

  const tool = "grid h-8 w-8 place-items-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-[#FFC400] disabled:opacity-30";
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0A0D11]">
      <div className="flex flex-wrap items-center gap-1 border-b border-white/10 px-2 py-2">
        <button type="button" aria-label="Bold" className={tool} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={15}/></button>
        <button type="button" aria-label="Italic" className={tool} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={15}/></button>
        <button type="button" aria-label="Bullet list" className={tool} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={15}/></button>
        <button type="button" aria-label="Numbered list" className={tool} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={15}/></button>
        <button type="button" aria-label="Quote" className={tool} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={15}/></button>
        <span className="mx-1 h-5 w-px bg-white/10"/>
        <button type="button" aria-label="Undo" className={tool} disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={15}/></button>
        <button type="button" aria-label="Redo" className={tool} disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={15}/></button>
        <span className="ml-auto pr-2 text-[10px] text-white/30">Rich text</span>
      </div>
      <EditorContent editor={editor} className="invoice-notes-editor"/>
    </div>
  );
}
