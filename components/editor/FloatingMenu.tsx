"use client";

import { FloatingMenu as TiptapFloatingMenu } from "@tiptap/react/menus";
import { Heading1, Heading2, List, ListOrdered, Quote, Code2 } from "lucide-react";

interface FloatingMenuProps {
  editor: any;
}

const actions = [
  { label: "Heading 1", icon: Heading1, run: (editor: any) => editor.chain().focus().toggleHeading({ level: 1 }).run() },
  { label: "Heading 2", icon: Heading2, run: (editor: any) => editor.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "Bullet list", icon: List, run: (editor: any) => editor.chain().focus().toggleBulletList().run() },
  { label: "Numbered list", icon: ListOrdered, run: (editor: any) => editor.chain().focus().toggleOrderedList().run() },
  { label: "Quote", icon: Quote, run: (editor: any) => editor.chain().focus().toggleBlockquote().run() },
  { label: "Code block", icon: Code2, run: (editor: any) => editor.chain().focus().toggleCodeBlock().run() },
];

export default function FloatingMenu({ editor }: FloatingMenuProps) {
  if (!editor) return null;

  return (
    <TiptapFloatingMenu
      editor={editor}
      shouldShow={({ editor }) => {
        const { $from } = editor.state.selection;
        return editor.isEditable && $from.parent.textContent === "";
      }}
    >
      <div
        role="toolbar"
        aria-label="Insert content block"
        className="flex max-h-[min(70vh,420px)] flex-col gap-1 overflow-y-auto rounded-xl border border-white/10 bg-[#171717] p-1.5 text-white shadow-[0_14px_45px_rgba(0,0,0,0.55)]"
      >
        {actions.map(({ label, icon: Icon, run }) => (
          <button
            key={label}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(editor)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-300 transition hover:bg-white/10 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </TiptapFloatingMenu>
  );
}
