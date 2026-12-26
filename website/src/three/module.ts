import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Konfiguration } from "@/lib/konfiguration";
import type { SchrittId } from "@/lib/katalog";
import { BODEN as F, dach } from "./karosserie";
import type { Stoffe } from "./stoffe";

/** Ein Bauteil, das in den Van fliegt, sobald die Konfiguration es verlangt. */
export type Modul = {
  id: string;
  schritt: SchrittId;
  /** Startpunkt des Einflugs, relativ zur Einbaulage */
  von: [number, number, number];
  aktiv: (k: Konfiguration) => boolean;
  baue: (g: THREE.Group, s: Stoffe) => void;
};

const DURCH_DIE_WAND: [number, number, number] = [0, 0.5, 2.6];
const VON_OBEN: [number, number, number] = [0, 1.6, 0];
const VON_HINTEN: [number, number, number] = [2, 0.3, 0];
const VON_RECHTS: [number, number, number] = [0, 0.2, -2];

function lege(g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, schatten = true) {
  const n = new THREE.Mesh(geo, mat);
  n.position.set(x, y, z);
  n.castShadow = schatten && !(mat as THREE.MeshStandardMaterial).transparent;
  n.receiveShadow = true;
  g.add(n);
  return n;
}
/** Quader über Mindest- und Höchstwerte, damit sich Einbaumaße direkt ablesen lassen. */
export function quader(g: THREE.Object3D, mat: THREE.Material, x: [number, number], y: [number, number], z: [number, number], r = 0.006) {
  const w = x[1] - x[0];
  const h = y[1] - y[0];
  const d = z[1] - z[0];
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, r > 0.02 ? 4 : 2, rr) : new THREE.BoxGeometry(w, h, d);
  return lege(g, geo, mat, (x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
}
export function rohr(g: THREE.Object3D, mat: THREE.Material, punkte: [number, number, number][], r: number, rund = 0.3) {
  const k = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)), false, "catmullrom", rund);
  return lege(g, new THREE.TubeGeometry(k, Math.max(8, punkte.length * 8), r, 8), mat, 0, 0, 0);
}
export function zylinder(g: THREE.Object3D, mat: THREE.Material, r: number, h: number, x: number, y: number, z: number, achse: "x" | "y" | "z" = "y") {
  const n = lege(g, new THREE.CylinderGeometry(r, r, h, 28), mat, x, y, z);
  if (achse === "x") n.rotation.z = Math.PI / 2;
  if (achse === "z") n.rotation.x = Math.PI / 2;
  return n;
}

function griff(g: THREE.Object3D, s: Stoffe, x: number, y: number, z: number, breit = 0.14) {
  quader(g, s.dunkel, [x - breit / 2, x + breit / 2], [y - 0.007, y + 0.007], [z, z + 0.022], 0.005);
}

function kueche(g: THREE.Group, s: Stoffe, voll: boolean) {
  const [x0, x1] = [0.1, 0.62];
  const v = -0.4;
  quader(g, s.korpus, [x0, x1], [F + 0.06, F + 0.87], [-0.93, v - 0.02], 0);
  quader(g, s.dunkel, [x0 + 0.02, x1 - 0.02], [F, F + 0.06], [-0.9, v - 0.06], 0);
  quader(g, s.platte, [x0 - 0.01, x1 + 0.005], [F + 0.87, F + 0.9], [-0.94, v + 0.02]);
  if (voll) {
    quader(g, s.front, [x0 + 0.006, x1 - 0.006], [F + 0.7, F + 0.855], [v - 0.02, v]);
    griff(g, s, 0.36, F + 0.815, v);
    quader(g, s.stahl, [x0 + 0.006, x1 - 0.006], [F + 0.29, F + 0.69], [v - 0.02, v]);
    quader(g, s.schwarzglas, [x0 + 0.05, x1 - 0.05], [F + 0.33, F + 0.58], [v, v + 0.006]);
    quader(g, s.stahl, [x0 + 0.07, x1 - 0.07], [F + 0.615, F + 0.63], [v + 0.02, v + 0.035]);
    for (const x of [0.2, 0.28, 0.44, 0.52]) zylinder(g, s.dunkel, 0.012, 0.02, x, F + 0.66, v + 0.008, "z");
    quader(g, s.front, [x0 + 0.006, x1 - 0.006], [F + 0.07, F + 0.28], [v - 0.02, v]);
    griff(g, s, 0.36, F + 0.235, v);
  } else {
    for (const [a, b] of [[0.07, 0.34], [0.35, 0.61], [0.62, 0.855]]) {
      quader(g, s.front, [x0 + 0.006, x1 - 0.006], [F + a, F + b], [v - 0.02, v]);
      griff(g, s, 0.36, F + b - 0.045, v);
    }
  }
  // Spüle mit Armatur
  quader(g, s.stahl, [0.125, 0.345], [F + 0.898, F + 0.906], [-0.8, -0.46], 0.003);
  quader(g, s.dunkel, [0.145, 0.325], [F + 0.9, F + 0.909], [-0.78, -0.48], 0.003);
  rohr(g, s.stahl, [[0.235, F + 0.9, -0.86], [0.235, F + 1.1, -0.86], [0.235, F + 1.17, -0.8], [0.235, F + 1.15, -0.7], [0.235, F + 1.1, -0.68]], 0.011);
  // Kochfeld
  quader(g, s.schwarzglas, [0.37, 0.6], [F + 0.9, F + 0.912], [-0.84, -0.44], 0.004);
  for (const z of [-0.74, -0.55]) {
    const ring = lege(g, new THREE.TorusGeometry(0.062, 0.006, 8, 30), s.stahl, 0.485, F + 0.917, z);
    ring.rotation.x = Math.PI / 2;
  }
  if (voll) {
    quader(g, s.fliesen, [x0 - 0.01, 1.06], [F + 0.9, F + 1.3], [-0.945, -0.925], 0);
    quader(g, s.platte, [-0.3, 0.085], [F + 0.865, F + 0.89], [-0.92, -0.42]);
    rohr(g, s.stahl, [[-0.05, F + 0.86, -0.67], [0.09, F + 0.62, -0.67]], 0.01);
    quader(g, s.platte, [x0, 0.6], [F + 1.31, F + 1.335], [-0.93, -0.78]);
    for (const x of [0.18, 0.27, 0.36]) zylinder(g, s.duschglas, 0.03, 0.1, x, F + 1.385, -0.86);
    for (const x of [0.18, 0.27, 0.36]) zylinder(g, s.warm, 0.026, 0.055, x, F + 1.365, -0.86);
    // Kessel
    const k = lege(g, new THREE.SphereGeometry(0.075, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), s.warm, 0.485, F + 0.965, -0.74);
    k.scale.y = 0.95;
    rohr(g, s.dunkel, [[0.42, F + 1.01, -0.74], [0.43, F + 1.08, -0.74], [0.54, F + 1.08, -0.74], [0.55, F + 1.01, -0.74]], 0.007);
  } else {
    zylinder(g, s.keramik, 0.035, 0.07, 0.15, F + 0.94, -0.87);
    for (const [dx, dz] of [[0, 0], [0.025, 0.02], [-0.025, 0.015], [0.005, -0.03]]) lege(g, new THREE.IcosahedronGeometry(0.036, 1), s.pflanze, 0.15 + dx, F + 1.0 + Math.abs(dx), -0.87 + dz);
  }
}

function solar(g: THREE.Group, s: Stoffe, reihen: number[]) {
  for (const z of reihen)
    for (const x of [0.02, 1.14]) {
      const y = dach(1) + 0.055;
      quader(g, s.stahl, [x, x + 1.05], [y, y + 0.03], [z - 0.21, z + 0.21], 0.004);
      const p = lege(g, new THREE.PlaneGeometry(1.02, 0.39), s.solar, x + 0.525, y + 0.0315, z);
      p.rotation.x = -Math.PI / 2;
      for (const dx of [0.1, 0.95]) quader(g, s.dunkel, [x + dx - 0.03, x + dx + 0.03], [y - 0.05, y], [z - 0.19, z + 0.19], 0);
    }
}

function batterien(g: THREE.Group, s: Stoffe, plaetze: [number, number][]) {
  for (const [x, z] of plaetze) {
    quader(g, s.batterie, [x, x + 0.235], [F + 0.02, F + 0.22], [z, z + 0.17], 0.012);
    quader(g, s.weiss, [x + 0.04, x + 0.195], [F + 0.08, F + 0.16], [z + 0.17, z + 0.173], 0);
    for (const dx of [0.05, 0.185]) zylinder(g, dx < 0.1 ? s.warm : s.dunkel, 0.014, 0.025, x + dx, F + 0.232, z + 0.085);
  }
}

function matratzeAuf(g: THREE.Group, s: Stoffe, y: number, zweit: boolean) {
  quader(g, s.korpus, [1.76, 3.03], [y - 0.05, y], [-0.9, 0.9]);
  quader(g, s.front, [1.745, 1.765], [y - 0.1, y + 0.05], [-0.9, 0.9]);
  quader(g, s.matratze, [1.77, 3.02], [y, y + 0.14], [-0.89, 0.885], 0.04);
  quader(g, s.decke, [1.768, 3.025], [y + 0.12, y + 0.19], [-0.42, 0.89], 0.034);
  quader(g, zweit ? s.kissen : s.wolldecke, [1.764, 3.028], [y + 0.125, y + 0.2], [0.3, 0.72], 0.034);
  for (const x of [2.08, 2.7]) {
    const k = quader(g, zweit ? s.wolldecke : s.kissen, [x - 0.27, x + 0.27], [y + 0.14, y + 0.27], [-0.86, -0.5], 0.06);
    k.rotation.x = 0.12;
  }
}

function fahrrad(g: THREE.Group, rahmen: THREE.Material, s: Stoffe, x: number) {
  const y = 1.0;
  for (const z of [-0.52, 0.52]) {
    const r = lege(g, new THREE.TorusGeometry(0.33, 0.021, 8, 40), s.gummi, x, y, z);
    r.rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const sp = zylinder(g, s.stahl, 0.0025, 0.62, x, y, z);
      sp.rotation.x = (Math.PI * i) / 5;
    }
    zylinder(g, s.stahl, 0.028, 0.06, x, y, z, "x");
  }
  const tret: [number, number, number] = [x, y - 0.04, -0.06];
  const sattel: [number, number, number] = [x, y + 0.45, -0.2];
  const kopf: [number, number, number] = [x, y + 0.42, 0.36];
  rohr(g, rahmen, [tret, sattel], 0.019, 0);
  rohr(g, rahmen, [tret, [x, y + 0.34, 0.385]], 0.021, 0);
  rohr(g, rahmen, [[x, y + 0.4, -0.19], kopf], 0.019, 0);
  rohr(g, rahmen, [tret, [x, y, -0.52]], 0.012, 0);
  rohr(g, rahmen, [[x, y + 0.36, -0.17], [x, y, -0.52]], 0.011, 0);
  rohr(g, rahmen, [[x, y + 0.52, 0.33], [x, y, 0.52]], 0.015, 0);
  quader(g, s.dunkel, [x - 0.06, x + 0.06], [y + 0.5, y + 0.54], [-0.33, -0.1], 0.02);
  rohr(g, s.dunkel, [[x, y + 0.45, -0.2], [x, y + 0.51, -0.215]], 0.013, 0);
  rohr(g, s.dunkel, [[x - 0.25, y + 0.58, 0.28], [x, y + 0.56, 0.35], [x + 0.25, y + 0.58, 0.28]], 0.013);
  zylinder(g, s.dunkel, 0.09, 0.012, x + 0.02, y - 0.04, -0.06, "x");
}

export const MODULE: Modul[] = [
  { id: "bett-quer", schritt: "schlafen", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.bett === "quer", baue: (g, s) => {
    matratzeAuf(g, s, F + 0.78, false);
    for (const z of [-0.86, 0.82]) for (const x of [1.76, 2.98]) quader(g, s.korpus, [x, x + 0.045], [F, F + 0.74], [z, z + 0.045]);
  } },
  { id: "bett-doppel", schritt: "schlafen", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.bett === "doppel", baue: (g, s) => {
    matratzeAuf(g, s, F + 0.38, false);
    matratzeAuf(g, s, F + 1.12, true);
    for (const z of [-0.86, 0.82]) for (const x of [1.76, 2.98]) quader(g, s.korpus, [x, x + 0.045], [F, F + 1.08], [z, z + 0.045]);
    for (const z of [0.42, 0.72]) quader(g, s.front, [1.7, 1.735], [F, F + 1.45], [z, z + 0.035]);
    for (let i = 1; i < 6; i++) quader(g, s.front, [1.695, 1.735], [F + i * 0.24, F + i * 0.24 + 0.03], [0.42, 0.755]);
  } },
  { id: "kueche-kompakt", schritt: "kueche", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.kueche === "kompakt", baue: (g, s) => kueche(g, s, false) },
  { id: "kueche-voll", schritt: "kueche", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.kueche === "voll", baue: (g, s) => kueche(g, s, true) },
  { id: "kuehlschrank", schritt: "kueche", von: DURCH_DIE_WAND, aktiv: (k) => k.extras.includes("kuehlschrank"), baue: (g, s) => {
    quader(g, s.korpus, [0.635, 1.055], [F, F + 0.87], [-0.93, -0.42], 0);
    quader(g, s.platte, [0.625, 1.06], [F + 0.87, F + 0.9], [-0.94, -0.38]);
    quader(g, s.stahl, [0.645, 1.045], [F + 0.06, F + 0.855], [-0.42, -0.392], 0.012);
    quader(g, s.dunkel, [0.675, 0.69], [F + 0.45, F + 0.78], [-0.392, -0.365], 0.006);
    quader(g, s.schwarzglas, [0.9, 1.0], [F + 0.79, F + 0.82], [-0.392, -0.389], 0);
  } },
  { id: "hochschraenke", schritt: "kueche", von: DURCH_DIE_WAND, aktiv: (k) => k.extras.includes("hochschraenke"), baue: (g, s) => {
    for (const [a, b, n] of [[0.1, 1.05, 2], [1.78, 3.0, 3]] as const) {
      quader(g, s.korpus, [a, b], [2.14, 2.5], [-0.9, -0.62], 0);
      const w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        quader(g, s.front, [a + i * w + 0.005, a + (i + 1) * w - 0.005], [2.145, 2.495], [-0.62, -0.6]);
        griff(g, s, a + (i + 0.5) * w, 2.18, -0.6, 0.1);
      }
      quader(g, s.licht, [a + 0.04, b - 0.04], [2.128, 2.14], [-0.7, -0.68], 0);
    }
  } },
  { id: "bad-toilette", schritt: "bad", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.bad === "toilette", baue: (g, s) => {
    quader(g, s.front, [1.13, 1.6], [F, F + 0.42], [-0.93, -0.45], 0.012);
    quader(g, s.polster, [1.125, 1.605], [F + 0.42, F + 0.48], [-0.935, -0.445], 0.028);
    quader(g, s.dunkel, [1.3, 1.43], [F + 0.33, F + 0.35], [-0.45, -0.43]);
    quader(g, s.weiss, [1.2, 1.53], [F + 0.06, F + 0.28], [-0.45, -0.442]);
    rohr(g, s.weiss, [[1.36, F + 0.12, -0.44], [1.36, F + 0.12, -0.43]], 0.02);
  } },
  { id: "bad-dusche", schritt: "bad", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.bad === "dusche", baue: (g, s) => {
    const [x0, x1, v] = [1.085, 1.725, -0.12];
    quader(g, s.keramik, [x0, x1], [F, F + 0.07], [-0.93, v]);
    zylinder(g, s.stahl, 0.04, 0.006, 1.25, F + 0.073, -0.35);
    quader(g, s.fliesen, [x0, x1], [F + 0.07, 2.5], [-0.925, -0.9], 0);
    quader(g, s.korpus, [x0 - 0.012, x0 + 0.012], [F, 2.52], [-0.9, v]);
    quader(g, s.korpus, [x1 - 0.012, x1 + 0.012], [F, 2.52], [-0.9, v]);
    // Toilette
    quader(g, s.keramik, [1.36, 1.7], [F + 0.07, F + 0.44], [-0.88, -0.46], 0.05);
    quader(g, s.weiss, [1.35, 1.705], [F + 0.44, F + 0.475], [-0.885, -0.44], 0.016);
    // Waschbecken mit Spiegel
    quader(g, s.keramik, [1.4, 1.71], [F + 0.86, F + 0.95], [-0.9, -0.62], 0.03);
    quader(g, s.nass, [1.44, 1.67], [F + 0.946, F + 0.953], [-0.84, -0.66], 0.003);
    rohr(g, s.stahl, [[1.555, F + 0.95, -0.87], [1.555, F + 1.04, -0.87], [1.555, F + 1.04, -0.79]], 0.009);
    quader(g, s.tageslicht, [1.42, 1.69], [F + 1.12, F + 1.52], [-0.9, -0.89]);
    // Dusche
    rohr(g, s.stahl, [[1.2, F + 0.95, -0.88], [1.2, F + 1.68, -0.88], [1.2, F + 1.72, -0.82], [1.2, F + 1.7, -0.62]], 0.01);
    zylinder(g, s.stahl, 0.085, 0.014, 1.2, F + 1.68, -0.6);
    quader(g, s.stahl, [1.15, 1.25], [F + 0.98, F + 1.02], [-0.9, -0.85], 0.01);
    rohr(g, s.dunkel, [[1.23, F + 0.98, -0.87], [1.28, F + 0.7, -0.85], [1.24, F + 0.55, -0.86], [1.18, F + 0.9, -0.87]], 0.006);
    // halb offene Glastür
    quader(g, s.duschglas, [1.1, 1.4], [F + 0.08, 2.44], [v, v + 0.008], 0);
    for (const x of [1.1, 1.4]) quader(g, s.dunkel, [x - 0.007, x + 0.007], [F + 0.07, 2.45], [v - 0.004, v + 0.012], 0);
    quader(g, s.dunkel, [x0, x1], [2.45, 2.475], [v - 0.012, v + 0.016], 0);
  } },
  { id: "batterie-100", schritt: "strom", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.batterie === "100", baue: (g, s) => batterien(g, s, [[2.23, 0.68]]) },
  { id: "batterie-200", schritt: "strom", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.batterie === "200", baue: (g, s) => batterien(g, s, [[2.23, 0.68], [2.48, 0.68]]) },
  { id: "batterie-400", schritt: "strom", von: DURCH_DIE_WAND, aktiv: (k) => k.wahl.batterie === "400", baue: (g, s) => batterien(g, s, [[2.23, 0.68], [2.48, 0.68], [2.23, 0.48], [2.48, 0.48]]) },
  { id: "wechselrichter", schritt: "strom", von: DURCH_DIE_WAND, aktiv: (k) => k.extras.includes("wechselrichter"), baue: (g, s) => {
    quader(g, s.wechselrichter, [1.86, 2.1], [F + 0.02, F + 0.25], [0.5, 0.7], 0.012);
    for (let i = 0; i < 5; i++) quader(g, s.stahl, [1.885 + i * 0.045, 1.892 + i * 0.045], [F + 0.13, F + 0.18], [0.7, 0.705], 0);
    quader(g, s.wolldecke, [1.89, 2.07], [F + 0.2, F + 0.22], [0.7, 0.703], 0);
    rohr(g, s.warm, [[2.08, F + 0.2, 0.62], [2.16, F + 0.27, 0.7], [2.28, F + 0.24, 0.765]], 0.009);
  } },
  { id: "heizung", schritt: "wohnen", von: DURCH_DIE_WAND, aktiv: (k) => k.extras.includes("heizung"), baue: (g, s) => {
    const h = zylinder(g, s.stahl, 0.115, 0.36, 2.86, F + 0.14, 0.62, "z");
    h.scale.set(1, 1, 1);
    zylinder(g, s.dunkel, 0.118, 0.05, 2.86, F + 0.14, 0.82, "z");
    zylinder(g, s.warm, 0.05, 0.02, 2.86, F + 0.14, 0.85, "z");
    rohr(g, s.warm, [[2.8, F + 0.12, 0.46], [2.6, F + 0.08, 0.3], [2.2, F + 0.07, 0.26], [1.78, F + 0.07, 0.26]], 0.036, 0.4);
    zylinder(g, s.dunkel, 0.05, 0.03, 1.77, F + 0.07, 0.26, "x");
  } },
  { id: "solar-200", schritt: "strom", von: VON_OBEN, aktiv: (k) => k.wahl.solar === "200", baue: (g, s) => solar(g, s, [-0.58]) },
  { id: "solar-400", schritt: "strom", von: VON_OBEN, aktiv: (k) => k.wahl.solar === "400", baue: (g, s) => solar(g, s, [-0.62, -0.15]) },
  { id: "klima", schritt: "strom", von: VON_OBEN, aktiv: (k) => k.extras.includes("klima"), baue: (g, s) => {
    const y = dach(2.6);
    quader(g, s.weiss, [2.3, 2.96], [y + 0.02, y + 0.2], [-0.66, -0.06], 0.07);
    quader(g, s.dunkel, [2.97, 2.975], [y + 0.07, y + 0.15], [-0.55, -0.17], 0);
    for (let i = 0; i < 6; i++) quader(g, s.dunkel, [2.42 + i * 0.07, 2.445 + i * 0.07], [y + 0.196, y + 0.203], [-0.52, -0.2], 0);
    quader(g, s.weiss, [2.4, 2.86], [y - 0.1, y - 0.045], [-0.58, -0.14], 0.02);
  } },
  { id: "dachfenster", schritt: "wohnen", von: VON_OBEN, aktiv: (k) => k.extras.includes("dachfenster"), baue: (g, s) => {
    const y = dach(-0.4);
    quader(g, s.weiss, [-0.68, -0.18], [y + 0.02, y + 0.06], [-0.52, -0.04], 0.015);
    const d = quader(g, s.glas, [-0.66, -0.2], [y + 0.14, y + 0.165], [-0.5, -0.06], 0.01);
    d.rotation.z = -0.32;
    rohr(g, s.dunkel, [[-0.3, y + 0.06, -0.09], [-0.33, y + 0.16, -0.09]], 0.007);
    quader(g, s.weiss, [-0.68, -0.18], [y - 0.065, y - 0.045], [-0.52, -0.04], 0.008);
    quader(g, s.tageslicht, [-0.63, -0.23], [y - 0.069, y - 0.064], [-0.47, -0.09], 0);
  } },
  { id: "sitzgruppe", schritt: "wohnen", von: DURCH_DIE_WAND, aktiv: (k) => k.extras.includes("sitzgruppe"), baue: (g, s) => {
    quader(g, s.front, [-0.36, 0.08], [F, F + 0.38], [-0.08, 0.86], 0.01);
    quader(g, s.polster, [-0.39, 0.03], [F + 0.38, F + 0.49], [-0.08, 0.86], 0.045);
    for (const z of [0.155, 0.625]) {
      const l = quader(g, s.polster, [0.0, 0.12], [F + 0.46, F + 1.06], [z - 0.225, z + 0.225], 0.05);
      l.rotation.z = -0.1;
      quader(g, s.polster, [0.045, 0.125], [F + 1.09, F + 1.25], [z - 0.12, z + 0.12], 0.035);
      quader(g, s.gurt, [-0.005, 0.0], [F + 0.52, F + 1.0], [z + 0.09, z + 0.13], 0).rotation.z = -0.1;
      quader(g, s.wolldecke, [-0.13, -0.1], [F + 0.485, F + 0.505], [z + 0.05, z + 0.09], 0.004);
    }
    quader(g, s.platte, [-0.84, -0.44], [F + 0.7, F + 0.727], [0.05, 0.84], 0.012);
    zylinder(g, s.stahl, 0.028, 0.7, -0.64, F + 0.35, 0.42);
    zylinder(g, s.stahl, 0.13, 0.015, -0.64, F + 0.008, 0.42);
    zylinder(g, s.keramik, 0.036, 0.08, -0.56, F + 0.767, 0.3);
    quader(g, s.kissen, [-0.78, -0.6], [F + 0.727, F + 0.745], [0.5, 0.74], 0.004);
  } },
  { id: "markise", schritt: "wohnen", von: VON_RECHTS, aktiv: (k) => k.extras.includes("markise"), baue: (g, s) => {
    const [a, b] = [-1.15, 2.35];
    quader(g, s.weiss, [a, b], [2.44, 2.56], [-1.13, -0.98], 0.03);
    const tuch = lege(g, new THREE.PlaneGeometry(b - a - 0.08, 2.02), s.markise, (a + b) / 2, 2.37, -2.1);
    tuch.rotation.x = -Math.PI / 2 - 0.13;
    quader(g, s.weiss, [a, b], [2.2, 2.28], [-3.13, -3.07], 0.02);
    for (const x of [a + 0.12, b - 0.12]) rohr(g, s.stahl, [[x, 2.22, -3.09], [x, 0.03, -3.09]], 0.016, 0);
  } },
  { id: "fahrradtraeger", schritt: "wohnen", von: VON_HINTEN, aktiv: (k) => k.extras.includes("fahrradtraeger"), baue: (g, s) => {
    for (const x of [3.38, 3.62]) quader(g, s.stahl, [x - 0.03, x + 0.03], [0.63, 0.66], [-0.86, 0.86], 0.008);
    for (const z of [-0.4, 0.4]) {
      rohr(g, s.stahl, [[3.66, 0.64, z], [3.24, 0.64, z], [3.2, 0.72, z], [3.2, 1.75, z]], 0.016, 0.2);
    }
    rohr(g, s.stahl, [[3.2, 1.5, -0.4], [3.2, 1.5, 0.4]], 0.014, 0);
    fahrrad(g, s.radA, s, 3.38);
    const zwei = new THREE.Group();
    fahrrad(zwei, s.radB, s, 0);
    zwei.rotation.y = Math.PI;
    zwei.position.x = 3.62;
    g.add(zwei);
  } },
];
