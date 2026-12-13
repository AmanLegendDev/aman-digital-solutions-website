import type { Metadata } from "next";
import ImmersiveADSExperience from "@/components/experimental/ImmersiveADSExperience";

export const metadata: Metadata = {
  title: "Immersive Digital Experience | Aman Digital Solutions",
  description: "Explore an experimental, scroll-driven digital experience by Aman Digital Solutions.",
};

export default function SignatureConceptPage() {
  return <ImmersiveADSExperience />;
}
