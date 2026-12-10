"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

// The chat assistant is not needed for first paint, so it is loaded
// after hydration instead of being part of the initial JavaScript.
const AMI = dynamic(() => import("@/components/ami/AMI"), {
  ssr: false,
});

export default function AMIWrapper() {
  const pathname = usePathname();

  if (pathname === "/anish-tailor") {
    return null;
  }

  return <AMI />;
}
