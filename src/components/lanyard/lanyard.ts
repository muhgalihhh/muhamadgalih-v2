import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createLook, solid, tint, toon } from "@/components/hero/toon";

// A badge on a strap, in the same anime look as the character. The strap is a chain of points (Verlet
// integration), the card is one last, long and heavy link, plus a spring for its rotation around the vertical
// axis. As on a real lanyard the card hangs from a swivel: it can turn for ever without winding up the strap.
// Plain three.js, no physics engine.

export type LanyardOptions = { front: string; back: string; name: string; role: string; calm: boolean };
export type Lanyard = {
  /** CSS pixels, relative to the canvas: where the strap starts, the middle of the card, and its width */
  /** sets the height of the canvas too; x, top and y are measured from the top left of its parent */
  resize: (box: { w: number; dpr: number; x: number; top: number; y: number; card: number }) => void;
  /** advances and draws; false when everything has come to rest */
  frame: (dt: number) => boolean;
  drop: () => void;
  flip: () => void;
  hit: (x: number, y: number) => boolean;
  grab: (x: number, y: number) => boolean;
  drag: (x: number, y: number) => void;
  release: () => void;
  setDark: (dark: boolean) => void;
  dispose: () => void;
};

const CW = 3, CH = 4.35, R = 0.26; // card size in scene units
const DROP = 0.52; // from the end of the strap to the top of the card: loop, swivel, hook
const SLOT = { y: 0.19, w: 0.58, h: 0.17 }; // the hole for the hook, y from the top edge
const HALF = 0.16, OPEN = 0.52; // half the width of a strap, and how far the two are apart at the top
const NAVY = "#1B1F4B";
const LINKS = 12, STEP = 1 / 120;
// How far the card can get: the strap gives this much and no more, and it cannot be lifted far above the cloud.
// The canvas is made to fit exactly that, so the card never meets an edge of it (except the sides of the window).
const STRETCH = 1.2, LIFT = 1.4, MARGIN = 0.6, TOP_SPEED = 16 * STEP;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}
function texture(c: HTMLCanvasElement) {
  const t = new THREE.Texture(c); // uploaded later, see below
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** lets the browser paint between two heavy steps */
const breathe = () => new Promise((r) => setTimeout(r, 0));
const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // needed to use it as a texture
    img.src = src;
    // decode off the main thread, before it is drawn
    img.decode().then(() => ok(img), () => no(new Error(`Could not load ${src}`)));
  });

function cloud(x: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  x.beginPath();
  for (const [dx, dy, r] of [[-26, 4, 15], [-6, -8, 21], [18, -1, 17], [34, 7, 11]]) x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7);
  x.rect(cx - 27 * s, cy + 2 * s, 61 * s, 16 * s);
  x.fill();
}
function sun(x: CanvasRenderingContext2D, cx: number, cy: number) {
  x.lineCap = "round";
  for (const [width, color] of [[34, NAVY], [16, "#FF8A3D"]] as const) {
    x.lineWidth = width; x.strokeStyle = color; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; x.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); x.lineTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84); }
    x.stroke();
  }
  x.lineWidth = 9; x.strokeStyle = NAVY; x.fillStyle = "#FF8A3D"; x.beginPath(); x.arc(cx, cy, 46, 0, 7); x.fill(); x.stroke();
}
function moon(x: CanvasRenderingContext2D, cx: number, cy: number) {
  x.lineJoin = "round"; x.lineWidth = 9; x.strokeStyle = NAVY; x.fillStyle = "#FFE7A3";
  x.beginPath(); x.arc(cx, cy, 72, 0.4605, 4.6747); x.arc(cx + 34, cy - 22, 62, 4.0786, 1.0566, true); x.closePath(); x.fill(); x.stroke();
}

function cardFace(img: HTMLImageElement, colors: { paper: string; ink: string }, title: string, sub: string, fonts: { display: string; body: string }, mark: typeof sun) {
  const W = 960, H = Math.round((W * CH) / CW), pad = 50, top = 128, photoH = 984, K = 0.8;
  const [c, x] = canvas(W * K, H * K);
  x.scale(K, K);
  x.fillStyle = colors.paper;
  x.fillRect(0, 0, W, H);
  x.save();
  x.beginPath();
  x.roundRect(pad, top, W - pad * 2, photoH, 48);
  x.clip();
  const k = Math.max((W - pad * 2) / img.width, photoH / img.height);
  x.drawImage(img, (W - img.width * k) / 2, top + (photoH - img.height * k) * 0.3, img.width * k, img.height * k);
  x.restore();
  x.lineWidth = 9;
  x.strokeStyle = NAVY;
  x.stroke(); // the same ink line as around the card
  mark(x, W - pad - 92, top + photoH + 134);
  x.fillStyle = colors.ink;
  x.textBaseline = "alphabetic";
  const room = W - pad * 2 - 210;
  let size = 108;
  do x.font = `800 ${(size -= 4)}px ${fonts.display}`; while (x.measureText(title).width > room && size > 40);
  x.fillText(title, pad, top + photoH + 128);
  x.font = `600 44px ${fonts.body}`;
  x.fillText(sub, pad, top + photoH + 200, room);
  return texture(c);
}
/** the outline of the card with its hole, grown by g */
function outline(g = 0) {
  const w = CW / 2 + g, h = CH / 2 + g, r = R + g, shape = new THREE.Shape();
  shape.moveTo(-w + r, -h).lineTo(w - r, -h).absarc(w - r, -h + r, r, -Math.PI / 2, 0, false).lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2, false).lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false).lineTo(-w, -h + r).absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const hr = SLOT.h / 2 - g, hx = SLOT.w / 2 - SLOT.h / 2, hy = CH / 2 - SLOT.y;
  shape.holes.push(new THREE.Path().moveTo(-hx, hy + hr).absarc(-hx, hy, hr, Math.PI / 2, Math.PI * 1.5, false).lineTo(hx, hy - hr).absarc(hx, hy, hr, -Math.PI / 2, Math.PI / 2, false).lineTo(-hx, hy + hr));
  return shape;
}
/** a bent wire: a closed loop between a circle (n = 2) and a rectangle */
const wire = (w: number, h: number, n: number, r: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return new THREE.Vector3(Math.sign(c) * Math.abs(c) ** (2 / n) * w, Math.sign(s) * Math.abs(s) ** (2 / n) * h, 0);
  }), true), 64, r, 12, true);

export async function createLanyard(el: HTMLCanvasElement, o: LanyardOptions): Promise<Lanyard> {
  const css = getComputedStyle(document.documentElement);
  const fonts = { display: css.getPropertyValue("--font-gabarito") || "sans-serif", body: css.getPropertyValue("--font-jakarta") || "sans-serif" };
  const [front, back] = await Promise.all([load(o.front), load(o.back), document.fonts.load(`800 80px ${fonts.display}`), document.fonts.load(`500 40px ${fonts.body}`)]);

  const gl = new THREE.WebGLRenderer({ canvas: el, alpha: true, antialias: true });
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  const scene = new THREE.Scene();
  const look = createLook();
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 400);
  const key = new THREE.DirectionalLight("#fff", 1);
  key.position.set(5, 9, 12);
  scene.add(key);

  // ── card ──
  const face = new THREE.ShapeGeometry(outline(), 12);
  const uv = face.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / CW + 0.5, uv.getY(i) / CH + 0.5);
  const day = cardFace(front, { paper: "#FFD166", ink: NAVY }, o.name, o.role, fonts, sun);
  await breathe();
  const night = cardFace(back, { paper: "#5B52C9", ink: "#FFFFFF" }, o.name, "The hand-drawn edition", fonts, moon);
  // flat colours; two streaks of light slide over the plastic when the card turns
  const gloss = "flatK = 1.; rimK = 0.; { float s = vU.x * .8 + vU.y * .6 + N.x * 2.4; base = mix(base, vec3(1.), .34 * (cut(s - 1.66) * cut(1.98 - s) + cut(s - 2.05) * cut(2.12 - s) + cut(s + .62) * cut(-.30 - s))); }";
  const card = new THREE.Group();
  const faceA = solid(look, face, { map: day, code: gloss }, 0);
  faceA.position.z = 0.047;
  const faceB = solid(look, face, { map: night, code: gloss }, 0);
  faceB.position.z = -0.047;
  faceB.rotation.y = Math.PI;
  const edge = solid(look, new THREE.ExtrudeGeometry(outline(), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -0.025), { color: "#FFFFFF", shade: "#C3C8EA", code: "rimK = 0.;" }, 0);
  const line = new THREE.Mesh(new THREE.ExtrudeGeometry(outline(0.055), { depth: 0.09, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.045), new THREE.MeshBasicMaterial({ color: NAVY, side: THREE.BackSide }));
  card.add(line, edge, faceA, faceB);
  card.position.y = -CH / 2 - DROP;

  // ── fittings: the loop at the end of the strap, and the hook that swivels under it ──
  const steel = { color: "#EEF1FA", shade: "#9AA1C4" };
  const loop = solid(look, wire(0.25, 0.1, 4, 0.036), steel);
  const barrel = solid(look, new THREE.CapsuleGeometry(0.075, 0.07, 6, 20), steel);
  barrel.position.y = -0.18;
  // half in front of the card and half behind it: it goes through the hole
  const hook = new THREE.Group().add(solid(look, wire(0.155, 0.25, 2.3, 0.04), steel));
  const lever = solid(look, new THREE.SphereGeometry(0.05, 16, 12), steel);
  lever.position.set(-0.19, 0.08, 0);
  hook.add(lever);
  hook.position.y = -0.49;
  hook.rotation.y = -0.7;
  const body = new THREE.Group().add(card, barrel, hook); // origin at the end of the strap
  // the piece that holds the two straps together
  const keeper = solid(look, new RoundedBoxGeometry(0.48, 0.24, 0.17, 4, 0.07), { color: "#FFD166", shade: "#F2A23C" }, 0.034);
  scene.add(body, loop, keeper);

  // ── strap: two ribbons printed with a bit of sky ──
  const [sc, sx] = canvas(256, 512);
  sx.fillStyle = "#5FBDF3";
  sx.fillRect(0, 0, 256, 512);
  sx.fillStyle = "#fff";
  cloud(sx, 122, 128, 1.9);
  cloud(sx, 130, 384, 1.4);
  sx.fillStyle = NAVY; // ribbons are flat, so their ink line is printed on
  sx.fillRect(0, 0, 24, 512);
  sx.fillRect(232, 0, 24, 512);
  const print = texture(sc);
  print.wrapT = THREE.RepeatWrapping;
  const SEG = 64;
  const cloth = toon(look, { map: print, side: THREE.DoubleSide, code: "bias = .2; rimK = 0.;" });
  const straps = [-1, 1].map((side) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 4), 2));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 8).fill(1), 4));
    const idx: number[] = [];
    for (let i = 0; i < SEG; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    g.setIndex(idx);
    const m = new THREE.Mesh(g, cloth);
    m.frustumCulled = false;
    scene.add(m);
    return { side, g };
  });

  // soft shadow on the page behind the card
  const [bc, bx] = canvas(256, 340);
  bx.filter = "blur(18px)";
  bx.fillRect(44, 44, 168, 252);
  const haze = texture(bc);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.5, CH * 1.36), new THREE.MeshBasicMaterial({ map: haze, transparent: true, opacity: 0.16, depthWrite: false }));
  shadow.renderOrder = -1;
  scene.add(shadow);

  // The visitor is probably scrolling right now, so: compile in the background, touch every program once in a
  // 1px frame while the GPU has nothing else to do, and only then send the textures, one at a time.
  await gl.compileAsync(scene, camera);
  gl.setSize(1, 1, false);
  gl.render(scene, camera);
  for (const t of [day, night, print, haze]) {
    t.needsUpdate = true;
    gl.initTexture(t);
    await breathe();
  }

  // ── simulation ──
  const V = () => new THREE.Vector3();
  const pts = Array.from({ length: LINKS + 2 }, () => ({ p: V(), q: V(), w: 1 })); // last = far end of the card
  const clip = pts[LINKS], end = pts[LINKS + 1];
  clip.w = 0.6;
  end.w = 0.22;
  const anchor = V(), from = V(), d = V(), side = V(), up = V(), target = V(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), pointer = new THREE.Vector2();
  const reach = CH + DROP;
  let link = 0.5, grown = 1, yaw = 0, yawV = 0, turn = 0, held: null | { along: number; offset: THREE.Vector3; twist: number } = null;
  let box = { w: 1, h: 1 }, scale = 100, quiet = 0, carry = 0, night01 = 0, dark = 0, dropped = false;

  const settle = (angle = 0) => {
    for (let i = 0; i < pts.length; i++) {
      const len = (i <= LINKS ? link * i : link * LINKS + reach) * grown;
      pts[i].p.set(anchor.x + Math.sin(angle) * len, anchor.y - Math.cos(angle) * len, 0);
      pts[i].q.copy(pts[i].p);
    }
    quiet = 0;
  };
  const constrain = (a: (typeof pts)[0], b: (typeof pts)[0], len: number, pinned: boolean) => {
    d.subVectors(b.p, a.p);
    const l = d.length() || 1e-6, wa = pinned ? 0 : a.w, k = (l - len) / l / (wa + b.w);
    a.p.addScaledVector(d, k * wa);
    b.p.addScaledVector(d, -k * b.w);
  };
  const step = () => {
    // it slips out from behind the cloud: strap and card grow to full size while they fall
    if (grown < 1) grown = Math.min(1, grown + STEP / 0.42);
    const drag = o.calm ? 0.975 : held ? 0.985 : 0.992;
    for (const n of pts) {
      d.subVectors(n.p, n.q).multiplyScalar(drag);
      if (!held) d.clampLength(0, TOP_SPEED); // a stretched strap would shoot the card away
      n.q.copy(n.p);
      n.p.add(d);
      n.p.y -= 34 * STEP * STEP;
      n.p.z *= 0.995;
    }
    if (held) {
      // the grabbed spot follows the pointer, split between both ends of the card
      d.copy(target).sub(held.offset).sub(anchor);
      const length = link * LINKS + reach * held.along, far = d.length() - length;
      if (far > 0) d.setLength(length + STRETCH * (1 - Math.exp(-far / STRETCH))); // the further, the heavier
      d.add(anchor);
      const room = Math.max(0, box.w / scale / 2 - CW / 2);
      d.x = THREE.MathUtils.clamp(d.x, -room, room); // stays inside the window
      d.sub(from.lerpVectors(clip.p, end.p, held.along)).multiplyScalar(0.35);
      clip.p.addScaledVector(d, 1.25 - held.along);
      end.p.addScaledVector(d, 0.25 + held.along);
    }
    for (let k = 0; k < 14; k++) {
      pts[0].p.copy(anchor);
      for (let i = 0; i < LINKS; i++) constrain(pts[i], pts[i + 1], link * grown, i === 0);
      constrain(clip, end, reach * grown, false);
      for (const n of [clip, end]) n.p.y = Math.min(n.p.y, anchor.y + LIFT);
    }
    const vx = (end.p.x - end.q.x) / STEP;
    const goal = turn * Math.PI + (held ? held.twist : 0);
    yawV += ((goal - yaw) * 46 - yawV * (o.calm ? 13 : 3.6) + THREE.MathUtils.clamp(vx, -20, 20) * (held ? 1.1 : 0.5)) * STEP;
    yaw += yawV * STEP;
  };

  const draw = () => {
    up.subVectors(clip.p, end.p).normalize();
    body.position.copy(clip.p);
    body.quaternion.setFromUnitVectors(d.set(0, 1, 0), up);
    loop.position.copy(clip.p);
    loop.quaternion.copy(body.quaternion);
    body.rotateY(yaw);
    // the swivel drags a little: a spinning card tugs at the strap, a hanging one lets it lie flat again
    const tug = 0.8 * Math.tanh(yawV * 0.1);
    loop.rotateY(tug);
    for (const m of [body, loop, keeper]) m.scale.setScalar(grown);
    shadow.position.lerpVectors(clip.p, end.p, 0.52);
    shadow.position.add(d.set(-0.16, -0.24, -1.1));
    shadow.quaternion.setFromUnitVectors(d.set(0, 1, 0), up);
    shadow.scale.set((0.25 + 0.75 * Math.abs(Math.cos(yaw))) * grown, grown, 1);

    const curve = new THREE.CatmullRomCurve3(pts.slice(0, LINKS + 1).map((n) => n.p));
    const total = link * LINKS * grown, meet = 1 - Math.min(0.7, 0.46 / (link * LINKS));
    const along = (t: number, s: number, out: THREE.Vector3) => {
      curve.getPoint(t, out);
      out.x += s * OPEN * grown * Math.max(0, 1 - t / meet); // both hang from fixed spots, side by side
      return out.addScaledVector(up, 0.1 * grown * t ** 10);
    };
    for (const { side: s, g } of straps) {
      const pos = g.getAttribute("position") as THREE.BufferAttribute, st = g.getAttribute("uv") as THREE.BufferAttribute;
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, twist = tug * t ** 3;
        along(Math.max(0, t - 0.01), s, from);
        along(Math.min(1, t + 0.01), s, d).sub(from);
        side.set(-d.y, d.x, 0).normalize().multiplyScalar(HALF * grown * Math.cos(twist)); // across the strap, in the page plane
        along(t, s, from);
        const z = from.z + s * 0.045 * grown, cz = Math.sin(twist) * HALF * grown;
        pos.setXYZ(i * 2, from.x - side.x, from.y - side.y, z + cz);
        pos.setXYZ(i * 2 + 1, from.x + side.x, from.y + side.y, z - cz);
        st.setXY(i * 2, 0, (t * total) / (HALF * 4));
        st.setXY(i * 2 + 1, 1, (t * total) / (HALF * 4));
      }
      pos.needsUpdate = st.needsUpdate = true;
      g.computeVertexNormals();
    }
    along(meet, 0, keeper.position);
    curve.getTangent(meet, d).negate();
    keeper.quaternion.setFromUnitVectors(side.set(0, 1, 0), d);
    keeper.rotateY(tug * meet ** 3);
    tint(look, night01);
    gl.render(scene, camera);
  };

  /** pixel → point on the plane of the page */
  const project = (x: number, y: number, out: THREE.Vector3) => {
    pointer.set((x / box.w) * 2 - 1, 1 - (y / box.h) * 2);
    ray.setFromCamera(pointer, camera);
    return ray.ray.intersectPlane(plane, out);
  };
  const hit = (x: number, y: number) => {
    if (!dropped) return null;
    project(x, y, target);
    scene.updateMatrixWorld();
    return ray.intersectObjects([faceA, faceB, edge], false)[0] ?? null;
  };

  return {
    resize: ({ w, dpr, x, top, y, card: cardPx }) => {
      scale = cardPx / CW;
      link = Math.max(0.12, ((y - top) / scale - CH / 2 - DROP) / LINKS);
      const above = (LIFT + CW / 2 + MARGIN) * scale, h = Math.ceil(above + (link * LINKS + reach + STRETCH + MARGIN) * scale);
      box = { w, h };
      el.style.top = `${top - above}px`;
      el.style.height = `${h}px`;
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(0, 0, h / scale / 2 / Math.tan((camera.fov * Math.PI) / 360));
      camera.updateProjectionMatrix();
      anchor.set((x - w / 2) / scale, h / 2 / scale - above / scale, 0);
      settle();
      if (dropped) draw(); // until then it is hidden behind the cloud
    },
    drop: () => {
      if (dropped) return;
      dropped = true;
      if (o.calm) return settle();
      grown = 0.06;
      settle(0.5);
      yaw = -1.6;
    },
    frame: (dt) => {
      if (!dropped) return true;
      carry = Math.min(carry + dt, 0.05);
      while (carry >= STEP) { step(); carry -= STEP; }
      night01 = THREE.MathUtils.damp(night01, dark, 3, dt);
      draw();
      const moving = held || grown < 1 || Math.abs(yawV) > 0.01 || Math.abs(night01 - dark) > 0.004 || end.p.distanceTo(end.q) > 0.0004 || clip.p.distanceTo(clip.q) > 0.0004;
      quiet = moving ? 0 : quiet + dt;
      return quiet < 0.4;
    },
    flip: () => {
      turn += 1;
      if (turn * Math.PI - yaw > Math.PI * 3) turn -= 2; // many quick taps: the same side, without the extra rounds
      yawV += 2;
      quiet = 0;
    },
    hit: (x, y) => !!hit(x, y),
    grab: (x, y) => {
      const h = hit(x, y);
      if (!h) return false;
      const along = THREE.MathUtils.clamp(h.point.distanceTo(clip.p) / reach, 0, 1);
      held = { along, offset: target.clone().sub(from.lerpVectors(clip.p, end.p, along)), twist: THREE.MathUtils.clamp(h.point.x - (clip.p.x + end.p.x) / 2, -1, 1) * -0.28 };
      quiet = 0;
      return true;
    },
    drag: (x, y) => { project(x, y, target); quiet = 0; },
    release: () => { held = null; quiet = 0; },
    setDark: (v) => { dark = v ? 1 : 0; quiet = 0; },
    dispose: () => {
      scene.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
      for (const t of [day, night, print, haze]) t.dispose();
      gl.dispose();
    },
  };
}
