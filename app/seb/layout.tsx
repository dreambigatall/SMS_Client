import { SebShell } from "@/components/seb/seb-shell";
import type { ReactNode } from "react";

export default function SebLayout({ children }: { children: ReactNode }) {
  return <SebShell>{children}</SebShell>;
}
