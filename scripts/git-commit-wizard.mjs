#!/usr/bin/env node
// Пошаговый CLI для создания коммитов по conventional-commit правилам.
// Использование: npm run commit:new — мастер по шагам соберёт и создаст коммит из staged-изменений.
import { createInterface } from 'node:readline';
import { execFileSync } from 'node:child_process';

const COMMIT_TYPES = [
  { name: 'feat', description: 'Новая функциональность' },
  { name: 'fix', description: 'Исправление бага' },
  { name: 'refactor', description: 'Рефакторинг без изменения поведения' },
  { name: 'docs', description: 'Документация' },
  { name: 'style', description: 'Форматирование, стили без логики' },
  { name: 'test', description: 'Тесты' },
  { name: 'chore', description: 'Сборка, зависимости, прочее' },
  { name: 'build', description: 'Система сборки' },
  { name: 'ci', description: 'CI/CD' },
  { name: 'perf', description: 'Производительность' },
  { name: 'revert', description: 'Откат коммита' },
];

const rl = createInterface({ input: process.stdin, output: process.stdout });
// Очередь строк: корректно работает и с TTY, и с пайпами (chained rl.question теряет буферизованные строки).
const lineQueue = [];
const waiters = [];
rl.on('line', (line) => {
  const waiter = waiters.shift();
  if (waiter) {
    waiter(line);
  } else {
    lineQueue.push(line);
  }
});
const question = (query) => {
  process.stdout.write(query);
  return new Promise((resolve) => {
    const line = lineQueue.shift();
    if (line !== undefined) {
      resolve(line);
    } else {
      waiters.push(resolve);
    }
  });
};

console.log('Создание коммита по Conventional Commits\n');
COMMIT_TYPES.forEach((t, index) => {
  console.log(`  ${index + 1}) ${t.name.padEnd(9)} — ${t.description}`);
});

const typeAnswer = await question(`\nТип коммита (1-${COMMIT_TYPES.length} или имя): `);
const typeIndex = Number.parseInt(typeAnswer, 10) - 1;
const type = Number.isNaN(typeIndex) ? typeAnswer.trim() : COMMIT_TYPES[typeIndex]?.name;

if (!type || !COMMIT_TYPES.some((t) => t.name === type)) {
  console.error(`✖ Недопустимый тип коммита "${type ?? ''}".`);
  rl.close();
  process.exit(1);
}

const scope = (await question('Скоуп (необязательно, например auth или chat; Enter — пропустить): ')).trim();

let subject = '';
for (;;) {
  subject = (await question(`Описание (≤ 72 симв.): `)).trim();
  if (subject.length === 0) {
    console.log('✖ Описание обязательно.');
  } else if (subject.length > 72) {
    console.log(`✖ Слишком длинное описание (${subject.length} симв.), максимум 72.`);
  } else {
    break;
  }
}

const body = (await question('Тело коммита (необязательно, одна строка; Enter — пропустить): ')).trim();
rl.close();

const header = `${type}${scope ? `(${scope})` : ''}: ${subject}`;
const message = body ? `${header}\n\n${body}` : header;

console.log(`\nСообщение коммита:\n  ${message.replaceAll('\n', '\n  ')}`);
execFileSync('git', ['commit', '-m', message], { stdio: 'inherit' });
