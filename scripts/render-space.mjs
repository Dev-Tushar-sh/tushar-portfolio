// Renders the extra space art: a ringed planet, a nebula and three asteroids.
// Pass a name (ringed, nebula, asteroids) to render just one.
import sharp from 'sharp';
import { fbm, lerp, mix, noise, smooth } from './noise.mjs';

const only = process.argv[2];
const save = (buf, w, h, name, quality = 86) =>
  sharp(buf, { raw: { width: w, height: h, channels: 4 } }).webp({ quality }).toFile(`public/assets/${name}.webp`);
const put = (buf, i, rgb, a) => {
  for (let k = 0; k < 3; k++) buf[i + k] = Math.max(0, Math.min(255, rgb[k]));
  buf[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
};
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };

if (!only || only === 'ringed') {
  const W = 1100, H = 720, R = 190, L = norm([-0.72, -0.42, 0.55]);
  const buf = Buffer.alloc(W * H * 4);
  const roll = -0.36, tilt = 0.27; // ring roll on screen, and how open it looks
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const X = (px - W / 2) / R, Y = (py - H / 2) / R;
    const x = X * Math.cos(roll) - Y * Math.sin(roll), y = X * Math.sin(roll) + Y * Math.cos(roll);
    const d = Math.hypot(x, y);
    const l = [L[0] * Math.cos(roll) - L[1] * Math.sin(roll), L[0] * Math.sin(roll) + L[1] * Math.cos(roll), L[2]];
    let rgb = [0, 0, 0], a = 0;
    if (d < 1.004) {
      const z = Math.sqrt(Math.max(0, 1 - d * d));
      const warp = fbm(x * 2 + 3, y * 2, z * 2, 5) - 0.5;
      const lat = y * 0.96 - z * 0.27;
      const t = 0.5 + 0.28 * Math.sin(lat * 17 + warp * 4) + 0.22 * Math.sin(lat * 41 + warp * 6);
      const c = mix(mix([92, 62, 44], [186, 138, 96], smooth(0.1, 0.6, t)), [236, 208, 168], smooth(0.6, 1, t));
      const ndl = x * l[0] + y * l[1] + z * l[2];
      const ringShadow = 1 - 0.55 * smooth(0.09, 0.03, Math.abs(y - 0.2 - 0.12 * x * x));
      rgb = c.map((v, k) => v * (0.02 + smooth(-0.08, 0.85, ndl) * ringShadow) + [255, 206, 160][k] * (1 - z) ** 3 * smooth(-0.2, 0.6, ndl) * 0.5);
      a = smooth(1.004, 0.992, d);
    }
    const rr = Math.hypot(x, y / tilt);
    if (rr > 1.3 && rr < 2.55 && (y > 0 || d > 0.998)) {
      let dens = 0.35 + 0.65 * noise(rr * 26, 3, 1, 9);
      dens *= 0.6 + 0.4 * noise(rr * 90, 1, 5, 2);
      dens *= smooth(1.3, 1.42, rr) * smooth(2.55, 2.4, rr) * (1 - 0.92 * smooth(0.05, 0.02, Math.abs(rr - 2.02)));
      const behind = y < 0 && Math.abs(y - x * 0.35) < 0.75 && x > 0.35 && rr < 2.3;
      const lit = behind ? 0.22 : 1;
      const c = mix([150, 116, 88], [240, 214, 180], dens).map((v) => v * lit);
      const ra = dens * 0.88;
      const out = ra + a * (1 - ra);
      rgb = rgb.map((v, k) => (c[k] * ra + v * a * (1 - ra)) / (out || 1));
      a = out;
    }
    put(buf, (py * W + px) * 4, rgb, a);
  }
  await save(buf, W, H, 'ringed');
}

if (!only || only === 'nebula') {
  const W = 1000, H = 640, buf = Buffer.alloc(W * H * 4);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = px / 230, y = py / 230;
    const wx = fbm(x, y, 0.3, 61) - 0.5, wy = fbm(x + 5, y + 2, 0.7, 71) - 0.5;
    const n = fbm(x + wx * 2.6, y + wy * 2.6, 1.1, 81);
    const m = fbm(x * 0.7 + wy * 2, y * 0.7 + 9, 2.2, 91);
    const u = (px / W) * 2 - 1, v = (py / H) * 2 - 1;
    const edge = smooth(1, 0.25, Math.hypot(u, v));
    let c = mix([44, 70, 150], [120, 70, 170], smooth(0.36, 0.56, m));
    c = mix(c, [236, 142, 104], smooth(0.5, 0.68, m) * 0.85);
    c = mix(c, [255, 236, 220], smooth(0.58, 0.8, n) * 0.6);
    put(buf, (py * W + px) * 4, c, smooth(0.36, 0.74, n) * edge * 0.85);
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).resize(1600).webp({ quality: 72 }).toFile('public/assets/nebula.webp');
}

if (!only || only === 'asteroids') {
  const S = 300, L = norm([-0.7, -0.5, 0.5]);
  for (const [n, seed, sx, sy] of [[1, 13, 1, 0.72], [2, 37, 0.8, 1], [3, 59, 1, 0.9]]) {
    const buf = Buffer.alloc(S * S * 4);
    // Signed distance to a lumpy, cratered rock.
    const sdf = (x, y, z) => {
      const X = x / sx, Y = y / sy, l = Math.hypot(X, Y, z) || 1;
      const q = [X / l, Y / l, z / l];
      let r = 0.52 + 0.62 * fbm(q[0] * 1.3 + 4, q[1] * 1.3, q[2] * 1.3, seed) + 0.09 * fbm(q[0] * 6, q[1] * 6, q[2] * 6, seed + 9);
      for (let k = 0; k < 7; k++) {
        const c = norm([noise(k, 1, 2, seed) - 0.5, noise(k, 5, 3, seed) - 0.5, noise(k, 9, 4, seed) - 0.25]);
        const g = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) / (0.2 + 0.25 * noise(k, 2, 7, seed));
        r += g < 1 ? -0.075 * (1 - g * g) : 0.02 * Math.exp(-(g - 1) * 9);
      }
      return (l - r) * 0.55;
    };
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const x = ((px + 0.5) / S) * 2.4 - 1.2, y = ((py + 0.5) / S) * 2.4 - 1.2;
      let z = 1.3, d = 1, near = 1;
      for (let k = 0; k < 42 && z > -1.2; k++) { d = sdf(x, y, z); near = Math.min(near, d); if (d < 0.004) break; z -= d; }
      if (near > 0.012) continue;
      const e = 0.012;
      const N = norm([sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)]);
      const lit = smooth(-0.05, 0.95, N[0] * L[0] + N[1] * L[1] + N[2] * L[2]);
      const tone = lerp(0.65, 1.15, fbm(x * 7, y * 7, z * 7, seed + 3));
      put(buf, (py * S + px) * 4, [176, 158, 146].map((v) => v * tone * (0.03 + lit)), smooth(0.012, 0.004, near));
    }
    await save(buf, S, S, `asteroid-${n}`);
  }
}
