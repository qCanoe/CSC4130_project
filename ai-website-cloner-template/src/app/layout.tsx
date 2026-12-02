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
  title: "Berkeleytime",
  description:
    "Berkeley's online course discovery platform. Berkeleytime is a platform built, maintained, and run by students, just like you. We work hard to simplify and improve the course discovery experience.",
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
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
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
