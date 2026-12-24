#!/usr/bin/env node
// Проверка границ слоёв FSD: импорты разрешены только сверху вниз
// app(6) → pages(5) → widgets(4) → features(3) → entities(2) → shared(1).
// Исключения: `import type` (стирается при компиляции) и импорты внутри одного слайса.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const SRC = new URL('../src', import.meta.url).pathname
const LAYERS = { app: 6, pages: 5, widgets: 4, features: 3, entities: 2, shared: 1 }
const IGNORED_FILES = new Set(['main.tsx', 'vite-env.d.ts'])

const files = []
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(ts|tsx)$/.test(entry)) files.push(p)
  }
}
walk(SRC)

const IMPORT_RE = /import\s+(type\s+)?(?:[\w*{][^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g

/** 'app/store.ts' → { layer: 'app', slice: 'app' } ; 'shared/lib/redux/hooks.ts' → slice 'lib/redux' нормализуем по 2 сегмента */
const locate = (rel) => {
  const seg = rel.split('/')
  const layer = seg[0]
  if (!LAYERS[layer]) return null
  // slice — директория второго уровня, если файл лежит глубже слоя
  const slice = seg.length > 2 ? seg[1] : null
  return { layer, slice }
}

let errors = 0
for (const file of files) {
  const rel = relative(SRC, file)
  if (IGNORED_FILES.has(rel)) continue
  const from = locate(rel)
  if (!from) continue
  const code = readFileSync(file, 'utf8')
  for (const match of code.matchAll(IMPORT_RE)) {
    const [, isType, spec] = match
    if (!spec.startsWith('@/')) continue
    const to = locate(spec.slice(2))
    if (!to) continue
    if (isType) continue // type-only импорты стираются при сборке
    if (from.layer === to.layer && from.slice === to.slice) continue // внутри слайса
    if (LAYERS[to.layer] > LAYERS[from.layer]) {
      errors++
      console.error(`${rel}: импорт '${spec}' нарушает границу слоёв (${from.layer} → ${to.layer})`)
    }
  }
}

if (errors > 0) {
  console.error(`\nНарушений границ FSD: ${errors}`)
  process.exit(1)
}
console.log('Границы слоёв FSD в порядке.')
