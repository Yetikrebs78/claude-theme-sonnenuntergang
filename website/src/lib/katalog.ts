/**
 * Katalog des Konfigurators.
 * Alle Preise (Euro inkl. MwSt.) und Gewichte (kg) sind Beispielwerte.
 */

export type SchrittId = "basis" | "schlafen" | "kueche" | "bad" | "strom" | "wohnen" | "reise";

export const SCHRITTE: { id: SchrittId; titel: string; frage: string }[] = [
  { id: "basis", titel: "Basis", frage: "Womit fangen wir an?" },
  { id: "schlafen", titel: "Schlafen", frage: "Wer schläft wo?" },
  { id: "kueche", titel: "Küche", frage: "Wie kochst Du unterwegs?" },
  { id: "bad", titel: "Bad", frage: "Dusche an Bord oder Campingplatz?" },
  { id: "strom", titel: "Strom", frage: "Wie lange willst Du ohne Steckdose stehen?" },
  { id: "wohnen", titel: "Wohnen", frage: "Was macht den Van gemütlich?" },
  { id: "reise", titel: "Beladung", frage: "Wer und was fährt mit?" },
];

export type Option = { id: string; name: string; info: string; preis: number; kg: number; farbe?: string };

export type Gruppe = { id: GruppenId; schritt: SchrittId; titel: string; optionen: Option[] };
export type GruppenId = "fahrzeug" | "lack" | "fronten" | "bett" | "kueche" | "bad" | "solar" | "batterie";

/** Leergewicht mit vollem Tank und 75 kg für Dich am Steuer. */
export const FAHRZEUG_KG = 2250;
export const GRUNDAUSBAU = {
  id: "grundausbau",
  name: "Grundausbau",
  info: "Dämmung, Boden, Verkleidung, Elektrik und Umschreibung zum Wohnmobil",
  preis: 9800,
  kg: 190,
};
export const AUFLASTUNG = {
  id: "auflastung",
  name: "Auflastung auf 4,25 t",
  info: "Verstärkte Federn, passende Räder und Eintragung",
  preis: 1900,
  kg: 28,
};

export const GRUPPEN: Gruppe[] = [
  {
    id: "fahrzeug",
    schritt: "basis",
    titel: "Fahrzeug",
    optionen: [
      { id: "neu", name: "Neuer Kastenwagen", info: "6,36 m lang, Hochdach, 140 PS", preis: 39900, kg: 0 },
      { id: "eigen", name: "Du bringst Deinen mit", info: "Gleiches Format, wir rechnen nur den Ausbau", preis: 0, kg: 0 },
    ],
  },
  {
    id: "lack",
    schritt: "basis",
    titel: "Lack",
    optionen: [
      { id: "weiss", name: "Weiß", info: "Serie", preis: 0, kg: 0, farbe: "#f4f5f3" },
      { id: "gelb", name: "Ginstergelb", info: "Sonderlack", preis: 1900, kg: 0, farbe: "#e9b61c" },
      { id: "gruen", name: "Schilfgrün", info: "Sonderlack", preis: 1900, kg: 0, farbe: "#6f8069" },
      { id: "grau", name: "Schiefergrau", info: "Sonderlack", preis: 1900, kg: 0, farbe: "#4b545c" },
    ],
  },
  {
    id: "fronten",
    schritt: "basis",
    titel: "Möbelfronten",
    optionen: [
      { id: "birke", name: "Birke geölt", info: "Leichtbau-Sperrholz", preis: 0, kg: 0, farbe: "#dcb981" },
      { id: "eiche", name: "Eiche furniert", info: "Warm und robust", preis: 900, kg: 9, farbe: "#a87443" },
      { id: "creme", name: "Hellgrau matt", info: "Beschichtet, abwischbar", preis: 600, kg: 4, farbe: "#d9dcd9" },
    ],
  },
  {
    id: "bett",
    schritt: "schlafen",
    titel: "Bett",
    optionen: [
      { id: "ohne", name: "Noch kein Bett", info: "Platz bleibt frei", preis: 0, kg: 0 },
      { id: "quer", name: "Querbett", info: "1,88 × 1,28 m für zwei, darunter Stauraum", preis: 2400, kg: 62 },
      { id: "doppel", name: "Doppelstockbett", info: "Zwei Querbetten übereinander für vier", preis: 3900, kg: 108 },
    ],
  },
  {
    id: "kueche",
    schritt: "kueche",
    titel: "Küchenzeile",
    optionen: [
      { id: "ohne", name: "Noch keine Küche", info: "Platz bleibt frei", preis: 0, kg: 0 },
      { id: "kompakt", name: "Kompaktküche", info: "Spüle, zwei Flammen, drei Schubladen", preis: 3400, kg: 48 },
      { id: "voll", name: "Große Küche", info: "Dazu Backofen, Rückwand und Klappplatte", preis: 6200, kg: 88 },
    ],
  },
  {
    id: "bad",
    schritt: "bad",
    titel: "Bad",
    optionen: [
      { id: "ohne", name: "Noch kein Bad", info: "Platz bleibt frei", preis: 0, kg: 0 },
      { id: "toilette", name: "Trenntoilette", info: "Im Sitzhocker versteckt, ohne Chemie", preis: 1150, kg: 22 },
      { id: "dusche", name: "Bad mit Dusche", info: "Dusche, Trenntoilette und Waschbecken", preis: 7400, kg: 126 },
    ],
  },
  {
    id: "batterie",
    schritt: "strom",
    titel: "Batterie",
    optionen: [
      { id: "ohne", name: "Keine Bordbatterie", info: "Strom nur vom Platz", preis: 0, kg: 0 },
      { id: "100", name: "100 Ah Lithium", info: "Ein Wochenende Licht und Laden", preis: 1150, kg: 12 },
      { id: "200", name: "200 Ah Lithium", info: "Mehrere Tage mit Kühlschrank", preis: 2150, kg: 23 },
      { id: "400", name: "400 Ah Lithium", info: "Reserve für Klimaanlage und Homeoffice", preis: 4100, kg: 46 },
    ],
  },
  {
    id: "solar",
    schritt: "strom",
    titel: "Solar",
    optionen: [
      { id: "ohne", name: "Kein Solar", info: "Laden während der Fahrt", preis: 0, kg: 0 },
      { id: "200", name: "200 W Solar", info: "Zwei Module, reicht im Sommer", preis: 980, kg: 19 },
      { id: "400", name: "400 W Solar", info: "Vier Module, auch für Frühjahr und Herbst", preis: 1790, kg: 38 },
    ],
  },
];

export type ExtraId =
  | "kuehlschrank" | "hochschraenke" | "wechselrichter" | "klima"
  | "sitzgruppe" | "drehsitze" | "heizung" | "dachfenster" | "markise" | "fahrradtraeger";

export type Extra = Option & { id: ExtraId; schritt: SchrittId; braucht?: "batterie" };

export const EXTRAS: Extra[] = [
  { id: "kuehlschrank", schritt: "kueche", name: "Kühlschrank 90 l", info: "Kompressor, leise und sparsam", preis: 1250, kg: 27, braucht: "batterie" },
  { id: "hochschraenke", schritt: "kueche", name: "Hängeschränke", info: "Über Küche und Bett", preis: 1650, kg: 38 },
  { id: "wechselrichter", schritt: "strom", name: "Wechselrichter 2.000 W", info: "230 V für Kaffeemaschine und Laptop", preis: 1290, kg: 16, braucht: "batterie" },
  { id: "klima", schritt: "strom", name: "Dachklimaanlage", info: "Kühlt auch im Stand", preis: 2450, kg: 34, braucht: "batterie" },
  { id: "sitzgruppe", schritt: "wohnen", name: "Sitzgruppe mit Tisch", info: "Zwei weitere Sitzplätze mit Gurt", preis: 3600, kg: 78 },
  { id: "drehsitze", schritt: "wohnen", name: "Drehbare Vordersitze", info: "Fahrerhaus wird Teil vom Wohnraum", preis: 790, kg: 14 },
  { id: "heizung", schritt: "wohnen", name: "Dieselheizung", info: "Warme Luft und warmes Wasser", preis: 2900, kg: 24, braucht: "batterie" },
  { id: "dachfenster", schritt: "wohnen", name: "Dachfenster", info: "40 × 40 cm, mit Mückenschutz", preis: 690, kg: 9 },
  { id: "markise", schritt: "wohnen", name: "Markise 3,5 m", info: "Über der Schiebetür", preis: 1290, kg: 31 },
  { id: "fahrradtraeger", schritt: "wohnen", name: "Fahrradträger", info: "Am Heck, gerechnet mit zwei Rädern", preis: 890, kg: 52 },
];

export const PERSON_KG = 75;
export const TANK_LITER = 100;
export const GEPAECK_MAX = 300;

export const gruppe = (id: GruppenId) => GRUPPEN.find((g) => g.id === id)!;
export const extra = (id: ExtraId) => EXTRAS.find((e) => e.id === id)!;
