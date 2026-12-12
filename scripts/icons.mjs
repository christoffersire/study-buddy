import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const svg = await readFile('public/fox.svg')
for (const [file, size, ratio] of [
  ['apple-touch-icon', 180, 0.8],
  ['icon-192', 192, 0.83],
  ['icon-512', 512, 0.83],
  ['maskable', 512, 0.64],
]) {
  const mark = await sharp(svg, { density: 800 })
    .resize(Math.round(size * ratio))
    .png()
    .toBuffer()
  await sharp({ create: { width: size, height: size, channels: 3, background: '#fbf4df' } })
    .composite([{ input: mark }])
    .png()
    .toFile('public/' + file + '.png')
}
