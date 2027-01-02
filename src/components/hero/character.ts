import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createLook, inkLine, rgb, toon, type Look } from "./toon";

// The character. The body is a GLB sculpted in Blender (rigid parts on a joint tree, ambient occlusion baked
// into vertex colours). The face is drawn by the skin shader, so every expression is a handful of numbers
// that can be blended.

// ── Face ────────────────────────────────────────────────────────────────────

export type Face = {
  /** upper / lower eyelid height, his left eye then his right */
  upL: number; upR: number; loL: number; loR: number;
  /** eyelid slant, + = stern */
  tilt: number;
  iris: number; gazeX: number; gazeY: number;
  mouthW: number; smile: number; open: number; round: number; mouthX: number; mouthY: number; mouthTilt: number;
  browY: number; browTilt: number; browSkew: number;
  blush: number;
  /** eyes squeezed shut like > <, and eyes that spin (`spin` in radians); 0 → 1 */
  squeeze: number; dizzy: number; spin: number;
};
const NEUTRAL: Face = { upL: .185, upR: .185, loL: -.30, loR: -.30, tilt: .02, iris: 1, gazeX: 0, gazeY: 0, mouthW: .20, smile: -.03, open: 0, round: 0, mouthX: 0, mouthY: 0, mouthTilt: 0, browY: 0, browTilt: 0, browSkew: 0, blush: .5, squeeze: 0, dizzy: 0, spin: 0 };
export const FACES = {
  neutral: NEUTRAL,
  smirk: { ...NEUTRAL, smile: .11, mouthW: .27, mouthX: .05, mouthY: .03, mouthTilt: .10, browSkew: .04 },
  smile: { ...NEUTRAL, upL: .215, upR: .215, tilt: 0, smile: .14, mouthW: .33, mouthY: .045, browY: .03, blush: .8 },
  laugh: { ...NEUTRAL, upL: .12, upR: .12, loL: .12, loR: .12, tilt: 0, mouthW: .40, smile: .05, open: .48, mouthY: .19, browY: .10, browTilt: -.06, blush: 1 },
  wink: { ...NEUTRAL, upL: .10, loL: .10, smile: .15, mouthW: .33, mouthX: .03, mouthY: .045, mouthTilt: .05, browY: .03, browSkew: .05, blush: .9 },
  wow: { ...NEUTRAL, upL: .36, upR: .36, loL: -.34, loR: -.34, tilt: 0, iris: .80, mouthW: .13, smile: 0, open: .17, round: 1, browY: .15, browTilt: -.10 },
  sip: { ...NEUTRAL, upL: -.10, upR: -.10, loL: -.13, loR: -.13, tilt: 0, smile: 0, mouthW: .075, open: .07, round: 1, mouthY: .03, browY: .07, blush: 1 },
  focus: { ...NEUTRAL, upL: .14, upR: .14, tilt: .02, gazeY: -.09, smile: .05, mouthW: .20, browY: .0, browTilt: .02 },
  puzzled: { ...NEUTRAL, upL: .27, upR: .19, tilt: -.02, smile: -.09, mouthW: .19, mouthX: .04, mouthTilt: -.08, browY: .05, browTilt: -.10, browSkew: -.07, blush: .3 },
  ouch: { ...NEUTRAL, upL: -.02, upR: -.02, loL: -.02, loR: -.02, tilt: 0, squeeze: 1, smile: -.10, mouthW: .24, open: .20, round: .55, mouthY: .03, browY: -.02, browTilt: -.16, blush: 1 },
  cross: { ...NEUTRAL, upL: .13, upR: .13, loL: -.24, loR: -.24, tilt: .09, smile: -.16, mouthW: .17, mouthY: -.02, browY: -.05, browTilt: .20, blush: 1 },
  dizzy: { ...NEUTRAL, upL: .30, upR: .30, loL: -.32, loR: -.32, tilt: 0, dizzy: 1, smile: 0, mouthW: .26, browY: .10, browTilt: -.14, blush: .9 },
} satisfies Record<string, Face>;

const faceUniforms = () => ({
  uGaze: { value: new THREE.Vector4() }, // x, y, iris size, blush
  uLid: { value: new THREE.Vector4() },
  uTilt: { value: 0 },
  uMouth: { value: new THREE.Vector4() },
  uMouthPos: { value: new THREE.Vector3() },
  uDaze: { value: new THREE.Vector3() }, // squeeze, dizzy, spin
});

const FACE_PARS = /* glsl */ `
uniform vec4 uGaze, uLid, uMouth; uniform float uTilt; uniform vec3 uMouthPos, uDaze;
float band(float d, float w, float aa){ return 1. - smoothstep(w - aa, w + aa, abs(d)); }
float blob(vec2 p, float s){ return exp(-dot(p,p)/(s*s)); }
const float EW = .335;                                      // half the width of an eye
/** a lid at x: height h in the middle, down (or up) to the corners */
float lid(float x, float h, float p){ float n = x / EW, corner = -.03 + (.055 + uTilt) * n; return h + (corner - h) * pow(min(abs(n), 1.), p) + step(1., abs(n)) * (n - sign(n)) * .07; }
`;
const FACE_CODE = /* glsl */ `
vec3 F = vP - vec3(0., 1.53, .26);           // head-centred, +z out of the face
float aa = max(fwidth(F.x), fwidth(F.y)) * .75 + .001;
float sd = F.x < 0. ? -1. : 1., front = step(.15, F.z);
vec2 m = vec2(abs(F.x), F.y);
// an ear in its own plane (EAR in tools/character/model.py): x away from the head, y up, z towards who looks into it
vec3 E = vec3((m.x - 1.) * .743 - (F.z + .16) * .669 - (F.y + .36) * .1, F.y + .36, (m.x - 1.) * .669 + (F.z + .16) * .743);
float ear = smoothstep(.05, .13, E.x) * step(-.2, E.z);
// The face is lit like a simple shell: one clean edge of shade that sweeps over the cheek when he turns
vec3 shell = normalize(vec3(F.x * .80, (F.y + .10) * .42, F.z + .55));
N = normalize(mix(normalize(normalMatrix * shell), normalize(normalMatrix * vec3(sd * .669, .15, .743)) + N * .5, ear));
bias = mix(-.27, .06, ear) - step(vNo.y, -.80) * step(F.y, -.8);   // the underside of the jaw is always in the shade
shadowK = 0.; ao = 1.;               // hair and hands never cast shapes over his face
bias -= step(.30 + .24 * exp(-F.x * F.x / .06), F.y) * front;   // the fringe does, in one clean band that follows its parting
rimK = max(ear, step(.9, abs(F.x)));
// warmth: cheeks, ears
float blush = blob((m - vec2(.70,-.46)) * vec2(1.,1.5), .25) * front * uGaze.w;
base = mix(base, ${rgb("#FF8F86")}, blush * .62); shade = mix(shade, ${rgb("#D9626C")}, blush * .5);
// the hollow of an ear, and the fold in it
{ float k = length(vec2(E.x - .25, E.y - .02) / vec2(.200, .255)), in_ = ear * step(0., E.z) * (1. - smoothstep(-aa, aa, (k - 1.) * .2));
  base = mix(base, ${rgb("#F2A392")}, in_); shade = mix(shade, ${rgb("#D07D7B")}, in_);
  float fold = in_ * band(length(vec2(E.x - .19, E.y + .02) / vec2(.150, .175)) - 1., .085, aa * 6.) * smoothstep(-.10, .02, E.x - .20 + E.y * .35);
  base = mix(base, ${rgb("#B9625A")}, fold); shade = mix(shade, ${rgb("#8E4552")}, fold); }
// three quick pencil strokes on each cheek
{ vec2 c = m - vec2(.70,-.46); c.x += c.y * -.35; float k = abs(c.x) < .115 ? fract(c.x / .075 + .5) - .5 : 1.;
  float st = band(k, .13, aa / .075) * smoothstep(.060 + aa, .060 - aa, abs(c.y)) * front * uGaze.w;
  base = mix(base, ${rgb("#D9565A")}, st * .75); shade = mix(shade, ${rgb("#A93F52")}, st * .75); }
// moles, as on his photo
float mole = band(length(m - vec2(.88,-.20)) , .014, aa) * step(F.x, 0.) + band(length(F.xy - vec2(.42,-.72)), .012, aa);
base = mix(base, ${rgb("#7A3D31")}, front * min(mole, 1.) * .8);
// nose: a stroke of shade and a dot of light
{ vec2 p = F.xy - vec2(-.012, -.505); float d = max(abs(p.y + .025 - p.x * p.x * 5.) - .013 * (1. - pow(abs(p.x) / .075, 2.)), abs(p.x) - .075);
  base = mix(base, ${rgb("#B9625A")}, (1. - smoothstep(-aa, aa, d)) * front); shade = mix(shade, ${rgb("#8E4552")}, (1. - smoothstep(-aa, aa, d)) * front);
  base = mix(base, vec3(1.), band(length((F.xy - vec2(.025,-.425)) * vec2(1.,.8)), .020, aa) * front * .85); }

// eyes
vec2 e = vec2(m.x - .565, F.y + .06);
if (front > .5 && abs(e.x) < .5 && abs(e.y) < .55) {
  float up = sd > 0. ? uLid.x : uLid.y, lo = sd > 0. ? uLid.z : uLid.w, n = e.x / EW;
  float U = lid(e.x, up, 2.7), D = lid(e.x, lo, 2.3), h = .012;
  float su = inversesqrt(1. + pow((lid(e.x + h, up, 2.7) - lid(e.x - h, up, 2.7)) / (2. * h), 2.));
  float sl = inversesqrt(1. + pow((lid(e.x + h, lo, 2.3) - lid(e.x - h, lo, 2.3)) / (2. * h), 2.));
  float dU = (e.y - U) * su, dD = (D - e.y) * sl, shut = 1. - smoothstep(.02, .16, up - lo);
  float ball = (1. - smoothstep(-aa, aa, max(max(dU, dD), abs(e.x) - EW))) * step(uDaze.x, .8);
  // eyeball
  vec2 ic = vec2(sd * uGaze.x - .035, uGaze.y - .035), ip = (e - ic) / (vec2(.200, .262) * uGaze.z); float r = length(ip), ra = aa / .2;
  vec3 eye = mix(${rgb("#FFFDFB")}, ${rgb("#C3C6E4")}, smoothstep(-.085 - aa, -.085 + aa, dU));
  vec3 iris = mix(${rgb("#6E3A26")}, ${rgb("#2C1418")}, smoothstep(-.55, .25, ip.y));
  iris = mix(iris, ${rgb("#B9713F")}, (1. - smoothstep(.72 - ra, .72 + ra, length((ip - vec2(0., .10)) * vec2(1.02, .92)))) * smoothstep(-.10 + ra, -.10 - ra, ip.y));
  iris = mix(iris, ${rgb("#1A0B12")}, 1. - smoothstep(.42 - ra, .42 + ra, length((ip - vec2(0., .06)) * vec2(1.1, .92))));
  iris = mix(iris, ${rgb("#1A0B12")}, smoothstep(.84 - ra, .84 + ra, r) + .75 * smoothstep(-.10 - aa, -.10 + aa, dU));
  eye = mix(eye, iris, 1. - smoothstep(1. - ra, 1. + ra, r));
  vec2 hp = vec2(ip.x * sd, ip.y);                          // both highlights on the side of the sun
  eye = mix(eye, vec3(1.), band(length((hp - vec2(.30, .38)) * vec2(1., .80)), .27, ra));
  eye = mix(eye, vec3(1.), band(length(hp - vec2(-.36, -.44)), .12, ra) * .9);
  // dizzy: a spiral instead of the iris
  { vec2 q = vec2((e.x + .03) * sd, e.y) / vec2(.9, 1.); float l = length(q), turn = l / .088 - (atan(q.y, q.x) + uDaze.z) / 6.2832, c = abs(fract(turn) - .5) * .088;
    eye = mix(eye, mix(${rgb("#FFFDFB")}, ${rgb("#2C1418")}, (1. - smoothstep(.017 - aa, .017 + aa, c)) * step(l, .25)), uDaze.y); }
  base = mix(base, eye, ball); shade = mix(shade, eye * vec3(.80,.80,.95), ball); 
  // lashes: heavy on top, with a flick at the outer corner; a short thin line below
  float t = mix(.020, .056, smoothstep(-1., .55, n)) * smoothstep(1.22, .95, n) * smoothstep(-1., -.72, n);
  float lash = (1. - smoothstep(-aa, aa, max(-dU - .012, dU - t))) * step(-1., n) * step(n, 1.22);
  float lower = band(dD + .004, .0095 * smoothstep(-.75, .3, n), aa) * step(abs(n), 1.) * smoothstep(-.7, -.4, n) * (1. - shut);
  float fold = band(e.y - (U + .070 + .02 * n), .0075, aa) * smoothstep(-.62, -.4, n) * smoothstep(1.02, .8, n) * (1. - shut);
  base = mix(base, ${rgb("#B4695C")}, max(fold, 0.) * .8); shade = mix(shade, ${rgb("#8E4552")}, max(fold, 0.) * .8);
  // squeezed shut: > <
  { float x = e.x + .03, c = max(abs(abs(e.y - .01) - (x + .20) * .62) * .85, max(-x - .24, x - .20));
    ink = mix(max(lash, lower), (1. - smoothstep(.030 - aa, .030 + aa, c)) * smoothstep(.3, .8, uDaze.x), uDaze.x); }
}
// mouth
{
  vec2 p = vec2(F.x - uMouthPos.x, F.y + .815 - uMouthPos.y - uMouthPos.z * F.x);
  float w = uMouth.x, open = max(uMouth.z, .02), xn = clamp(p.x / w, -1., 1.), q = xn*xn;
  float v = p.y - uMouth.y * (q - .35) - sin(p.x * 30.) * .030 * uDaze.y;   // a wobbly line when he is dizzy
  float k0 = length(vec2(p.x / w, v / open)), k1 = length(vec2(p.x / (w*w), v / (open*open)));
  float bowl = k0 * (k0 - 1.) / max(k1, 1e-4);              // ellipse; its top half is cut off for a laugh
  float opened = smoothstep(.02, .06, uMouth.z);
  float d = mix(max(abs(v), abs(p.x) - w), mix(max(v, bowl), bowl, uMouth.w), opened) + (1. - front);
  float inside = (1. - smoothstep(-aa, aa, d)) * opened;
  vec3 mo = mix(${rgb("#8C2B3A")}, ${rgb("#F07F80")}, (1. - uMouth.w) * (1. - smoothstep(-aa, aa, (length(vec2(p.x / (w*.70), (v + open*.86) / (open*.42))) - 1.) * .2)));
  mo = mix(mo, vec3(1.), (1. - uMouth.w) * smoothstep(.2, .4, uMouth.z) * smoothstep(-aa, aa, v + open * .24));
  base = mix(base, mo, inside); shade = mix(shade, mo * .85, inside);
  float line = band(d, mix(.0135 * (1. - .65 * q), .0145, opened), aa) * step(abs(p.x), w + .03);
  base = mix(base, ${rgb("#5E1F2A")}, line); shade = mix(shade, ${rgb("#4A1826")}, line);
  // the corners of a smile
  base = mix(base, ${rgb("#D9786E")}, front * .8 * smoothstep(.07, .13, uMouth.y) * (1. - opened) * band(length(vec2(abs(p.x) - w - .012, p.y - uMouth.y * .66)), .016, aa));
}
`;

// ── Materials ───────────────────────────────────────────────────────────────

const SKIN = { color: "#FFD3BC", shade: "#E99A8D" };
const JACKET = { color: "#5F69B0", shade: "#3E4486" };
const HAIR_CODE = /* glsl */ `
vec3 ball = normalize((vP - vec3(0., 1.95, -.18)) / vec3(1.56, 1.50, 1.66)), G = normalize(normalMatrix * ball);
vec3 lockN = N; N = normalize(mix(N, G, .55));              // the big shape first, the single locks second
float jag = noise3(vec3(vU.x * 9., vC.g * 91., 1.)), along = vU.y;
base = mix(base, ${rgb("#4F88AA")}, cut(along - .80 + jag * .16) * .75);   // blue tips, as in his drawing
shade = mix(shade, ${rgb("#2B5377")}, cut(along - .80 + jag * .16) * .75);
// the shine: a ring of light around the crown with a jagged edge
float ring = dot(G, normalize(vec3(.10, .80, .60))) + (jag - .5) * .035, facing = smoothstep(.15, .5, dot(lockN, V));
base = mix(base, ${rgb("#8FC3E0")}, cut(ring - .895) * cut(.945 - ring) * facing * cut(ao - .6));
// a few drawn strands
float st = noise3(vec3(vU.x * 15., vC.g * 37., along * .8)); float line = cut(.24 - st) * smoothstep(.08, .25, along) * smoothstep(.85, .6, along);
base = mix(base, shade, line * .8);
bias = .02; rimK = facing * .9;
`;

function materials(look: Look, face: ReturnType<typeof faceUniforms>) {
  const jacket = "bias = .10; rimK = step(.8, ao);";
  const rib = (n: number) => `float k = cos(vU.x * ${(n * Math.PI * 2).toFixed(3)}); base = mix(shade, base, cut(k + .55)); bias = .10;`;
  return {
    head: toon(look, { ...SKIN, uniforms: face, pars: FACE_PARS, code: FACE_CODE }),
    skin: toon(look, { ...SKIN, code: "bias = .12; base = mix(base, " + rgb("#F7A797") + ", smoothstep(.75, .45, ao) * .6);" }),
    throat: toon(look, { color: SKIN.shade, shade: SKIN.shade, code: "ao = 1.; bias = -9.; rimK = 0.;" }),   // in the shade of the chin
    hair: toon(look, { color: "#34506E", shade: "#1D2C49", vertex: "transformed += uSway * uv.y * uv.y;", code: HAIR_CODE }),
    cap: toon(look, { color: "#1D2C49", shade: "#172340", code: "flatK = 1.; rimK = 0.; ao = 1.;" }),
    jacket: toon(look, { ...JACKET, code: jacket }),
    rib: toon(look, { color: "#525A9D", shade: "#373B76", code: rib(26) }),
    hem: toon(look, { color: "#525A9D", shade: "#373B76", code: rib(70) }),
    pants: toon(look, { color: "#50526A", shade: "#33344C", code: jacket }),
    shoe: toon(look, { color: "#FFF9F0", shade: "#BDB6D4" }),
    sole: toon(look, { color: "#EFE4D6", shade: "#A9A0C0" }),
    black: toon(look, { color: "#2B2C3A", shade: "#1A1A28" }),
    strap: toon(look, { color: "#33354A", shade: "#1F2032", code: "base = mix(base, " + rgb("#8E93B8") + ", step(abs(abs(vU.x - .5) - .36), .025) * step(.5, fract(vU.y * 60.)));" }), // stitches
    metal: toon(look, { color: "#EEF1FA", shade: "#8F96B8", code: "bias = -.25;" }),
    brow: toon(look, { color: "#1B2740", shade: "#1B2740", code: "flatK = 1.; ao = 1.;" }),
  };
}
/** Coloured lines, darker versions of what they surround */
const INK: Record<string, [color: string, width: number]> = { skin: ["#6B2B35", .030], hair: ["#0E1730", .030], jacket: ["#1C1D4B", .038], rib: ["#1C1D4B", .034], pants: ["#15162C", .038], shoe: ["#2B2647", .034], sole: ["#2B2647", .034] };

// ── Rig ─────────────────────────────────────────────────────────────────────

const JOINTS = ["root", "hips", "torsoJ", "headJ", "armR", "foreR", "handR", "armL", "foreL", "handL", "legR", "shinR", "footR", "legL", "shinL", "footL"] as const;
export type Joint = (typeof JOINTS)[number];
export type Pose = Partial<Record<Joint, [number, number, number]>>;
export type Side = "R" | "L";
export type Grip = "Open" | "Soft" | "Grip";

export type Character = {
  root: THREE.Group;
  joints: Record<Joint, THREE.Object3D>;
  look: Look;
  setFace: (f: Face) => void;
  setHand: (side: Side, shape: Grip) => void;
  dispose: () => void;
};

const NO_INK = new Set(["laces", "zip", "pocketzip", "pockettape", "ziptape", "puller", "neck", "haircap", "brow"]);

export async function loadCharacter(url: string): Promise<Character> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const look = createLook();
  const face = faceUniforms();
  const mats = materials(look, face);
  const lines = Object.fromEntries(Object.entries(INK).map(([k, [color, width]]) => [k, inkLine(color, width, k === "hair" ? look : undefined)]));
  const joints = {} as Record<Joint, THREE.Object3D>;
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => {
    if ((JOINTS as readonly string[]).includes(o.name)) joints[o.name as Joint] = o;
    if (o instanceof THREE.Mesh) meshes.push(o);
  });

  // The file stores quantised positions plus a scale on the node. Undo that once, so the shaders see real units.
  const done = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const flip = new THREE.Matrix4().makeScale(-1, 1, 1);
  for (const mesh of meshes) {
    mesh.updateMatrix();
    const mirrored = mesh.matrix.determinant() < 0;
    let geo = done.get(mesh.geometry);
    if (!geo) {
      geo = mesh.geometry.clone();
      const src = geo.getAttribute("position");
      const pos = new Float32Array(src.count * 3);
      const v = new THREE.Vector3();
      const m = mirrored ? flip.clone().multiply(mesh.matrix) : mesh.matrix;
      for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(m).toArray(pos, i * 3);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.computeBoundingSphere();
      done.set(mesh.geometry, geo);
    }
    mesh.geometry = geo;
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(mirrored ? -1 : 1, 1, 1);

    const name = mesh.name.replace(/[._]?\d+$/, "");
    const kind = (mesh.material as THREE.Material).name;
    mesh.material = mats[name === "head" || name === "throat" || name === "hem" ? name : name === "haircap" ? "cap" : (kind as keyof typeof mats)] ?? mats.black;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (!NO_INK.has(name.replace(/[RL]$/, ""))) mesh.add(new THREE.Mesh(geo, lines[kind] ?? lines.pants));
  }

  const setHand = (side: Side, shape: Grip) => {
    for (const k of ["Open", "Soft", "Grip"]) gltf.scene.getObjectByName(`hand${k}${side}`)!.visible = k === shape;
  };
  setHand("R", "Open");
  setHand("L", "Soft");

  // Brows sit on their own pivots so they can lift and tilt
  const brows = (["browL", "browR"] as const).map((n) => {
    const mesh = meshes.find((x) => x.name === n)!;
    const c = new THREE.Box3().setFromBufferAttribute(mesh.geometry.getAttribute("position") as THREE.BufferAttribute).getCenter(new THREE.Vector3());
    mesh.geometry.translate(-c.x, -c.y, -c.z);
    mesh.position.copy(c);
    return { mesh, home: c };
  });

  const setFace = (f: Face) => {
    face.uGaze.value.set(f.gazeX, f.gazeY, f.iris, f.blush);
    face.uLid.value.set(f.upL, f.upR, f.loL, f.loR);
    face.uTilt.value = f.tilt;
    face.uMouth.value.set(f.mouthW, f.smile, f.open, f.round);
    face.uMouthPos.value.set(f.mouthX, f.mouthY, f.mouthTilt);
    face.uDaze.value.set(f.squeeze, f.dizzy, f.spin);
    brows.forEach(({ mesh, home }, i) => {
      const s = i ? -1 : 1;
      mesh.position.set(home.x, home.y + f.browY + s * f.browSkew * -1, home.z - Math.abs(f.browY) * .12);
      mesh.rotation.z = s * f.browTilt;
    });
  };
  setFace(NEUTRAL);

  return {
    root: gltf.scene, joints, look, setFace, setHand,
    dispose: () => {
      done.forEach((g) => g.dispose());
      [...Object.values(mats), ...Object.values(lines)].forEach((m) => m.dispose());
    },
  };
}
