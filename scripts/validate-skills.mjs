#!/usr/bin/env node
/**
Валидация проектных skill-файлов (.agents/skills/<name>/SKILL.md):
- frontmatter с полями name/description
- name: kebab-case и совпадение с именем директории
- description: не пустая, ≤ 512 символов, содержит триггер («when»/«Use when»)
- SKILL.md ≤ 200 строк (прогрессивное раскрытие — детали в references/)
*/
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const skillsDir = join(root, '.agents/skills')
const KEbab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

let failures = 0
const fail = (skill, message) => {
  failures += 1
  console.error(`✖ ${skill}: ${message}`)
}

// upstream-skills (openspec, opencode) валидируются в своих репозиториях — здесь только проектные
const UPSTREAM_PREFIXES = ['openspec', 'opencode']

let entries
try {
  entries = readdirSync(skillsDir).filter(
    (name) => statSync(join(skillsDir, name)).isDirectory() && !UPSTREAM_PREFIXES.some((prefix) => name.startsWith(prefix)),
  )
} catch {
  console.error(`✖ не найдена директория skills: ${skillsDir}`)
  process.exit(1)
}

for (const name of entries) {
  const file = join(skillsDir, name, 'SKILL.md')
  let content
  try {
    content = readFileSync(file, 'utf8')
  } catch {
    fail(name, 'нет SKILL.md')
    continue
  }

  const match = /^---\n([\s\S]*?)\n---\n/.exec(content)
  if (!match) {
    fail(name, 'нет YAML-frontmatter (--- name/description ---)')
    continue
  }

  const fields = Object.fromEntries(
    match[1]
      .split('\n')
      .filter((line) => line.includes(':'))
      .map((line) => {
        const index = line.indexOf(':')
        return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
      }),
  )

  if (fields.name !== name) {fail(name, `frontmatter name="${fields.name}" не совпадает с директорией`)}
  if (!KEbab.test(name)) {fail(name, 'имя директории не kebab-case')}

  const description = fields.description ?? ''
  if (!description) {fail(name, 'нет description')}
  else if (description.length > 512) {fail(name, `description слишком длинная (${description.length} > 512)`)}
  else if (!/when/i.test(description)) {fail(name, 'description без триггера («Use when…»)')}

  const lines = content.split('\n').length
  if (lines > 200) {fail(name, `SKILL.md слишком длинный (${lines} > 200 строк) — вынесите детали в references/`)}
}

if (failures > 0) {
  console.error(`\n${failures} проблем в skills`)
  process.exit(1)
}
console.log(`Skills в порядке: ${entries.length} шт.`)
