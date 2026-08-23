// ============================================================
// CRX Build Script
// Packages the dist folder into a Chrome extension CRX file
// ============================================================

import { mkdir, readdir } from 'fs/promises'
import { resolve, join } from 'path'

async function getFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const res = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await getFiles(res)))
    } else {
      files.push(res)
    }
  }
  return files
}

async function buildCrx() {
  const crx3 = await import('crx3')
  const distDir = resolve('dist')
  const buildDir = resolve('build')

  await mkdir(buildDir, { recursive: true })

  const crxPath = resolve(buildDir, 'downloader-extension.crx')
  const files = await getFiles(distDir)

  try {
    await crx3.default(files, {
      crxPath,
      crxBaseDir: distDir,
    })
    console.log(`✅ CRX built: ${crxPath}`)
  } catch (error) {
    console.error('❌ CRX build failed:', error)
    console.log('📦 Creating ZIP instead...')
    const { execSync } = await import('child_process')
    try {
      execSync(`cd dist && tar -cf ../build/downloader-extension.zip *`, { stdio: 'inherit' })
      console.log('✅ ZIP created in build/')
    } catch {
      console.error('❌ ZIP creation also failed')
    }
  }
}

buildCrx().catch(console.error)
