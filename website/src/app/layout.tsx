import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Fuss, Kopf } from "@/components/Rahmen";
import "./globals.css";

const text = localFont({
  src: [
    { path: "./fonts/barlow-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/barlow-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/barlow-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-text",
  display: "swap",
});
const titel = localFont({
  src: [
    { path: "./fonts/barlow-semi-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/barlow-semi-condensed-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-titel",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Wandelkasten: Kastenwagen zum Camper ausbauen", template: "%s | Wandelkasten" },
  description: "Stell Dir Deinen Camper-Ausbau in 3D zusammen. Preis und Gewicht laufen mit, und bei 3,5 Tonnen sagen wir Stopp.",
  openGraph: { locale: "de_DE", type: "website", siteName: "Wandelkasten", images: [{ url: "/bilder/vorschau.jpg", width: 1200, height: 630, alt: "Aufgeschnittener Kastenwagen mit Küche, Bad und Bett" }] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1560b0" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={`${text.variable} ${titel.variable}`} data-scroll-behavior="smooth">
      <body>
        <a className="sprung" href="#inhalt">Zum Inhalt springen</a>
        <Kopf />
        <main id="inhalt">{children}</main>
        <Fuss />
      </body>
    </html>
  );
}
