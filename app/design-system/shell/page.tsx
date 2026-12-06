import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShellPreview } from "./preview";

export const metadata: Metadata = {
  title: "App frame - SchoolHub design system",
  robots: { index: false, follow: false },
};

// The signed-in frame with a sample account, so the layout can be checked without a backend.
// ?as=staff|parent|student picks the account and ?path= the page it highlights.
export default async function ShellPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string; path?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { as = "staff", path = "/dashboard/academics/attendance" } = await searchParams;
  return <ShellPreview as={as} path={path} />;
}
