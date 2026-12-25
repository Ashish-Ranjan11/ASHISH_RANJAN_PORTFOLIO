import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../styles/hero.css";
import "../styles/spiral.css";
import "../styles/stack.css";
import "../styles/wallet.css";
import "../styles/perf.css";
import "../styles/badge.css";
import "../styles/footer.css";
import "../styles/theme.css";

export const metadata: Metadata = {
  title: "Ashish Ranjan",
  description:
    "Ashish Ranjan, CSE undergrad at SMIT, East Sikkim ('28) and ex-AI Research & Development intern at C-DAC India (MeitY). Selected projects, 2024 to present.",
  openGraph: { title: "Ashish Ranjan", description: "Selected projects by Ashish Ranjan, 2024 to present." },
};
export const viewport: Viewport = { themeColor: "#050507" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/archivo-wdth.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/jbm-400.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
