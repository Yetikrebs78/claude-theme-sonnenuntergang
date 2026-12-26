import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum", robots: { index: false } };
export default function Seite() {
  return (
    <div className="band"><div className="innen schmal textseite">
      <h1>Impressum</h1>
      <p className="warnung"><span>Muster: Wandelkasten gibt es nicht. Vor einem echten Einsatz gehören hier die Angaben Deines Betriebs hin, rechtlich geprüft.</span></p>
      <h2>Anbieter</h2>
      <p>Wandelkasten (erfundener Betrieb)<br />Musterweg 1<br />20095 Hamburg</p>
      <h2>Kontakt</h2>
      <p>Telefon: 040 66969 123<br />E-Mail: moin@wandelkasten.example</p>
      <h2>Noch zu ergänzen</h2>
      <p>Rechtsform und Vertretung, Handelsregister oder Handwerksrolle, zuständige Kammer, Umsatzsteuer-Identifikationsnummer, verantwortliche Person für den Inhalt.</p>
    </div></div>
  );
}
