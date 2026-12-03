
"use client";

import { useRef, useState } from "react";

import type { ChangeEvent, FormEvent } from "react";
import type { Editor } from "@tiptap/react";

import {
  ImagePlus,
  Loader2,
  Video,
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";

interface MediaUploaderProps {
  editor: Editor | null;
  type: "image" | "video";
}

export default function MediaUploader({
  editor,
  type,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const altInputRef = useRef<HTMLInputElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");

  const isImage = type === "image";

  function resetInput() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function closeImageDialog() {
    if (uploading) return;

    setPendingFile(null);
    setAltText("");
    resetInput();
  }

  async function uploadMedia(file: File, imageAlt?: string) {
    const currentEditor = editor;

    if (!currentEditor || currentEditor.isDestroyed) {
      window.alert("Editor is not available. Please try again.");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("file", file);

      const endpoint = isImage
        ? "/api/upload/image"
        : "/api/upload/media";

      if (!isImage) {
        formData.append("type", "video");
      }

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.url) {
        throw new Error(
          data.error || "Media upload failed."
        );
      }

      // IMAGE: Save the alt text inside the Tiptap image node.
      if (isImage) {
        if (!imageAlt?.trim()) {
          throw new Error("Image alt text is required.");
        }

        if (currentEditor.isDestroyed) {
          throw new Error("The editor is no longer available.");
        }

        const inserted = currentEditor
          .chain()
          .focus()
          .setImage({
            src: data.url,
            alt: imageAlt.trim(),
          })
          .run();

        if (!inserted) {
          throw new Error("Could not insert the image into the editor.");
        }

        setPendingFile(null);
        setAltText("");

        return;
      }

      // VIDEO: Preserve the existing video upload behaviour.
      if (currentEditor.isDestroyed) {
        throw new Error("The editor is no longer available.");
      }

      const inserted = currentEditor
        .chain()
        .focus()
        .insertContent({
          type: "video",
          attrs: {
            src: data.url,
            poster: data.thumbnailUrl ?? null,
          },
        })
        .run();

      if (!inserted) {
        throw new Error("Could not insert the video into the editor.");
      }
    } catch (error) {
      console.error("MEDIA_UPLOAD_ERROR:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Media upload failed. Please try again."
      );
    } finally {
      setUploading(false);
      resetInput();
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (isImage) {
      setPendingFile(file);
      setAltText("");

      // Reset allows selecting the same file again.
      resetInput();

      requestAnimationFrame(() => {
        altInputRef.current?.focus();
      });

      return;
    }

    void uploadMedia(file);
  }

  function handleImageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!pendingFile || uploading) return;

    const cleanAltText = altText.trim();

    if (!cleanAltText) {
      altInputRef.current?.focus();
      return;
    }

    void uploadMedia(pendingFile, cleanAltText);
  }

  return (
    <>
      {/* Toolbar button */}
      <button
        type="button"
        title={
          uploading
            ? "Uploading..."
            : isImage
              ? "Add image"
              : "Add video"
        }
        aria-label={isImage ? "Add image" : "Add video"}
        disabled={uploading || !editor || editor.isDestroyed}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="
          inline-flex h-9 w-9 shrink-0 items-center justify-center
          rounded-lg border border-transparent
          text-neutral-400 transition-all duration-150
          hover:border-white/[0.08]
          hover:bg-white/[0.05]
          hover:text-[#FFC400]
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#FFC400]/70
          disabled:cursor-not-allowed disabled:opacity-40
        "
      >
        {uploading ? (
          <Loader2 size={17} className="animate-spin" />
        ) : isImage ? (
          <ImagePlus size={17} strokeWidth={1.8} />
        ) : (
          <Video size={17} strokeWidth={1.8} />
        )}
      </button>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        hidden
        type="file"
        accept={
          isImage
            ? "image/jpeg,image/png,image/webp,image/avif"
            : "video/mp4,video/webm,video/quicktime"
        }
        onChange={handleChange}
      />

      {/* Image details dialog */}
      {isImage && pendingFile && (
        <div
          className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            bg-black/75 p-4 backdrop-blur-sm
          "
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeImageDialog();
            }
          }}
        >
        <div
  role="dialog"
  aria-modal="true"
  aria-labelledby="image-dialog-title"
  className="
    relative w-full max-w-md
    overflow-hidden rounded-2xl
    border border-white/10
    bg-[#111111] p-5
    shadow-2xl shadow-black/50
  "
>
            {/* Close button */}
            <button
              type="button"
              aria-label="Close image dialog"
              disabled={uploading}
              onClick={closeImageDialog}
              className="
                absolute right-4 top-4
                rounded-lg p-2
                text-neutral-500
                transition hover:bg-white/10
                hover:text-white
                disabled:opacity-40
              "
            >
              <X size={18} />
            </button>

            {/* Heading */}
            <div className="mb-5 flex items-center gap-3">
              <div
                className="
                  flex h-11 w-11 items-center justify-center
                  rounded-xl border border-[#FFC400]/20
                  bg-[#FFC400]/10 text-[#FFC400]
                "
              >
                <ImageIcon size={21} />
              </div>

              <div>
                <h2
                  id="image-dialog-title"
                  className="text-base font-semibold text-white"
                >
                  Add Image Details
                </h2>

                <p className="text-xs text-neutral-500">
                  Describe your image for accessibility and SEO.
                </p>
              </div>
            </div>

            {/* Selected file */}
            <div
              className="
                mb-5 flex items-center gap-3
                rounded-xl border border-white/[0.08]
                bg-white/[0.03] p-3
              "
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-neutral-400">
                <ImageIcon size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {pendingFile.name}
                </p>

                <p className="text-xs text-neutral-500">
                  {(pendingFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>

              <CheckCircle2
                size={18}
                className="shrink-0 text-emerald-400"
              />
            </div>

            {/* Alt text field */}
            <div className="mb-2">
              <label
                htmlFor="image-alt-text"
                className="mb-2 block text-sm font-medium text-neutral-200"
              >
                Image Alt Text
                <span className="ml-1 text-red-400">*</span>
              </label>

              <input
                ref={altInputRef}
                id="image-alt-text"
                type="text"
                value={altText}
                onChange={(event) => setAltText(event.target.value)}
                placeholder="Describe what is visible in this image..."
                required
                maxLength={250}
                disabled={uploading}
                className="
                  h-11 w-full rounded-xl
                  border border-white/10
                  bg-[#080808] px-3
                  text-sm text-white
                  outline-none transition
                  placeholder:text-neutral-600
                  focus:border-[#FFC400]/60
                  focus:ring-2 focus:ring-[#FFC400]/10
                  disabled:opacity-50
                "
              />

              <div className="mt-2 flex items-start justify-between gap-3">
                <p className="text-xs leading-5 text-neutral-500">
                  Explain the image naturally. Avoid keyword stuffing.
                </p>

                <span className="shrink-0 text-xs tabular-nums text-neutral-500">
                  {altText.length}/250
                </span>
              </div>
            </div>

            {/* Accessibility note */}
            <div className="mb-5 rounded-xl border border-[#FFC400]/10 bg-[#FFC400]/[0.04] p-3">
              <p className="text-xs leading-5 text-neutral-400">
                <span className="font-semibold text-[#FFC400]">
                  Why is this required?
                </span>{" "}
                Alt text helps screen readers understand images and gives
                search engines useful image context.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={closeImageDialog}
                className="
                  rounded-xl border border-white/10
                  px-4 py-2.5 text-sm font-medium
                  text-neutral-400 transition
                  hover:bg-white/[0.05] hover:text-white
                  disabled:opacity-40
                "
              >
                Cancel
              </button>

             
<button
  type="button"
  onClick={() => {
    if (!pendingFile || uploading) return;

    const cleanAltText = altText.trim();

    if (!cleanAltText) {
      altInputRef.current?.focus();
      return;
    }

    void uploadMedia(pendingFile, cleanAltText);
  }}
  disabled={uploading || !altText.trim()}
  className="
    group inline-flex items-center justify-center gap-2.5
    rounded-xl bg-[#FFC400]
    px-5 py-3 text-sm font-bold
    text-black shadow-lg shadow-[#FFC400]/10
    transition-all duration-200
    hover:-translate-y-0.5
    hover:bg-[#FFD34D]
    hover:shadow-[#FFC400]/20
    active:translate-y-0
    disabled:cursor-not-allowed
    disabled:opacity-50
    disabled:hover:translate-y-0
  "
>
  {uploading ? (
    <>
      <Loader2 size={17} className="animate-spin" />
      Inserting...
    </>
  ) : (
    <>
      <ImagePlus
        size={17}
        strokeWidth={2.2}
        className="transition-transform group-hover:scale-110"
      />
      Insert Image
    </>
  )}
</button>

            </div>
          </div>
        </div>
      )}
    </>
  );
}
