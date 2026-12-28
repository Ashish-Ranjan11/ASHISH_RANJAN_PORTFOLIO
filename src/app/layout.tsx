import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../styles/hero.css";
import "../styles/work.css";
import "../styles/stack.css";
import "../styles/experience.css";
import "../styles/perf.css";
import "../styles/badge.css";
import "../styles/footer.css";
import "../styles/theme.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ashish11.vercel.app"),
  title: "Ashish Ranjan, AI Engineer & Creative Designer",
  description: "Portfolio of Ashish Ranjan: deepfake forensics at C-DAC, eye screening, multiplayer netcode and seven more, in a small bookshop you can walk into.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Ashish Ranjan", title: "Ashish Ranjan, AI Engineer & Creative Designer", description: "Come and see what I've built." },
  twitter: { card: "summary_large_image" },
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
