import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignSystemPreview } from "./preview";

export const metadata: Metadata = {
  title: "Design system - SchoolHub",
  robots: { index: false, follow: false },
};

// A workbench for building screens: every shared piece in components/ui, in each state.
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DesignSystemPreview />;
}
