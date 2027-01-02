import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rgb, solid as inked, type Look, type Toon } from "./toon";

// What he holds on the different pages. All of it is built from simple shapes in the same two-tone look.

const NAVY = "#1B1F4B", YELLOW = "#FFD166", CORAL = "#FF6B5E", GREEN = "#06D6A0", PURPLE = "#845EF7", SKY = "#7CCBF8";

/** a picture drawn on a canvas */
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.lineCap = g.lineJoin = "round";
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const cloud = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x - r, y, r * .62, Math.PI * .5, Math.PI * 1.45); g.arc(x - r * .1, y - r * .45, r * .85, Math.PI * 1.1, Math.PI * 1.85); g.arc(x + r, y, r * .62, Math.PI * 1.5, Math.PI * .5);
  g.closePath();
};

export function createProps(look: Look) {
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);

  const solid = (geometry: THREE.BufferGeometry, look3: Toon, ink?: number) => {
    const mesh = inked(look, geometry, look3, ink);
    for (const m of [mesh, ...mesh.children] as THREE.Mesh[]) { keep(m.geometry); keep(m.material as THREE.Material); }
    return mesh;
  };
  const group = (...o: THREE.Object3D[]) => new THREE.Group().add(...o);
  const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const box = (w: number, h: number, d: number, r = .04) => new RoundedBoxGeometry(w, h, d, 3, r);
  const rod = (a: [number, number], b: [number, number], r: number) => {
    const m = new THREE.CapsuleGeometry(r, Math.hypot(b[0] - a[0], b[1] - a[1]), 6, 14);
    m.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2);
    return m.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
  };

  /** a flat shape with some thickness and soft edges */
  const slab = (shape: THREE.Shape, depth = .16) => toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 28 }).translate(0, 0, -depth / 2), 1);

  /** a polygon with round corners; at a sharp corner the ink line would break */
  const rounded = (points: [number, number][], r: number) => {
    const shape = new THREE.Shape(), p = points.map(([x, y]) => new THREE.Vector2(x, y)), n = p.length;
    const near = (a: THREE.Vector2, b: THREE.Vector2) => a.clone().lerp(b, Math.min(.5, r / a.distanceTo(b)));
    p.forEach((c, i) => {
      const from = near(c, p[(i + n - 1) % n]), to = near(c, p[(i + 1) % n]);
      if (i) shape.lineTo(from.x, from.y); else shape.moveTo(from.x, from.y);
      shape.quadraticCurveTo(c.x, c.y, to.x, to.y);
    });
    return shape;
  };

  return {
    /** iced coffee to go; origin in the middle of the cup, up = +y */
    cup() {
      const drink = paint(512, 256, (g) => {
        g.fillStyle = "#E4F1FB"; g.fillRect(0, 0, 512, 256);
        g.fillStyle = "#8A5232"; g.fillRect(0, 74, 512, 190);
        g.fillStyle = "#C58B5C"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 64, 78, 40, 9, 0, 0, 7); g.fill(); }
        g.fillStyle = "#5F3322"; g.fillRect(0, 196, 512, 60);
        // ice
        for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 64 + 26, 84 + (i % 3) * 20); g.rotate(i * 1.3); g.fillStyle = i % 2 ? "#D9A77C" : "#F3DCC4"; g.beginPath(); g.roundRect(-19, -19, 38, 38, 8); g.fill(); g.restore(); }
        // the light on the plastic, and a label with the cloud of this site
        g.fillStyle = "rgba(255,255,255,.75)"; for (const x of [18, 274]) g.fillRect(x, 0, 13, 256);
        for (const x of [142, 398]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, 142, 50, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = NAVY; g.stroke(); cloud(g, x, 152, 24); g.fillStyle = SKY; g.fill(); g.lineWidth = 5; g.stroke(); }
      });
      return group(
        solid(new THREE.CylinderGeometry(.40, .31, 1.05, 40, 1), { map: keep(drink) }),
        at(solid(new THREE.CylinderGeometry(.43, .43, .09, 40), { color: "#FFFFFF" }), 0, .55, 0),
        at(solid(new THREE.CylinderGeometry(.34, .40, .10, 40), { color: "#FFFFFF" }, .02), 0, .63, 0),
        at(solid(new THREE.CylinderGeometry(.045, .045, .80, 12), { color: CORAL }, .020), .03, .95, -.05, -.16),
      );
    },

    /** origin at the hinge; the keyboard points to -z (to him), the lid stands up */
    laptop() {
      const lid = paint(768, 512, (g) => {
        g.fillStyle = "#3A3F66"; g.fillRect(0, 0, 768, 512);
        const sticker = (x: number, y: number, a: number, draw: () => void) => { g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 9; g.strokeStyle = NAVY; draw(); g.restore(); };
        // die-cut stickers: sun, code, pen, chart, cloud, star
        sticker(160, 160, -.1, () => { g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.fill(); g.strokeStyle = "#FF9F43"; g.lineWidth = 20; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; g.beginPath(); g.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); g.lineTo(Math.cos(a) * 84, Math.sin(a) * 84); g.stroke(); } g.fillStyle = YELLOW; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.strokeStyle = NAVY; g.lineWidth = 8; g.stroke(); g.beginPath(); g.arc(0, 6, 24, .3, 2.84); g.stroke(); g.fillStyle = NAVY; for (const x of [-18, 18]) { g.beginPath(); g.arc(x, -10, 6, 0, 7); g.fill(); } });
        sticker(566, 128, .08, () => { g.fillStyle = PURPLE; g.beginPath(); g.roundRect(-132, -66, 264, 132, 30); g.fill(); g.lineWidth = 12; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = 20; g.beginPath(); g.moveTo(-52, -30); g.lineTo(-86, 0); g.lineTo(-52, 30); g.moveTo(52, -30); g.lineTo(86, 0); g.lineTo(52, 30); g.moveTo(16, -36); g.lineTo(-16, 36); g.stroke(); });
        sticker(374, 300, -.06, () => { cloud(g, 0, 26, 74); g.fillStyle = SKY; g.fill(); g.lineWidth = 24; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = 9; g.strokeStyle = NAVY; g.stroke(); g.fill(); g.fillStyle = NAVY; for (const x of [-22, 22]) { g.beginPath(); g.arc(x, 6, 8, 0, 7); g.fill(); } g.lineWidth = 7; g.beginPath(); g.arc(0, 14, 12, .2, 2.94); g.stroke(); });
        sticker(170, 398, .1, () => { g.fillStyle = CORAL; g.beginPath(); g.roundRect(-86, -70, 172, 140, 26); g.fill(); g.lineWidth = 12; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#fff"; [[-52, 34], [-12, 60], [28, 88]].forEach(([x, h]) => g.fillRect(x, 46 - h, 26, h)); });
        sticker(600, 374, -.12, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 46 : 98; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 34; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = YELLOW; g.fill(); g.lineWidth = 9; g.strokeStyle = NAVY; g.stroke(); });
      });
      // on the screen: this site
      const site = paint(640, 400, (g) => {
        g.fillStyle = "#4FB0F2"; g.fillRect(0, 0, 640, 400); g.fillStyle = SKY; g.fillRect(0, 190, 640, 210);
        g.fillStyle = "#fff"; g.beginPath(); g.roundRect(150, 22, 340, 40, 20); g.fill();
        g.fillStyle = YELLOW; g.beginPath(); g.arc(548, 118, 40, 0, 7); g.fill();
        g.strokeStyle = NAVY; g.lineWidth = 30; for (const [y, w] of [[118, 150], [166, 110]]) { g.beginPath(); g.moveTo(320 - w, y); g.lineTo(320 + w, y); g.stroke(); }
        g.fillStyle = YELLOW; g.beginPath(); g.roundRect(236, 208, 168, 54, 27); g.fill();
        g.fillStyle = "#fff"; g.lineWidth = 9; for (const [x, y, r] of [[60, 372, 86], [580, 372, 86], [205, 396, 72], [435, 396, 72], [320, 410, 78]]) { cloud(g, x, y, r); g.fill(); g.stroke(); }
      });
      const back = solid(new THREE.PlaneGeometry(2.86, 1.86), { map: keep(lid) }, 0);
      const screen = solid(new THREE.PlaneGeometry(2.7, 1.68), { map: keep(site), code: "flatK = 1.;" }, 0);
      const cover = group(at(solid(box(3.0, 2.0, .09, .045), { color: "#3A3F66" }, .034), 0, 1.0, 0), at(back, 0, 1.0, .0475), at(screen, 0, 1.02, -.048, 0, Math.PI));
      cover.rotation.x = .24;
      const keys = solid(new THREE.PlaneGeometry(2.6, .95), { color: "#4A4F78", code: `vec2 k = fract(vU * vec2(13., 5.)); base = mix(${rgb("#23264A")}, base, step(.12, k.x) * step(.16, k.y));` }, 0);
      return group(cover, at(solid(box(3.0, .11, 2.0, .05), { color: "#AEB4D6" }, .034), 0, -.03, -1.0), at(keys, 0, .028, -.72, -Math.PI / 2));
    },

    /** nose to +z */
    plane() {
      const nose = [0, 0, 1.05], keel = [0, -.36, -.85], L = [-.92, .16, -.85], R = [.92, .16, -.85], l = [-.10, .05, -.85], r = [.10, .05, -.85];
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([nose, L, l, nose, l, keel, nose, keel, r, nose, r, R].flat(), 3));
      // corners as uv: the shader draws the folds as ink lines of the same width everywhere
      g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => [1, 0, 0, 1, 0, 0]).flat(), 2));
      g.computeVertexNormals();
      return group(solid(g, { color: "#FFFFFF", shade: "#B9C4EE", side: THREE.DoubleSide, code: "vec3 b = vec3(vU, 1. - vU.x - vU.y), w = fwidth(b) * 1.7; b = smoothstep(w * .6, w, b); ink = 1. - min(b.x, min(b.y, b.z)); rimK = 0.; shadowK = 0.;" }, 0));
    },

    /** a folded map, 2.9 × 1.9, picture on both sides */
    map() {
      const art = paint(1024, 672, (g) => {
        g.fillStyle = "#BDE7FA"; g.fillRect(0, 0, 1024, 672);
        g.fillStyle = "#FFF1CF"; g.beginPath(); g.moveTo(0, 210); g.bezierCurveTo(200, 90, 330, 260, 520, 170); g.bezierCurveTo(700, 80, 820, 190, 1024, 90); g.lineTo(1024, 540); g.bezierCurveTo(840, 640, 700, 480, 520, 580); g.bezierCurveTo(330, 660, 160, 520, 0, 610); g.closePath(); g.fill();
        g.fillStyle = "#8FE3BE"; for (const [x, y, a, b] of [[190, 380, 110, 62], [640, 290, 130, 60], [880, 420, 90, 58]]) { g.beginPath(); g.ellipse(x, y, a, b, .2, 0, 7); g.fill(); }
        g.strokeStyle = "#7CCBF8"; g.lineWidth = 22; g.beginPath(); g.moveTo(440, 200); g.bezierCurveTo(380, 330, 520, 420, 430, 600); g.stroke();
        g.strokeStyle = CORAL; g.lineWidth = 16; g.setLineDash([34, 30]); g.beginPath(); g.moveTo(130, 480); g.bezierCurveTo(260, 260, 420, 520, 560, 400); g.bezierCurveTo(660, 310, 740, 480, 850, 270); g.stroke(); g.setLineDash([]);
        g.lineWidth = 24; g.beginPath(); g.moveTo(818, 208); g.lineTo(886, 276); g.moveTo(886, 208); g.lineTo(818, 276); g.stroke();
        g.fillStyle = PURPLE; g.beginPath(); g.arc(130, 448, 34, Math.PI, 0); g.lineTo(130, 520); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(130, 446, 13, 0, 7); g.fill();
        g.strokeStyle = NAVY; g.lineWidth = 18; g.strokeRect(6, 6, 1012, 660);
      });
      const g = new THREE.PlaneGeometry(2.9, 1.9, 4, 1).toNonIndexed(), p = g.getAttribute("position");
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(Math.round(p.getX(i) / .725)) % 2 ? .16 : 0);
      g.computeVertexNormals();
      return group(solid(g, { map: keep(art), side: THREE.DoubleSide, code: "bias = .1; rimK = 0.;" }, 0));
    },

    /** sits on the head joint */
    headphones() {
      const arc = new THREE.TorusGeometry(1.90, .13, 12, 56, Math.PI);
      const ear = (s: number) => at(group(
        solid(new THREE.CylinderGeometry(.62, .62, .28, 36).rotateZ(Math.PI / 2), { color: "#FFFFFF" }),
        at(solid(new THREE.CylinderGeometry(.36, .40, .10, 36).rotateZ(-s * Math.PI / 2), { color: CORAL }, .022), s * .17, 0, 0),
        at(solid(new THREE.TorusGeometry(.42, .20, 12, 32).rotateY(Math.PI / 2), { color: "#3A3F66" }), -s * .18, 0, 0),
      ), s * 1.56, 1.10, .02);
      return group(at(solid(arc.scale(.92, 1.40, 1.8), { color: "#FFFFFF" }), 0, 1.34, -.05), ear(1), ear(-1));
    },

    code: () => group(...([[[-.30, .34], [-.62, 0]], [[-.62, 0], [-.30, -.34]], [[.30, .34], [.62, 0]], [[.62, 0], [.30, -.34]], [[.12, .42], [-.12, -.42]]] as [[number, number], [number, number]][]).map(([a, b]) => solid(rod(a, b, .105), { color: PURPLE }))),
    pencil: () => {
      const g = group(
        solid(new THREE.CylinderGeometry(.17, .17, .80, 6), { color: YELLOW }),
        at(solid(new THREE.CylinderGeometry(.17, .17, .16, 24), { color: "#C9CFEA" }), 0, .48, 0),
        at(solid(new THREE.SphereGeometry(.17, 24, 12), { color: CORAL }), 0, .60, 0),
        at(solid(new THREE.ConeGeometry(.17, .34, 24), { color: "#FFE3C8", code: "base = mix(base, " + rgb(NAVY) + ", step(.66, vU.y)); shade = mix(shade, " + rgb(NAVY) + ", step(.66, vU.y));" }), 0, -.57, 0, Math.PI),
      );
      g.rotation.z = -.6;
      return group(g);
    },
    chart: () => group(...[[.42, CORAL], [.68, YELLOW], [1.0, GREEN]].map(([h, color], i) => at(solid(box(.27, h as number, .27, .05), { color: color as string }), (i - 1) * .37, (h as number) / 2 - .5, 0))),
    /** a code editor */
    editor() {
      const art = paint(640, 448, (g) => {
        g.fillStyle = "#2B2F5E"; g.fillRect(0, 0, 640, 448);
        g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 84);
        [CORAL, YELLOW, GREEN].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(52 + i * 52, 42, 17, 0, 7); g.fill(); });
        // lines of code: [indent, then width and colour of every word]
        const code: [number, ...[number, string][]][] = [[0, [120, PURPLE], [170, SKY]], [1, [90, YELLOW], [210, "#fff"]], [2, [150, GREEN], [110, CORAL]], [2, [230, SKY]], [0, [80, PURPLE]]];
        g.lineWidth = 26;
        code.forEach(([indent, ...words], row) => { let x = 58 + indent * 52; for (const [w, c] of words) { g.strokeStyle = c; g.beginPath(); g.moveTo(x, 138 + row * 62); g.lineTo(x + w - 26, 138 + row * 62); g.stroke(); x += w + 24; } });
      });
      return group(solid(box(2.0, 1.44, .16, .07), { color: "#FFFFFF" }), at(solid(new THREE.PlaneGeometry(1.86, 1.30), { map: keep(art) }, 0), 0, 0, .082));
    },
    /** a painter's palette */
    palette() {
      const board = new THREE.Shape().moveTo(-.95, .05).bezierCurveTo(-.95, .62, -.40, .82, .10, .80).bezierCurveTo(.72, .77, 1.0, .40, .96, .02).bezierCurveTo(.92, -.30, .58, -.16, .42, -.30).bezierCurveTo(.26, -.46, .46, -.72, .10, -.76).bezierCurveTo(-.52, -.82, -.95, -.46, -.95, .05);
      board.holes.push(new THREE.Path().absellipse(-.02, -.38, .15, .13, 0, Math.PI * 2));
      const dab = (color: string, x: number, y: number) => at(solid(new THREE.SphereGeometry(.17, 24, 16).scale(1.1, .95, .5), { color }, .02), x, y, .13);
      return group(solid(slab(board, .08), { color: "#F2C08D" }), dab(CORAL, -.60, .06), dab(YELLOW, -.34, .46), dab(GREEN, .14, .53), dab(SKY, .58, .34), dab(PURPLE, -.48, -.38));
    },
    /** a cursor in a shared design file, with its name tag */
    cursor() {
      const tag = paint(512, 200, (g) => {
        g.fillStyle = CORAL; g.fillRect(0, 0, 512, 200);
        g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 122px Gabarito, 'Plus Jakarta Sans', sans-serif"; g.fillText("UI/UX", 256, 106);
      });
      const arrow = rounded([[-.70, .80], [.62, .26], [.08, .02], [-.16, -.52]], .16);
      return group(at(solid(slab(arrow), { color: CORAL }), -.38, .32, 0), at(solid(box(1.34, .56, .20, .10), { color: CORAL }), .42, -.44, 0), at(solid(new THREE.PlaneGeometry(1.10, .43), { map: keep(tag) }, 0), .42, -.44, .102));
    },
    database: () => group(...[-.42, 0, .42].map((y, i) => at(solid(slab(new THREE.Shape().absarc(0, 0, .60, 0, Math.PI * 2), .22).rotateX(Math.PI / 2), { color: [YELLOW, "#FFFFFF", SKY][i] }), 0, y * .95, y * .16, .38))),
    pie: () => group(...([[.08, .50, PURPLE, 0], [.50, .80, YELLOW, .08], [.80, 1.08, CORAL, .18]] as [number, number, string, number][]).map(([from, to, color, out]) => {
      const angle = (k: number) => (from + (to - from) * k) * Math.PI * 2, mid = angle(.5);
      const edge = Array.from({ length: 25 }, (_, i): [number, number] => [Math.cos(angle(i / 24)) * .86, Math.sin(angle(i / 24)) * .86]);
      return at(solid(slab(rounded([[0, 0], ...edge], .07), .20), { color }), Math.cos(mid) * out, Math.sin(mid) * out, 0);
    })),
    question: () => group(
      at(solid(new THREE.TorusGeometry(.34, .125, 14, 36, Math.PI * 1.42), { color: YELLOW }), 0, .42, 0, 0, 0, -Math.PI * .46),
      solid(rod([.02, .06], [.02, -.12], .125), { color: YELLOW }),
      at(solid(new THREE.SphereGeometry(.15, 24, 16), { color: YELLOW }), .02, -.52, 0),
    ),
    star: () => solid(slab(rounded(Array.from({ length: 10 }, (_, i) => { const a = (i / 10 + .25) * Math.PI * 2, r = i % 2 ? .19 : .40; return [Math.cos(a) * r, Math.sin(a) * r]; }), .10), .08), { color: YELLOW }),
    note: (color: string) => group(
      at(solid(new THREE.SphereGeometry(.20, 24, 16).scale(1.15, .85, .8), { color }), 0, -.36, 0, 0, 0, .3),
      solid(rod([.17, -.32], [.17, .34], .05), { color }),
      solid(rod([.17, .34], [.44, .12], .07), { color }),
    ),
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
export type Props = ReturnType<typeof createProps>;
export const COLORS = { YELLOW, CORAL, GREEN, PURPLE, SKY };
