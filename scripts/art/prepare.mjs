// node scripts/art/prepare.mjs <folder with the six source PNG files>
// Keep the large originals outside public/. See prompts.json for their provenance.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = process.argv[2];
if (!source) throw new Error('Supply the directory containing the source sheets.');
const target = fileURLToPath(new URL('../../public/story/', import.meta.url));
await mkdir(target, { recursive: true });

const palette = ['23275C', '2F7FB5', '6F8B3C', 'F4B93E', 'C2364B', 'F3E7CF']
  .map(hex => [...Buffer.from(hex, 'hex')]);

const clamp = x => Math.min(255, Math.max(0, Math.round(x)));

// A repeatable, tileable paper grain. It is also used as a neutral overlay
// on the bare pages, with the same fine fibres as the processed cutouts.
function paperGrain() {
  let seed = 251415;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tile = Float32Array.from({ length: 256 ** 2 }, () => (random() + random() - 1) * 47);
  for (let i = 0; i < 2350; i++) {
    const x = random() * 256, y = random() * 256, angle = random() * Math.PI;
    const length = 2 + random() * 7, ink = (random() - 0.5) * 65;
    for (let d = 0; d < length; d++) {
      const col = Math.round(x + Math.cos(angle) * d) & 255;
      const row = Math.round(y + Math.sin(angle) * d) & 255;
      tile[row * 256 + col] += ink * Math.sin(Math.PI * d / length);
    }
  }
  return Buffer.from(tile.map(value => clamp(128 + value)));
}
const grain = paperGrain();
const mono = { width: 256, height: 256, channels: 1 };
let total = (await sharp(grain, { raw: mono }).webp({ quality: 72 }).toFile(join(target, 'grain.webp'))).size;

function harmonise(data, width) {
  // A soft pull towards nearby swatches preserves skin, natural edges and
  // shadow values. Blend the common paper texture only inside the silhouette.
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const pixel = i / 4;
    const texture = grain[((Math.floor(pixel / width) & 255) * 256) + (pixel % width & 255)] - 128;
    let distance = 90 ** 2, sample;
    for (const swatch of palette) {
      const d = (data[i] - swatch[0]) ** 2 + (data[i + 1] - swatch[1]) ** 2 +
        (data[i + 2] - swatch[2]) ** 2;
      if (d < distance) { distance = d; sample = swatch; }
    }
    const weight = 0.33 * (1 - distance / 90 ** 2);
    for (let c = 0; c < 3; c++) {
      const value = data[i + c];
      const tint = sample ? (sample[c] - value) * weight : 0;
      data[i + c] = clamp(value + tint + 0.11 * texture);
    }
  }
}

// Crops are the transparent gutters between sprites, expressed in source pixels.
// Trim the remaining clear space before resampling, preserving soft edge pixels.
async function cut(sheet, name, size, rectangle, mirror = false) {
  let image = sharp(join(source, sheet + '.png')).ensureAlpha();
  if (rectangle) {
    const [left, top, width, height] = rectangle;
    image = sharp(await image.extract({ left, top, width, height }).png().toBuffer());
  }
  if (sheet !== 'cover') {
    // Remove nearly transparent matte noise when the image is viewed on indigo.
    const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
    for (let i = 3; i < data.length; i += 4) data[i] = clamp((data[i] - 25) * 255 / 209);
    image = sharp(data, { raw: info }).trim({ threshold: 4, background: '#00000000' });
  }
  if (mirror) image = image.flop();
  const { data, info } = await image.resize({ ...size, withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  harmonise(data, info.width);
  const result = await sharp(data, { raw: info })
    .webp({ quality: name === 'cover' ? 80 : 79, alphaQuality: 90, effort: 5 })
    .toFile(join(target, name + '.webp'));
  console.log(name, result.width, result.height, result.size);
  total += result.size;
}

await cut('cover', 'cover', { width: 768 });
await cut('cover', 'cover-small', { width: 480 });
const cast = { height: 448 };
await cut('cast', 'master', cast, [0, 0, 495, 887], true);
await cut('cast', 'servant-1', cast, [495, 0, 405, 887]);
await cut('cast', 'servant-2', cast, [900, 0, 380, 887]);
await cut('cast', 'servant-3', cast, [1280, 0, 494, 887]);
await cut('hills', 'hills', { width: 1408 });
await cut('sky', 'sky', { width: 1248 }, [0, 0, 1961, 520]);
await cut('sky', 'stars', { width: 832 }, [0, 520, 1961, 282]);
await cut('sky', 'star', { width: 108 }, [920, 520, 260, 282]);
await cut('props', 'sprig-left', { width: 380 }, [0, 583, 880, 304]);
await cut('props', 'sprig-right', { width: 380 }, [880, 583, 894, 304]);
await cut('bags', 'bag-5', { width: 230 }, [0, 0, 755, 749]);
await cut('bags', 'bag-2', { width: 216 }, [755, 0, 700, 749]);
await cut('bags', 'bag-1', { width: 204 }, [1455, 0, 643, 749]);
console.log('Story WebP assets:', total, 'bytes');
