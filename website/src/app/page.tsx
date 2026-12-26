import Link from "next/link";
import { HeldenVan } from "@/components/HeldenVan";
import { Schild } from "@/components/Schild";
import { Waage } from "@/components/Waage";
import { AUFLASTUNG, FAHRZEUG_KG } from "@/lib/katalog";
import { euro, kilo, summe, VORLAGEN } from "@/lib/konfiguration";

const ABLAUF = [
  ["Zusammenstellen", "Du planst Deinen Van im Konfigurator und schickst uns den Stand. Fehlt etwas, schreibst Du es dazu."],
  ["Besprechen", "Wir gehen die Liste mit Dir durch, messen nach und machen ein festes Angebot. Auf Wunsch kommst Du zum Probesitzen vorbei."],
  ["Bauen", "Wir dämmen, verkabeln, schreinern und bauen ein. Du bekommst Bilder aus der Werkstatt."],
  ["Wiegen und abholen", "Zum Schluss rollt der Van auf die Waage und zur Abnahme. Du fährst mit einem eingetragenen Wohnmobil vom Hof."],
];

const FRAGEN = [
  ["Kann ich meinen eigenen Kastenwagen mitbringen?", "Ja. Wähle im ersten Schritt „Du bringst Deinen mit“, dann rechnet der Konfigurator nur den Ausbau. Das 3D-Modell zeigt einen 6,36 Meter langen Wagen mit Hochdach. Bei anderen Längen passen wir die Möbel im Gespräch an."],
  ["Warum lässt mich der Konfigurator manches nicht auswählen?", "Weil der Van sonst mehr als 3,5 Tonnen wiegen würde. Du siehst dann, um wie viel Kilo es nicht passt und was Du stattdessen weglassen kannst. Mit C1 oder der alten Klasse 3 verschiebst Du die Grenze auf 4,25 Tonnen."],
  ["Was steckt im Leergewicht?", `Wir rechnen mit ${kilo(FAHRZEUG_KG)}: das Fahrzeug, ein voller Tank und 75 kg für Dich am Steuer. Grundausbau, Möbel, Mitreisende, Wasser und Gepäck kommen obendrauf.`],
  ["Sind Preis und Gewicht verbindlich?", "Nein, es sind Beispielwerte zur Orientierung. Verbindlich wird es erst mit einem Angebot, und das genaue Gewicht zeigt die Waage."],
  ["Kann ich meine Planung speichern?", "Dein Stand bleibt auf Deinem Gerät erhalten. In der Übersicht kannst Du außerdem einen Link kopieren und ihn weiterschicken."],
];

export default function Start() {
  return (
    <>
      <section className="held">
        <div className="held-text">
          <h1>Dein Kastenwagen wird zum Camper.</h1>
          <p>Such Dir Küche, Dusche, Bett und Solar aus und sieh in 3D zu, wie sich der Van füllt. Preis und Gewicht laufen mit.</p>
          <p className="knopfreihe">
            <Link href="/konfigurator" className="knopf gross">Van konfigurieren</Link>
            <a href="#vorlagen" className="knopf gross leise">Beispiele ansehen</a>
          </p>
        </div>
        <HeldenVan />
      </section>

      <section className="band" id="vorlagen">
        <div className="innen">
          <h2>Drei Vans, mit denen Du anfangen kannst</h2>
          <p className="vorspann">Jedes Beispiel lässt sich im Konfigurator öffnen und umbauen. Die Balken zeigen, wie viel Zuladung schon weg ist, mit Personen, Wasser und Gepäck.</p>
          <div className="vorlagen">
            {VORLAGEN.map((v) => {
              const s = summe(v.konfiguration);
              return (
                <article key={v.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/bilder/${v.id}.webp`} width={1400} height={880} loading="lazy" alt={`Aufgeschnittener Kastenwagen, Beispiel ${v.name}`} />
                  <h3><Link href={`/konfigurator?vorlage=${v.id}`}>{v.name}</Link></h3>
                  <p>{v.info}</p>
                  <Waage k={v.konfiguration} kompakt />
                  <dl>
                    <div><dt>Mit neuem Fahrzeug</dt><dd>{euro(s.preis)}</dd></div>
                    <div><dt>Noch frei</dt><dd>{kilo(s.frei)}</dd></div>
                  </dl>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band grenze-band" id="gewicht">
        <div className="innen grenze-raster">
          <Schild tonnen="3,5" className="grenze-schild" />
          <div>
            <h2>Mit Klasse B ist bei 3,5 Tonnen Schluss</h2>
            <p className="vorspann">Das gilt für alles zusammen: Fahrzeug, Möbel, Wasser, Gepäck und Mitreisende. Von 3.500 kg bleiben nach dem leeren Kastenwagen noch {kilo(3500 - FAHRZEUG_KG)} übrig. Deshalb wiegt der Konfigurator jeden Schrank mit und sperrt, was nicht mehr passt.</p>
            <dl className="klassen-liste">
              <div><dt>Klasse B</dt><dd>Wohnmobile bis 3,5 t zulässiger Gesamtmasse</dd></div>
              <div><dt>Klasse C1</dt><dd>Bis 7,5 t. Wir lasten Deinen Van für {euro(AUFLASTUNG.preis)} auf 4,25 t auf</dd></div>
              <div><dt>Alte Klasse 3</dt><dd>Vor 1999 gemacht? Dann darfst Du in der Regel auch bis 7,5 t fahren</dd></div>
            </dl>
            <p className="klein">Die EU hat 2025 beschlossen, dass Klasse B mit Zusatzqualifikation künftig für Wohnmobile bis 4,25 t reichen soll. Solange Deutschland das nicht umgesetzt hat, rechnen wir mit 3,5 t. Was in Deinem Führerschein steht, prüfst Du am besten bei Deiner Führerscheinstelle.</p>
          </div>
        </div>
      </section>

      <section className="band" id="ablauf">
        <div className="innen">
          <h2>So läuft Dein Ausbau</h2>
          <ol className="ablauf">
            {ABLAUF.map(([t, p]) => <li key={t}><h3>{t}</h3><p>{p}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="band hell" id="fragen">
        <div className="innen fragen">
          <h2>Häufige Fragen</h2>
          <div>
            {FRAGEN.map(([f, a]) => <details key={f}><summary>{f}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="band schluss">
        <div className="innen">
          <h2>Noch ist der Van leer.</h2>
          <Link href="/konfigurator" className="knopf gross">Jetzt ausbauen</Link>
        </div>
      </section>
    </>
  );
}
