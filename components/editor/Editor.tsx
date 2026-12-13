"use client";

import { useEffect, useState } from "react";

import { EditorContent, useEditor } from "@tiptap/react";
import VideoExtension from "./VideoExtension";
import StarterKit from "@tiptap/starter-kit";

import { Placeholder, CharacterCount } from "@tiptap/extensions";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Youtube from "@tiptap/extension-youtube";
import TextAlign from "@tiptap/extension-text-align";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { TableKit } from "@tiptap/extension-table";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { all, createLowlight } from "lowlight";

import Toolbar from "./Toolbar";
import BubbleMenu from "./BubbleMenu";
import FloatingMenu from "./FloatingMenu";
import CharacterCounter from "./CharacterCounter";
import ReadingTime from "./ReadingTime";
import FullscreenButton from "./FullscreenButton";
import AutosaveBadge from "./AutosaveBadge";

const lowlight = createLowlight(all);

interface EditorProps {
  value?: string;
  onChange?: (html: string) => void;
}

export default function Editor({ value = "", onChange }: EditorProps) {
  const [fullscreen, setFullscreen] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Placeholder.configure({
        placeholder: "Start writing your amazing article...",
      }),
      Highlight,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      Image,
      Youtube.configure({ controls: true, nocookie: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: true } }),
      CharacterCount.configure({ limit: 50000 }),
      VideoExtension,
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "editor-content min-h-[500px] focus:outline-none",
      },
    },
    onUpdate({ editor }) {
      onChange?.(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;

    const currentHTML = editor.getHTML();

    if (value !== currentHTML && value !== undefined) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="min-h-[550px] rounded-3xl border border-white/[0.08] bg-[#0B0B0B] p-8">
        <div className="animate-pulse text-sm text-neutral-500">
          Loading editor...
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-[9999] overflow-auto bg-[#080808] p-4 sm:p-8"
          : ""
      }
    >
      <div className="overflow-visible rounded-3xl border border-white/[0.08] bg-[#0B0B0B] shadow-2xl shadow-black/40">
        <Toolbar editor={editor} />
        <BubbleMenu editor={editor} />
        <FloatingMenu editor={editor} />

        <div className="min-h-[550px] border-y border-white/[0.08] bg-[#0D0D0D] p-6 sm:p-8">
          <EditorContent editor={editor} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] bg-[#101010] px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <CharacterCounter editor={editor} />
            <AutosaveBadge />
            <ReadingTime editor={editor} />
          </div>

          <FullscreenButton
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
          />
        </div>
      </div>
    </div>
  );
}
