"use client";

import { useState } from "react";

import AMIButton from "./AMIButton";
import AMIOverlay from "./AMIOverlay";
import { trackEvent } from "@/lib/analytics/track";

export default function AMI() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <AMIButton
        onClick={() => {
          trackEvent("ami_open", { page_path: window.location.pathname });
          setOpen(true);
        }}
      />

      <AMIOverlay
        open={open}
        onClose={() => {
          trackEvent("ami_close", { page_path: window.location.pathname });
          setOpen(false);
        }}
      />
    </>
  );
}