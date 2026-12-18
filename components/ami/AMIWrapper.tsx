"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const AMI = dynamic(() => import("@/components/ami/AMI"), { ssr: false });

export default function AMIWrapper() {
  const pathname = usePathname();
  const isAdminArea = pathname === "/login" || pathname.startsWith("/admin");
  const isClientBillPage = pathname.startsWith("/bill/");

  // Keep the shared invoice experience distraction-free and client-facing.
  if (isAdminArea || isClientBillPage || pathname === "/anish-tailor") return null;

  return <AMI />;
}
