import Link from "next/link";

export default function NichtGefunden() {
  return (
    <div className="band"><div className="innen schmal">
      <h1>Hier steht kein Van.</h1>
      <p className="vorspann">Die Seite gibt es nicht oder nicht mehr.</p>
      <p className="knopfreihe"><Link href="/" className="knopf">Zur Startseite</Link><Link href="/konfigurator" className="knopf leise">Zum Konfigurator</Link></p>
    </div></div>
  );
}
