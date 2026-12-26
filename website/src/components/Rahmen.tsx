"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function Marke() {
  return (
    <svg viewBox="0 0 64 34" width="50" height="27" aria-hidden="true">
      <path d="M3 26V20c0-2 1-3 3-3.600L13 14 20 5.500C21.500 3.700 23.500 3 26 3h31c2.500 0 4 1.500 4 4v19z" fill="#fff" />
      <path d="M16.500 14.500 21.500 8.300c.6-.8 1.300-1.100 2.300-1.100h1.700v7.300z" fill="#10202e" />
      <rect x="29" y="7" width="28" height="13.500" rx="2" fill="#0d3f78" stroke="#f5c400" strokeWidth="2.200" />
      <circle cx="14.500" cy="26.500" r="5.200" fill="#10202e" /><circle cx="14.500" cy="26.500" r="2" fill="#fff" />
      <circle cx="47.500" cy="26.500" r="5.200" fill="#10202e" /><circle cx="47.500" cy="26.500" r="2" fill="#fff" />
    </svg>
  );
}

const ZIELE = [
  ["/#vorlagen", "Beispiele"],
  ["/#gewicht", "3,5 Tonnen"],
  ["/#ablauf", "Ablauf"],
  ["/#fragen", "Fragen"],
] as const;

export function Kopf() {
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  useEffect(() => setOffen(false), [pfad]);
  return (
    <header className="kopf" data-offen={offen} onKeyDown={(e) => e.key === "Escape" && setOffen(false)}>
      <Link href="/" className="logo" aria-label="Wandelkasten, zur Startseite"><Marke /><span>Wandelkasten</span></Link>
      <button type="button" className="menue-knopf" aria-expanded={offen} aria-controls="menue" onClick={() => setOffen(!offen)}>{offen ? "Schließen" : "Menü"}</button>
      <nav id="menue" aria-label="Hauptmenü" onClick={(e) => (e.target as HTMLElement).closest("a") && setOffen(false)}>
        {ZIELE.map(([href, name]) => <Link key={href} href={href}>{name}</Link>)}
        {pfad !== "/konfigurator" && <Link href="/konfigurator" className="knopf klein">Van konfigurieren</Link>}
      </nav>
    </header>
  );
}

export function Fuss() {
  return (
    <footer className="fuss">
      <div className="fuss-innen">
        <div>
          <p className="fuss-name"><Marke />Wandelkasten</p>
          <p>Wir bauen Kastenwagen zu Campern aus.</p>
        </div>
        <p>
          Musterweg 1, 20095 Hamburg<br />
          <a href="tel:+494066969123">040 66969 123</a><br />
          <a href="mailto:moin@wandelkasten.example">moin@wandelkasten.example</a>
        </p>
        <nav aria-label="Weitere Seiten">
          <Link href="/konfigurator">Konfigurator</Link>
          <Link href="/anfrage">Anfrage</Link>
          <Link href="/impressum">Impressum</Link>
          <Link href="/datenschutz">Datenschutz</Link>
        </nav>
      </div>
      <p className="fuss-notiz">Wandelkasten ist ein erfundener Betrieb. Adresse, Preise und Gewichte sind Beispielwerte.</p>
    </footer>
  );
}
