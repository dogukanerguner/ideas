// AIRepo brand kit, generated from code (reproducible):  node scripts/brand.mjs
// AIRepo = "your AI agent's repo store". The mark is a shopping bag on the coral keycap; the AI spark ✦ is punched into the bag.
// The wordmark is custom monoline lettering (no font needed anywhere). Mascot Sepo (sepet + repo) = the same bag, alive.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "public", "brand");
mkdirSync(OUT, { recursive: true });

export const C = { coral: "#ff6363", coral2: "#ff8a6b", deep: "#e2444f", ink: "#1a0b0b", night: "#12131a", night2: "#1a1b23", paper: "#f6f1ea", spark: "#ffd166", text: "#f2f2f5" };

/** 4-point idea spark centred on (cx, cy) */
const spark = (cx, cy, r) => {
  const k = 0.14, m = 0.3;
  return `M${cx} ${cy - r} C${cx + r * k} ${cy - r * m} ${cx + r * m} ${cy - r * k} ${cx + r} ${cy} C${cx + r * m} ${cy + r * k} ${cx + r * k} ${cy + r * m} ${cx} ${cy + r} C${cx - r * k} ${cy + r * m} ${cx - r * m} ${cy + r * k} ${cx - r} ${cy} C${cx - r * m} ${cy - r * k} ${cx - r * k} ${cy - r * m} ${cx} ${cy - r}Z`;
};

/* ------------------------------ the mark ------------------------------ */
function mark({ size = 512, flat = false, mono = null, padding = 0, bg = null } = {}) {
  // 64-unit grid
  const body = mono ?? "url(#g)";
  const glyph = mono ? (mono === C.ink ? C.paper : C.ink) : C.ink;
  const p = padding;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-p} ${-p} ${64 + 2 * p} ${64 + 2 * p}">
  ${bg ? `<rect x="${-p}" y="${-p}" width="${64 + 2 * p}" height="${64 + 2 * p}" fill="${bg}"/>` : ""}
  <defs><linearGradient id="g" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="${C.coral2}"/><stop offset="1" stop-color="${C.deep}"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="${body}"/>
  ${flat || mono ? "" : `<rect x="1.5" y="1.5" width="61" height="61" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/><path d="M8 12 Q8 6 14 6 H50" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`}
  <path d="M23.5 30 V20.5 A8.5 8 0 0 1 40.5 20.5 V30" fill="none" stroke="${glyph}" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M19.2 25 H44.8 A2.6 2.6 0 0 1 47.4 27.4 L49.6 50.6 A3.2 3.2 0 0 1 46.4 54 H17.6 A3.2 3.2 0 0 1 14.4 50.6 L16.6 27.4 A2.6 2.6 0 0 1 19.2 25 Z" fill="${glyph}"/>
  <path d="${spark(32, 41, 8.2)}" fill="${body === "url(#g)" ? C.coral2 : body}"/>
  <circle cx="23.5" cy="30" r="1.9" fill="${body === "url(#g)" ? C.coral2 : body}"/><circle cx="40.5" cy="30" r="1.9" fill="${body === "url(#g)" ? C.coral2 : body}"/>
</svg>`;
}

/* ---------------------------- the wordmark ---------------------------- */
// monoline, round caps, cap height 76 units, stroke 14; letters: A I R e p o — the spark ✦ sits on the I
export const WM = { vb: "0 2 366 126", w: 366, h: 126 };
function wordmark({ color = C.text, sparkColor = C.coral, aiColor = C.coral, height = 120 } = {}) {
  const sw = 14;
  const st = (c) => `fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const parts = [
    `<path d="${spark(101, 15, 9)}" fill="${sparkColor}"/>`, // spark on the I
    `<path d="M8 93 L33 17 L58 93 M19 67 H47" ${st(aiColor)}/>`, // A
    `<path d="M82 17 V93" ${st(aiColor)}/>`, // I
    `<path d="M118 93 V17 H139 A19 19 0 0 1 139 55 H118 M136 55 L158 93" ${st(color)}/>`, // R
    `<path d="M182 70 H228 A23 23 0 1 0 221.3 86.3" ${st(color)}/>`, // e
    `<path d="M252 47 V118 M252 70 A23 23 0 1 0 298 70 A23 23 0 1 0 252 70" ${st(color)}/>`, // p
    `<circle cx="334" cy="70" r="23" ${st(color)}/>`, // o
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(height * WM.w) / WM.h}" height="${height}" viewBox="${WM.vb}">${parts.join("")}</svg>`;
}

function lockup({ dark = true, height = 160 } = {}) {
  const color = dark ? C.text : C.ink;
  const m = mark({ size: 100 }).replace(/<svg[^>]*>/, "").replace("</svg>", "");
  const w = wordmark({ color }).replace(/<svg[^>]*>/, "").replace("</svg>", "");
  return `<svg xmlns="http://www.w3.org/2000/svg" height="${height}" width="${(height * 456) / 110}" viewBox="0 0 456 110">
  <g transform="translate(0 5) scale(1.5625)">${m}</g>
  <g transform="translate(128 2)"><svg viewBox="${WM.vb}" width="${(106 * WM.w) / WM.h}" height="106">${w}</svg></g>
</svg>`;
}

const write = (name, svg) => { writeFileSync(join(OUT, name), svg); return svg; };
const png = (svg, file, w, h) => sharp(Buffer.from(svg), { density: 384 }).resize(w, h ?? w).png().toFile(file);

// SVG sources
write("mark.svg", mark());
write("mark-flat.svg", mark({ flat: true }));
write("mark-mono-ink.svg", mark({ mono: C.ink }));
write("mark-mono-white.svg", mark({ mono: "#ffffff" }));
write("wordmark-on-dark.svg", wordmark({ color: C.text }));
write("wordmark-on-light.svg", wordmark({ color: C.ink }));
write("lockup-on-dark.svg", lockup({ dark: true }));
write("lockup-on-light.svg", lockup({ dark: false }));

// app icons
writeFileSync(join(root, "app", "icon.svg"), mark({ size: 64 }));
await png(mark({ size: 512 }), join(root, "app", "apple-icon.png"), 180);
await png(mark({ size: 512 }), join(root, "public", "icon-192.png"), 192);
await png(mark({ size: 512 }), join(root, "public", "icon-512.png"), 512);
// maskable: full-bleed background, mark inside the 80 % safe zone
await png(mark({ size: 512, padding: 10, bg: C.night }), join(root, "public", "icon-maskable-512.png"), 512);

// favicon.ico with 16/32/48 PNG frames (crisper flat mark at small sizes)
const frames = await Promise.all([16, 32, 48].map((s) => sharp(Buffer.from(mark({ size: 256, flat: true })), { density: 384 }).resize(s, s).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach((buf, i) => {
  const s = [16, 32, 48][i], o = 6 + i * 16;
  header.writeUInt8(s, o); header.writeUInt8(s, o + 1); header.writeUInt8(0, o + 2); header.writeUInt8(0, o + 3);
  header.writeUInt16LE(1, o + 4); header.writeUInt16LE(32, o + 6); header.writeUInt32LE(buf.length, o + 8); header.writeUInt32LE(offset, o + 12);
  offset += buf.length;
});
writeFileSync(join(root, "app", "favicon.ico"), Buffer.concat([header, ...frames]));

// raster logos for docs, press and social
await png(lockup({ dark: true, height: 220 }), join(OUT, "lockup-on-dark.png"), 912, 220);
await png(lockup({ dark: false, height: 220 }), join(OUT, "lockup-on-light.png"), 912, 220);
await png(mark({ size: 1024 }), join(OUT, "mark-1024.png"), 1024);

// GitHub social preview 1280×640 (upload: repo Settings → Social preview)
const social = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <defs><radialGradient id="r" cx="0.5" cy="0" r="0.8"><stop offset="0" stop-color="${C.coral}" stop-opacity=".22"/><stop offset="1" stop-color="${C.coral}" stop-opacity="0"/></radialGradient>
  <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.night2}"/><stop offset="1" stop-color="${C.night}"/></linearGradient></defs>
  <rect width="1280" height="640" fill="url(#b)"/><rect width="1280" height="640" fill="url(#r)"/>
  <g transform="translate(236 190)">${lockup({ dark: true, height: 195 }).replace(/<svg[^>]*>/, '<svg viewBox="0 0 456 110" width="808" height="195">')}</g>
  <text x="640" y="470" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="36" fill="${C.text}" fill-opacity=".62">Your AI agent\u2019s repo store · airepo.store</text>
</svg>`;
write("social-preview.svg", social);
await png(social, join(OUT, "social-preview.png"), 1280, 640);
console.log("brand kit →", OUT);
