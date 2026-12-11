import type { Metadata } from "next";
import { DM_Serif_Display, Inter } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const editorialFont = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const uiFont = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Make My Marriage",
    template: "%s | Make My Marriage",
  },
  description: "Plan your wedding together, with a thoughtful shared space for every detail.",
  applicationName: "Make My Marriage",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${editorialFont.variable} ${uiFont.variable} app-shell`}>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
