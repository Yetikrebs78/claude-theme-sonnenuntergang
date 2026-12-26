import type { Metadata } from "next";

export const metadata: Metadata = { title: "Datenschutz", robots: { index: false } };
export default function Seite() {
  return (
    <div className="band"><div className="innen schmal textseite">
      <h1>Datenschutz</h1>
      <p className="warnung"><span>Muster: Der Text beschreibt, was diese Website technisch tut. Er ersetzt keine rechtlich geprüfte Datenschutzerklärung.</span></p>
      <h2>Konfigurator</h2>
      <p>Deine Zusammenstellung wird nur in Deinem Browser gespeichert (lokaler Speicher) und steht in der Adresszeile, damit Du sie teilen kannst. Sie enthält keine Angaben zu Deiner Person.</p>
      <h2>Anfrageformular</h2>
      <p>Name, E-Mail, Telefon und Nachricht werden beim Absenden an den Server übertragen und dort geprüft. In dieser Demo werden sie weder gespeichert noch weitergegeben.</p>
      <h2>Cookies und fremde Dienste</h2>
      <p>Die Seite setzt keine Cookies, zählt keine Besuche und lädt nichts von fremden Servern. Schriften, Bilder und das 3D-Modell kommen von derselben Adresse wie die Seite selbst.</p>
      <h2>Noch zu ergänzen</h2>
      <p>Verantwortliche Stelle, Hosting-Anbieter und Server-Protokolle, Rechtsgrundlagen, Speicherdauer und Deine Rechte nach der DSGVO.</p>
    </div></div>
  );
}
