# project-structure Specification

## Purpose

TBD - created by archiving change migrate-to-fsd. Update Purpose after archive.

## Requirements

### Requirement: Слои FSD
The system SHALL organize код в `src/` по слоям Feature-Sliced Design: `app/`, `pages/`, `widgets/`, `features/`, `entities/`, `shared/`. Технические директории (`components/`, `store/`, `api/`, `hooks/`, `utils/`, `types/`, `styles/`, `mocks/`) SHALL NOT использоваться как верхнеуровневая структура `src/`.

#### Scenario: Навигация по структуре
- **WHEN** разработчик открывает `src/`
- **THEN** он видит только директории слоёв FSD (`app`, `pages`, `widgets`, `features`, `entities`, `shared`) и точку входа `main.tsx`

### Requirement: Правило направления зависимостей
The system SHALL разрешать импорты только сверху вниз: `app → pages → widgets → features → entities → shared`. Импорты нижележащих слоёв из вышележащих SHALL be запрещены. Импорты между несвязанными слайсами одного слоя SHALL be запрещены.

#### Scenario: Нарушение границы слоя
- **WHEN** файл из `shared/` импортирует из `entities/`
- **THEN** проверка границ (`npm run lint` или `npm run check:fsd`) завершается с ошибкой

### Requirement: Публичный API слайсов
The system SHALL предоставлять доступ к каждому слайсу только через его `index.ts`. Потребители SHALL импортировать через алиас `@/<layer>/<slice>`.

#### Scenario: Импорт компонента снаружи слайса
- **WHEN** страница использует кнопку из UI-kit
- **THEN** импорт выглядит как `import { Button } from '@/shared/ui'` и не содержит относительных путей внутрь слайса

### Requirement: Абсолютные импорты
The system SHALL поддерживать алиас `@/`, указывающий на `src/`, в Vite и TypeScript (`paths`).

#### Scenario: Сборка и типы
- **WHEN** выполняются `npm run build` и `npm run lint`
- **THEN** алиас `@/` разрешается без ошибок в runtime и типах

### Requirement: Сборка store на уровне app
The system SHALL собирать Redux store в `src/app/` из слайсов, распределённых по сущностям; typed hooks (`useAppDispatch`, `useAppSelector`) SHALL находиться в `shared/lib/redux/`.

#### Scenario: Подключение нового слайса
- **WHEN** добавляется новый slice в `entities/<name>/model/`
- **THEN** он подключается в `src/app/store.ts`, а компоненты используют его через typed hooks из `@/shared/lib/redux`

### Requirement: Поведение не изменяется
The system SHALL сохранять текущее внешнее поведение приложения после миграции: роуты, авторизация, мок-режим, страницы.

#### Scenario: Регрессионная проверка
- **WHEN** миграция завершена
- **THEN** `npm run build`, `npm run lint` и ручной прогон `dev` / `dev:mock` проходят без ошибок, все роуты (`/login`, `/`, `/c/:id`, `/data`, `/dashboards`, `/users`) работают как раньше
