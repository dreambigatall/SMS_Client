import type { Metadata } from "next";
import { Carlito } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

// Calibri is a Microsoft font we can't serve; most Windows/Office machines
// have it. Carlito (same metrics) fills in elsewhere and is only downloaded
// when Calibri is missing.
const carlito = Carlito({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-carlito",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "SchoolHub - Streamline your school operations",
  description:
    "Roles, invites, student records, and approvals — built for principals, staff, and families on one secure workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${carlito.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-full flex flex-col font-sans"
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
