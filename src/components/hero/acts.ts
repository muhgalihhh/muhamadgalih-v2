import * as THREE from "three";
import { FACES, type Character, type Face, type Joint, type Pose, type Side } from "./character";
import { COLORS, type Props } from "./props";

// What he does on each page. An act gets a fresh rest pose every frame and changes it; stage.ts does the rest
// (light, camera, blinking, hair, arms that have to reach something).

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const { sin, cos, PI } = Math;
const TAU = PI * 2;
type V3 = [number, number, number];

/** A hand that has to be somewhere, in torso space (y = 0 at the hips, +z to the viewer). The elbow follows. */
export type Hold = { wrist: V3; fingers: V3; palm: V3; elbow?: V3; k?: number };

export type Cast = {
  t: number; dt: number;
  /** hero scroll, 0 → 1 */
  p: number;
  /** reduced motion: one good moment, nothing moves */
  still: boolean;
  actor: THREE.Group;
  cur: Record<Joint, number[]>;
  hold: Partial<Record<Side, Hold>>;
  /** vertical speed and sideways wind, for the hair */
  wind: { x: number; y: number };
};
export type Mood = {
  face: Face;
  /** how much he follows the pointer, 0 → 1 */
  alive: number;
  /** where he looks when he does not follow it, -1 → 1 */
  gaze?: [number, number];
};
export type Act = {
  /** the moment the still picture shows; live playing starts there, so the swap is invisible */
  begin: number;
  /** `units` high from `bottom` up; `over`: the canvas is this many times higher, so that nothing is cut off above */
  view: (w: number, h: number, p: number) => { units: number; bottom: number; shift?: number; over?: number };
  play: (c: Cast) => Mood;
  /** once the arms are in place: things that follow a hand */
  after?: (c: Cast) => void;
  /** somebody clicks on him; `from`: -1 = on his left in the picture → 1 */
  poke?: (spot: Spot, from: number) => void;
  /** a reaction is going on */
  busy?: () => boolean;
  /** what the speech bubble says, if anything */
  says?: () => string;
};
export type Spot = "head" | "body";
export type ActMaker = (man: Character, props: Props, scene: THREE.Scene) => Act;

/** smooth curve through [position, value] keys */
export function track(keys: [number, number][], x: number) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i];
    if (x <= b) {
      const [a, va] = keys[i - 1];
      return lerp(va, vb, smoothstep(x, a, b));
    }
  }
  return keys[keys.length - 1][1];
}
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const backOut = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
/** 0 → 1 → 0 inside [a, b], `e` seconds soft at both ends */
const during = (t: number, a: number, b: number, e = .35) => smoothstep(t, a, a + e) * (1 - smoothstep(t, b - e, b));

/** size of a prop; at zero it is gone, otherwise its ink line would stay behind as a dot */
const grow = (o: THREE.Object3D, k: number) => { o.visible = k > .02; o.scale.setScalar(Math.max(k, .02)); };

// ── Poses (radians, joints rest with the limbs hanging straight down) ───────
export const REST: Pose = { armR: [.07, 0, -.26], foreR: [-.20, 0, -.05], handR: [0, -1.15, 0], armL: [.07, 0, .26], foreL: [-.20, 0, .05], handL: [0, 1.15, 0], legR: [0, 0, -.05], legL: [0, 0, .05], footR: [0, -.14, .05], footL: [0, .14, -.05] };
const WAVE: Pose = { armR: [-.30, 0, -1.16], foreR: [-.12, 0, -1.86], handR: [-.06, 0, -.10], torsoJ: [0, .05, .035], headJ: [.02, .05, -.07] };
const CROUCH: Pose = { torsoJ: [.34, 0, 0], headJ: [-.34, 0, 0], armR: [.95, 0, -.45], foreR: [-.35, 0, 0], armL: [.95, 0, .45], foreL: [-.35, 0, 0], legR: [-.75, 0, -.12], shinR: [1.3, 0, 0], legL: [-.75, 0, .12], shinL: [1.3, 0, 0] };
const JUMP: Pose = { torsoJ: [-.10, 0, .05], headJ: [-.06, 0, .08], armR: [-.25, 0, -2.45], foreR: [-.15, 0, -.35], handR: [0, 0, -.1], armL: [-.35, 0, 2.05], foreL: [-.25, 0, .75], handL: [0, .3, 0], legR: [-1.05, 0, -.16], shinR: [1.55, 0, 0], footR: [.35, 0, 0], legL: [.22, 0, .12], shinL: [.95, 0, 0], footL: [.5, 0, 0] };
const FALL: Pose = { torsoJ: [.10, 0, -.06], headJ: [-.34, 0, .05], armR: [-.15, 0, -2.75], foreR: [-.1, 0, -.30], handR: [0, 0, 0], armL: [-.15, 0, 2.75], foreL: [-.1, 0, .30], handL: [0, .3, 0], legR: [-.35, 0, -.28], shinR: [.75, 0, 0], legL: [-.62, 0, .28], shinL: [1.0, 0, 0] };
export const JOINTS = ["torsoJ", "headJ", "armR", "foreR", "handR", "armL", "foreL", "handL", "legR", "shinR", "footR", "legL", "shinL", "footL"] as Joint[];

/** move the current pose towards another one; joints the pose does not name go to rest, or stay with `loose` */
function lean(cur: Cast["cur"], pose: Pose, k: number, loose = false) {
  if (k <= 0) return;
  for (const j of JOINTS) for (let i = 0; i < 3; i++) cur[j][i] = lerp(cur[j][i], pose[j]?.[i] ?? (loose ? cur[j][i] : REST[j]?.[i] ?? 0), k);
}

/** Waves for four seconds, then waits; shared by the hero and the footer */
function waver(first: number, pause: number) {
  let hello = first, now = 0;
  return {
    move({ cur, t, still }: Cast, k: number) {
      let w = t - hello;
      if (w >= pause && !still) { hello = t; w = 0; }
      now = still ? 1 : smoothstep(w, 0, .45) * (1 - smoothstep(w, 3.3, 3.9)) * k;
      const beat = still ? 0 : sin(w * 8.6) * now;
      lean(cur, WAVE, now, true);
      cur.foreR[2] += beat * .26;
      cur.handR[2] += (still ? 0 : sin(w * 8.6 - .7) * now) * .22;
      cur.torsoJ[2] += beat * .012;
      cur.headJ[2] -= beat * .02;
      return { up: now, beat, face: now > .4 ? (w < 1.7 && !still ? FACES.laugh : FACES.smile) : null };
    },
    up: () => now,
  };
}

/** Clicks on him. His head hurts, and after a few in a row it spins; everywhere else he is ticklish. */
const REACTIONS: Record<Spot, [says: string, face: Face, seconds: number][]> = {
  head: [["Ouch!", FACES.ouch, 1.5], ["Ow ow!", FACES.ouch, 1.5], ["Hey!", FACES.cross, 1.9], ["Whoa…", FACES.dizzy, 3.8]],
  body: [["Haha!", FACES.laugh, 1.4], ["Stop it!", FACES.laugh, 1.7]],
};
function pokable(man: Character, stars: THREE.Object3D[]) {
  const ring = new THREE.Group().add(...stars);
  man.joints.headJ.add(ring);
  ring.position.set(0, 3.45, 0); ring.rotation.set(.20, 0, -.10);
  let age = 99, turn = 0, spot: Spot = "head", side = 1;
  const at = [0, 0], speed = [0, 0]; // the blow: a spring backwards and one sideways
  const now = () => REACTIONS[spot][turn];
  const busy = () => age < now()[2];
  return {
    busy,
    says: () => (busy() ? now()[0] : ""),
    poke(where: Spot, from: number) {
      speed[0] -= where === "head" ? 3.2 : .8; speed[1] += from * (where === "head" ? 5.5 : 2.5);
      if (busy() && now()[1] === FACES.dizzy) return; // he has to get over that first
      turn = where === spot && age < now()[2] + 1.5 ? (turn + 1) % REACTIONS[spot].length : 0;
      spot = where; side = from < 0 ? -1 : 1; age = 0;
    },
    /** `k`: how far his arms are free */
    move({ cur, dt, still, hold, wind }: Cast, k: number) {
      age += dt;
      const [, face, span] = now(), dizzy = face === FACES.dizzy, on = still ? 0 : smoothstep(age, 0, .12) * (1 - smoothstep(age, span - .35, span));
      if (still) speed.fill(0);
      for (let i = 0; i < 2; i++) { speed[i] += (-190 * at[i] - 8 * speed[i]) * dt; at[i] += speed[i] * dt; }
      cur.headJ[0] += at[0]; cur.headJ[2] += at[1]; cur.headJ[1] += at[1] * .5;
      cur.torsoJ[0] += at[0] * .25; cur.torsoJ[2] += at[1] * .25;
      wind.x -= speed[1] * .035;
      if (spot === "body") { // doubles up and giggles
        const giggle = sin(age * 24) * on;
        cur.torsoJ[0] += .10 * on + giggle * .018; cur.torsoJ[2] += side * .07 * on + sin(age * 9) * .03 * on; cur.headJ[2] += sin(age * 9 + 1) * .05 * on;
        for (const s of ["R", "L"] as const) cur[`arm${s}`][2] += (s === "R" ? -1 : 1) * giggle * .05;
      } else if (dizzy) {
        cur.headJ[2] += sin(age * 4.6) * .15 * on; cur.headJ[0] += cos(age * 4.6) * .09 * on;
        cur.torsoJ[2] -= sin(age * 4.6) * .05 * on;
      } else if (face === FACES.cross) {
        cur.torsoJ[0] += .09 * on; cur.headJ[0] += .04 * on; cur.headJ[2] += sin(age * 30) * .018 * (1 - smoothstep(age, .2, .8)) * on;
      } else { // rubs the spot
        const up = smoothstep(age, .12, .42) * (1 - smoothstep(age, span - .4, span)) * k * (still ? 0 : 1), rub = sin(age * 15) * .13;
        if (up > 0) {
          const hand = side < 0 ? "R" : "L";
          hold[hand] = { wrist: [side * (2 + rub * .4), 5.5 + rub, 1.75], fingers: [-side * .55, .80, -.15], palm: [-side * .40, -.30, -.90], elbow: [side, -.5, -.1], k: up };
          man.setHand(hand, "Open");
        }
      }
      stars.forEach((o, i) => {
        const a = age * 4.2 + (i / stars.length) * TAU;
        o.position.set(cos(a) * 2.35, sin(age * 6 + i * 2) * .08, sin(a) * 2.35); o.rotation.set(0, sin(a * 2) * .5, age * 2 + i);
        grow(o, dizzy ? on * .95 : 0);
      });
      return { on, face: busy() ? (dizzy ? { ...face, spin: age * 9 } : face) : null };
    },
  };
}

// ── Home: rises out of the clouds, waves, and jumps when the page scrolls ───
// The tools of his trade jump with him: some for code, some for design, some for data
const home: ActMaker = (man, props, scene) => {
  const wave = waver(1, 9.5);
  const clicks = pokable(man, Array.from({ length: 4 }, props.star));
  let lastY = 0, half = 10, upright = false, hurt = 0; // half: how far the picture reaches to the side during the jump
  // where each one hangs in the air: next to him on a wide screen [x, y], around him on an upright one [x, y]
  const kit = ([
    [props.code(), [-6.7, 16.5], [-3.0, 18.7], 2.1],
    [props.chart(), [7.3, 16.3], [3.0, 18.6], 2.0],
    [props.palette(), [-5.7, 12.2], [-3.6, 11.4], 1.35],
    [props.editor(), [7.6, 12.3], [3.6, 10.4], 1.35],
    [props.cursor(), [5.0, 9.5], [3.5, 7.9], 1.40],
    [props.pie(), [-4.7, 8.9], [-3.5, 8.0], 1.30],
    [props.database(), [-9.0, 13.9], [0, 19.4], 1.25],
  ] as [THREE.Group, [number, number], [number, number], number][]).map(([o, wide, tall, size]) => ({ o, wide, tall, size }));
  const pencil = props.pencil(), laptop = props.laptop();
  scene.add(...kit.map((k) => k.o));
  man.joints.handR.add(pencil); man.joints.torsoJ.add(laptop);
  [...kit.map((k) => k.o), pencil, laptop].forEach((o) => o.traverse((m) => {
    m.castShadow = false;
    const line = ((m as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms.w;
    if (line) line.value = .05; // seen from further away than on the other pages
  }));
  pencil.children[0].rotation.z = 0;
  pencil.position.set(0, -.86, .42); pencil.rotation.set(0, 0, -PI / 2 + .55);
  return {
    begin: 0,
    poke: clicks.poke,
    busy: clicks.busy,
    says: () => clicks.says() || (wave.up() > .55 ? "Hi!" : ""),
    view(w, h, p) { // chest-up first, pulls back for the jump
      const portrait = w < h, wide = portrait ? Math.max(20.6, (9.5 * h) / w) : 17.6, near = Math.max(portrait ? 13.6 : 12.3, (7.9 * h) / w), far = smoothstep(p, .07, .38);
      const units = lerp(near, wide, far), top = portrait ? .465 : .525; // where the top of his hair sits, as a fraction from the top
      half = Math.min(10.1, (wide / 2) * (w / h)); upright = portrait;
      return { units, bottom: lerp(13.6 - (1 - top) * near, 2.3 - Math.max(0, (units - 17.6) * .4), far), shift: portrait ? lerp(-.05, .015, far) : 0 };
    },
    play(c) {
      const { t, dt, p, still, actor, cur } = c;
      const rise = still ? 1 : clamp((t - .15) / 1.15, 0, 1), idle = 1 - smoothstep(p, .03, .13);
      const y = lerp(-8.5, 0, backOut(rise)) + track([[.05, 0], [.16, -1.25], [.32, 2.4], [.46, 3.5], [.60, 2.9], [.74, -1.5], [.88, -10], [1, -20]], p);
      actor.position.y = y;
      actor.rotation.set(track([[.5, 0], [.8, .16]], p), TAU * smoothstep(p, .16, .45), track([[.2, 0], [.36, .13], [.55, -.05], [.8, -.12]], p));
      const vy = clamp((y - lastY) / Math.max(dt, .001), -40, 40);
      lastY = y;
      const breathe = still ? 0 : sin(t * 2.1) * idle, stretch = clamp(vy * .004, -.07, .07) + breathe * .004;
      actor.scale.set(1 - stretch * .5, 1 + stretch, 1 - stretch * .5);

      const w = wave.move(c, idle * (1 - hurt)), fall = smoothstep(p, .57, .70);
      lean(cur, CROUCH, smoothstep(p, .05, .17) * (1 - smoothstep(p, .19, .29)));
      lean(cur, JUMP, smoothstep(p, .19, .31) * (1 - smoothstep(p, .58, .70)));
      lean(cur, FALL, fall);
      const flail = sin(t * 15) * fall;
      cur.torsoJ[0] += breathe * .010;
      cur.armR[2] += flail * .22; cur.armL[2] -= sin(t * 15 + 1) * fall * .22;
      cur.legR[0] += flail * .25; cur.legL[0] -= flail * .25;

      // they shoot out of the clouds with him, hang around him, and rain down after him
      const roomy = clamp((half - 4.7) / 3, 0, 1);
      kit.forEach(({ o, wide, tall, size }, i) => {
        const u = clamp((p - .17 - i * .012) / .20, 0, 1), up = 1 - (1 - u) ** 3, drop = Math.max(0, p - .57 - i * .012);
        const [x, h] = upright ? [tall[0] * half / 4.75, tall[1]] : [wide[0] * half / 10.1, wide[1]];
        o.position.set(x * (.25 + .75 * up) + x * drop * .6, h * up + sin(t * 1.6 + i * 2.1) * .16 * u - drop * drop * 420, -.6);
        o.rotation.set(.16, (1 - up) * -TAU + sin(t * 1.1 + i * 1.7) * .32 + drop * 9, sin(t * 1.3 + i) * .10 + drop * (i % 2 ? -5 : 5));
        grow(o, backOut(u) * size * lerp(.72, 1, roomy) * (p < .97 ? 1 : 0));
      });
      // these two are in his hands when he has turned round
      const taken = clamp((p - .27) / .09, 0, 1);
      man.setHand("R", taken > .3 ? "Grip" : "Open"); man.setHand("L", taken > .3 ? "Open" : "Soft");
      cur.handR[2] += taken * (1 - fall) * .5; // the point of the pencil up
      grow(pencil, taken && backOut(taken) * 1.9); 
      // the laptop stands on his palm like a tray, until he falls and it flies off
      const lost = Math.max(0, p - .57);
      c.hold.L = { wrist: [2.55, 4.30, .80], fingers: [.62, -.12, .70], palm: [-.05, 1, .25], elbow: [.7, -1, -.1], k: taken * (1 - fall) };
      const ouch = clicks.move(c, idle); // may take that hand
      hurt = ouch.on;
      laptop.position.set(3.15 + lost * 4, 4.98 + lost * 26, .30); laptop.rotation.set(.30 + lost * 7, PI - .22, sin(t * 1.8) * .03 - lost * 6);
      grow(laptop, taken && backOut(taken) * lerp(.72, .95, roomy));

      c.wind.y = clamp(-vy * .035, -.35, .75) + fall * .35; // up when he falls, down when he shoots up
      c.wind.x = -w.beat * .05;
      return {
        face: ouch.face ? ouch.face : p > .58 ? FACES.wow : p > .19 ? FACES.laugh : p > .06 ? FACES.smirk /* up to something */ : w.face ?? FACES.smile,
        alive: still ? 0 : idle * smoothstep(t, 1.6, 2.6),
      };
    },
  };
};

// ── The other pages: he floats behind the clouds of the header ──────────────
const BUST = () => ({ units: 8.1, bottom: 6.4, over: 1.35 }); // as .figure canvas in Sky.module.css
function float({ t, actor, cur, wind }: Cast, turn = 0) {
  actor.position.y = sin(t * 1.5) * .07;
  actor.rotation.set(0, turn + sin(t * .55) * .03, sin(t * .8) * .012);
  cur.torsoJ[0] += sin(t * 2.1) * .012;
  wind.x = sin(t * 1.3) * .05;
}

/** About: iced coffee, as on his photo */
const about: ActMaker = (man, props) => {
  const cup = props.cup();
  man.joints.handR.add(cup);
  cup.position.set(0, -.86, .50);
  cup.rotation.set(0, 0, PI / 2); // up is where the thumb is
  cup.rotateY(-.75); // the label to the front
  man.setHand("R", "Grip");
  return {
    begin: .6,
    view: BUST,
    play(c) {
      const t = c.t % 9, sip = smoothstep(t, 1.6, 2.5) * (1 - smoothstep(t, 5, 5.8)), gulp = during(t, 2.5, 5.1, .15);
      float(c, .10);
      c.hold.R = { wrist: mix3([-1.15, 2.95, 1.55], [-.60, 3.49, 1.36], sip), fingers: mix3([.62, .30, .72], [.72, .22, .60], sip), palm: mix3([.72, .05, -.62], [.62, .10, -.74], sip), elbow: [-1, -.8, -.2] };
      c.cur.headJ[0] += sip * .10 + gulp * sin(t * 7) * .008; c.cur.headJ[2] += during(t, 5.8, 8.6) * -.09; c.cur.torsoJ[0] -= sip * .03;
      return { face: sip > .7 ? FACES.sip : during(t, 5.6, 7.4, .1) > 0 ? FACES.laugh : FACES.smile, alive: 1 - sip };
    },
  };
};

/** Works: typing, and every time one of the three kinds of work jumps out of the laptop */
const works: ActMaker = (man, props) => {
  const laptop = props.laptop(), icons = [props.code(), props.pencil(), props.chart()];
  man.joints.torsoJ.add(laptop, ...icons);
  laptop.position.set(0, 2.25, 2.75);
  icons.forEach((i) => i.traverse((o) => { o.castShadow = false; }));
  man.setHand("R", "Soft");
  const home: V3[] = [[-2.55, 5.1, 1.2], [2.75, 5.9, .2], [2.95, 3.5, 1.0]];
  return {
    begin: 8,
    view: BUST,
    play(c) {
      const { t } = c, beat = t % 3, turn = Math.floor(t / 3) % 3, hit = during(beat, .02, .5, .16);
      float(c, -.42);
      const tap = (o: number) => Math.max(0, sin(t * 17 + o)) * .10 * (1 - during(beat, 0, 1.3, .1));
      const hand = (s: number, o: number, up: number): Hold => ({ wrist: [s * .62 + s * sin(t * 2.3 + o) * .10, 2.95 + tap(o) + up, .95], fingers: [-s * .12, -.35, .92], palm: [0, -.94, -.35], elbow: [s, -.6, -.5] });
      c.hold.R = hand(-1, 0, hit * .5); c.hold.L = hand(1, 2.4, 0);
      icons.forEach((icon, i) => {
        const age = (turn - i + 3) % 3 * 3 + beat, k = backOut(clamp((age - .28) / .65, 0, 1)), fly = smoothstep(age, .28, 1.0), out = 1 - smoothstep(age, 8.6, 8.95);
        icon.position.set(...mix3([0, 3.2, 2.2], home[i], fly));
        icon.position.y += sin(t * 1.7 + i * 2) * .10 + sin(fly * PI) * .5;
        icon.rotation.set(0, .42 + (1 - fly) * TAU + sin(t * 1.1 + i) * .35, sin(t * 1.4 + i) * .08);
        grow(icon, k * out);
      });
      const peek = during(beat, .5, 2.2, .3);
      c.cur.headJ[0] += .16 * (1 - peek) + sin(t * 8.5) * .008; c.cur.headJ[1] += .30 * peek; c.cur.torsoJ[0] += .05;
      return { face: peek > .5 ? (turn === 1 ? FACES.wink : FACES.smile) : FACES.focus, alive: peek * .8, gaze: [0, -.55] };
    },
  };
};

/** Contact: throws a paper plane, which comes back to him */
const contact: ActMaker = (man, props) => {
  const plane = props.plane(), aim = new THREE.Matrix4(), held = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.30, -.75, .15));
  man.root.add(plane);
  man.setHand("R", "Grip");
  const [HAND, ORIGIN, tip, up] = Array.from({ length: 4 }, () => new THREE.Vector3()), OUT = 1.75, BACK = 5.4;
  const route = new THREE.CatmullRomCurve3([[-1.9, 9.8, 2.2], [-4.3, 10.2, 2.6], [-4.4, 12.6, .6], [-1.2, 14.1, -2.6], [2.9, 13.0, -2.4], [4.0, 10.4, .4], [2.2, 9.0, 3.4], [-.6, 9.1, 3.6], [-1.9, 9.6, 2.4]].map((p) => new THREE.Vector3(...p)));
  return {
    begin: .7,
    view: BUST,
    play(c) {
      const t = c.t % 7.5, wind = during(t, 1.0, 1.72, .25), out = smoothstep(t, OUT - .12, OUT + .05) * (1 - smoothstep(t, 5.0, 5.5)), flying = t > OUT && t < BACK;
      const u = (t - OUT) / (BACK - OUT);
      float(c, .06);
      c.cur.torsoJ[1] += -.35 * wind + .22 * out; c.cur.torsoJ[0] += .06 * out;
      const ready: V3 = [-1.95, 3.55, 1.05];
      c.hold.R = { wrist: mix3(mix3(ready, [-2.25, 4.0, -.35], wind), [-1.7, 3.75, 1.75], out), fingers: mix3(mix3([-.10, .95, .30], [.1, .9, -.45], wind), [-.15, .35, .92], out), palm: mix3([.55, -.1, .83], [.3, -.6, .75], out), elbow: [-1, -.7, -.2] };
      const follow = flying ? clamp((plane.position.x) / 3.6, -1, 1) : 0, high = flying ? clamp((plane.position.y - 11) / 3, -.6, 1) : 0, busy = during(t, OUT, 5.6, .2);
      return { face: t > 5.3 && t < 6.9 ? FACES.laugh : wind > .3 ? FACES.smirk : flying && u > .2 && u < .75 ? FACES.wow : FACES.smile, alive: 1 - busy, gaze: [follow * 1.15, high * 1.3] };
    },
    after(c) {
      const t = c.t % 7.5, u = clamp((t - OUT) / (BACK - OUT), 0, 1);
      man.joints.handR.updateWorldMatrix(true, false);
      HAND.set(-.05, -1.02, .34).applyMatrix4(man.joints.handR.matrixWorld);
      man.root.worldToLocal(HAND);
      if (t > OUT && t < BACK) {
        route.getPoint(u, plane.position); route.getTangent(u, tip);
        plane.position.lerp(HAND, Math.max(1 - smoothstep(u, 0, .08), smoothstep(u, .92, 1)));
        aim.lookAt(tip, ORIGIN, up.set(-tip.z * .5 * sin(u * PI), 1, tip.x * .5 * sin(u * PI))); // it leans into the turn
        plane.quaternion.setFromRotationMatrix(aim);
      } else {
        plane.position.copy(HAND);
        plane.quaternion.slerp(held, c.dt ? 1 - Math.exp(-10 * c.dt) : 1);
      }
    },
  };
};

/** 404: lost, with a map */
const lost: ActMaker = (man, props) => {
  const map = props.map(), mark = props.question(), hold = new THREE.Group().add(map);
  man.joints.torsoJ.add(hold, mark);
  hold.position.set(0, 3.05, 2.15);
  man.setHand("R", "Grip"); man.setHand("L", "Grip");
  return {
    begin: 2.2,
    view: BUST,
    play(c) {
      const t = c.t % 10, look = during(t, 1.2, 5.6, .3), turn = track([[0, 0], [6, 0], [6.7, -.5], [8.2, -.5], [9, 0]], t);
      float(c);
      hold.rotation.set(-.32 + sin(c.t * 1.9) * .02, 0, turn + sin(c.t * 1.2) * .03);
      const edge = (s: number): V3 => { const a = hold.rotation.z; return [s * 1.64 * cos(a), 3.00 + s * 1.64 * sin(a), 1.60]; };
      const grip = (s: number): Hold => ({ wrist: edge(s), fingers: [-s * .30, .42, .85], palm: [-s * .85, .10, -.35], elbow: [s, -.9, -.3] });
      c.hold.R = grip(-1); c.hold.L = grip(1);
      const side = track([[1.2, 0], [1.8, -1], [3.1, -1], [3.7, 1], [5, 1], [5.6, 0]], t);
      c.cur.headJ[2] += turn * .5 + look * .07; c.cur.headJ[0] += .14 * (1 - look);
      const pop = backOut(clamp((t - 1.7) / .5, 0, 1)) * (1 - smoothstep(t, 5.4, 5.8));
      mark.position.set(1.75, 8.15 + sin(c.t * 2) * .08, .2); mark.rotation.set(0, sin(c.t * 1.6) * .5, -.16); grow(mark, pop);
      return { face: look > .5 ? FACES.puzzled : FACES.focus, alive: 0, gaze: [side, look ? .1 : -.6] };
    },
  };
};

/** Footer: music on, waving goodbye to the sunset */
const bye: ActMaker = (man, props) => {
  const wave = waver(1, 8), notes = [COLORS.YELLOW, COLORS.CORAL, COLORS.SKY].map(props.note);
  man.joints.headJ.add(props.headphones());
  man.root.add(...notes);
  return {
    begin: 2.9,
    view: BUST,
    play(c) {
      const { t, cur } = c, nod = sin(t * TAU * 1.05);
      float(c, -.05);
      const w = wave.move(c, 1), groove = 1 - w.up * .7;
      cur.headJ[0] += Math.abs(nod) * .10 * groove - .03; cur.headJ[2] += sin(t * PI * 1.05) * .09 * groove; cur.torsoJ[2] += sin(t * PI * 1.05) * .035 * groove;
      notes.forEach((n, i) => {
        const a = (t / 4.2 + i / 3) % 1, s = i % 2 ? -1 : 1;
        n.position.set(s * (2.3 + a * .9) + sin(a * 9 + i) * .18, 11.0 + a * 2.9, .2); n.rotation.set(0, sin(t * 2 + i) * .4, sin(t * 2.4 + i) * .22);
        grow(n, .95 * smoothstep(a, 0, .15) * (1 - smoothstep(a, .78, 1)));
      });
      return { face: w.face ?? FACES.laugh, alive: w.up };
    },
  };
};

export const ACTS = { home, about, works, contact, lost, bye };
export type ActName = keyof typeof ACTS;
