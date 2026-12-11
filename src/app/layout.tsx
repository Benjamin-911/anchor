import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anchor — find your way back to the syllabus",
  description:
    "Anchor notices when you drift off your syllabus, works out what you missed, and builds a short catch-up plan. No account. Your data stays on your device.",
  applicationName: "Anchor",
  formatDetection: { telephone: false },
  appleWebApp: {
    capable: true,
    title: "Anchor",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
