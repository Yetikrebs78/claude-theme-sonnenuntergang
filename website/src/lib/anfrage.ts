import { dekodiere, summe } from "./konfiguration";

export type AnfrageDaten = { name: string; email: string; telefon: string; termin: string; nachricht: string; einverstanden: boolean; konfiguration: string };
export type Fehler = Partial<Record<keyof AnfrageDaten, string>>;
export const TERMINE = ["So bald wie möglich", "In den nächsten sechs Monaten", "Nächstes Jahr", "Ich schaue mich erst um"];

/** Dieselbe Prüfung läuft im Browser und auf dem Server. */
export function pruefeAnfrage(roh: unknown): { ok: true; daten: AnfrageDaten; preis: number; kg: number } | { ok: false; fehler: Fehler } {
  const r = (typeof roh === "object" && roh !== null ? roh : {}) as Record<string, unknown>;
  const text = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const daten: AnfrageDaten = {
    name: text(r.name, 120), email: text(r.email, 200), telefon: text(r.telefon, 40), termin: text(r.termin, 60),
    nachricht: text(r.nachricht, 3000), einverstanden: r.einverstanden === true, konfiguration: text(r.konfiguration, 1000),
  };
  const fehler: Fehler = {};
  if (daten.name.length < 2) fehler.name = "Wie heißt Du?";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(daten.email)) fehler.email = "Bitte gib eine gültige E-Mail-Adresse an.";
  if (daten.telefon && !/^[+\d][\d\s/()-]{5,}$/.test(daten.telefon)) fehler.telefon = "Diese Nummer sieht unvollständig aus.";
  if (!TERMINE.includes(daten.termin)) fehler.termin = "Bitte wähle einen Zeitraum.";
  if (!daten.einverstanden) fehler.einverstanden = "Ohne Deine Zustimmung dürfen wir die Anfrage nicht bearbeiten.";
  const k = dekodiere(daten.konfiguration);
  if (!k) fehler.konfiguration = "Zu dieser Anfrage gehört noch kein Van. Stell ihn zuerst im Konfigurator zusammen.";
  else if (summe(k).zuSchwer) fehler.konfiguration = "Dieser Van ist zu schwer für Deinen Führerschein. Bitte nimm im Konfigurator etwas heraus.";
  if (Object.keys(fehler).length || !k) return { ok: false, fehler };
  const s = summe(k);
  return { ok: true, daten, preis: s.preis, kg: s.kg };
}
