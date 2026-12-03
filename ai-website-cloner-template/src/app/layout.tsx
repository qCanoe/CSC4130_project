import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BerkeleytimeShell } from "@/components/sites/berkeleytime/BerkeleytimeShell";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PlanPlayground · CUHK-SZ Course Planning Workspace",
  description:
    "PlanPlayground (CSC4130 Team 4) helps CUHK-SZ undergraduates preview course sections on their real weekly timetable, resolve overlaps with locked compulsory classes, compare options, and prepare for SIS registration.",
  icons: {
    icon: "/sites/berkeleytime/favicon.png",
    apple: "/sites/berkeleytime/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <body
        data-theme="light"
        className="h-full overflow-hidden bg-[var(--background-color)] text-[var(--heading-color)] font-sans"
        suppressHydrationWarning
      >
        <BerkeleytimeShell>{children}</BerkeleytimeShell>
      </body>
    </html>
  );
}
