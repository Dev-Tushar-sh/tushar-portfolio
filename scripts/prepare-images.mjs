// Crops and compresses the source art in /private/originals into /public/assets.
// Run with: npm run images
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const IN = 'private/originals/';
const OUT = 'public/assets/';
await mkdir(OUT, { recursive: true });

// Crop boxes trim the lower edge of each scene, which the page fades out anyway.
// If you change a scene's crop, update its aspect ratio in src/index.css too.
const wide = { left: 0, top: 0, width: 2688, height: 1344 };
const tall = { left: 0, top: 0, width: 1512, height: 2520 };

const scenes = [
  ['hero.png', 'hero.webp', wide, 2400],
  ['bridge.png', 'bridge.webp', wide, 2400],
  ['blackhole.png', 'blackhole.webp', wide, 2400],
  ['hero-mobile.png', 'hero-mobile.webp', tall, 1080],
  ['blackhole-mobile.png', 'blackhole-mobile.webp', tall, 1080],
  // The other places the control screen can travel to.
  ...['aurora', 'red', 'rings', 'blackhole'].flatMap((v) => [
    [`hero-${v}.png`, `hero-${v}.webp`, wide, 2400],
    [`hero-mobile-${v}.png`, `hero-mobile-${v}.webp`, tall, 1080],
  ]),
];
for (const [src, out, box, width] of scenes) {
  await sharp(IN + src).removeAlpha().extract(box).resize({ width }).webp({ quality: 84 }).toFile(OUT + out);
}

// Both poses share one crop box centred on the body, so they line up when cross-fading.
const body = { left: 330, top: 110, width: 1068, height: 2120 };
// The back view is mirrored so he faces the sunrise.
const back = await sharp(IN + 'char-back.png').extract(body).png().toBuffer();
await sharp(back).flop().resize({ height: 1000 }).webp({ quality: 88 }).toFile(OUT + 'char-back.webp');
await sharp(IN + 'char-wave.png').extract(body).resize({ height: 1000 }).webp({ quality: 88 }).toFile(OUT + 'char-wave.webp');

await sharp(IN + 'avatar.png')
  .extract({ left: 375, top: 130, width: 1300, height: 1300 })
  .resize(192)
  .webp({ quality: 88 })
  .toFile(OUT + 'avatar.webp');

// Objects painted on black. Black that touches the outside becomes transparent; dark areas inside stay solid.
// `solid` marks a disc that must stay opaque; everything else is then see-through by brightness (ring gaps).
const objects = [
  { name: 'rocket', height: 640 },
  { name: 'asteroid-1', width: 560 },
  { name: 'asteroid-2', width: 560 },
  { name: 'asteroid-3', width: 560 },
  { name: 'saturn', width: 1500, solid: { x: 0.5, y: 0.5, r: 0.171 } },
];
await Promise.all(objects.map(async ({ name, width, height, solid }) => {
  const { data, info } = await sharp(IN + name + '.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, lum = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const DARK = 20, stack = [];
  const visit = (i) => { if (!out[i] && lum[i] < DARK) { out[i] = 1; stack.push(i); } };
  if (solid) {
    for (let i = 0; i < W * H; i++) out[i] = Math.hypot((i % W) - solid.x * W, Math.floor(i / W) - solid.y * H) > solid.r * W ? 1 : 0;
  } else {
    for (let x = 0; x < W; x++) { visit(x); visit((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { visit(y * W); visit(y * W + W - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % W;
      if (x) visit(i - 1);
      if (x < W - 1) visit(i + 1);
      if (i >= W) visit(i - W);
      if (i < W * (H - 1)) visit(i + W);
    }
  }
  // The unlit side of a rock is as black as space: fill it in wherever lit rock is close by.
  const lit = Buffer.from(lum.map((l, i) => (l >= DARK && !(i % W > W * 0.8 && i > W * H * 0.85) ? 255 : 0)));
  const body = name.startsWith('asteroid') ? await sharp(lit, { raw: { width: W, height: H, channels: 1 } }).blur(26).toColourspace('b-w').raw().toBuffer() : null;
  const rgba = Buffer.alloc(W * H * 4);
  const cols = new Uint32Array(W), rows = new Uint32Array(H);
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = Math.floor(i / W);
    const corner = x > W * 0.8 && y > H * 0.85; // nothing is painted here
    const shade = body ? Math.max(0, Math.min(1, (body[i] - 70) / 60)) : 0;
    const a = corner ? 0 : out[i] ? Math.max(shade, Math.min(1, (lum[i] - 8) / (solid ? 34 : 14))) : 1;
    data.copy(rgba, i * 4, i * 3, i * 3 + 3);
    rgba[i * 4 + 3] = Math.round(a * 255);
    if (a > 0.5) { cols[x]++; rows[y]++; }
  }
  // Trim to the object, ignoring stray specks in the background.
  const real = (n) => n > 8;
  const x0 = cols.findIndex(real), x1 = cols.findLastIndex(real), y0 = rows.findIndex(real), y1 = rows.findLastIndex(real);
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ width, height }).webp({ quality: 88 }).toFile(OUT + name + '.webp');
}));

console.log('Images ready in', OUT);
