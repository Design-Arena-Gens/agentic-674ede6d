import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agentic YouTube Channel Analyzer",
  description:
    "Reverse engineer profitable YouTube channels with automated footprint analysis, upload cadence insights, and execution-ready strategy.",
  metadataBase: new URL("https://agentic-674ede6d.vercel.app"),
  openGraph: {
    title: "Agentic YouTube Channel Analyzer",
    description:
      "Uncover competitor cadences, breakout videos, and content pillars to make your YouTube channel profitable.",
    url: "https://agentic-674ede6d.vercel.app",
    siteName: "Agentic Channel Analyzer",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Agentic YouTube Channel Analyzer",
    description:
      "Drop competitor channels and instantly get upload cadences, velocity benchmarks, and actionable content pillars.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
