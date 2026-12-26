"use client";

import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Konfiguration } from "@/lib/konfiguration";
import type { SchrittId } from "@/lib/katalog";
import type { Blick, VanSzene } from "@/three/szene";

export type BuehnenGriff = { drehe: (g: number) => void; zoome: (f: number) => void; blick: (b: Blick) => void; foto: () => string | null };

type Props = {
  konfiguration: Konfiguration;
  blick: Blick;
  auf?: boolean;
  bedienbar?: boolean;
  beschreibung: string;
  aufSchritt?: (s: SchrittId) => void;
  aufBereit?: () => void;
  aufFehler?: () => void;
  ref?: Ref<BuehnenGriff>;
};

/** Hängt die Three.js-Szene in die Seite. Three.js wird erst hier nachgeladen. */
export function VanBuehne({ konfiguration, blick, auf = true, bedienbar = true, beschreibung, aufSchritt, aufBereit, aufFehler, ref }: Props) {
  const halter = useRef<HTMLDivElement>(null);
  const szene = useRef<VanSzene | null>(null);
  const [stand, setStand] = useState<"laedt" | "da" | "fehlt">("laedt");
  const aktuell = useRef({ konfiguration, blick, auf, aufSchritt, aufBereit, aufFehler });
  useEffect(() => { aktuell.current = { konfiguration, blick, auf, aufSchritt, aufBereit, aufFehler }; });

  useEffect(() => {
    const el = halter.current!;
    let weg = false;
    let sicht: IntersectionObserver | undefined;
    const canvas = document.createElement("canvas");
    const verloren = (e: Event) => { e.preventDefault(); setStand("fehlt"); aktuell.current.aufFehler?.(); };
    import("@/three/szene")
      .then(({ VanSzene }) => {
        if (weg) return;
        el.appendChild(canvas);
        const a = aktuell.current;
        const v = new VanSzene(canvas, { blick: a.blick, bedienbar, aufSchritt: (s) => aktuell.current.aufSchritt?.(s) });
        canvas.addEventListener("webglcontextlost", verloren);
        szene.current = v;
        v.setze(a.konfiguration);
        v.oeffne(a.auf);
        sicht = new IntersectionObserver(([e]) => v.zeige(e.isIntersecting));
        sicht.observe(el);
        setStand("da");
        a.aufBereit?.();
      })
      .catch((fehler) => {
        console.warn("3D-Ansicht nicht verfügbar:", fehler);
        if (!weg) { setStand("fehlt"); aktuell.current.aufFehler?.(); }
      });
    return () => {
      weg = true;
      sicht?.disconnect();
      canvas.removeEventListener("webglcontextlost", verloren);
      szene.current?.zerstoere();
      szene.current = null;
      canvas.remove();
    };
  }, [bedienbar]);

  useEffect(() => { szene.current?.setze(konfiguration); }, [konfiguration]);
  useEffect(() => { szene.current?.blick(blick); }, [blick]);
  useEffect(() => { szene.current?.oeffne(auf); }, [auf]);

  useImperativeHandle(ref, () => ({
    drehe: (g) => szene.current?.drehe(g),
    zoome: (f) => szene.current?.zoome(f),
    blick: (b) => szene.current?.blick(b),
    foto: () => szene.current?.foto("#1560b0") ?? null,
  }), []);

  return (
    <div className="van-buehne" data-stand={stand}>
      <div ref={halter} className="van-leinwand" role="img" aria-label={beschreibung} />
      {stand === "laedt" && <p className="van-hinweis" role="status">Der Van rollt auf die Waage …</p>}
      {stand === "fehlt" && (
        <p className="van-hinweis" role="status">
          Dein Browser zeigt gerade kein 3D. Auswahl, Preis und Gewicht funktionieren trotzdem.
        </p>
      )}
    </div>
  );
}
