"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { type AnfrageDaten, type Fehler, pruefeAnfrage, TERMINE } from "@/lib/anfrage";
import { dekodiere, euro, kilo, kodiere, type Konfiguration, posten, summe } from "@/lib/konfiguration";
import { Waage } from "./Waage";

export function Anfrage() {
  const [k, setK] = useState<Konfiguration | null>(null);
  const [geladen, setGeladen] = useState(false);
  const [fehler, setFehler] = useState<Fehler>({});
  const [stand, setStand] = useState<"offen" | "sendet" | "kaputt">("offen");
  const [fertig, setFertig] = useState<{ nummer: string; name: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const dank = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let text = location.search;
    if (!dekodiere(text)) try { text = localStorage.getItem("wandelkasten-konfiguration") ?? ""; } catch { /* privater Modus */ }
    setK(dekodiere(text));
    setGeladen(true);
  }, []);
  useEffect(() => { if (fertig) { dank.current?.focus(); scrollTo({ top: 0 }); } }, [fertig]);

  async function sende(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const daten: AnfrageDaten = {
      name: String(f.get("name")), email: String(f.get("email")), telefon: String(f.get("telefon")), termin: String(f.get("termin")),
      nachricht: String(f.get("nachricht")), einverstanden: f.get("einverstanden") === "on", konfiguration: k ? kodiere(k) : "",
    };
    const zeige = (x: Fehler) => {
      setFehler(x);
      setStand("offen");
      const erstes = Object.keys(x)[0];
      if (erstes) form.current?.querySelector<HTMLElement>(`[name="${erstes}"]`)?.focus();
    };
    const p = pruefeAnfrage(daten);
    if (!p.ok) return zeige(p.fehler);
    setFehler({});
    setStand("sendet");
    try {
      const antwort = await fetch("/api/anfrage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) });
      const r = await antwort.json();
      if (antwort.status === 422) return zeige(r.fehler);
      if (!antwort.ok) throw new Error(String(antwort.status));
      setFertig({ nummer: r.nummer, name: daten.name });
    } catch {
      setStand("kaputt");
    }
  }

  if (fertig) return (
    <div className="schmal">
      <h1 ref={dank} tabIndex={-1}>Danke, {fertig.name}!</h1>
      <p className="vorspann">Deine Anfrage hat die Nummer <strong>{fertig.nummer}</strong>.</p>
      <p>Wandelkasten ist ein erfundener Betrieb. Deine Angaben wurden geprüft, aber weder gespeichert noch verschickt, und es meldet sich niemand bei Dir.</p>
      <p className="knopfreihe"><Link href="/konfigurator" className="knopf">Zurück zum Konfigurator</Link></p>
    </div>
  );

  const s = k && summe(k);
  return (
    <div className="anfrage">
      <form ref={form} onSubmit={sende} noValidate>
        <h1>Anfrage zu Deinem Van</h1>
        <p className="vorspann">Unverbindlich und kostenlos. Deine Zusammenstellung hängt automatisch an.</p>
        <Feld name="name" titel="Name" fehler={fehler.name}><input id="name" name="name" autoComplete="name" required aria-describedby="name-f" aria-invalid={!!fehler.name} /></Feld>
        <Feld name="email" titel="E-Mail" fehler={fehler.email}><input id="email" name="email" type="email" autoComplete="email" inputMode="email" required aria-describedby="email-f" aria-invalid={!!fehler.email} /></Feld>
        <Feld name="telefon" titel="Telefon (wenn Du magst)" fehler={fehler.telefon}><input id="telefon" name="telefon" type="tel" autoComplete="tel" aria-describedby="telefon-f" aria-invalid={!!fehler.telefon} /></Feld>
        <Feld name="termin" titel="Wann soll es losgehen?" fehler={fehler.termin}>
          <select id="termin" name="termin" defaultValue="" required aria-describedby="termin-f" aria-invalid={!!fehler.termin}>
            <option value="" disabled>Bitte wählen</option>
            {TERMINE.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Feld>
        <Feld name="nachricht" titel="Was sollten wir noch wissen?"><textarea id="nachricht" name="nachricht" rows={5} maxLength={3000} placeholder="Zum Beispiel Körpergröße, Hund, Surfbretter" /></Feld>
        <Feld name="einverstanden" fehler={fehler.einverstanden}>
          <label className="zustimmung"><input type="checkbox" name="einverstanden" aria-describedby="einverstanden-f" aria-invalid={!!fehler.einverstanden} /><span>Ich habe die <Link href="/datenschutz">Datenschutzhinweise</Link> gelesen und bin einverstanden, dass Ihr mich zu dieser Anfrage kontaktiert.</span></label>
        </Feld>
        {fehler.konfiguration && <p className="fehler" role="alert">{fehler.konfiguration} <Link href="/konfigurator">Zum Konfigurator</Link></p>}
        {stand === "kaputt" && <p className="fehler" role="alert">Das hat gerade nicht geklappt. Deine Eingaben sind noch da, bitte versuch es noch einmal.</p>}
        <button className="knopf gross" disabled={stand === "sendet"}>{stand === "sendet" ? "Wird gesendet …" : "Anfrage senden"}</button>
      </form>

      <aside aria-label="Deine Zusammenstellung">
        {k && s ? (
          <>
            <h2>Dein Van</h2>
            <ul>{posten(k).map((p) => <li key={p.id}><span>{p.name}</span><span>{p.preis ? euro(p.preis) : kilo(p.kg)}</span></li>)}</ul>
            <dl><div><dt>Preis</dt><dd>{euro(s.preis)}</dd></div><div><dt>Gewicht</dt><dd>{kilo(s.kg)}</dd></div></dl>
            <Waage k={k} />
            <Link href={`/konfigurator?${kodiere(k)}`} className="knopf leise">Noch etwas ändern</Link>
          </>
        ) : geladen ? (
          <>
            <h2>Noch kein Van dabei</h2>
            <p>Stell ihn zuerst zusammen, dann können wir Dir ein passendes Angebot machen.</p>
            <Link href="/konfigurator" className="knopf">Van konfigurieren</Link>
          </>
        ) : <p>Deine Zusammenstellung wird geladen …</p>}
      </aside>
    </div>
  );
}

function Feld({ name, titel, fehler, children }: { name: string; titel?: string; fehler?: string; children: ReactNode }) {
  return (
    <div className="feld">
      {titel && <label htmlFor={name}>{titel}</label>}
      {children}
      <span id={`${name}-f`} className="fehler">{fehler}</span>
    </div>
  );
}
