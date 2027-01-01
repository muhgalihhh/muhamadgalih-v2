// Draws the cursors of the site: node tools/cursor/draw.mjs → public/cursor/*.png (32 px, and 64 px for sharp screens).
// 32 is the limit: near the edge of the window browsers replace anything bigger with the normal arrow.
// The point that clicks (the hotspot) is in globals.css; keep the tip in place when you change a drawing.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const NAVY = "#1B1F4B", YELLOW = "#FFD166", CORAL = "#FF6B5E", SKIN = "#FFD3BC", BLUSH = "#F0A090", SLEEVE = "#7E86CF", RIB = "#525A9D", SKY = "#BFE6FC", CLOUD = "#FFFFFF";

/** shapes: [svg, fill]. Together they get one ink line, and a thin white edge that shows on the night sky */
const figure = (shapes, inside = "") => {
  const all = shapes.map(([d]) => d).join(""), layer = (color, width) => `<g fill="${color}" stroke="${color}" stroke-width="${width}">${all}</g>`;
  return layer("#fff", 5.4) + layer(NAVY, 3.6) + shapes.map(([d, fill]) => `<g fill="${fill}">${d}</g>`).join("") + inside;
};
const pill = (x1, y1, x2, y2, w) => { // a line with round ends, as a shape that can have an outline
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, l = Math.hypot(x2 - x1, y2 - y1);
  return `<rect x="${-w / 2}" y="${-w / 2}" width="${l + w}" height="${w}" rx="${w / 2}" transform="translate(${x1} ${y1}) rotate(${a})"/>`;
};
const ink = (d, w = 1.5, color = NAVY) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const dot = (x, y, r, color = NAVY) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

// ── the arrow: a small cloud with a pointed head ──
const BODY = "M3.9 5.2Q3.1 3.1 5.2 3.9L25.6 11.3Q28.6 12.5 25.9 14.2L19.6 18.3Q18.7 18.9 18.2 19.8L14.4 26Q12.7 28.6 11.5 25.7Z";
const SHADE = `<path d="M25.6 11.3Q28.6 12.5 25.9 14.2L19.6 18.3Q18.7 18.9 18.2 19.8L14.4 26Q12.7 28.6 11.5 25.7L10.9 23.6Q17 21 18.2 17.2Q20.5 14.2 24.6 10.9Z" fill="${SKY}"/>`;
const arrow = (face, extra = "") => figure([[`<path d="${BODY}"/>`, CLOUD]], SHADE + `<g transform="translate(12.9 12.9) rotate(-12)">${face}</g>` + extra);
const cheeks = dot(-4.3, 1.9, 1.15, CORAL) + dot(4.3, 1.9, 1.15, CORAL);

// ── his hand, with the cuff of the purple jacket ──
const cuff = (y = 24.6) => [[`<rect x="9.6" y="${y}" width="13.6" height="${31 - y}" rx="1.6"/>`, RIB]];
const ribs = (y = 24.6) => ink([12.4, 15, 17.6, 20.2].map((x) => `M${x} ${y + 1.4}V${29.6}`).join(""), .9, SLEEVE);
const skin = (...shapes) => shapes.map((s) => [s, SKIN]);
const point = (top, extra = "") => figure([
  ...cuff(), ...skin(pill(12, top, 12, 18, 5.2), pill(16.7, 14.8, 16.7, 19, 4.8), pill(20.4, 15.4, 20.4, 19, 4.6), pill(23.6, 16.6, 23.6, 19.4, 4.2), pill(7, 17.4, 11, 21.6, 4.6), `<rect x="9.4" y="16" width="16.2" height="8.8" rx="4"/>`),
], ribs() + ink("M14.5 14.6V18.6M18.5 15.4V18.6M22.1 16.4V18.8") + ink("M10.3 22.9Q13 24.2 15.4 23.6", 1.1, BLUSH) + extra);

const CURSORS = {
  arrow: arrow(dot(-2.5, 0, 1.25) + dot(2.5, 0, 1.25) + ink("M-1.5 2.2Q0 3.9 1.5 2.2", 1.2) + cheeks),
  press: arrow(ink("M-3.6 -1.3L-1.7 0L-3.6 1.3M3.6 -1.3L1.7 0L3.6 1.3", 1.25) + `<path d="M-1.5 2.1H1.5Q1.2 4.4 0 4.4Q-1.2 4.4 -1.5 2.1Z" fill="${NAVY}"/>` + cheeks),
  nap: arrow(ink("M-3.7 .2Q-2.6 1.4 -1.5 .2M1.5 .2Q2.6 1.4 3.7 .2", 1.2) + dot(0, 3, .8) + cheeks, ink("M22.4 2.6H27.4L22.4 8H27.4", 4.4, "#fff") + ink("M22.4 2.6H27.4L22.4 8H27.4", 1.9)),
  hand: point(5.4),
  tap: point(9.4, ink("M12 1.4V3.9M5.6 3.6L7.4 5.6M18.4 3.6L16.6 5.6", 4, "#fff") + ink("M12 1.4V3.9M5.6 3.6L7.4 5.6M18.4 3.6L16.6 5.6", 1.9, CORAL)),
  grab: figure([
    ...cuff(25.4), ...skin(pill(10.4, 8.4, 12, 17, 4.5), pill(15.4, 5.6, 15.8, 16, 4.6), pill(20.2, 6.6, 19.6, 16, 4.5), pill(24.6, 10.2, 23, 17, 4.2), pill(5.6, 15.6, 11, 21.6, 4.6), `<rect x="9.7" y="13.6" width="15.4" height="12" rx="4.6"/>`),
  ], ribs(25.4) + ink("M13.3 11.4L13.8 15.6M17.8 10.6V15.4M22.1 11.6L21.6 15.6", 1.4) + ink("M12.4 20.4Q15.6 22.8 21 20.6", 1.1, BLUSH)),
  grabbing: figure([
    ...cuff(25.4), ...skin(pill(11.4, 13.4, 11.4, 18, 4.7), pill(15.6, 12.4, 15.6, 18, 4.7), pill(19.8, 12.8, 19.8, 18, 4.7), pill(23.6, 14.2, 23.6, 18.4, 4.3), pill(8, 19.4, 13.6, 20.6, 4.6), `<rect x="9.1" y="14.6" width="16.6" height="11" rx="4.6"/>`),
  ], ribs(25.4) + ink("M13.5 13.4V17M17.7 13.2V17.4M21.8 14V17.4", 1.4) + ink("M10.6 17.9Q15.4 17.6 15.6 20.4Q15.5 22.6 12.6 22.6", 1.4)),
  ...Object.fromEntries([["in", "M12.6 9.1V16.1M9.1 12.6H16.1"], ["out", "M9.1 12.6H16.1"]].map(([k, sign]) => [`zoom-${k}`, figure(
    [[pill(20.4, 20.4, 26.4, 26.4, 4.4), CORAL], [`<circle cx="12.6" cy="12.6" r="9.2"/>`, YELLOW]],
    `<circle cx="12.6" cy="12.6" r="6.6" fill="${SKY}" stroke="${NAVY}" stroke-width="1.5"/>` + ink("M8.2 11.2Q8.9 8.8 11 8.1", 1.3, "#fff") + ink(sign, 2),
  )])),
};

mkdirSync("public/cursor", { recursive: true });
for (const [name, art] of Object.entries(CURSORS)) {
  const svg = (px) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`);
  await sharp(svg(32)).png({ compressionLevel: 9 }).toFile(`public/cursor/${name}.png`);
  await sharp(svg(64)).png({ compressionLevel: 9 }).toFile(`public/cursor/${name}@2x.png`);
  if (process.argv[2]) await sharp(svg(256)).png().toFile(`${process.argv[2]}/${name}.png`); // big ones, to look at
}
