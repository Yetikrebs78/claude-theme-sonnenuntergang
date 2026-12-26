import { describe, expect, it } from "vitest";
import { EXTRAS, GRUPPEN } from "@/lib/katalog";
import { dekodiere, GRENZE, kodiere, type Konfiguration, posten, pruefe, sparVorschlaege, START, summe, VORLAGEN, wende } from "@/lib/konfiguration";

const voll: Konfiguration = {
  ...START,
  wahl: { fahrzeug: "neu", lack: "gelb", fronten: "eiche", bett: "doppel", kueche: "voll", bad: "dusche", batterie: "400", solar: "400" },
  extras: EXTRAS.map((e) => e.id),
  personen: 4, wasser: 100, gepaeck: 100,
};

describe("Summen", () => {
  it("rechnet den Startzustand", () => {
    expect(summe(START)).toMatchObject({ preis: 39900 + 9800, kg: 2250 + 190 + 75 + 80, frei: 905, zuSchwer: false });
  });
  it("Posten ergeben die Summe", () => {
    const p = posten(voll);
    expect(p.reduce((s, x) => s + x.kg, 0)).toBe(summe(voll).kg);
    expect(p.reduce((s, x) => s + x.preis, 0)).toBe(summe(voll).preis);
  });
  it("Vorlagen bleiben unter 3,5 t", () => {
    for (const v of VORLAGEN) expect(summe(v.konfiguration).zuSchwer, v.id).toBe(false);
  });
});

describe("Sperre bei 3,5 t", () => {
  it("alles zusammen passt nicht mit Klasse B, wohl aber mit C1", () => {
    expect(summe(voll).kg).toBeGreaterThan(GRENZE.B);
    expect(summe({ ...voll, klasse: "C1" }).zuSchwer).toBe(false);
  });
  it("genau 3.500 kg sind erlaubt, 3.501 nicht", () => {
    const k = { ...START, gepaeck: 0 };
    const basis = summe(k).kg;
    const g = { ...GRENZE };
    GRENZE.B = basis + 100;
    expect(pruefe(k, { typ: "gepaeck", wert: 100 }).ok).toBe(true);
    const r = pruefe(k, { typ: "gepaeck", wert: 101 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.zuViel).toBe(1);
    GRENZE.B = g.B;
  });
  it("kein Weg über einzelne Klicks führt mit Klasse B über die Grenze", () => {
    let k: Konfiguration = START;
    let gesperrt = 0;
    const versuche = (a: Parameters<typeof pruefe>[1]) => {
      const r = pruefe(k, a);
      if (r.ok) k = r.neu; else gesperrt++;
      expect(summe(k).kg).toBeLessThanOrEqual(3500);
    };
    for (const g of GRUPPEN) for (const o of g.optionen) versuche({ typ: "wahl", gruppe: g.id, option: o.id });
    for (const e of EXTRAS) versuche({ typ: "extra", id: e.id, an: true });
    versuche({ typ: "personen", wert: 4 });
    versuche({ typ: "wasser", wert: 100 });
    versuche({ typ: "gepaeck", wert: 300 });
    expect(gesperrt).toBeGreaterThan(0);
  });
  it("aus dem Überladenen heraus darf man leichter werden, nicht schwerer", () => {
    expect(pruefe(voll, { typ: "extra", id: "dachfenster", an: false }).ok).toBe(true);
    expect(pruefe(voll, { typ: "gepaeck", wert: 101 }).ok).toBe(false);
  });
  it("Vorschläge machen wirklich leichter", () => {
    const v = sparVorschlaege(voll, 40);
    expect(v.length).toBeGreaterThan(0);
    for (const x of v) expect(summe(voll).kg - summe(wende(voll, x.aenderung).neu).kg).toBe(x.kg);
  });
});

describe("Abhängigkeiten", () => {
  it("Solar bringt eine Batterie mit, ohne Batterie fällt Solar weg", () => {
    const a = wende(START, { typ: "wahl", gruppe: "solar", option: "200" });
    expect(a.neu.wahl.batterie).toBe("100");
    const b = wende(a.neu, { typ: "wahl", gruppe: "batterie", option: "ohne" });
    expect(b.neu.wahl.solar).toBe("ohne");
    expect(b.hinweise).toHaveLength(1);
  });
  it("ohne Sitzgruppe höchstens zwei Personen", () => {
    expect(wende(START, { typ: "personen", wert: 4 }).neu.personen).toBe(2);
    expect(wende(voll, { typ: "extra", id: "sitzgruppe", an: false }).neu.personen).toBe(2);
  });
  it("Wasser nur mit Tank", () => {
    const k = wende(START, { typ: "wahl", gruppe: "kueche", option: "kompakt" }).neu;
    expect(k.wasser).toBe(50);
    expect(wende(k, { typ: "wahl", gruppe: "kueche", option: "ohne" }).neu.wasser).toBe(0);
  });
});

describe("Teilen-Link", () => {
  it("Hin und zurück ergibt dasselbe", () => {
    for (const k of [START, voll, ...VORLAGEN.map((v) => v.konfiguration)]) {
      const d = dekodiere(kodiere(k))!;
      expect({ ...d, extras: [...d.extras].sort() }).toEqual({ ...k, extras: [...k.extras].sort() });
    }
  });
  it("Unsinn wird verworfen", () => {
    expect(dekodiere("")).toBeNull();
    const k = dekodiere("f=Z&bett=<script>&x=foo.solar&p=99&w=-5&g=abc")!;
    expect(k).toMatchObject({ klasse: "B", extras: [], personen: 2, wasser: 0, gepaeck: 0 });
    expect(k.wahl.bett).toBe("ohne");
  });
});
