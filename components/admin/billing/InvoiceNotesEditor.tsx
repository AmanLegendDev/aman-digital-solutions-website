"use client";

import TiptapEditor from "@/components/editor/TiptapEditor";

/** Billing uses the same full-featured editor as the rest of the ADS admin. */
export default function InvoiceNotesEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  return <TiptapEditor value={value} onChange={onChange} />;
}
