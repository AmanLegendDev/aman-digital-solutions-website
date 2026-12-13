"use client";

import { BubbleMenu as TiptapBubbleMenu } from "@tiptap/react/menus";
import { Bold, Italic, Underline, Highlighter, Link2, Unlink } from "lucide-react";

interface BubbleMenuProps {
  editor: any;
}

const buttonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-300 transition hover:bg-white/10 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]";

export default function BubbleMenu({ editor }: BubbleMenuProps) {
  if (!editor) return null;

  const toggleClass = (active: boolean) =>
    active
      ? "bg-[#FFC400]/15 text-[#FFC400]"
      : "text-neutral-300 hover:bg-white/10 hover:text-[#FFC400]";

  const applyLink = () => {
    const previousUrl = editor.getAttributes("link").href || "https://";
    const url = window.prompt("Enter link URL", previousUrl);

    if (url === null) return;

    const trimmed = url.trim();

    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    try {
      const parsed = new URL(trimmed);
      if (!["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)) {
        window.alert("Use a valid HTTP, HTTPS, email or phone link.");
        return;
      }

      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: trimmed })
        .run();
    } catch {
      window.alert("Enter a valid URL, including https://.");
    }
  };

  return (
    <TiptapBubbleMenu
      editor={editor}
      options={{ placement: "top", offset: 10 }}
    >
      <div
        role="toolbar"
        aria-label="Text selection formatting"
        className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#171717] p-1.5 text-white shadow-[0_14px_45px_rgba(0,0,0,0.55)]"
      >
        <button type="button" aria-label="Bold" title="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()} className={`${buttonClass} ${toggleClass(editor.isActive("bold"))}`}>
          <Bold size={16} />
        </button>
        <button type="button" aria-label="Italic" title="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()} className={`${buttonClass} ${toggleClass(editor.isActive("italic"))}`}>
          <Italic size={16} />
        </button>
        <button type="button" aria-label="Underline" title="Underline" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleUnderline().run()} className={`${buttonClass} ${toggleClass(editor.isActive("underline"))}`}>
          <Underline size={16} />
        </button>
        <button type="button" aria-label="Highlight" title="Highlight" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleHighlight().run()} className={`${buttonClass} ${toggleClass(editor.isActive("highlight"))}`}>
          <Highlighter size={16} />
        </button>
        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-white/10" />
        <button type="button" aria-label="Add or edit link" title="Add or edit link" onMouseDown={(event) => event.preventDefault()} onClick={applyLink} className={`${buttonClass} ${toggleClass(editor.isActive("link"))}`}>
          <Link2 size={16} />
        </button>
        {editor.isActive("link") && (
          <button type="button" aria-label="Remove link" title="Remove link" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()} className={buttonClass}>
            <Unlink size={16} />
          </button>
        )}
      </div>
    </TiptapBubbleMenu>
  );
}
