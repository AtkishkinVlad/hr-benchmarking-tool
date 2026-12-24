#!/usr/bin/env node
// Пошаговый CLI для создания веток по conventional-branch правилам.
// Использование: npm run branch:new — мастер по шагам предложит выбрать тип и ввести описание.
import { createInterface } from 'node:readline';
import { execFileSync } from 'node:child_process';

const BRANCH_TYPES = [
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
  { name: 'hotfix', description: 'Срочный фикс в продакшене' },
  { name: 'release', description: 'Подготовка релиза' },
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

console.log('Создание ветки по Conventional Branches\n');
BRANCH_TYPES.forEach((t, index) => {
  console.log(`  ${index + 1}) ${t.name.padEnd(8)} — ${t.description}`);
});

const answer = await question(`\nТип ветки (1-${BRANCH_TYPES.length} или имя): `);
const typeIndex = Number.parseInt(answer, 10) - 1;
const type = Number.isNaN(typeIndex) ? answer.trim() : BRANCH_TYPES[typeIndex]?.name;

if (!type || !BRANCH_TYPES.some((t) => t.name === type)) {
  console.error(`✖ Недопустимый тип ветки "${type ?? ''}".`);
  rl.close();
  process.exit(1);
}

let description = '';
for (;;) {
  description = (await question('Описание в kebab-case (например, add-login-form или HRT-123-null-token): ')).trim();
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(description)) {
    break;
  }
  console.log('✖ Только строчные буквы, цифры и дефисы. Попробуйте ещё раз.');
}

rl.close();

const branch = `${type}/${description}`;
const currentBranch = execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim();
console.log(`\nТекущая ветка: ${currentBranch}`);
execFileSync('git', ['checkout', '-b', branch], { stdio: 'inherit' });
console.log(`✔ Создана ветка: ${branch}`);
