import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const parentDir = path.resolve(__dirname, '..')
const repoRoot =
  existsSync(path.join(parentDir, 'eclipse', 'config', 'routes.rb')) &&
  existsSync(path.join(parentDir, 'docker-compose.yml'))
    ? parentDir
    : __dirname

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const rootEnv = loadEnv(mode, repoRoot, '')
  const pkgEnv =
    repoRoot !== __dirname ? loadEnv(mode, __dirname, '') : {}
  const fileEnv = { ...rootEnv, ...pkgEnv }

  // Docker / shell inject vars into process.env; .env files add the rest.
  const viteTilesKey =
    process.env.VITE_GOOGLE_TILES_KEY?.trim() ||
    fileEnv.VITE_GOOGLE_TILES_KEY?.trim() ||
    ''
  const mapsKey =
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    fileEnv.GOOGLE_MAPS_API_KEY?.trim() ||
    ''

  // Log-backed: Google Maps keys are ~39 chars; short VITE_* values cause API_KEY_INVALID on tiles.
  const effectiveTilesKey =
    viteTilesKey.length >= 35 ? viteTilesKey : mapsKey || viteTilesKey

  return {
    envDir: repoRoot,
    plugins: [react(), tailwindcss()],
    define:
      effectiveTilesKey !== viteTilesKey
        ? {
            'import.meta.env.VITE_GOOGLE_TILES_KEY':
              JSON.stringify(effectiveTilesKey),
          }
        : {},
  }
})
