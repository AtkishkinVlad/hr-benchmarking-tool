#!/usr/bin/env node
// Установка git-хуков lefthook после `npm install`.
// Пропускаем: CI-окружения, пакеты без .git (npm ci внутри чужого пакета),
// отсутствующий бинарник (например, --ignore-scripts).
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

if (process.env.CI || process.env.LEFTHOOK_SKIP) {
  process.exit(0)
}
if (!existsSync(join(root, '.git'))) {
  process.exit(0)
}

const bin = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'lefthook.cmd' : 'lefthook')
if (!existsSync(bin)) {
  process.exit(0)
}

try {
  // lefthook install сам подбирает платформенный бинарник
  // (lefthook-<os>-<arch>) и прописывает путь к нему в .git/hooks/*
  execFileSync(bin, ['install'], { stdio: 'inherit' })
} catch {
  // не роняем npm install из-за хуков — предупреждаем и идём дальше
  console.warn('⚠ lefthook install не выполнен: git-хуки не активны, запустите `npx lefthook install` вручную')
}
