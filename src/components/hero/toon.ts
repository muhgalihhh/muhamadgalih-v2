import * as THREE from "three";

// The anime look: flat colours in two tones with a hard edge between them, a rim of sky light and ink lines.
// One small shader for the character and everything he holds; a material adds its own drawing with `code`.

/** What day and night change. One set per scene, shared by all its materials */
export const createLook = () => ({
  uLit: { value: new THREE.Color("#fff") },
  uDark: { value: new THREE.Color("#fff") },
  uRim: { value: new THREE.Color("#fff") },
  uRimDir: { value: new THREE.Vector3(-1, 0.6, 0) },
  uSway: { value: new THREE.Vector3() }, // how far the hair tips trail behind the head
});
export type Look = ReturnType<typeof createLook>;

const pair = (day: string, night: string) => [new THREE.Color(day), new THREE.Color(night)] as const;
const LIT = pair("#ffffff", "#cdcdf6"), DARK = pair("#ffffff", "#a49ce6"), RIM = pair("#e2f3ff", "#c9d8ff");
/** colours the light: 0 = day, 1 = night */
export function tint(look: Look, night: number) {
  look.uLit.value.lerpColors(...LIT, night); look.uDark.value.lerpColors(...DARK, night); look.uRim.value.lerpColors(...RIM, night);
}

/** "#rrggbb" → linear vec3 literal */
export const rgb = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};

const VIOLET = new THREE.Color().setRGB(.60, .62, .86);

export type Toon = {
  color?: string;
  /** colour in the shade; left out: a violet version of the colour (or of the picture in `map`) */
  shade?: string;
  uniforms?: Record<string, THREE.IUniform>;
  pars?: string;
  vertex?: string;
  /** may change base, shade, N, bias (+ = more light), flatK (1 = no shading), rimK, ink */
  code?: string;
  map?: THREE.Texture;
  side?: THREE.Side;
};

export function toon(look: Look, { color = "#fff", shade, uniforms, pars = "", vertex = "", code = "", map, side = THREE.FrontSide }: Toon) {
  return new THREE.ShaderMaterial({
    lights: true,
    side,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
      ...look,
      uBase: { value: new THREE.Color(color) },
      uShade: { value: shade ? new THREE.Color(shade) : new THREE.Color(color).multiply(VIOLET) },
      uMap: { value: map ?? null },
      ...uniforms,
    },
    // color: r = baked occlusion, g = a random number per hair lock
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      attribute vec4 color; uniform vec3 uSway;
      varying vec3 vP, vN, vNo, vV; varying vec2 vU; varying vec4 vC;
      void main() {
        vec3 transformed = position;
        ${vertex}
        vP = position; vU = uv; vC = color; vNo = normal;
        vec3 transformedNormal = normalMatrix * normal; vN = transformedNormal;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vV = -mvPosition.xyz;
        vec4 worldPosition = modelMatrix * vec4(transformed, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      uniform mat3 normalMatrix; uniform sampler2D uMap;
      uniform vec3 uBase, uShade, uLit, uDark, uRim, uRimDir;
      varying vec3 vP, vN, vNo, vV; varying vec2 vU; varying vec4 vC;
      float hash13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float noise3(vec3 p){
        vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(hash13(i), hash13(i+vec3(1,0,0)), f.x), mix(hash13(i+vec3(0,1,0)), hash13(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash13(i+vec3(0,0,1)), hash13(i+vec3(1,0,1)), f.x), mix(hash13(i+vec3(0,1,1)), hash13(i+vec3(1,1,1)), f.x), f.y), f.z);
      }
      /** a hard edge at 0, one pixel soft */
      float cut(float x){ float w = fwidth(x) * .8 + 1e-4; return smoothstep(-w, w, x); }
      ${pars}
      void main() {
        vec3 V = normalize(vV), N = normalize(vN); if (!gl_FrontFacing) N = -N;
        vec3 L = directionalLights[0].direction;
        float ao = vC.r, bias = 0., flatK = 0., rimK = 1., ink = 0., shadowK = 1.;
        vec3 base = uBase, shade = uShade;
        ${map ? "base = texture2D(uMap, vU).rgb; shade = base * vec3(.60,.62,.86);" : ""}
        ${code}
        float sunlit = 1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow s = directionalLightShadows[0];
          if (receiveShadow) sunlit = getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
        #endif
        float lit = cut(dot(N, L) - .16 + (ao - .8) * .55 + bias) * mix(1., smoothstep(.35, .65, sunlit), shadowK);
        vec3 col = mix(shade * uDark, base * uLit, max(lit, flatK));
        col *= mix(vec3(.62,.58,.74), vec3(1.), max(cut(ao - .30), flatK));               // the deepest creases get a third tone
        float rim = cut(1. - dot(N, V) - .66) * cut(dot(N, uRimDir) - .30) * rimK * (1. - flatK) * step(.45, ao);
        col = mix(col, uRim, rim * .75);
        gl_FragColor = vec4(mix(col, ${rgb("#120B18")}, ink), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Ink contour: the same mesh a little bigger, drawn inside out */
export function inkLine(color: string, width: number, look?: Look) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uInk: { value: new THREE.Color(color) }, w: { value: width }, uSway: look?.uSway ?? { value: new THREE.Vector3() } },
    vertexShader: `attribute vec4 color; uniform float w; uniform vec3 uSway; varying float vFront; // no lines inside creases
      void main(){ vec3 p = position + uSway * uv.y * uv.y; vec4 v = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal); vFront = dot(n, normalize(-v.xyz)); v.xyz += n * w * smoothstep(.1, .45, color.r); gl_Position = projectionMatrix * v; }`,
    // a sliver of the mesh that is folded over would leave a speck in the middle of a surface
    fragmentShader: "uniform vec3 uInk; varying float vFront; void main(){ if (vFront > .3) discard; gl_FragColor = vec4(uInk, 1.);\n#include <colorspace_fragment>\n}",
  });
}

/** a mesh with an ink line around it (width 0: none) */
export function solid(look: Look, geometry: THREE.BufferGeometry, paint: Toon, ink = .028) {
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 4).fill(1), 4));
  const mesh = new THREE.Mesh(geometry, toon(look, paint));
  mesh.castShadow = mesh.receiveShadow = true;
  if (ink) mesh.add(new THREE.Mesh(geometry, inkLine("#1B1F4B", ink)));
  return mesh;
}
