import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BerkeleytimeShell } from "@/components/sites/berkeleytime/BerkeleytimeShell";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("bt-theme");var r=t==="dark"?"dark":t==="system"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):"light";document.body.setAttribute("data-theme",r);}catch(e){}})();`;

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
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <BerkeleytimeShell>{children}</BerkeleytimeShell>
      </body>
    </html>
  );
}
