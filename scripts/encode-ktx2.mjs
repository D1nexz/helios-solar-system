#!/usr/bin/env node
/**
 * KTX2 / Basis pipeline.
 *
 * Encodes every JPG/PNG in public/textures into public/textures/ktx2/*.ktx2.
 * - Albedo / color maps: ETC1S (sRGB, mipmapped)
 * - Normal maps: UASTC (linear, normal-map tuned)
 *
 * Run: npm run textures:ktx2 [-- --force]
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, basename, extname } from 'node:path'

const root = process.cwd()
const srcDir = join(root, 'public', 'textures')
const outDir = join(srcDir, 'ktx2')
const force = process.argv.includes('--force')

const platform = process.platform === 'win32' ? 'win' : process.platform
const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
const exe = process.platform === 'win32' ? 'basisu.exe' : 'basisu'
const bin = join(root, 'node_modules', 'basisu', 'bin', platform, arch, exe)

if (!existsSync(bin)) {
  console.error(`[ktx2] basisu binary not found: ${bin}`)
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })

const NORMAL_MAPS = new Set(['earth_normal_2048.jpg'])

const files = readdirSync(srcDir).filter((file) => {
  const ext = extname(file).toLowerCase()
  return ['.jpg', '.jpeg', '.png'].includes(ext)
})

let encoded = 0
let skipped = 0
const started = Date.now()

for (const file of files) {
  const input = join(srcDir, file)
  const name = basename(file, extname(file))
  const output = join(outDir, `${name}.ktx2`)

  if (!force && existsSync(output) && statSync(output).mtimeMs > statSync(input).mtimeMs) {
    skipped++
    continue
  }

  const args = ['-ktx2', '-mipmap']
  if (NORMAL_MAPS.has(file)) {
    args.push('-uastc', '-uastc_level', '2', '-normal_map', '-linear')
  } else {
    args.push('-q', '180', '-comp_level', '1')
  }
  args.push('-output_file', output, input)

  const t0 = Date.now()
  console.log(`[ktx2] ${file} -> ${basename(output)}`)
  const result = spawnSync(bin, args, { encoding: 'utf8' })

  if (result.status !== 0 || !existsSync(output)) {
    console.error(`[ktx2] FAILED ${file}`)
    console.error((result.stderr || result.stdout || '').split('\n').slice(-8).join('\n'))
    process.exitCode = 1
    continue
  }

  const seconds = ((Date.now() - t0) / 1000).toFixed(1)
  const size = (statSync(output).size / 1024 / 1024).toFixed(2)
  console.log(`[ktx2]   ok ${size} MB in ${seconds}s`)
  encoded++
}

const total = ((Date.now() - started) / 1000).toFixed(0)
console.log(`[ktx2] done: ${encoded} encoded, ${skipped} up-to-date, ${total}s`)
