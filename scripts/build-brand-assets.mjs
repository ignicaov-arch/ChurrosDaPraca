import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PUB_CUPOM = path.join(ROOT, 'public', 'cupom');
const SRC_HERO = process.argv[2] || path.join(PUB_CUPOM, 'images', 'churros-hero.webp');

function buildIconSvg(size, safeRatio) {
  const pad = Math.round(size * ((1 - safeRatio) / 2));
  const inner = size - pad * 2;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = Math.round(inner * 0.48);
  const rStar = Math.round(inner * 0.34);
  const rMid = Math.round(inner * 0.16);
  const pts = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 2 === 0 ? rStar : Math.round(rStar * 0.56);
    pts.push(`${(cx + rad * Math.cos(angle)).toFixed(1)},${(cy + rad * Math.sin(angle)).toFixed(1)}`);
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="#24160E"/>
      <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="#3A2215" stroke="#E8A85A" stroke-width="${Math.max(2, Math.round(size * 0.03))}"/>
      <polygon points="${pts.join(' ')}" fill="#E8A85A"/>
      <circle cx="${cx}" cy="${cy}" r="${Math.round(rMid * 0.6)}" fill="#24160E"/>
    </svg>`
  );
}

function buildIcoFromPng(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, pngBuf]);
}

async function main() {
  fs.mkdirSync(path.join(PUB_CUPOM, 'images'), { recursive: true });

  const heroOut = path.join(PUB_CUPOM, 'images', 'churros-hero.webp');
  if (path.resolve(SRC_HERO) !== path.resolve(heroOut)) {
    await sharp(SRC_HERO).resize(1920, 1080, { fit: 'cover' }).webp({ quality: 82 }).toFile(heroOut);
  }

  const ogOverlay = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <rect width="1200" height="630" fill="rgba(20,11,6,0.58)"/>
      <rect x="330" y="95" width="540" height="440" rx="36" fill="rgba(36,22,14,0.92)" stroke="#E8A85A" stroke-width="3"/>
      <text x="600" y="255" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="46" font-weight="700" fill="#FAF6F2">CHURROS DA PRAÇA</text>
      <text x="600" y="325" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="600" fill="#E8A85A">Clube de Fidelidade</text>
      <text x="600" y="395" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#EFE2D8">Escaneie no balcão e ganhe pontos</text>
    </svg>`
  );

  await sharp(heroOut)
    .resize(1200, 630, { fit: 'cover' })
    .composite([{ input: ogOverlay, top: 0, left: 0 }])
    .jpeg({ quality: 86 })
    .toFile(path.join(PUB_CUPOM, 'og-image.jpg'));

  const targets = [
    { file: 'favicon-16x16.png', size: 16, ratio: 0.78 },
    { file: 'favicon-32x32.png', size: 32, ratio: 0.78 },
    { file: 'apple-touch-icon.png', size: 180, ratio: 0.74 },
    { file: 'icon-192.png', size: 192, ratio: 0.78 },
    { file: 'icon-512.png', size: 512, ratio: 0.78 },
    { file: 'icon-maskable-192.png', size: 192, ratio: 0.62 },
    { file: 'icon-maskable-512.png', size: 512, ratio: 0.62 }
  ];

  for (const t of targets) {
    await sharp(buildIconSvg(t.size, t.ratio))
      .png({ compressionLevel: 9 })
      .flatten({ background: '#24160E' })
      .toFile(path.join(PUB_CUPOM, t.file));
  }

  const png32 = fs.readFileSync(path.join(PUB_CUPOM, 'favicon-32x32.png'));
  fs.writeFileSync(path.join(PUB_CUPOM, 'favicon.ico'), buildIcoFromPng(png32, 32));
  console.log('Brand assets generated in public/cupom/.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
