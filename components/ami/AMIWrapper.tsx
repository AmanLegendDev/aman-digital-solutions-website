"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const AMI = dynamic(() => import("@/components/ami/AMI"), { ssr: false });

export default function AMIWrapper() {
  const pathname = usePathname();
  const isAdminArea = pathname === "/login" || pathname.startsWith("/admin");

  if (isAdminArea || pathname === "/anish-tailor") return null;

  return <AMI />;
}
