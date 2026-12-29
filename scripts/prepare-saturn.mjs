// Makes the two textures of the live Saturn from the original art:
// the ring bands, read out of the painted Saturn, and golden clouds from the gas planet's map.
import sharp from 'sharp';

const OUT = 'public/assets/';

// The painted rings: centre, tilt and flattening of the ellipse, and the radii to read, in pixels.
{
  const { data, info } = await sharp('private/originals/saturn.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, cx = 1344, cy = 760, tilt = 0.241, flat = 0.31, from = 500, to = 1075, N = 1024;
  const at = (x, y, c) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = (a, b) => data[((j + b) * W + i + a) * 3 + c];
    return (p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v;
  };
  const row = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) {
    const r = from + ((to - from) * i) / (N - 1), edge = Math.min(1, i / 20, (N - 1 - i) / 12);
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let k = -4; k <= 4; k++) { // the sunlit left end, a few degrees either side
        const a = Math.PI + k * 0.01, x = Math.cos(a) * r, y = Math.sin(a) * r * flat;
        sum += at(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), c);
      }
      row[i * 3 + c] = (sum / 9) * edge;
    }
  }
  await sharp(row, { raw: { width: N, height: 1, channels: 3 } }).resize(N, 4, { fit: 'fill', kernel: 'nearest' }).webp({ lossless: true }).toFile(OUT + 'map-ring.webp');
}

// Saturn's clouds are calmer and more golden than a young gas world's.
{
  const { data, info: { width: W, height: H } } = await sharp(OUT + 'map-gas.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ramp = [[0, [44, 25, 15]], [0.35, [120, 74, 40]], [0.62, [203, 148, 88]], [1, [250, 224, 176]]];
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = (data[i * 3] * 0.35 + data[i * 3 + 1] * 0.5 + data[i * 3 + 2] * 0.15) / 255;
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    let mean = 0;
    for (let x = 0; x < W; x++) mean += lum[y * W + x] / W;
    for (let x = 0; x < W; x++) {
      const v = Math.max(0, Math.min(1, (mean + (lum[y * W + x] - mean) * 0.62 - 0.24) / 0.5));
      const k = Math.max(1, ramp.findIndex(([s]) => s >= v)), [a, A] = ramp[k - 1], [b, B] = ramp[k];
      for (let c = 0; c < 3; c++) out[(y * W + x) * 3 + c] = A[c] + (B[c] - A[c]) * ((v - a) / (b - a));
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 76 }).toFile(OUT + 'map-saturn.webp');
}
console.log('Saturn textures ready in', OUT);
