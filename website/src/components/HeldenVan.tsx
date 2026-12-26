"use client";

import { useEffect, useMemo, useState } from "react";
import { extra, gruppe } from "@/lib/katalog";
import { dEuro, dKilo, type Konfiguration, START, summe, VORLAGEN, wende } from "@/lib/konfiguration";
import { VanBuehne } from "./VanBuehne";

const ZIEL = VORLAGEN[1].konfiguration;

/** Baut die Vorlage Stück für Stück auf, so wie es im Konfigurator auch passiert. */
function bauplan(): { titel: string; k: Konfiguration; dPreis: number; dKg: number }[] {
  let k: Konfiguration = { ...START, wahl: { ...START.wahl, lack: ZIEL.wahl.lack, fronten: ZIEL.wahl.fronten } };
  const plan = [{ titel: "Leerer Kastenwagen mit Grundausbau", k, dPreis: 0, dKg: 0 }];
  const weiter = (titel: string, neu: Konfiguration) => {
    const [a, b] = [summe(k), summe(neu)];
    plan.push({ titel, k: neu, dPreis: b.preis - a.preis, dKg: b.kg - a.kg });
    k = neu;
  };
  for (const g of ["bett", "kueche", "bad", "batterie", "solar"] as const) {
    const n = wende(k, { typ: "wahl", gruppe: g, option: ZIEL.wahl[g] }).neu;
    weiter(gruppe(g).optionen.find((o) => o.id === ZIEL.wahl[g])!.name, { ...n, wasser: 0 });
  }
  for (const e of ZIEL.extras) weiter(extra(e).name, wende(k, { typ: "extra", id: e, an: true }).neu);
  return plan;
}

export function HeldenVan() {
  const plan = useMemo(bauplan, []);
  const [live, setLive] = useState(false);
  const [bereit, setBereit] = useState(false);
  const [n, setN] = useState(0);
  const ende = n >= plan.length - 1;

  useEffect(() => {
    // Wer wenig Bewegung oder wenig Daten möchte, behält das Standbild
    const sparsam = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || sparsam) return;
    const t = setTimeout(() => setLive(true), 300);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!bereit || ende) return;
    const t = setTimeout(() => setN(n + 1), n === 0 ? 2400 : 1500);
    return () => clearTimeout(t);
  }, [bereit, n, ende]);

  const s = plan[n];
  return (
    <div className="held-van">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/bilder/fernweh.webp" width={1400} height={880} alt="Aufgeschnittener grüner Kastenwagen mit Sitzgruppe, Küche, Bad, Bett und Solar auf dem Dach" fetchPriority="high" data-weg={bereit || undefined} />
      {live && <VanBuehne konfiguration={s.k} blick="hero" bedienbar={false} beschreibung="Ein leerer Kastenwagen wird Schritt für Schritt zum Camper" aufBereit={() => setBereit(true)} aufFehler={() => { setLive(false); setBereit(false); }} />}
      {bereit && (
        <div className="held-zettel" aria-hidden="true">
          <span key={n}>{s.titel}{n > 0 && <b>{dEuro(s.dPreis)}, {dKilo(s.dKg)}</b>}</span>
        </div>
      )}
      {bereit && ende && <button type="button" className="nochmal" onClick={() => setN(0)}>Nochmal ausbauen</button>}
    </div>
  );
}
