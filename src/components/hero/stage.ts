import * as THREE from "three";
import { ACTS, JOINTS, REST, type ActName, type Cast, type Hold, type Spot } from "./acts";
import { FACES, loadCharacter, type Face, type Joint, type Side } from "./character";
import { tint } from "./toon";
import { createProps } from "./props";

// Plain three.js, no React: the component only feeds `input` and calls `frame`.

export type StageInput = {
  /** hero scroll, 0 → 1 */
  scroll: number;
  /** pointer relative to him, -1 → 1, y up */
  px: number;
  py: number;
  /** 0 = day, 1 = night */
  night: number;
  /** prefers-reduced-motion: he stands there and says hi, nothing moves on its own */
  still: boolean;
};
export type Stage = {
  input: StageInput;
  frame: (dt: number) => void;
  resize: (w: number, h: number, dpr: number) => void;
  /** somebody clicks on him, from the left (-1) or the right (1) of the picture */
  poke: (spot: Spot, from: number) => void;
  /** he is reacting to that */
  busy: () => boolean;
  /** for the speech bubble */
  says: () => string;
  /** the top of his hair: pixels from the middle and from the top of the canvas, and how many pixels one unit is */
  at: { x: number; y: number; unit: number };
  dispose: () => void;
};

const { damp, lerp, clamp } = THREE.MathUtils;
const UPPER = 1.72, FORE = 1.78;

/** Two-bone IK: turns shoulder, elbow and wrist so that the hand is where `hold` wants it */
const [S, W, D, E, P, X, Y, Z] = Array.from({ length: 8 }, () => new THREE.Vector3());
const M = new THREE.Matrix4(), QA = new THREE.Quaternion(), QF = new THREE.Quaternion(), QH = new THREE.Quaternion(), AXIS = new THREE.Vector3(1, 0, 0);
function reach(joints: Record<Joint, THREE.Object3D>, side: Side, { wrist, fingers, palm, elbow, k = 1 }: Hold) {
  const s = side === "R" ? -1 : 1;
  S.copy(joints[`arm${side}`].position);
  D.set(...wrist).sub(S);
  const d = clamp(D.length(), .5, UPPER + FORE - .03);
  D.normalize();
  W.copy(S).addScaledVector(D, d);
  const a = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d);
  P.set(...(elbow ?? [s * .5, -1, -.4])).addScaledVector(D, -P.dot(D)).normalize();
  E.copy(S).addScaledVector(D, a).addScaledVector(P, Math.sqrt(Math.max(0, UPPER ** 2 - a * a)));
  Y.copy(S).sub(E).normalize(); // the bones run along -y
  D.copy(W).sub(E).normalize();
  const bend = Math.acos(clamp(-Y.dot(D), -1, 1));
  Z.copy(D).addScaledVector(Y, -D.dot(Y)).normalize();
  QA.setFromRotationMatrix(M.makeBasis(X.crossVectors(Y, Z), Y, Z));
  QF.setFromAxisAngle(AXIS, -bend);
  Y.set(...fingers).normalize().negate();
  Z.set(...palm).addScaledVector(Y, -Y.dot(Z)).normalize();
  QH.setFromRotationMatrix(M.makeBasis(X.crossVectors(Y, Z), Y, Z)).premultiply(E2.copy(QA).multiply(QF).invert());
  joints[`arm${side}`].quaternion.slerp(QA, k);
  joints[`fore${side}`].quaternion.slerp(QF, k);
  joints[`hand${side}`].quaternion.slerp(QH, k);
}
const E2 = new THREE.Quaternion();

// day and night, blended by `night`

const FOV = 24;

export async function createStage(canvas: HTMLCanvasElement, url: string, name: ActName = "home", lowPower = false): Promise<Stage> {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  let man: Awaited<ReturnType<typeof loadCharacter>>;
  try {
    man = await loadCharacter(url);
  } catch (e) {
    gl.dispose();
    throw e;
  }
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  const key = new THREE.DirectionalLight("#fff", 1);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lowPower ? 1024 : 2048);
  key.shadow.bias = -.0008;
  key.shadow.normalBias = .05;
  key.shadow.radius = 1;
  Object.assign(key.shadow.camera, { left: -7.5, right: 7.5, top: 9, bottom: -9, near: 1, far: 60 });
  scene.add(key, key.target);

  const actor = new THREE.Group(); // turns around his waist
  const body = new THREE.Group();
  body.add(man.root);
  man.root.position.y = -6.6;
  body.position.y = 6.6;
  actor.add(body);
  scene.add(actor);

  const props = createProps(man.look);
  const act = ACTS[name](man, props, scene);
  await gl.compileAsync(scene, camera); // off the main thread, so the page does not hitch
  // Send everything to the GPU now, in a picture of one pixel, and not in the middle of his entrance
  scene.traverse((o) => { o.frustumCulled = false; });
  gl.setSize(1, 1, false);
  gl.render(scene, camera);

  const input: StageInput = { scroll: 0, px: 0, py: 0, night: 0, still: false };
  const at = { x: 0, y: 0, unit: 1 };
  let width = 1, height = 1, time = act.begin, blinkAt = time + 3, first = true;
  const look = { x: 0, y: 0 };
  const face: Face = { ...FACES.neutral };
  const cast: Cast = {
    t: 0, dt: 0, p: 0, still: false, actor, hold: {}, wind: { x: 0, y: 0 },
    cur: Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as Cast["cur"],
  };
  const { cur, wind } = cast;

  const frame = (rawDt: number) => {
    const dt = first ? 0 : Math.min(rawDt, .05), { still, night } = input;
    if (!still) time += dt;
    const ease = (from: number, to: number, speed: number) => (first || still ? to : damp(from, to, speed, dt));

    // ── the act ──
    Object.assign(cast, { t: time, dt, p: still ? 0 : ease(cast.p, input.scroll, 7), still, hold: {} });
    for (const j of JOINTS) for (let i = 0; i < 3; i++) cur[j][i] = REST[j]?.[i] ?? 0;
    wind.x = wind.y = 0;
    const mood = act.play(cast);

    // he keeps an eye on the pointer, or on what he is doing
    const [gx, gy] = mood.gaze ?? [0, 0], alive = still ? 0 : mood.alive;
    look.x = ease(look.x, lerp(gx, clamp(input.px * 1.5, -1, 1), alive), 5);
    look.y = ease(look.y, lerp(gy, clamp(input.py * 1.1 + .15, -1, 1), alive), 5);
    cur.headJ[1] += look.x * .42 + (still ? 0 : Math.sin(time * .7) * .03);
    cur.headJ[0] -= look.y * .16;
    cur.torsoJ[1] += look.x * .10;
    for (const j of JOINTS) man.joints[j].rotation.set(cur[j][0], cur[j][1], cur[j][2]);
    for (const side of ["R", "L"] as const) if (cast.hold[side]) reach(man.joints, side, cast.hold[side]);
    act.after?.(cast);

    // ── face ──
    const k = first || still ? 1 : 1 - Math.exp(-16 * dt);
    (Object.keys(face) as (keyof Face)[]).forEach((f) => { face[f] += (mood.face[f] - face[f]) * k; });
    face.gazeX = ease(face.gazeX, clamp(look.x * .16, -.10, .10), 12);
    face.gazeY = ease(face.gazeY, clamp(look.y * .08 + mood.face.gazeY, -.10, .08), 12);
    if (time > blinkAt + .16) blinkAt = time + 1.8 + Math.random() * 3.2;
    const blink = time > blinkAt && !still && !act.busy?.() ? Math.sin(((time - blinkAt) / .16) * Math.PI) : 0;
    man.setFace(blink > 0 ? { ...face, upL: lerp(face.upL, -.14, blink), upR: lerp(face.upR, -.14, blink), loL: lerp(face.loL, -.17, blink), loR: lerp(face.loR, -.17, blink) } : face);
    const { uSway, uRimDir } = man.look;
    uSway.value.y = ease(uSway.value.y, wind.y, 9);
    uSway.value.x = ease(uSway.value.x, wind.x - look.x * .06, 6);

    // ── light: the key follows the sun (right) or the moon (left), the rim comes from the other side ──
    const a = lerp(.62, -.66, night), y = actor.position.y;
    key.target.position.set(0, y * .8 + 7, 0);
    key.position.set(Math.sin(a) * 17, 11 + 9 * Math.cos(a) + y * .8, Math.cos(a) * 17 + 3);
    uRimDir.value.set(-Math.sin(a) * 1.3, .55, -.15).normalize();
    tint(man.look, night);

    // ── camera: lens shift instead of tilting, so he is always seen straight on ──
    const { units, bottom, shift = 0, over = 1 } = act.view(width, height, cast.p), eye = 10.4, half = Math.tan((FOV * Math.PI) / 360), all = units * over;
    camera.position.set(0, eye, units / 2 / half);
    camera.fov = (Math.atan(half * over) * 360) / Math.PI; // a wider lens from the same spot: he stays as he is
    camera.aspect = width / height;
    camera.setViewOffset(width, height, shift * width, -((bottom + all / 2 - eye) / all) * height, width, height);
    gl.render(scene, camera);
    at.unit = height / all; at.x = -shift * width; at.y = height - (actor.position.y + 13.6 - bottom) * at.unit;
    first = false;
  };

  return {
    input,
    frame,
    resize: (w, h, dpr) => { width = w; height = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); },
    poke: (spot, from) => act.poke?.(spot, from),
    busy: () => act.busy?.() ?? false,
    says: () => act.says?.() ?? "",
    at,
    dispose: () => {
      man.dispose(); props.dispose(); key.shadow.map?.dispose(); gl.dispose();
      if (!canvas.isConnected) gl.forceContextLoss(); // browsers allow about 16 at a time, and every page has two
    },
  };
}
