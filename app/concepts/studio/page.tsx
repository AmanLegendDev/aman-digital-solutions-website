import type { Metadata } from "next";
import ThreeDConceptPage from "@/components/experimental/ThreeDConceptPage";

export const metadata: Metadata = { title: "Atelier North — 3D Creative Website Concept | Aman Digital Solutions", description: "An experimental architectural and creative studio homepage concept by Aman Digital Solutions." };
export default function StudioConceptPage() { return <ThreeDConceptPage concept="studio" />; }
