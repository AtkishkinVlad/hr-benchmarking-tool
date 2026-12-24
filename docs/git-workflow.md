# Работа с ветками и коммитами

Проект использует **Conventional Commits** и **Conventional Branches** с автоматической проверкой через git-хуки (lefthook) и CLI-инструментами.

## Ветки

Формат: `<type>/<description>`, где description — kebab-case (можно начинать с номера тикета, напр. `HRT-123-`).

Допустимые типы: `feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`, `build`, `ci`, `perf`, `hotfix`, `release`.

Создание ветки по шагам (рекомендуется — мастер проведёт по типам и валидации):

```bash
npm run branch:new
# 1) выбрать тип из списка (номер или имя)
# 2) ввести описание в kebab-case
```

Создание вручную: `git checkout -b feat/add-login-form`.

Примеры имён: `feat/add-login-form`, `fix/HRT-123-null-token`, `refactor/chat-slice`.

## Коммиты

Формат: `<type>(<scope>): <subject>` (скоуп необязателен), subject не длиннее 72 символов.

Допустимые типы: `feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`, `build`, `ci`, `perf`, `revert`.

Создание коммита по шагам (рекомендуется — мастер проведёт по типу, скоупу и описанию):

```bash
npm run commit:new
# 1) выбрать тип из списка (номер или имя)
# 2) ввести скоуп (или Enter)
# 3) ввести описание ≤ 72 симв.
# 4) ввести тело (или Enter)
```

Коммит создаётся из staged-изменений (`git add` перед запуском). Сообщение можно также проверить вручную: `echo "feat: add login form" | npx commitlint`.

## Git-хуки (lefthook)

Хуки ставятся автоматически при `npm install` (prepare-скрипт) или `npx lefthook install`. Конфиг — `lefthook.yml`.

- **commit-msg** — проверка сообщения коммита через commitlint.
- **pre-commit** — прогон `npm run lint`.
- **pre-push** — прогон `npm test`.

Те же проверки вынесены в CI (`.github/workflows/ci.yml`): job `lint` (ESLint + FSD-границы) и job `unit-tests` — отдельными шагами на каждый PR/push в master.

### Пропуск хуков

```bash
git commit --no-verify -m "..."
# или для push:
git push --no-verify
```

Флаг `--no-verify` отключает оба хука. Использовать только осознанно (например, WIP-коммит), до merge в основную ветку все проверки должны проходить.
