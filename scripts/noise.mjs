// Shared value noise for the art scripts.
export const hash = (x, y, z, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export const fade = (t) => t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;
export function noise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d, s);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
export function fbm(x, y, z, s) {
  let sum = 0, amp = 0.5;
  for (let i = 0; i < 6; i++) {
    sum += amp * noise(x, y, z, s + i);
    x *= 2.03; y *= 2.03; z *= 2.03; amp *= 0.5;
  }
  return sum;
}
export const smooth = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
export const mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
