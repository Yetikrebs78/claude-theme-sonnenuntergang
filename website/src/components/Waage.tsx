import { euro, type Konfiguration, kilo, summe } from "@/lib/konfiguration";
import { FAHRZEUG_KG } from "@/lib/katalog";
import { Schild } from "./Schild";

/** Balken der Zuladung vom leeren Fahrzeug bis hinter die Führerscheingrenze. */
export function Waage({ k, kompakt = false }: { k: Konfiguration; kompakt?: boolean }) {
  const s = summe(k);
  const ende = s.grenze + (k.klasse === "B" ? 230 : 330);
  const anteil = (kg: number) => `${(Math.max(0, kg) / (ende - FAHRZEUG_KG)) * 100}%`;
  const t = k.klasse === "B" ? "3,5" : "4,25";
  const stand = s.zuSchwer ? "drueber" : s.frei < 100 ? "knapp" : "gut";
  return (
    <div className="waage" data-stand={stand} data-kompakt={kompakt || undefined}>
      <div
        className="waage-balken" role="meter" aria-label="Gewicht bis zur Führerscheingrenze"
        aria-valuemin={FAHRZEUG_KG} aria-valuemax={s.grenze} aria-valuenow={Math.min(s.kg, s.grenze)}
        aria-valuetext={`${kilo(s.kg)} von ${kilo(s.grenze)}`}
      >
        <div className="waage-spur">
          <span className="teil ausbau" style={{ width: anteil(s.ausbauKg) }} />
          <span className="teil reise" style={{ width: anteil(s.reiseKg) }} />
          <span className="sperre" style={{ left: anteil(s.grenze - FAHRZEUG_KG) }} />
        </div>
        {k.klasse === "C1" && <span className="alte-grenze" style={{ left: anteil(3500 - FAHRZEUG_KG) }}>3,5 t</span>}
        <span className="grenze" style={{ left: anteil(s.grenze - FAHRZEUG_KG) }}><Schild tonnen={t} /></span>
      </div>
      <div className="waage-legende">
        <span><i className="ausbau" />Ausbau {kilo(s.ausbauKg)}</span>
        <span><i className="reise" />Beladung {kilo(s.reiseKg)}</span>
      </div>
    </div>
  );
}

export function PreisGewicht({ k }: { k: Konfiguration }) {
  const s = summe(k);
  return (
    <dl className="werte">
      <div><dt>Preis</dt><dd data-testid="preis">{euro(s.preis)}</dd></div>
      <div>
        <dt>Gewicht</dt>
        <dd data-testid="gewicht">{kilo(s.kg)}</dd>
      </div>
      <div className={s.zuSchwer ? "rest rot" : "rest"}>
        <dt>{s.zuSchwer ? "Zu schwer um" : "Noch frei"}</dt>
        <dd data-testid="rest">{kilo(Math.abs(s.frei))}</dd>
      </div>
    </dl>
  );
}
