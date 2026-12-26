"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AUFLASTUNG, EXTRAS, extra, GEPAECK_MAX, GRUPPEN, gruppe, type Option, SCHRITTE, type SchrittId, TANK_LITER } from "@/lib/katalog";
import {
  type Aenderung, dekodiere, dEuro, dKilo, euro, hatTank, kilo, kodiere, type Konfiguration, maxPersonen, posten, pruefe, sparVorschlaege, START, summe, VORLAGEN,
} from "@/lib/konfiguration";
import { Schild } from "./Schild";
import { type BuehnenGriff, VanBuehne } from "./VanBuehne";
import { PreisGewicht, Waage } from "./Waage";

type Seite = SchrittId | "uebersicht";
const SEITEN: { id: Seite; titel: string }[] = [...SCHRITTE, { id: "uebersicht", titel: "Übersicht" }];
const SPEICHER = "wandelkasten-konfiguration";

type Meldung = { nr: number; titel: string; dPreis: number; dKg: number; hinweise: string[] };

function nameVon(a: Aenderung): string {
  switch (a.typ) {
    case "wahl": {
      const o = gruppe(a.gruppe).optionen.find((x) => x.id === a.option)!;
      return o.id === "ohne" ? `${gruppe(a.gruppe).titel} entfernt` : o.name;
    }
    case "extra": return a.an ? extra(a.id).name : `${extra(a.id).name} entfernt`;
    case "klasse": return a.klasse === "C1" ? "Führerschein C1, Auflastung auf 4,25 t" : "Führerschein B, 3,5 t";
    case "personen": return a.wert === 1 ? "Du fährst allein" : `${a.wert} Personen an Bord`;
    case "wasser": return "Frischwasser";
    case "gepaeck": return "Gepäck";
    case "alles": return "Neue Auswahl geladen";
  }
}

export function Konfigurator() {
  const [k, setK] = useState<Konfiguration>(START);
  const [geladen, setGeladen] = useState(false);
  const [seite, setSeite] = useState<Seite>("basis");
  const [auf, setAuf] = useState(true);
  const [meldung, setMeldung] = useState<Meldung | null>(null);
  const [sperre, setSperre] = useState<Aenderung | null>(null);
  const [kopiert, setKopiert] = useState<"" | "ja" | "nein">("");
  const verlauf = useRef<{ k: Konfiguration; typ: string }[]>([]);
  const [zurueckMoeglich, setZurueckMoeglich] = useState(false);
  const griff = useRef<BuehnenGriff>(null);
  const tafel = useRef<HTMLDivElement>(null);
  const nr = useRef(0);

  // Beim Öffnen: erst der Link, dann der letzte Stand auf diesem Gerät
  useEffect(() => {
    let gespeichert: string | null = null;
    try { gespeichert = localStorage.getItem(SPEICHER); } catch { /* privater Modus */ }
    const start = dekodiere(location.search) ?? (gespeichert ? dekodiere(gespeichert) : null);
    if (start) setK(start);
    setGeladen(true);
  }, []);
  useEffect(() => {
    if (!geladen) return;
    const text = kodiere(k);
    try { localStorage.setItem(SPEICHER, text); } catch { /* privater Modus */ }
    // Safari erlaubt nur wenige Adresswechsel pro Sekunde, deshalb gebündelt
    const t = setTimeout(() => history.replaceState(history.state, "", `?${text}`), 350);
    return () => clearTimeout(t);
  }, [k, geladen]);
  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), meldung.hinweise.length ? 6500 : 3200);
    return () => clearTimeout(t);
  }, [meldung]);

  const uebernehme = useCallback((vorher: Konfiguration, neu: Konfiguration, typ: string) => {
    const v = verlauf.current;
    // Reglerbewegungen zählen als ein Schritt
    if (!(["wasser", "gepaeck"].includes(typ) && v.at(-1)?.typ === typ)) v.push({ k: vorher, typ });
    if (v.length > 60) v.shift();
    setZurueckMoeglich(true);
    setK(neu);
  }, []);

  const aendere = useCallback((a: Aenderung) => {
    const r = pruefe(k, a);
    if (!r.ok) { setSperre(a); return false; }
    uebernehme(k, r.neu, a.typ);
    setMeldung({ nr: ++nr.current, titel: nameVon(a), dPreis: r.dPreis, dKg: r.dKg, hinweise: r.hinweise });
    return true;
  }, [k, uebernehme]);

  const rueckgaengig = () => {
    const letzter = verlauf.current.pop();
    if (letzter) setK(letzter.k);
    setZurueckMoeglich(verlauf.current.length > 0);
    setMeldung(null);
  };

  const gehe = useCallback((s: Seite) => {
    setSeite(s);
    const t = tafel.current;
    if (!t) return;
    // Desktop: Tafel scrollt selbst. Handy: Seite so weit zurück, dass der Schritt oben beginnt.
    if (t.scrollHeight > t.clientHeight + 4 && getComputedStyle(t).overflowY !== "visible") t.scrollTo({ top: 0 });
    else {
      const oben = t.getBoundingClientRect().top + scrollY - (document.querySelector(".konf-oben")?.getBoundingClientRect().height ?? 0);
      if (scrollY > oben) scrollTo({ top: oben });
    }
  }, []);

  const s = summe(k);
  const i = SEITEN.findIndex((x) => x.id === seite);
  const schritt = SCHRITTE.find((x) => x.id === seite);
  const beschreibung = useMemo(
    () => `3D-Modell: aufgeschnittener Kastenwagen mit ${posten(k).filter((p) => p.art === "ausbau").map((p) => p.name).join(", ")}`, [k]);

  const teile = async () => {
    const url = `${location.origin}${location.pathname}?${kodiere(k)}`;
    try { await navigator.clipboard.writeText(url); setKopiert("ja"); } catch { setKopiert("nein"); }
    setTimeout(() => setKopiert(""), 4000);
  };
  const bild = () => {
    const daten = griff.current?.foto();
    if (!daten) return;
    const a = document.createElement("a");
    a.href = daten;
    a.download = "mein-wandelkasten.png";
    a.click();
  };

  return (
    <div className="konf">
      <h1 className="nur-vorlesen">Camper-Konfigurator</h1>
      <div className="konf-oben">
        <section className="konf-buehne" aria-label="3D-Ansicht">
          <VanBuehne ref={griff} konfiguration={k} blick={seite === "uebersicht" ? "gesamt" : seite} auf={auf} beschreibung={beschreibung} aufSchritt={gehe} />
          <div className="ansicht" role="group" aria-label="Ansicht steuern">
            <button type="button" onClick={() => griff.current?.drehe(-35)} aria-label="Nach links drehen"><Pfeil d="M15 5 8 12l7 7" /></button>
            <button type="button" onClick={() => griff.current?.drehe(35)} aria-label="Nach rechts drehen"><Pfeil d="m9 5 7 7-7 7" /></button>
            <button type="button" onClick={() => griff.current?.zoome(0.8)} aria-label="Näher heran"><Pfeil d="M12 5v14M5 12h14" /></button>
            <button type="button" onClick={() => griff.current?.zoome(1.25)} aria-label="Weiter weg"><Pfeil d="M5 12h14" /></button>
            <button type="button" className="text" onClick={() => griff.current?.blick("gesamt")}>Ganzer Van</button>
            <button type="button" className="text" aria-pressed={!auf} onClick={() => setAuf(!auf)}>{auf ? "Wand schließen" : "Aufschneiden"}</button>
          </div>
          <div className="meldung-platz" aria-live="polite">
            {meldung && (
              <div className="meldung" key={meldung.nr}>
                <p><strong>{meldung.titel}</strong><span>{dEuro(meldung.dPreis)}</span><span>{dKilo(meldung.dKg)}</span></p>
                {meldung.hinweise.map((h) => <p key={h} className="hinweis">{h}</p>)}
              </div>
            )}
          </div>
        </section>
        <section className="konf-werte" aria-label="Preis und Gewicht">
          <PreisGewicht k={k} />
          <Waage k={k} />
        </section>
      </div>

      <section className="konf-tafel" ref={tafel} aria-label="Ausstattung wählen">
        <nav className="schritte" aria-label="Schritte">
          <ol>
            {SEITEN.map((x) => (
              <li key={x.id}>
                <button type="button" aria-current={x.id === seite ? "step" : undefined}
                  onClick={() => gehe(x.id)}>{x.titel}</button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="konf-inhalt">
          {s.zuSchwer && (
            <p className="warnung" role="alert">
              <Schild tonnen={k.klasse === "B" ? "3,5" : "4,25"} />
              <span>Für Klasse {k.klasse} ist der Van um <strong>{kilo(-s.frei)}</strong> zu schwer. Nimm etwas heraus{k.klasse === "B" ? " oder wechsle zu C1" : ""}.</span>
            </p>
          )}
          {schritt && <h2>{schritt.frage}</h2>}
          {seite === "basis" && <Fuehrerschein k={k} aendere={aendere} />}
          {schritt && GRUPPEN.filter((g) => g.schritt === seite).map((g) => (
            <Wahl key={g.id} titel={g.titel} einzeln={GRUPPEN.filter((x) => x.schritt === seite).length === 1 && seite !== "basis"}>
              {g.optionen.map((o) => (
                <Karte key={o.id} k={k} o={o} typ="radio" name={g.id} an={k.wahl[g.id] === o.id}
                  aenderung={{ typ: "wahl", gruppe: g.id, option: o.id }} aendere={aendere} />
              ))}
            </Wahl>
          ))}
          {schritt && EXTRAS.some((e) => e.schritt === seite) && (
            <Wahl titel={seite === "wohnen" ? "Ausstattung" : "Dazu"} einzeln={seite === "wohnen"}>
              {EXTRAS.filter((e) => e.schritt === seite).map((e) => {
                const an = k.extras.includes(e.id);
                return <Karte key={e.id} k={k} o={e} typ="checkbox" name={e.id} an={an} aenderung={{ typ: "extra", id: e.id, an: !an }} aendere={aendere} />;
              })}
            </Wahl>
          )}
          {seite === "reise" && <Beladung k={k} aendere={aendere} setze={uebernehme} />}
          {seite === "uebersicht" && (
            <Uebersicht k={k} gehe={gehe} aendere={aendere}>
              <div className="teilen">
                <button type="button" className="knopf leise" onClick={teile}>Link kopieren</button>
                <button type="button" className="knopf leise" onClick={bild}>Bild speichern</button>
                <button type="button" className="knopf leise" onClick={() => aendere({ typ: "alles", konfiguration: START }) && gehe("basis")}>Neu anfangen</button>
                <p role="status">{kopiert === "ja" ? "Link kopiert." : kopiert === "nein" ? "Kopieren hat nicht geklappt. Der Link steht auch oben in der Adresszeile." : ""}</p>
              </div>
            </Uebersicht>
          )}
        </div>

        <div className="weiter">
          <button type="button" className="knopf leise" onClick={rueckgaengig} disabled={!zurueckMoeglich}>Rückgängig</button>
          {i > 0 && <button type="button" className="knopf leise" onClick={() => gehe(SEITEN[i - 1].id)}>Zurück</button>}
          {seite !== "uebersicht" ? (
            <button type="button" className="knopf" onClick={() => gehe(SEITEN[i + 1].id)}>Weiter: {SEITEN[i + 1].titel}</button>
          ) : s.zuSchwer ? (
            <button type="button" className="knopf" disabled>Erst leichter werden</button>
          ) : (
            <Link className="knopf" href={`/anfrage?${kodiere(k)}`}>Unverbindlich anfragen</Link>
          )}
        </div>
      </section>

      {sperre && (
        <Sperre k={k} a={sperre} zu={() => setSperre(null)}
          loese={(aenderungen) => {
            // Entlastung anwenden und danach den ursprünglichen Wunsch erneut versuchen
            let stand = k;
            for (const a of aenderungen) { const r = pruefe(stand, a); if (r.ok) stand = r.neu; }
            const r = pruefe(stand, sperre);
            const ziel = r.ok ? r.neu : stand;
            uebernehme(k, ziel, "loesung");
            const [x, y] = [summe(k), summe(ziel)];
            setMeldung({ nr: ++nr.current, titel: r.ok ? nameVon(sperre) : "Etwas leichter", dPreis: y.preis - x.preis, dKg: y.kg - x.kg, hinweise: r.ok ? r.hinweise : [] });
            if (r.ok) setSperre(null);
          }} />
      )}
    </div>
  );
}

function Pfeil({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

function Wahl({ titel, einzeln, children }: { titel: string; einzeln?: boolean; children: ReactNode }) {
  return <fieldset className="wahl"><legend className={einzeln ? "nur-vorlesen" : undefined}>{titel}</legend>{children}</fieldset>;
}

function Karte({ k, o, typ, name, an, aenderung, aendere }: {
  k: Konfiguration; o: Option; typ: "radio" | "checkbox"; name: string; an: boolean; aenderung: Aenderung; aendere: (a: Aenderung) => boolean;
}) {
  const r = typ === "radio" && an ? null : pruefe(k, aenderung);
  const zu = r !== null && !r.ok && !an;
  return (
    <label className="karte" data-zu={zu || undefined}>
      <input type={typ} name={name} value={o.id} checked={an} onChange={() => aendere(aenderung)} />
      {o.farbe ? <span className="farbe" style={{ background: o.farbe }} /> : <span className="haken" aria-hidden="true" />}
      <span className="karte-text">
        <strong>{o.name}</strong>
        <small>{o.info}</small>
        {zu && r && !r.ok && <small className="zu"><Schild tonnen={k.klasse === "B" ? "3,5" : "4,25"} />Passt nicht mehr, {kilo(r.zuViel)} zu viel</small>}
      </span>
      <span className="karte-zahlen">
        <b>{o.preis ? euro(o.preis) : o.id === "ohne" || o.id === "eigen" ? "" : "inklusive"}</b>
        {o.kg > 0 && <span>{kilo(o.kg)}</span>}
      </span>
    </label>
  );
}

function Fuehrerschein({ k, aendere }: { k: Konfiguration; aendere: (a: Aenderung) => boolean }) {
  return (
    <Wahl titel="Dein Führerschein">
      <div className="klassen">
        {([["B", "Klasse B", "Schluss bei 3,5 t"], ["C1", "C1 oder alte Klasse 3", `Bis 4,25 t, Auflastung ${euro(AUFLASTUNG.preis)}`]] as const).map(([id, name, info]) => (
          <label key={id} className="klasse">
            <input type="radio" name="klasse" value={id} checked={k.klasse === id} onChange={() => aendere({ typ: "klasse", klasse: id })} />
            <Schild tonnen={id === "B" ? "3,5" : "4,25"} />
            <span><strong>{name}</strong><small>{info}</small></span>
          </label>
        ))}
      </div>
    </Wahl>
  );
}

function Beladung({ k, aendere, setze }: { k: Konfiguration; aendere: (a: Aenderung) => boolean; setze: (v: Konfiguration, n: Konfiguration, typ: string) => void }) {
  const max = maxPersonen(k);
  const frei = Math.max(0, summe(k).frei);
  const regler = (typ: "wasser" | "gepaeck", titel: string, info: string, einheit: string, ende: number, aus: boolean) => {
    const wert = k[typ];
    const deckel = Math.min(ende, wert + frei);
    return (
      <div className="regler" data-aus={aus || undefined}>
        <label htmlFor={`regler-${typ}`}>{titel}<output htmlFor={`regler-${typ}`}>{wert} {einheit}</output></label>
        <input id={`regler-${typ}`} type="range" min={0} max={ende} step={5} value={wert} disabled={aus} aria-valuetext={`${wert} ${einheit}`}
          style={{ "--wert": `${(wert / ende) * 100}%`, "--deckel": `${(deckel / ende) * 100}%` } as React.CSSProperties}
          onChange={(e) => {
            // Der Regler bleibt an der Grenze stehen
            const n = Math.min(Number(e.target.value), Math.max(wert, deckel));
            if (n !== wert) setze(k, { ...k, [typ]: n }, typ);
          }} />
        <small>{info}</small>
        {!aus && deckel < ende && wert >= deckel - 4 && <small className="zu"><Schild tonnen={k.klasse === "B" ? "3,5" : "4,25"} />Hier ist Schluss, mehr trägt der Van nicht.</small>}
      </div>
    );
  };
  return (
    <>
      <Wahl titel="Personen mit Dir">
        <div className="personen">
          {[1, 2, 3, 4].map((n) => (
            <label key={n} data-aus={n > max || undefined}>
              <input type="radio" name="personen" value={n} checked={k.personen === n} disabled={n > max} onChange={() => aendere({ typ: "personen", wert: n })} />
              <span>{n}</span>
            </label>
          ))}
        </div>
        <small>{max < 4 ? "Für drei oder vier brauchst Du die Sitzgruppe aus „Wohnen“. " : ""}Jede weitere Person zählt mit 75 kg, Du selbst steckst schon im Leergewicht.</small>
      </Wahl>
      {regler("wasser", "Frischwasser", hatTank(k) ? "Ein Liter wiegt ein Kilo. Tanken kannst Du auch am Ziel." : "Einen Tank gibt es mit Küche oder Dusche.", "l", TANK_LITER, !hatTank(k))}
      {regler("gepaeck", "Gepäck und Vorräte", "Kleidung, Geschirr, Essen, Gasflasche, Campingstühle.", "kg", GEPAECK_MAX, false)}
    </>
  );
}

function Uebersicht({ k, gehe, aendere, children }: { k: Konfiguration; gehe: (s: Seite) => void; aendere: (a: Aenderung) => boolean; children: ReactNode }) {
  const s = summe(k);
  const liste = posten(k);
  const leer = liste.filter((p) => p.art === "ausbau").length <= 1;
  return (
    <>
      <h2>Dein Van auf einen Blick</h2>
      {leer && (
        <div className="leer">
          <p>Noch ist viel Platz. Du kannst auch mit einem fertigen Beispiel anfangen:</p>
          {VORLAGEN.map((v) => <button key={v.id} type="button" className="knopf leise" onClick={() => aendere({ typ: "alles", konfiguration: v.konfiguration })}>{v.name}</button>)}
        </div>
      )}
      <table className="posten">
        <thead><tr><th scope="col">Posten</th><th scope="col">Preis</th><th scope="col">Gewicht</th></tr></thead>
        <tbody>
          {liste.map((p) => (
            <tr key={p.id}>
              <th scope="row"><button type="button" onClick={() => gehe(p.schritt)} title={`${p.name} ändern`}>{p.name}</button></th>
              <td>{p.preis ? euro(p.preis) : p.art === "fahrzeug" ? euro(0) : "–"}</td><td>{p.kg ? kilo(p.kg) : "–"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">Zusammen</th><td>{euro(s.preis)}</td><td className={s.zuSchwer ? "rot" : undefined}>{kilo(s.kg)}</td></tr></tfoot>
      </table>
      <p className="klein">Preise inklusive Mehrwertsteuer. Alle Preise und Gewichte sind Beispielwerte.</p>
      {children}
    </>
  );
}

function Sperre({ k, a, zu, loese }: { k: Konfiguration; a: Aenderung; zu: () => void; loese: (a: Aenderung[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  const r = pruefe(k, a);
  if (r.ok) return null;
  const grenze = k.klasse === "B" ? "3,5" : "4,25";
  const mitC1 = k.klasse === "B" ? pruefe({ ...k, klasse: "C1" }, a) : null;
  return (
    <dialog ref={ref} className="sperre-dialog" aria-labelledby="sperre-titel" onCancel={(e) => { e.preventDefault(); zu(); }} onClick={(e) => e.target === ref.current && zu()}>
      <div>
        <Schild tonnen={grenze} className="sperre-schild" />
        <h2 id="sperre-titel">Bei {grenze} t ist Schluss</h2>
        <p>
          {nameVon(a)}: Das sind {kilo(r.dKg)} mehr. Damit wäre Dein Van <strong>{kilo(r.zuViel)}</strong> zu schwer
          {k.klasse === "B" ? " für den normalen Führerschein (Klasse B)." : " für das verstärkte Fahrwerk."}
        </p>
        <h3>So passt es wieder</h3>
        <ul>
          {sparVorschlaege(k, r.zuViel, a).map((v) => (
            <li key={v.name}><button type="button" onClick={() => loese([v.aenderung])}><span>{v.name}</span><b>{dKilo(-v.kg)}</b></button></li>
          ))}
          {mitC1?.ok && (
            <li><button type="button" onClick={() => loese([{ typ: "klasse", klasse: "C1" }])}><span>Ich habe C1 oder die alte Klasse 3</span><b>{dEuro(AUFLASTUNG.preis)}</b></button></li>
          )}
        </ul>
        <button type="button" className="knopf" onClick={zu}>So lassen, wie es ist</button>
      </div>
    </dialog>
  );
}
