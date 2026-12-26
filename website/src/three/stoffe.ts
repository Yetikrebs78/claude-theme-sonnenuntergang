import * as THREE from "three";
import { mitSchnitt, type SchnittUniforms } from "./karosserie";

/** Alle Texturen werden zur Laufzeit gezeichnet, es gibt keine Bilddateien zu laden. */
function leinwand(w: number, h: number, male: (c: CanvasRenderingContext2D) => void, farbe = true): THREE.CanvasTexture {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  male(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (farbe) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Fester Zufall, damit der Van bei jedem Laden gleich aussieht. */
function zufall(start: number) {
  let s = start;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function maserung(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, kraft: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < h / 2.2; i++) {
    const yy = y + r() * h;
    c.strokeStyle = `rgba(70,40,15,${(0.03 + r() * 0.12) * kraft})`;
    c.lineWidth = 0.6 + r() * 1.6;
    c.beginPath();
    c.moveTo(x, yy);
    c.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 14, x + w * 0.7, yy + (r() - 0.5) * 14, x + w, yy + (r() - 0.5) * 6);
    c.stroke();
  }
  c.restore();
}

export function stoffe(schnitt: SchnittUniforms) {
  const r = zufall(7);
  const holz = leinwand(512, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 512, 256);
    maserung(c, 0, 0, 512, 256, r, 1);
  });
  const dielen = leinwand(1024, 512, (c) => {
    for (let i = 0; i < 6; i++) {
      const versatz = [0, 420, 180, 640, 300, 760][i];
      const y = (i * 512) / 6;
      for (const x of [versatz - 1024, versatz]) {
        const ton = 172 + r() * 26;
        c.fillStyle = `rgb(${ton},${ton * 0.86},${ton * 0.7})`;
        c.fillRect(x, y, 1024, 512 / 6);
        maserung(c, x, y, 1024, 512 / 6, r, 1.1);
        c.fillStyle = "rgba(50,30,15,.45)";
        c.fillRect(x, y, 3, 512 / 6);
      }
      c.fillRect(0, y, 1024, 2.5);
    }
  });
  const fliesen = leinwand(512, 256, (c) => {
    c.fillStyle = "#c9d3d6";
    c.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 5; i++) {
        const t = 236 + r() * 14;
        c.fillStyle = `rgb(${t},${t},${t - 3})`;
        c.fillRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58);
      }
  });
  const streifen = leinwand(512, 32, (c) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#f5c400";
      c.fillRect(i * 32, 0, 32, 32);
    }
  });
  const zellen = leinwand(512, 256, (c) => {
    c.fillStyle = "#10203c";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        const g = c.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64);
        g.addColorStop(0, "#24457f");
        g.addColorStop(1, "#152c57");
        c.fillStyle = g;
        c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        c.fillStyle = "rgba(200,215,235,.35)";
        c.fillRect(i * 64 + 21, j * 64 + 2, 1, 60);
        c.fillRect(i * 64 + 42, j * 64 + 2, 1, 60);
      }
  });
  const schatten = leinwand(256, 128, (c) => {
    c.translate(128, 64);
    c.scale(2, 1);
    const g = c.createRadialGradient(0, 0, 18, 0, 0, 62);
    g.addColorStop(0, "rgba(6,20,48,.62)");
    g.addColorStop(0.6, "rgba(6,20,48,.3)");
    g.addColorStop(1, "rgba(6,20,48,0)");
    c.fillStyle = g;
    c.fillRect(-64, -64, 128, 128);
  });

  const m = (color: string, roughness = 0.7, metalness = 0, mehr: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...mehr });

  const lack = new THREE.MeshPhysicalMaterial({ color: "#f4f5f3", roughness: 0.42, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
  const glas = () => m("#1b2a38", 0.08, 0.35, { envMapIntensity: 1.5 });

  return {
    lack: mitSchnitt(lack, schnitt, 0.022),
    lackTeile: lack.clone() as THREE.MeshPhysicalMaterial,
    verkleidung: mitSchnitt(m("#e9e4d9", 0.9), schnitt, 0.022, false),
    fahrerhaus: mitSchnitt(m("#3c4147", 0.95), schnitt, 0, false),
    kante: m("#f5c400", 0.55),
    glas: glas(),
    glasSchnitt: mitSchnitt(glas(), schnitt),
    tageslicht: m("#bfe0f2", 0.3, 0, { emissive: "#9fcbe6", emissiveIntensity: 0.55 }),
    fugeSchnitt: mitSchnitt(m("#5a6168", 0.8), schnitt),
    kunststoff: m("#262b30", 0.75),
    gummi: m("#17191c", 0.9, 0, { side: THREE.DoubleSide }),
    felge: m("#b9bfc4", 0.35, 0.8),
    stahl: m("#c8cdd1", 0.28, 0.9),
    radhaus: m("#cfc7b8", 0.9),
    dunkel: m("#1d2125", 0.4, 0.3),
    schwarzglas: m("#0c0f12", 0.12, 0.2),
    licht: m("#f6f3e6", 0.2, 0.1, { emissive: "#fff3d0", emissiveIntensity: 0.25 }),
    rueckleuchte: m("#b3202a", 0.3),
    kennzeichen: m("#f3f4f4", 0.5),
    boden: m("#ffffff", 0.75, 0, { map: dielen }),
    front: m("#dcb981", 0.62, 0, { map: holz }),
    korpus: m("#e9dcc2", 0.75, 0, { map: holz }),
    platte: m("#b98a58", 0.5, 0, { map: holz }),
    fliesen: m("#ffffff", 0.3, 0, { map: fliesen }),
    keramik: m("#f7f8f8", 0.2),
    nass: m("#dfe8ea", 0.35),
    duschglas: m("#d5ecf3", 0.05, 0, { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    matratze: m("#f3efe6", 0.95),
    decke: m("#e3e8ea", 0.98),
    wolldecke: m("#e2ab23", 1),
    kissen: m("#2f6db3", 0.95),
    polster: m("#41677f", 0.95),
    sitz: m("#4b535b", 0.92),
    gurt: m("#14171a", 0.8),
    batterie: m("#1c78c8", 0.45),
    wechselrichter: m("#2b3238", 0.5),
    warm: m("#c9662e", 0.6),
    tank: m("#dff0f7", 0.1, 0, { transparent: true, opacity: 0.32, depthWrite: false }),
    wasser: m("#2d9ed8", 0.15, 0, { transparent: true, opacity: 0.85 }),
    solar: m("#ffffff", 0.22, 0.25, { map: zellen }),
    weiss: m("#eceff0", 0.45),
    markise: m("#ffffff", 0.9, 0, { map: streifen, side: THREE.DoubleSide }),
    radA: m("#d99b16", 0.4, 0.2),
    radB: m("#2c7a8c", 0.4, 0.2),
    pflanze: m("#5e8a4b", 0.9),
    waage: m("#2a69b0", 0.85),
    waageRand: m("#174f92", 0.85),
    schatten: new THREE.MeshBasicMaterial({ map: schatten, transparent: true, depthWrite: false }),
  };
}
export type Stoffe = ReturnType<typeof stoffe>;
