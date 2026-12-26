# Wandelkasten

Website für einen (erfundenen) Betrieb, der Kastenwagen zu Campern ausbaut. Kern ist ein 3D-Konfigurator: Ein aufgeschnittener Kastenwagen füllt sich mit jeder Auswahl, Preis und Gewicht laufen mit, und bei 3,5 t ist für Klasse B Schluss.

Next.js 16, React 19, Three.js, TypeScript. Kein CSS-Framework, keine fremden Server, keine Cookies.

## Starten

```bash
cd website
npm install
npm run dev        # http://localhost:3000
```

Für den Betrieb: `npm run build && npm start`. Die eigene Adresse kommt in `NEXT_PUBLIC_SITE_URL` (für Vorschaubilder beim Teilen).

## Wo steht was?

| Datei | Inhalt |
| --- | --- |
| `src/lib/katalog.ts` | **Alle Preise, Gewichte und Texte der Ausstattung.** Hier trägst Du echte Werte ein. |
| `src/lib/konfiguration.ts` | Rechnen, Abhängigkeiten, Sperre bei 3,5 t, Beispiel-Vans, Teilen-Link |
| `src/three/karosserie.ts` | Form des Wagens und der Schnitt |
| `src/three/module.ts` | Möbel und Technik, ein Eintrag je Bauteil |
| `src/three/szene.ts` | Licht, Kamera, Animation, Federung |
| `src/components/` | Konfigurator, Waage, Anfrageformular, Kopf und Fuß |
| `src/app/` | Seiten, Styles, `api/anfrage` |

Eine neue Option braucht einen Eintrag im Katalog und ein Bauteil in `module.ts`.

## So arbeitet die Sperre

- Klasse B endet bei 3.500 kg. Mit C1 oder alter Klasse 3 kommt eine Auflastung dazu, dann liegt die Grenze bei 4.250 kg.
- Gerechnet wird alles: Fahrzeug mit 75 kg für die Person am Steuer, Ausbau, Mitreisende, Wasser, Gepäck.
- Was die Grenze reißen würde, lässt sich nicht auswählen. Ein Fenster zeigt, um wie viel es nicht passt und was stattdessen raus könnte. Regler bleiben an der Grenze stehen.
- Leichter werden geht immer. Der Server prüft bei der Anfrage noch einmal.

## Tests

```bash
npm test                       # Rechenlogik
npm run build
npx playwright install         # einmalig: Chromium, Firefox, WebKit
npm run e2e                    # Windows, Mac, Android, iPhone, iPad
```

## Vor dem echten Einsatz

- Preise und Gewichte in `katalog.ts` sind Beispielwerte.
- `src/app/api/anfrage/route.ts` prüft Anfragen, verschickt sie aber nicht. Der Versand gehört an die markierte Stelle, dazu ein Schutz gegen Spam.
- Impressum und Datenschutz sind Muster.
- Schriften: Barlow (SIL Open Font License, siehe `src/app/fonts/LICENSE-Barlow.txt`).
