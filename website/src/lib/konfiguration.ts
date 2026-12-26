import {
  AUFLASTUNG, EXTRAS, extra, type ExtraId, FAHRZEUG_KG, GEPAECK_MAX, GRUNDAUSBAU, GRUPPEN, gruppe,
  type GruppenId, PERSON_KG, type SchrittId, TANK_LITER,
} from "./katalog";

export type Klasse = "B" | "C1";
export type Konfiguration = {
  klasse: Klasse;
  wahl: Record<GruppenId, string>;
  extras: ExtraId[];
  personen: number;
  /** Liter Frischwasser an Bord */
  wasser: number;
  /** kg */
  gepaeck: number;
};

/** Grenze in kg, ab der für die jeweilige Klasse Schluss ist. */
export const GRENZE: Record<Klasse, number> = { B: 3500, C1: 4250 };

export const START: Konfiguration = {
  klasse: "B",
  wahl: { fahrzeug: "neu", lack: "weiss", fronten: "birke", bett: "ohne", kueche: "ohne", bad: "ohne", batterie: "ohne", solar: "ohne" },
  extras: [],
  personen: 2,
  wasser: 0,
  gepaeck: 80,
};

export type Vorlage = { id: string; name: string; info: string; konfiguration: Konfiguration };
export const VORLAGEN: Vorlage[] = [
  {
    id: "wochenende",
    name: "Wochenende",
    info: "Freitag los, Sonntag zurück. Schlafen, kochen, leicht bleiben.",
    konfiguration: {
      ...START,
      wahl: { ...START.wahl, bett: "quer", kueche: "kompakt", batterie: "100" },
      extras: ["kuehlschrank", "dachfenster"],
      wasser: 40,
      gepaeck: 60,
    },
  },
  {
    id: "fernweh",
    name: "Wochenlang zu zweit",
    info: "Eigene Dusche, Heizung und genug Strom, um frei zu stehen.",
    konfiguration: {
      ...START,
      wahl: { ...START.wahl, lack: "gruen", fronten: "eiche", bett: "quer", kueche: "voll", bad: "dusche", batterie: "200", solar: "400" },
      extras: ["kuehlschrank", "hochschraenke", "sitzgruppe", "drehsitze", "heizung", "dachfenster"],
      wasser: 100,
      gepaeck: 100,
    },
  },
  {
    id: "familie",
    name: "Familie zu viert",
    info: "Vier Betten, vier Sitze mit Gurt. Beim Bad wird das Gewicht zum Thema.",
    konfiguration: {
      ...START,
      wahl: { ...START.wahl, lack: "gelb", bett: "doppel", kueche: "kompakt", bad: "toilette", batterie: "200", solar: "200" },
      extras: ["kuehlschrank", "sitzgruppe", "drehsitze", "heizung", "dachfenster", "markise"],
      personen: 4,
      wasser: 80,
      gepaeck: 120,
    },
  },
];

export type Posten = { id: string; name: string; preis: number; kg: number; schritt: SchrittId; art: "fahrzeug" | "ausbau" | "reise" };

export function posten(k: Konfiguration): Posten[] {
  const liste: Posten[] = [];
  for (const g of GRUPPEN) {
    const o = g.optionen.find((x) => x.id === k.wahl[g.id])!;
    if (g.id === "fahrzeug") {
      liste.push({
        id: g.id, name: o.id === "neu" ? o.name : "Dein eigener Kastenwagen", preis: o.preis, kg: FAHRZEUG_KG, schritt: g.schritt, art: "fahrzeug",
      });
      if (k.klasse === "C1") liste.push({ ...AUFLASTUNG, schritt: "basis", art: "ausbau" });
      liste.push({ ...GRUNDAUSBAU, schritt: "basis", art: "ausbau" });
    } else if (o.id !== "ohne" && (o.preis > 0 || o.kg > 0)) {
      const name = g.id === "lack" ? `Lack ${o.name}` : g.id === "fronten" ? `Fronten ${o.name}` : g.id === "batterie" ? `Batterie ${o.name}` : o.name;
      liste.push({ id: g.id, name, preis: o.preis, kg: o.kg, schritt: g.schritt, art: "ausbau" });
    }
  }
  for (const e of EXTRAS) if (k.extras.includes(e.id)) liste.push({ id: e.id, name: e.name, preis: e.preis, kg: e.kg, schritt: e.schritt, art: "ausbau" });
  if (k.personen > 1) liste.push({ id: "personen", name: k.personen === 2 ? "1 Person neben Dir" : `${k.personen - 1} Personen neben Dir`, preis: 0, kg: (k.personen - 1) * PERSON_KG, schritt: "reise", art: "reise" });
  if (k.wasser > 0) liste.push({ id: "wasser", name: `${k.wasser} l Frischwasser`, preis: 0, kg: k.wasser, schritt: "reise", art: "reise" });
  if (k.gepaeck > 0) liste.push({ id: "gepaeck", name: "Gepäck und Vorräte", preis: 0, kg: k.gepaeck, schritt: "reise", art: "reise" });
  return liste;
}

export type Summe = { preis: number; kg: number; ausbauKg: number; reiseKg: number; grenze: number; frei: number; zuSchwer: boolean };

export function summe(k: Konfiguration): Summe {
  const s = { preis: 0, kg: 0, ausbauKg: 0, reiseKg: 0 };
  for (const p of posten(k)) {
    s.preis += p.preis;
    s.kg += p.kg;
    if (p.art === "ausbau") s.ausbauKg += p.kg;
    if (p.art === "reise") s.reiseKg += p.kg;
  }
  const grenze = GRENZE[k.klasse];
  return { ...s, grenze, frei: grenze - s.kg, zuSchwer: s.kg > grenze };
}

export const hatTank = (k: Konfiguration) => k.wahl.kueche !== "ohne" || k.wahl.bad === "dusche";
export const maxPersonen = (k: Konfiguration) => (k.extras.includes("sitzgruppe") ? 4 : 2);

export type Aenderung =
  | { typ: "wahl"; gruppe: GruppenId; option: string }
  | { typ: "extra"; id: ExtraId; an: boolean }
  | { typ: "klasse"; klasse: Klasse }
  | { typ: "personen"; wert: number }
  | { typ: "wasser"; wert: number }
  | { typ: "gepaeck"; wert: number }
  | { typ: "alles"; konfiguration: Konfiguration };

const klemme = (n: number, min: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min);

/** Wendet eine Änderung an und zieht Abhängigkeiten nach. Prüft das Gewicht nicht. */
export function wende(k: Konfiguration, a: Aenderung): { neu: Konfiguration; hinweise: string[] } {
  if (a.typ === "alles") return { neu: a.konfiguration, hinweise: [] };
  const neu: Konfiguration = { ...k, wahl: { ...k.wahl }, extras: [...k.extras] };
  const hinweise: string[] = [];
  const hatteTank = hatTank(k);

  if (a.typ === "wahl") neu.wahl[a.gruppe] = a.option;
  if (a.typ === "klasse") neu.klasse = a.klasse;
  if (a.typ === "extra") {
    neu.extras = neu.extras.filter((x) => x !== a.id);
    if (a.an) neu.extras.push(a.id);
  }
  if (a.typ === "personen") neu.personen = klemme(a.wert, 1, maxPersonen(neu));
  if (a.typ === "wasser") neu.wasser = klemme(a.wert, 0, TANK_LITER);
  if (a.typ === "gepaeck") neu.gepaeck = klemme(a.wert, 0, GEPAECK_MAX);

  const verbraucher = neu.extras.filter((x) => extra(x).braucht === "batterie");
  if (neu.wahl.batterie === "ohne" && (verbraucher.length > 0 || neu.wahl.solar !== "ohne")) {
    if (a.typ === "wahl" && a.gruppe === "batterie") {
      const weg = verbraucher.map((x) => extra(x).name);
      if (neu.wahl.solar !== "ohne") weg.push("Solar");
      neu.extras = neu.extras.filter((x) => !verbraucher.includes(x));
      neu.wahl.solar = "ohne";
      hinweise.push(`Ohne Batterie entfällt: ${weg.join(", ")}.`);
    } else {
      neu.wahl.batterie = "100";
      hinweise.push("Dafür brauchst Du eine Batterie. Wir haben 100 Ah dazugelegt.");
    }
  }
  if (neu.personen > maxPersonen(neu)) {
    neu.personen = maxPersonen(neu);
    hinweise.push("Ohne Sitzgruppe gibt es nur zwei Plätze mit Gurt. Wir rechnen jetzt mit zwei Personen.");
  }
  if (!hatTank(neu) && neu.wasser > 0) {
    neu.wasser = 0;
    if (hatteTank) hinweise.push("Ohne Küche und Dusche entfällt auch der Wassertank.");
  } else if (!hatteTank && hatTank(neu) && a.typ === "wahl") {
    neu.wasser = 50;
    hinweise.push("Ein 100-Liter-Wassertank ist dabei. Wir rechnen mit 50 Litern Füllung.");
  }
  return { neu, hinweise };
}

export type Ergebnis =
  | { ok: true; neu: Konfiguration; hinweise: string[]; dPreis: number; dKg: number }
  | { ok: false; zuViel: number; dKg: number; grenze: number };

/**
 * Die Sperre: Wer mit einer Änderung über die Grenze käme und dabei schwerer wird, kommt nicht durch.
 * Leichter werden geht immer, auch aus dem Überladenen heraus. Ein Wechsel der Klasse geht ebenfalls immer.
 */
export function pruefe(k: Konfiguration, a: Aenderung): Ergebnis {
  const { neu, hinweise } = wende(k, a);
  const vorher = summe(k);
  const nachher = summe(neu);
  const dKg = nachher.kg - vorher.kg;
  if (nachher.zuSchwer && dKg > 0 && a.typ !== "klasse") return { ok: false, zuViel: nachher.kg - nachher.grenze, dKg, grenze: nachher.grenze };
  return { ok: true, neu, hinweise, dPreis: nachher.preis - vorher.preis, dKg };
}

/** Was könnte raus, damit `kg` frei werden? Leichteste ausreichende Posten zuerst. */
export function sparVorschlaege(k: Konfiguration, kg: number, ausser?: Aenderung): { name: string; kg: number; aenderung: Aenderung }[] {
  const liste: { name: string; kg: number; aenderung: Aenderung }[] = [];
  const add = (name: string, aenderung: Aenderung) => {
    const gespart = summe(k).kg - summe(wende(k, aenderung).neu).kg;
    if (gespart > 0) liste.push({ name, kg: gespart, aenderung });
  };
  const betrifft = (id: string) => (ausser?.typ === "wahl" && ausser.gruppe === id) || (ausser?.typ === "extra" && ausser.id === id) || ausser?.typ === id;
  if (k.gepaeck >= 40 && !betrifft("gepaeck")) add("Weniger Gepäck", { typ: "gepaeck", wert: Math.max(0, k.gepaeck - Math.max(20, Math.ceil(kg / 10) * 10)) });
  if (k.wasser >= 20 && !betrifft("wasser")) add("Wasser erst am Ziel tanken", { typ: "wasser", wert: 10 });
  for (const id of ["fahrradtraeger", "markise", "klima", "hochschraenke"] as ExtraId[])
    if (k.extras.includes(id) && !betrifft(id)) add(`${extra(id).name} weglassen`, { typ: "extra", id, an: false });
  if (k.wahl.kueche === "voll" && !betrifft("kueche")) add("Kompaktküche statt großer Küche", { typ: "wahl", gruppe: "kueche", option: "kompakt" });
  if (k.wahl.bad === "dusche" && !betrifft("bad")) add("Trenntoilette statt Bad mit Dusche", { typ: "wahl", gruppe: "bad", option: "toilette" });
  if (k.wahl.bett === "doppel" && !betrifft("bett")) add("Querbett statt Doppelstockbett", { typ: "wahl", gruppe: "bett", option: "quer" });
  const reicht = liste.filter((v) => v.kg >= kg).sort((a, b) => a.kg - b.kg);
  const rest = liste.filter((v) => v.kg < kg).sort((a, b) => b.kg - a.kg);
  return [...reicht, ...rest].slice(0, 3);
}

/* ---------- Teilen per Link ---------- */

export function kodiere(k: Konfiguration): string {
  const p = new URLSearchParams();
  p.set("f", k.klasse);
  for (const g of GRUPPEN) p.set(g.id, k.wahl[g.id]);
  if (k.extras.length) p.set("x", k.extras.join("."));
  p.set("p", String(k.personen));
  p.set("w", String(k.wasser));
  p.set("g", String(k.gepaeck));
  return p.toString();
}

/** Liest einen Link und verwirft alles, was der Katalog nicht kennt. */
export function dekodiere(text: string): Konfiguration | null {
  const p = new URLSearchParams(text);
  const vorlage = VORLAGEN.find((v) => v.id === p.get("vorlage"));
  if (vorlage) return vorlage.konfiguration;
  if (!p.has("f")) return null;
  const wahl = { ...START.wahl };
  for (const g of GRUPPEN) {
    const w = p.get(g.id);
    if (w && gruppe(g.id).optionen.some((o) => o.id === w)) wahl[g.id] = w;
  }
  const extras = EXTRAS.map((e) => e.id).filter((id) => (p.get("x") ?? "").split(".").includes(id));
  const k: Konfiguration = { klasse: p.get("f") === "C1" ? "C1" : "B", wahl, extras, personen: 1, wasser: 0, gepaeck: 0 };
  if (wahl.batterie === "ohne" && (wahl.solar !== "ohne" || extras.some((x) => extra(x).braucht === "batterie"))) wahl.batterie = "100";
  k.personen = klemme(Number(p.get("p") ?? 2), 1, maxPersonen(k));
  k.wasser = hatTank(k) ? klemme(Number(p.get("w") ?? 0), 0, TANK_LITER) : 0;
  k.gepaeck = klemme(Number(p.get("g") ?? 0), 0, GEPAECK_MAX);
  return k;
}

/* ---------- Anzeige ---------- */

const zahl = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
export const euro = (n: number) => `${zahl.format(n)} €`;
export const kilo = (n: number) => `${zahl.format(n)} kg`;
const mitVorzeichen = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${zahl.format(Math.abs(n))}`;
export const dEuro = (n: number) => `${mitVorzeichen(n)} €`;
export const dKilo = (n: number) => `${mitVorzeichen(n)} kg`;
