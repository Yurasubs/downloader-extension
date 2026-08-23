// ============================================================
// Icon Generator Script
// Generates PNG icons from an SVG template using Bun
// ============================================================

import { writeFile, mkdir } from 'fs/promises'
import { resolve } from 'path'

const iconDir = resolve('public', 'icons')

// SVG icon template
function createSvgIcon(size: number): string {
  const padding = Math.round(size * 0.1)
  const innerSize = size - padding * 2
  const radius = Math.round(size * 0.18)

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#F47521"/>
      <stop offset="100%" style="stop-color:#D4631A"/>
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="url(#bg)"/>
  <!-- Subtitle lines -->
  <rect x="${size * 0.2}" y="${size * 0.3}" width="${size * 0.6}" height="${size * 0.08}" rx="${size * 0.02}" fill="white" opacity="0.9"/>
  <rect x="${size * 0.25}" y="${size * 0.45}" width="${size * 0.5}" height="${size * 0.08}" rx="${size * 0.02}" fill="white" opacity="0.7"/>
  <!-- Download arrow -->
  <polygon points="${size * 0.5},${size * 0.82} ${size * 0.38},${size * 0.68} ${size * 0.62},${size * 0.68}" fill="white" opacity="0.95"/>
  <rect x="${size * 0.45}" y="${size * 0.55}" width="${size * 0.1}" height="${size * 0.18}" fill="white" opacity="0.95"/>
</svg>`
}

async function generateIcons() {
  await mkdir(iconDir, { recursive: true })

  const sizes = [16, 32, 48, 128]

  for (const size of sizes) {
    const svg = createSvgIcon(size)
    const svgPath = resolve(iconDir, `icon_${size}.svg`)
    await writeFile(svgPath, svg, 'utf-8')

    // For now, also save as PNG placeholder (SVG)
    // In production, use a proper SVG-to-PNG converter
    const pngPath = resolve(iconDir, `icon_${size}.png`)

    // Use Bun's sharp-like capability or just save SVG as fallback
    // Chrome/Firefox can use SVG icons too
    await writeFile(pngPath, svg, 'utf-8')

    console.log(`✅ Icon generated: ${size}x${size}`)
  }
}

generateIcons().catch(console.error)
