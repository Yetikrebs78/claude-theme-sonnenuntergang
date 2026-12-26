/** Verkehrszeichen 262: Verbot für Fahrzeuge über der angegebenen Masse. */
export function Schild({ tonnen, className }: { tonnen: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="#fff" />
      <circle cx="50" cy="50" r="40.5" fill="#fff" stroke="#c8202c" strokeWidth="14" />
      <text x="50" y={tonnen.length > 3 ? 58 : 60} textAnchor="middle" fontSize={tonnen.length > 3 ? 23 : 29} fontWeight="700" fill="#10202e" className="schild-text">{tonnen} t</text>
    </svg>
  );
}
