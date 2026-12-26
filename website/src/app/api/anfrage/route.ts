import { pruefeAnfrage } from "@/lib/anfrage";

/**
 * Nimmt eine Anfrage an und rechnet Preis und Gewicht selbst nach.
 * Der Betrieb ist erfunden, deshalb wird nichts verschickt oder gespeichert.
 * Für den echten Einsatz kommt der Versand (E-Mail oder CRM) an die markierte Stelle.
 */
export async function POST(req: Request) {
  let roh: unknown;
  try {
    const text = await req.text();
    if (text.length > 20_000) return Response.json({ fehler: {} }, { status: 413 });
    roh = JSON.parse(text);
  } catch {
    return Response.json({ fehler: {} }, { status: 400 });
  }
  const e = pruefeAnfrage(roh);
  if (!e.ok) return Response.json({ fehler: e.fehler }, { status: 422 });

  // HIER: e.daten, e.preis und e.kg versenden oder speichern.

  return Response.json({ nummer: `WK-${crypto.randomUUID().slice(0, 6).toUpperCase()}`, preis: e.preis, kg: e.kg });
}
