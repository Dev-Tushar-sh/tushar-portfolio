// Turns the five flat planet maps in /private/originals into seamless textures for the Journey planet,
// then renders the four still planets used where the live one cannot run.
import sharp from 'sharp';

const OUT = 'public/assets/';
const W = 2048, H = 1024, LAP = 84; // LAP: columns blended together where the left and right edges meet
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const maps = {};
await Promise.all(['gas', 'red', 'water', 'living', 'lights'].map(async (name) => {
  const w = W + LAP;
  const src = await sharp(`private/originals/planet-${name}.png`).removeAlpha().resize(w, H, { fit: 'fill' }).raw().toBuffer();
  // Cover the generator's corner mark with the ground beside it.
  if (name !== 'water' && name !== 'living') {
    const cx = 0.958 * w, cy = 0.926 * H, r = 0.03 * w, from = Math.round(0.066 * w), copy = Buffer.from(src);
    for (let y = Math.floor(cy - r); y < Math.min(H, cy + r); y++) for (let x = Math.floor(cx - r); x < Math.min(w, cx + r); x++) {
      const k = 1 - smooth(0.72, 1, Math.hypot(x - cx, y - cy) / r);
      for (let c = 0; c < 3; c++) src[(y * w + x) * 3 + c] = copy[(y * w + x) * 3 + c] * (1 - k) + copy[(y * w + x - from) * 3 + c] * k;
    }
  }
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = smooth(0, LAP, x);
    for (let c = 0; c < 3; c++) {
      const v = src[(y * w + x) * 3 + c];
      out[(y * W + x) * 3 + c] = x < LAP ? v * k + src[(y * w + W + x) * 3 + c] * (1 - k) : v;
    }
  }
  maps[name] = out;
  const image = () => sharp(out, { raw: { width: W, height: H, channels: 3 } });
  await image().webp({ quality: 74 }).toFile(`${OUT}map-${name}.webp`);
  await image().resize(W / 2).webp({ quality: 74 }).toFile(`${OUT}map-${name}-small.webp`);
}));

// Stills, lit like the live planet. phase: light angle in degrees, 0 is fully lit.
const SIZE = 640, R = SIZE * 0.4;
const stills = [
  ['gas', 66, [255, 176, 112]], ['red', 60, [240, 160, 120]], ['water', 52, [130, 185, 255]], ['living', 68, [120, 180, 255]],
];
await Promise.all(stills.map(async ([name, phase, air], n) => {
  const map = maps[name], a = (phase * Math.PI) / 180, len = Math.hypot(1, 0.28), buf = Buffer.alloc(SIZE * SIZE * 4);
  const L = [-Math.sin(a) / len, -0.28 / len, Math.cos(a) / len];
  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
    const x = (px + 0.5 - SIZE / 2) / R, y = (py + 0.5 - SIZE / 2) / R, d = Math.hypot(x, y), i = (py * SIZE + px) * 4;
    let rgb = [0, 0, 0], alpha = 0;
    if (d < 1) {
      const z = Math.sqrt(1 - d * d), qx = x * Math.cos(0.3) + y * Math.sin(0.3), qy = y * Math.cos(0.3) - x * Math.sin(0.3);
      const u = (((Math.atan2(qx, z) + 0.6) / (2 * Math.PI) + 1.5) % 1), v = Math.asin(Math.max(-1, Math.min(1, qy))) / Math.PI + 0.5;
      const m = (Math.min(H - 1, Math.floor(v * H)) * W + Math.floor(u * W)) * 3;
      const ndl = x * L[0] + y * L[1] + z * L[2], lit = 0.018 + smooth(-0.1, 0.7, ndl) * 1.1, rim = (1 - z) ** 3 * smooth(-0.25, 0.5, ndl) * 0.7;
      const night = name === 'living' ? (1 - smooth(-0.12, 0.2, ndl)) * 1.3 : 0;
      rgb = [0, 1, 2].map((c) => map[m + c] * lit + air[c] * rim + maps.lights[m + c] * night);
      alpha = smooth(1, 0.99, d);
    }
    const side = smooth(-0.15, 0.8, (x * L[0] + y * L[1]) / Math.max(d, 0.001) + L[2] * 0.35), o = Math.max(d - 1, 0);
    const g = (Math.exp(-o * 26) * 0.6 + Math.exp(-o * 9) * 0.14) * side * (1 - smooth(1.12, 1.245, d)) * (1 - alpha), total = alpha + g;
    if (total > 0) for (let c = 0; c < 3; c++) buf[i + c] = Math.max(0, Math.min(255, (rgb[c] * alpha + air[c] * g) / total));
    buf[i + 3] = Math.round(total * 255);
  }
  await sharp(buf, { raw: { width: SIZE, height: SIZE, channels: 4 } }).webp({ quality: 86 }).toFile(`${OUT}planet-${n + 1}.webp`);
}));
console.log('Planet maps and stills ready in', OUT);
