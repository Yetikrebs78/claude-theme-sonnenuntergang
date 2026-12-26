import * as THREE from "three";

/**
 * Karosserie des Kastenwagens als parametrische Fläche.
 * Achsen: x von der Nase (-) zum Heck (+), y nach oben, +z ist die Fahrerseite (aufgeschnitten).
 */

export const NASE = -3.15;
export const HECK = 3.15;
export const UNTEN = 0.34;
export const BODEN = 0.72;
export const RAD_X = [-2.2, 1.83];
export const RADKASTEN = 0.372;

const DACH: [number, number][] = [
  [-3.15, 0.66], [-3.13, 0.84], [-3.06, 1.0], [-2.9, 1.13], [-2.6, 1.27], [-2.34, 1.4], [-1.96, 1.92], [-1.62, 2.32],
  [-1.4, 2.48], [-1.1, 2.57], [-0.6, 2.61], [0.4, 2.62], [3.0, 2.62], [3.1, 2.59], [3.15, 2.53],
];

/** Monotone kubische Interpolation, damit die Dachlinie nicht überschwingt. */
const steigung = DACH.map((_, i) => {
  if (i === 0 || i === DACH.length - 1) return 0;
  const a = (DACH[i][1] - DACH[i - 1][1]) / (DACH[i][0] - DACH[i - 1][0]);
  const b = (DACH[i + 1][1] - DACH[i][1]) / (DACH[i + 1][0] - DACH[i][0]);
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
});
steigung[0] = (DACH[1][1] - DACH[0][1]) / (DACH[1][0] - DACH[0][0]);
export function dach(x: number): number {
  if (x <= DACH[0][0]) return DACH[0][1];
  for (let i = 0; i < DACH.length - 1; i++) {
    const [x0, y0] = DACH[i];
    const [x1, y1] = DACH[i + 1];
    if (x <= x1) {
      const h = x1 - x0;
      const t = (x - x0) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * steigung[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * steigung[i + 1];
    }
  }
  return DACH[DACH.length - 1][1];
}

export function halb(x: number, y: number): number {
  let w = 1.025;
  if (y > 1.15) w -= 0.09 * ((y - 1.15) / 1.35) ** 2;
  if (y < 0.6) w -= 0.03 * ((0.6 - y) / 0.26) ** 2;
  if (x < -2.35) w -= 0.3 * ((-2.35 - x) / 0.8) ** 2.4;
  return w;
}

const eckRadius = (x: number) => Math.min(0.17, (dach(x) - UNTEN) * 0.38);
const WOELBUNG = 0.03;

/** Punkt auf der Dachfläche, u von -1 (rechts) bis 1 (links). */
function dachPunkt(x: number, u: number, innen: number): THREE.Vector3 {
  const r = eckRadius(x);
  const zm = halb(x, dach(x) - r) - r;
  return new THREE.Vector3(x, dach(x) - innen + WOELBUNG * (1 - u * u), u * zm);
}

const N_SEITE = 12;
const N_ECKE = 7;
const N_DACH = 14;

/** Querschnitt von links unten über das Dach nach rechts unten. */
function schnitt(x: number, innen = 0): [number, number][] {
  const r = eckRadius(x);
  const top = dach(x);
  const links: [number, number][] = [];
  for (let i = 0; i <= N_SEITE; i++) {
    const y = UNTEN + ((top - r - UNTEN) * i) / N_SEITE;
    links.push([y, halb(x, y) - innen]);
  }
  const zc = halb(x, top - r) - r;
  for (let i = 1; i <= N_ECKE; i++) {
    const a = ((Math.PI / 2) * i) / N_ECKE;
    links.push([top - r + (r - innen) * Math.sin(a), zc + (r - innen) * Math.cos(a)]);
  }
  const mitte: [number, number][] = [];
  for (let i = 1; i < N_DACH; i++) {
    const u = 1 - (2 * i) / N_DACH;
    mitte.push([top - innen + WOELBUNG * (1 - u * u), zc * u]);
  }
  const rechts = links.map(([y, z]) => [y, -z] as [number, number]).reverse();
  return [...links, ...mitte, ...rechts];
}

export function haut(x0: number, x1: number, stationen: number, innen = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let n = 0;
  for (let i = 0; i <= stationen; i++) {
    const x = x0 + ((x1 - x0) * i) / stationen;
    const s = schnitt(x, innen);
    n = s.length;
    s.forEach(([y, z], j) => {
      pos.push(x, y, z);
      uv.push(x, j / n);
    });
  }
  for (let i = 0; i < stationen; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const b = a + n;
      if (innen > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Ebener Abschluss vorne oder hinten. */
export function deckel(x: number, richtung: 1 | -1, innen = 0): THREE.BufferGeometry {
  const s = schnitt(x, innen);
  const form = new THREE.Shape(s.map(([y, z]) => new THREE.Vector2(z, y)));
  const g = new THREE.ShapeGeometry(form);
  g.rotateY((richtung * Math.PI) / 2);
  if (richtung === 1) g.scale(1, 1, 1);
  g.translate(x, 0, 0);
  return g;
}

function gitter(nu: number, nv: number, punkt: (u: number, v: number) => THREE.Vector3, umdrehen: boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const p = punkt(i / nu, j / nv);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, j / nv);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      if (umdrehen) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Aufgesetzte Fläche auf Dach, Frontscheibe oder Haube. */
export function dachFlicken(x0: number, x1: number, u0: number, u1: number, abstand: number, innen = 0): THREE.BufferGeometry {
  return gitter(16, 12, (a, b) => {
    const x = x0 + (x1 - x0) * a;
    const u = u0 + (u1 - u0) * b;
    const p = dachPunkt(x, u, innen);
    const steig = (dach(x + 0.004) - dach(x - 0.004)) / 0.008;
    const n = new THREE.Vector3(-steig, 1, 0).normalize();
    return p.addScaledVector(n, abstand);
  }, innen === 0);
}

/** Aufgesetzte Fläche auf der Seitenwand. seite: 1 = Fahrerseite. */
export function seitenFlicken(
  y0: number, y1: number, xL: (t: number) => number, xR: (t: number) => number, seite: 1 | -1, abstand: number, innen = 0,
): THREE.BufferGeometry {
  return gitter(12, 10, (a, b) => {
    const y = y0 + (y1 - y0) * b;
    const x = xL(b) + (xR(b) - xL(b)) * a;
    return new THREE.Vector3(x, y, seite * (halb(x, y) - innen + abstand));
  }, (seite === -1) !== (innen > 0));
}

/** Linie auf der Seitenwand, zum Beispiel eine Türfuge. */
export function fuge(punkte: [number, number][], seite: 1 | -1, r = 0.006): THREE.BufferGeometry {
  const v: THREE.Vector3[] = [];
  for (let i = 0; i < punkte.length - 1; i++)
    for (let k = 0; k < 8; k++) {
      const x = punkte[i][0] + ((punkte[i + 1][0] - punkte[i][0]) * k) / 8;
      const y = punkte[i][1] + ((punkte[i + 1][1] - punkte[i][1]) * k) / 8;
      v.push(new THREE.Vector3(x, y, seite * (halb(x, y) + 0.001)));
    }
  const [ex, ey] = punkte[punkte.length - 1];
  v.push(new THREE.Vector3(ex, ey, seite * (halb(ex, ey) + 0.001)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, false, "catmullrom", 0.05), v.length * 2, r, 5);
}

/* ---------- Der Schnitt ---------- */

/** Ausschnitt in abgewickelten Koordinaten: x entlang des Wagens, t die Wand hoch und übers Dach. */
export const AUSSCHNITT = { x0: -0.92, x1: 2.98, t0: 0.74, t1: 3.43, r: 0.14 };
export const INNEN = 0.055;
const abwicklung = (y: number, z: number) => y + Math.max(0, 0.93 - z);

export type SchnittUniforms = { uAuf: { value: number }; uKante: { value: THREE.Color } };

const GLSL = /* glsl */ `
  varying vec3 vOrt;
  uniform float uAuf;
  uniform vec3 uKante;
  float ausschnitt() {
    if (uAuf < 0.002 || vOrt.z < 0.0) return 1.0;
    float x0 = mix(${AUSSCHNITT.x1.toFixed(3)}, ${AUSSCHNITT.x0.toFixed(3)}, uAuf);
    float t = vOrt.y + max(0.0, 0.93 - vOrt.z);
    vec2 a = vec2(x0, ${AUSSCHNITT.t0.toFixed(3)});
    vec2 b = vec2(${AUSSCHNITT.x1.toFixed(3)}, ${AUSSCHNITT.t1.toFixed(3)});
    float r = min(${AUSSCHNITT.r.toFixed(3)}, (b.x - a.x) * 0.5);
    vec2 q = abs(vec2(vOrt.x, t) - (a + b) * 0.5) - (b - a) * 0.5 + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }
  bool radkasten() {
    if (abs(vOrt.z) < 0.55) return false;
    return min(distance(vOrt.xy, vec2(${RAD_X[0].toFixed(2)}, 0.34)), distance(vOrt.xy, vec2(${RAD_X[1].toFixed(2)}, 0.34))) < ${RADKASTEN.toFixed(2)};
  }
`;

/** Erweitert ein Material so, dass Ausschnitt und Radkästen ausgespart werden. */
export function mitSchnitt<M extends THREE.Material>(m: M, u: SchnittUniforms, kante = 0, raeder = true): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOrt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOrt = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL}`)
      .replace("void main() {", `void main() {\nfloat dSchnitt = ausschnitt();\nif (dSchnitt < 0.0${raeder ? " || radkasten()" : ""}) discard;`);
    if (kante > 0)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>\nif (dSchnitt < ${kante.toFixed(3)}) diffuseColor.rgb = uKante;`,
      );
  };
  m.customProgramCacheKey = () => `schnitt-${kante}-${raeder}`;
  return m;
}

/** Schnittkante zwischen Außenhaut und Innenverkleidung. */
export function schnittkante(): THREE.BufferGeometry {
  const { x0, x1, t0, t1, r } = AUSSCHNITT;
  const weg: [number, number][] = [];
  const bogen = (cx: number, ct: number, von: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = von + (Math.PI / 2) * (i / 8);
      weg.push([cx + r * Math.cos(a), ct + r * Math.sin(a)]);
    }
  };
  const gerade = (a: [number, number], b: [number, number], n: number) => {
    for (let i = 1; i < n; i++) weg.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  bogen(x1 - r, t0 + r, -Math.PI / 2);
  gerade([x1, t0 + r], [x1, t1 - r], 40);
  bogen(x1 - r, t1 - r, 0);
  gerade([x1 - r, t1], [x0 + r, t1], 30);
  bogen(x0 + r, t1 - r, Math.PI / 2);
  gerade([x0, t1 - r], [x0, t0 + r], 40);
  bogen(x0 + r, t0 + r, Math.PI);
  gerade([x0 + r, t0], [x1 - r, t0], 30);
  weg.push(weg[0]);

  const auf = (x: number, t: number, innen: number) => {
    const s = schnitt(x, innen).filter(([, z]) => z >= 0);
    for (let i = 0; i < s.length - 1; i++) {
      const a = abwicklung(...s[i]);
      const b = abwicklung(...s[i + 1]);
      if (t >= a && t <= b) {
        const k = (t - a) / (b - a || 1);
        return [s[i][0] + (s[i + 1][0] - s[i][0]) * k, s[i][1] + (s[i + 1][1] - s[i][1]) * k];
      }
    }
    return s[s.length - 1];
  };
  const pos: number[] = [];
  const idx: number[] = [];
  weg.forEach(([x, t], i) => {
    pos.push(x, ...(auf(x, t, 0) as [number, number]), x, ...(auf(x, t, INNEN) as [number, number]));
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Grundriss des Stoßfängers. */
export function stossfaenger(): THREE.BufferGeometry {
  const kante: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const x = -2.62 + ((-3.17 + 2.62) * i) / 14;
    kante.push(new THREE.Vector2(x, halb(Math.max(x, -3.15), 0.55) + 0.02));
  }
  const form = new THREE.Shape([...kante, ...kante.map((p) => new THREE.Vector2(p.x, -p.y)).reverse()]);
  const g = new THREE.ExtrudeGeometry(form, { depth: 0.3, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.6, 0);
  return g;
}
