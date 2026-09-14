// Renders public/icons/*.png from scripts/icon.svg. Run with `npm run icons`.
import { readFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const svg = await readFile(join(root, 'scripts/icon.svg'))
const outDir = join(root, 'public/icons')
await mkdir(outDir, { recursive: true })

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
  ['favicon-32.png', 32],
]

for (const [name, size] of targets) {
  await sharp(svg).resize(size, size).png().toFile(join(outDir, name))
  console.log(`wrote ${name}`)
}
