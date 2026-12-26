import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { hatTank, type Konfiguration, START, summe } from "@/lib/konfiguration";
import { gruppe, type SchrittId } from "@/lib/katalog";
import {
  BODEN as F, dachFlicken, deckel, fuge, haut, HECK, INNEN, mitSchnitt, NASE, RAD_X, RADKASTEN, type SchnittUniforms, schnittkante, seitenFlicken, stossfaenger,
} from "./karosserie";
import { MODULE, type Modul, quader, zylinder } from "./module";
import { type Stoffe, stoffe } from "./stoffe";

export type Blick = "gesamt" | "hero" | SchrittId;

/** Ziel, Drehung (Grad, minus = Richtung Nase), Höhe (Grad) und Breite, die ins Bild passen muss. */
const BLICKE: Record<Blick, { ziel: [number, number, number]; dreh: number; hoch: number; breite: number; hoehe: number }> = {
  gesamt: { ziel: [0, 1.18, 0], dreh: -24, hoch: 19, breite: 7.4, hoehe: 3.9 },
  hero: { ziel: [0, 0.98, 0], dreh: -26, hoch: 17, breite: 7.5, hoehe: 4.2 },
  basis: { ziel: [0, 1.18, 0], dreh: -30, hoch: 16, breite: 7.4, hoehe: 3.8 },
  schlafen: { ziel: [1.9, 1.45, 0], dreh: -20, hoch: 24, breite: 4, hoehe: 2.7 },
  kueche: { ziel: [0.6, 1.5, -0.2], dreh: -6, hoch: 17, breite: 3.6, hoehe: 2.5 },
  bad: { ziel: [1.2, 1.55, -0.1], dreh: -9, hoch: 15, breite: 3.6, hoehe: 2.7 },
  strom: { ziel: [1.2, 1.55, 0], dreh: -14, hoch: 36, breite: 5.2, hoehe: 3.2 },
  wohnen: { ziel: [-0.2, 1.45, 0], dreh: -14, hoch: 22, breite: 5, hoehe: 2.9 },
  reise: { ziel: [0, 1.18, 0], dreh: -24, hoch: 19, breite: 7.4, hoehe: 3.9 },
};

type Zustand = { def: Modul; gruppe: THREE.Group | null; an: boolean; t: number; warten: number };

const weich = (t: number) => 1 - (1 - t) ** 3;
const rad = THREE.MathUtils.degToRad;

export class VanSzene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(28, 1, 0.5, 80);
  private controls: OrbitControls;
  private s: Stoffe;
  private schnitt: SchnittUniforms = { uAuf: { value: 0 }, uKante: { value: new THREE.Color("#f5c400") } };
  private aufbau = new THREE.Group();
  private module: Zustand[] = MODULE.map((def) => ({ def, gruppe: null, an: false, t: 0, warten: 0 }));
  private sitze: THREE.Group[] = [];
  private tank = new THREE.Group();
  private wasser!: THREE.Mesh;
  private kante!: THREE.Mesh;
  private umgebung: THREE.Texture;
  private beobachter: ResizeObserver;

  private k: Konfiguration = START;
  private ziel = { auf: 1, senk: 0, dreh: 0, wasser: 0, tank: 0 };
  private ist = { auf: 0, senk: 0, senkV: 0, dreh: 0, wasser: 0, tank: 0 };
  private flug: { von: THREE.Vector3; vonZiel: THREE.Vector3; nach: THREE.Vector3; nachZiel: THREE.Vector3; t: number } | null = null;
  private blickId: Blick;
  private frei = false;
  private bild = 0;
  private zuletzt = 0;
  private sichtbar = true;
  private tot = false;
  private ruhig: boolean;
  private druck: { x: number; y: number } | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private o: { blick?: Blick; bedienbar?: boolean; aufSchritt?: (s: SchrittId) => void } = {},
  ) {
    this.blickId = o.blick ?? "gesamt";
    this.ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const klein = Math.min(screen.width, screen.height) < 700;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const raum = new RoomEnvironment();
    this.umgebung = pmrem.fromScene(raum, 0.04).texture;
    raum.dispose();
    pmrem.dispose();
    this.scene.environment = this.umgebung;
    this.scene.environmentIntensity = 0.55;

    const sonne = new THREE.DirectionalLight("#fff4e0", 2.3);
    sonne.position.set(-3.6, 7.5, 6.5);
    sonne.castShadow = true;
    sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048);
    Object.assign(sonne.shadow.camera, { left: -5, right: 5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
    sonne.shadow.bias = -0.0006;
    sonne.shadow.normalBias = 0.02;
    const himmel = new THREE.HemisphereLight("#dcecff", "#8fa6bf", 0.35);
    this.scene.add(sonne, himmel);

    this.s = stoffe(this.schnitt);
    this.baueWagen();
    this.scene.add(this.aufbau);

    this.controls = new OrbitControls(this.kamera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enabled = o.bedienbar ?? true;
    this.controls.minPolarAngle = rad(12);
    this.controls.maxPolarAngle = rad(88);
    this.controls.rotateSpeed = 0.75;
    // Das Mausrad gehört der Seite. Gezoomt wird über Knöpfe, Strg+Rad oder zwei Finger.
    this.controls.enableZoom = true;
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("wheel", this.amRad, { capture: true, passive: true });
    this.controls.addEventListener("start", () => { this.flug = null; this.frei = true; this.wecke(); });
    this.controls.addEventListener("change", () => this.wecke());
    canvas.addEventListener("pointerdown", this.runter);
    canvas.addEventListener("pointerup", this.hoch);

    this.beobachter = new ResizeObserver(() => this.groesse());
    this.beobachter.observe(canvas.parentElement ?? canvas);
    this.groesse();
    if (this.ruhig) this.ist.auf = 1;
  }

  /* ---------- Schnittstelle ---------- */

  setze(k: Konfiguration, sofort = false) {
    this.k = k;
    let i = 0;
    for (const m of this.module) {
      const an = m.def.aktiv(k);
      if (an && !m.gruppe) this.baueModul(m);
      if (an !== m.an) {
        m.an = an;
        m.warten = an ? 0.12 + i++ * 0.13 : 0;
      }
      if (sofort || this.ruhig) { m.t = an ? 1 : 0; m.warten = 0; }
    }
    const lack = gruppe("lack").optionen.find((x) => x.id === k.wahl.lack)!.farbe!;
    this.s.lack.color.set(lack);
    this.s.lackTeile.color.set(lack);
    this.s.front.color.set(gruppe("fronten").optionen.find((x) => x.id === k.wahl.fronten)!.farbe!);
    const s = summe(k);
    this.ziel.senk = THREE.MathUtils.clamp((s.kg - 2500) / 1000, 0, 1.4) * -0.085;
    this.ziel.dreh = k.extras.includes("drehsitze") ? 1 : 0;
    this.ziel.tank = hatTank(k) ? 1 : 0;
    this.ziel.wasser = k.wasser / 100;
    if (sofort || this.ruhig) Object.assign(this.ist, this.ziel, { senkV: 0 });
    this.wecke();
  }

  blick(id: Blick, sofort = false) {
    this.blickId = id;
    this.frei = false;
    const { pos, ziel } = this.blickpunkt(id);
    if (sofort || this.ruhig) {
      this.kamera.position.copy(pos);
      this.controls.target.copy(ziel);
      this.flug = null;
    } else this.flug = { von: this.kamera.position.clone(), vonZiel: this.controls.target.clone(), nach: pos, nachZiel: ziel, t: 0 };
    this.wecke();
  }

  oeffne(auf: boolean) {
    this.ziel.auf = auf ? 1 : 0;
    if (this.ruhig) this.ist.auf = this.ziel.auf;
    this.wecke();
  }

  drehe(grad: number) {
    this.schwenke((v) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), rad(grad)));
  }

  zoome(faktor: number) {
    this.schwenke((v) => v.setLength(THREE.MathUtils.clamp(v.length() * faktor, this.controls.minDistance, this.controls.maxDistance)));
  }

  /** Standbild als Datei. Ohne Hintergrundfarbe bleibt es durchsichtig. */
  foto(hintergrund?: string, typ = "image/png"): string {
    this.zeichne();
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const x = c.getContext("2d")!;
    if (hintergrund) { x.fillStyle = hintergrund; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(this.canvas, 0, 0);
    return c.toDataURL(typ, 0.9);
  }

  zeige(sichtbar: boolean) {
    this.sichtbar = sichtbar;
    if (sichtbar) this.wecke();
  }

  /** true, sobald nichts mehr in Bewegung ist */
  get steht() { return this.bild === 0; }

  zerstoere() {
    this.tot = true;
    cancelAnimationFrame(this.bild);
    this.beobachter.disconnect();
    this.controls.dispose();
    this.canvas.removeEventListener("wheel", this.amRad, { capture: true });
    this.canvas.removeEventListener("pointerdown", this.runter);
    this.canvas.removeEventListener("pointerup", this.hoch);
    this.scene.traverse((n) => { if (n instanceof THREE.Mesh) n.geometry.dispose(); });
    for (const m of Object.values(this.s)) {
      if ("map" in m && m.map) m.map.dispose();
      m.dispose();
    }
    this.umgebung.dispose();
    this.renderer.dispose();
  }

  /* ---------- Kamera ---------- */

  private blickpunkt(id: Blick) {
    const b = BLICKE[id];
    const halbV = Math.tan(rad(this.kamera.fov / 2));
    // In flachen Bühnen liegen oben Knöpfe über dem Bild: weiter weg und etwas höher zielen
    const h = this.canvas.clientHeight || 600;
    const flach = this.o.bedienbar === false ? 0 : THREE.MathUtils.clamp((420 - h) / 240, 0, 1);
    const abstand = Math.max(b.breite / 2 / (halbV * this.kamera.aspect), (b.hoehe * (1 + 0.3 * flach)) / 2 / halbV) + 1.1;
    const ziel = new THREE.Vector3(...b.ziel);
    ziel.y += 0.28 * flach;
    const az = rad(b.dreh);
    const el = rad(b.hoch);
    const pos = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(abstand).add(ziel);
    return { pos, ziel };
  }

  private schwenke(f: (v: THREE.Vector3) => THREE.Vector3) {
    const ziel = this.controls.target.clone();
    const start = this.flug ? this.flug.nach.clone() : this.kamera.position.clone();
    const nach = f(start.sub(ziel)).add(ziel);
    this.frei = true;
    if (this.ruhig) this.kamera.position.copy(nach);
    else this.flug = { von: this.kamera.position.clone(), vonZiel: ziel.clone(), nach, nachZiel: ziel, t: 0.35 };
    this.wecke();
  }

  private groesse() {
    const el = this.canvas.parentElement ?? this.canvas;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.kamera.updateProjectionMatrix();
    const weit = this.blickpunkt("gesamt").pos.length();
    this.controls.maxDistance = weit * 1.35;
    this.controls.minDistance = 3;
    if (!this.frei) this.blick(this.blickId, !this.flug);
    this.zeichne();
    this.wecke();
  }

  private amRad = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); };
  private runter = (e: PointerEvent) => { this.druck = { x: e.clientX, y: e.clientY }; };
  private hoch = (e: PointerEvent) => {
    if (!this.druck || !this.o.aufSchritt || Math.hypot(e.clientX - this.druck.x, e.clientY - this.druck.y) > 6) return;
    const r = this.canvas.getBoundingClientRect();
    const strahl = new THREE.Raycaster();
    strahl.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.kamera);
    const gruppen = this.module.filter((m) => m.an && m.gruppe).map((m) => m.gruppe!);
    let n: THREE.Object3D | null = strahl.intersectObjects(gruppen, true)[0]?.object ?? null;
    while (n && !n.userData.schritt) n = n.parent;
    if (n) this.o.aufSchritt(n.userData.schritt as SchrittId);
  };

  /* ---------- Bildschleife: läuft nur, solange sich etwas bewegt ---------- */

  private wecke() {
    if (this.bild || this.tot || !this.sichtbar) return;
    this.zuletzt = performance.now();
    this.bild = requestAnimationFrame(this.takt);
  }

  private takt = (jetzt: number) => {
    this.bild = 0;
    if (this.tot) return;
    const dt = Math.min(0.05, Math.max(0.001, (jetzt - this.zuletzt) / 1000));
    this.zuletzt = jetzt;
    let lebt = this.bewege(dt);
    if (this.flug) {
      const f = this.flug;
      f.t = Math.min(1, f.t + dt / 1.1);
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      this.controls.target.lerpVectors(f.vonZiel, f.nachZiel, e);
      // auf einem Bogen fliegen, nicht mitten durch den Van
      const a = new THREE.Spherical().setFromVector3(f.von.clone().sub(f.vonZiel));
      const b = new THREE.Spherical().setFromVector3(f.nach.clone().sub(f.nachZiel));
      let d = b.theta - a.theta;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      const sp = new THREE.Spherical(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + d * e);
      this.kamera.position.setFromSpherical(sp).add(this.controls.target);
      if (f.t >= 1) this.flug = null;
      lebt = true;
    }
    if (this.controls.update()) lebt = true;
    this.zeichne();
    if (lebt && this.sichtbar && !this.bild) this.bild = requestAnimationFrame(this.takt);
  };

  private bewege(dt: number): boolean {
    const { ist, ziel } = this;
    let lebt = false;
    const nach = (key: "auf" | "dreh" | "wasser" | "tank", tempo: number) => {
      const d = ziel[key] - ist[key];
      if (Math.abs(d) < 0.002) ist[key] = ziel[key];
      else { ist[key] += Math.sign(d) * Math.min(Math.abs(d), tempo * dt); lebt = true; }
    };
    nach("auf", 0.75);
    nach("dreh", 1.1);
    nach("wasser", 0.7);
    nach("tank", 1.8);
    // Fahrwerk als gedämpfte Feder: Jedes Kilo drückt den Van sichtbar nach unten
    ist.senkV += ((ziel.senk - ist.senk) * 95 - ist.senkV * 9) * dt;
    ist.senk += ist.senkV * dt;
    if (Math.abs(ziel.senk - ist.senk) < 0.0004 && Math.abs(ist.senkV) < 0.002) { ist.senk = ziel.senk; ist.senkV = 0; } else lebt = true;

    for (const m of this.module) {
      const soll = m.an ? 1 : 0;
      if (m.t === soll) continue;
      lebt = true;
      if (m.warten > 0) { m.warten -= dt; continue; }
      m.t = THREE.MathUtils.clamp(m.t + (m.an ? dt / 0.75 : -dt / 0.4), 0, 1);
    }
    return lebt;
  }

  private zeichne() {
    const { ist } = this;
    this.schnitt.uAuf.value = weich(ist.auf);
    this.kante.visible = ist.auf > 0.985;
    this.aufbau.position.y = ist.senk;
    this.aufbau.rotation.z = ist.senk * 0.06;
    const dreh = ist.dreh < 0.5 ? 2 * ist.dreh ** 2 : 1 - (-2 * ist.dreh + 2) ** 2 / 2;
    this.sitze[0].rotation.y = Math.PI * dreh;
    this.sitze[1].rotation.y = -Math.PI * dreh;
    this.tank.visible = ist.tank > 0.01;
    this.tank.position.z = (1 - weich(ist.tank)) * 2.4;
    this.wasser.scale.y = Math.max(0.001, ist.wasser);
    this.wasser.visible = ist.wasser > 0.01;
    for (const m of this.module) {
      if (!m.gruppe) continue;
      m.gruppe.visible = m.t > 0;
      const e = 1 - weich(m.t);
      m.gruppe.position.set(m.def.von[0] * e, m.def.von[1] * e, m.def.von[2] * e);
    }
    this.renderer.render(this.scene, this.kamera);
  }

  /* ---------- Aufbau ---------- */

  private baueModul(m: Zustand) {
    const g = new THREE.Group();
    g.userData.schritt = m.def.schritt;
    m.def.baue(g, this.s);
    g.visible = false;
    m.gruppe = g;
    this.aufbau.add(g);
  }

  private netz(geo: THREE.BufferGeometry, mat: THREE.Material, wirft = true, eltern: THREE.Object3D = this.aufbau) {
    const n = new THREE.Mesh(geo, mat);
    n.castShadow = wirft;
    n.receiveShadow = true;
    eltern.add(n);
    return n;
  }

  private baueWagen() {
    const s = this.s;
    const tiefe = mitSchnitt(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), this.schnitt);

    // Haut
    for (const g of [haut(NASE, -1.1, 70), haut(-1.1, HECK, 60), deckel(NASE, -1), deckel(HECK, 1)]) this.netz(g, s.lack).customDepthMaterial = tiefe;
    this.netz(haut(-1.0, HECK - 0.05, 24, INNEN), s.verkleidung, false);
    this.netz(deckel(HECK - 0.05, -1, INNEN), s.verkleidung, false);
    this.netz(haut(-2.7, -1.0, 30, INNEN), s.fahrerhaus, false);
    this.kante = this.netz(schnittkante(), s.kante, false);
    (s.kante as THREE.Material).side = THREE.DoubleSide;

    // Scheiben und Fenster
    this.netz(dachFlicken(-2.27, -1.52, -1.02, 1.02, 0.008), s.glas, false);
    this.netz(dachFlicken(-2.2, -1.55, -0.95, 0.95, -0.012, INNEN), s.tageslicht, false);
    for (const seite of [1, -1] as const) {
      const vorn = (t: number) => -2.2 + 0.66 * t ** 1.15;
      this.netz(seitenFlicken(1.42, 2.16, vorn, () => -1.2, seite, 0.006), s.glas, false);
      this.netz(seitenFlicken(1.5, 2.1, (t) => vorn(t) + 0.12, () => -1.26, seite, 0.004, INNEN), s.tageslicht, false);
      this.netz(seitenFlicken(1.72, 2.12, () => 2.0, () => 2.75, seite, 0.006), s.glasSchnitt, false);
      // Fahrerhaustür
      this.netz(fuge([[-2.27, 1.38], [-2.3, 0.95], [-2.0, 0.76], [-1.72, 0.62], [-1.08, 0.62], [-1.08, 2.24], [-1.52, 2.24]], seite), s.fugeSchnitt, false);
      quader(this.aufbau, s.kunststoff, [-1.36, -1.18], [1.2, 1.24], seite === 1 ? [1.02, 1.05] : [-1.05, -1.02], 0.012);
      // Spiegel
      const z = seite * 1.16;
      quader(this.aufbau, s.kunststoff, [-2.12, -2.0], [1.42, 1.78], [z - 0.1, z + 0.1], 0.04);
      quader(this.aufbau, s.kunststoff, [-2.1, -2.03], [1.44, 1.52], seite === 1 ? [0.95, 1.1] : [-1.1, -0.95], 0.02);
      // Leiste, Schweller, Radlauf
      this.netz(seitenFlicken(0.62, 0.7, () => -1.74, () => 1.38, seite, 0.012), s.kunststoff, false);
      this.netz(seitenFlicken(0.62, 0.7, () => 2.28, () => 3.12, seite, 0.012), s.kunststoff, false);
      for (const x of RAD_X) {
        const lauf = this.netz(new THREE.TorusGeometry(RADKASTEN + 0.008, 0.022, 8, 40, Math.PI), s.kunststoff, false);
        lauf.position.set(x, 0.34, seite * 1.012);
        const innen = this.netz(new THREE.CylinderGeometry(RADKASTEN, RADKASTEN, 0.4, 32, 1, true, Math.PI / 2, Math.PI), s.gummi, false);
        innen.rotation.x = Math.PI / 2;
        innen.position.set(x, 0.34, seite * 0.8);
        const wand = this.netz(new THREE.CircleGeometry(RADKASTEN, 32), s.gummi, false);
        wand.position.set(x, 0.34, seite * 0.6);
        if (seite === -1) wand.rotation.y = Math.PI;
      }
      // Radkasten im Laderaum
      quader(this.aufbau, s.radhaus, [1.44, 2.21], [F - 0.02, F + 0.09], seite === 1 ? [0.75, 0.95] : [-0.95, -0.75], 0.03);
      // Leuchten
      this.netz(dachFlicken(-3.122, -2.9, seite * 0.57, seite * 1.03, 0.004), s.dunkel, false);
      this.netz(dachFlicken(-3.112, -2.95, seite * 0.64, seite * 0.98, 0.009), s.licht, false);
      const rl = seite === 1 ? [0.88, 0.96] : [-0.96, -0.88];
      quader(this.aufbau, s.rueckleuchte, [3.145, 3.175], [1.0, 1.62], rl as [number, number], 0.012);
    }
    this.netz(dachFlicken(-3.142, -3.05, -0.5, 0.5, 0.006), s.kunststoff, false);
    this.netz(stossfaenger(), s.kunststoff);
    quader(this.aufbau, s.kennzeichen, [-3.2, -3.185], [0.42, 0.52], [-0.26, 0.26], 0.004);

    // Schiebetür und Fenster auf der Beifahrerseite, außen und innen
    this.netz(fuge([[-0.86, 0.68], [-0.86, 2.36], [0.36, 2.36], [0.36, 0.68], [-0.86, 0.68]], -1), s.fugeSchnitt, false);
    this.netz(fuge([[0.36, 1.5], [1.7, 1.5]], -1, 0.012), s.fugeSchnitt, false);
    this.netz(seitenFlicken(1.55, 2.12, () => -0.72, () => 0.0, -1, 0.006), s.glas, false);
    for (const [a, b, u, o] of [[-0.72, 0.0, 1.55, 2.12], [2.0, 2.75, 1.72, 2.08]]) {
      this.netz(seitenFlicken(u - 0.04, o + 0.04, () => a - 0.04, () => b + 0.04, -1, -0.006, INNEN), s.dunkel, false);
      this.netz(seitenFlicken(u, o, () => a, () => b, -1, -0.012, INNEN), s.tageslicht, false);
    }

    // Heck
    quader(this.aufbau, s.fugeSchnitt, [3.15, 3.156], [0.62, 2.42], [-0.005, 0.005], 0);
    for (const z of [-0.45, 0.45]) quader(this.aufbau, s.glas, [3.145, 3.16], [1.6, 2.15], [z - 0.3, z + 0.3], 0.006);
    quader(this.aufbau, s.kunststoff, [3.1, 3.24], [0.38, 0.6], [-0.98, 0.98], 0.03);
    quader(this.aufbau, s.kennzeichen, [3.155, 3.17], [0.9, 1.01], [0.12, 0.64], 0.004);

    // Boden und Unterbau
    const boden = quader(this.aufbau, s.boden, [-0.98, 3.09], [F - 0.05, F], [-0.955, 0.955], 0);
    boden.castShadow = false;
    quader(this.aufbau, s.kunststoff, [-2.7, 3.08], [0.36, 0.67], [-0.58, 0.58], 0);
    quader(this.aufbau, s.kunststoff, [-1.72, 1.36], [0.36, 0.67], [-0.95, 0.95], 0);
    quader(this.aufbau, s.kunststoff, [-2.5, -0.98], [0.62, 0.68], [-0.93, 0.93], 0);

    this.baueFahrerhaus();
    this.baueTank();
    this.baueRaeder();
  }

  private baueFahrerhaus() {
    const s = this.s;
    quader(this.aufbau, s.kunststoff, [-2.45, -2.05], [1.0, 1.36], [-0.9, 0.9], 0.08);
    const lenk = this.netz(new THREE.TorusGeometry(0.19, 0.017, 8, 32), s.gummi);
    lenk.position.set(-1.96, 1.42, 0.46);
    lenk.rotation.set(0, Math.PI / 2, 0);
    lenk.rotateX(0.5);
    for (const z of [0.47, -0.47]) {
      const g = new THREE.Group();
      g.position.set(-1.36, 0, z);
      quader(g, s.dunkel, [-0.2, 0.2], [0.68, 0.98], [-0.2, 0.2], 0.02);
      quader(g, s.sitz, [-0.28, 0.22], [0.98, 1.14], [-0.24, 0.24], 0.06);
      const l = quader(g, s.sitz, [0.12, 0.26], [1.08, 1.72], [-0.23, 0.23], 0.065);
      l.rotation.z = -0.14;
      const kopf = quader(g, s.sitz, [0.2, 0.31], [1.74, 1.95], [-0.13, 0.13], 0.045);
      kopf.rotation.z = -0.14;
      this.sitze.push(g);
      this.aufbau.add(g);
    }
  }

  private baueTank() {
    const s = this.s;
    const [x0, x1] = [1.84, 2.84];
    quader(this.tank, s.tank, [x0, x1], [F + 0.01, F + 0.3], [-0.74, -0.32], 0.03);
    const w = new THREE.BoxGeometry(x1 - x0 - 0.03, 0.26, 0.39);
    w.translate(0, 0.13, 0);
    this.wasser = this.netz(w, s.wasser, false, this.tank);
    this.wasser.position.set((x0 + x1) / 2, F + 0.02, -0.53);
    zylinder(this.tank, s.dunkel, 0.045, 0.02, 2.0, F + 0.31, -0.53);
    this.aufbau.add(this.tank);
  }

  private baueRaeder() {
    const s = this.s;
    for (const x of RAD_X)
      for (const seite of [1, -1]) {
        const g = new THREE.Group();
        const reifen = this.netz(new THREE.TorusGeometry(0.262, 0.078, 16, 48), s.gummi, true, g);
        reifen.scale.z = 1.35;
        zylinder(g, s.felge, 0.205, 0.17, 0, 0, 0, "z");
        zylinder(g, s.dunkel, 0.18, 0.174, 0, 0, 0, "z");
        for (let i = 0; i < 6; i++) {
          const sp = quader(g, s.felge, [-0.024, 0.024], [0.03, 0.2], [0.075, 0.094], 0.008);
          sp.position.applyAxisAngle(new THREE.Vector3(0, 0, 1), (i * Math.PI) / 3);
          sp.rotation.z = (i * Math.PI) / 3;
        }
        zylinder(g, s.felge, 0.055, 0.2, 0, 0, 0, "z");
        g.position.set(x, 0.34, seite * 0.9);
        if (seite === -1) g.rotation.y = Math.PI;
        this.scene.add(g);
      }
    // Fahrzeugwaage
    quader(this.scene, s.waage, [-3.7, 3.7], [-0.1, 0], [-1.55, 1.55], 0.02);
    quader(this.scene, s.waageRand, [-3.74, 3.74], [-0.13, -0.05], [-1.59, 1.59], 0.02);
    for (const x of [-3.45, 3.45]) quader(this.scene, s.kante, [x - 0.04, x + 0.04], [0, 0.004], [-1.35, 1.35], 0);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.1), s.schatten);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.006;
    this.scene.add(blob);
  }
}
