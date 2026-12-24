# Tasks

- [x] 1. Инвентаризация использования токена (`token.ts`, потребители, e2e-хук)
- [x] 2. Модель угроз и сравнение вариантов A–D (proposal.md)
- [x] 3. Дизайн варианта B: AES-GCM, версионированный формат, асинхронный API
- [x] 4. Список рисков и открытых вопросов (secure context, .env в gitignore)
- [x] 5. УТВЕРЖДЕНО: вариант B
- [x] 6. `CryptoService` (`src/shared/api/cryptoService.ts`): статические `encrypt`/`decrypt`/`isEncryptedFormat`/`hasKey`, AES-GCM-256, ключ = SHA-256 от `VITE_TOKEN_KEY`, формат `v1.<iv>.<ct>` + юнит-тесты
- [x] 7. `token.ts`: асинхронный `getToken`/`setToken`, sync `hasToken`/`clearToken`; миграция (открытый формат с ключом → сброс; без ключа → dev-fallback на открытое хранение)
- [x] 8. Потребители: `client.ts` (асинхронный интерсептор), `authSlice.ts` (`hasToken` для initial state), `authApi.ts` (`await setToken`)
- [x] 9. `.env.example` + тип `VITE_TOKEN_KEY` в `vite-env.d.ts` (`.env` уже в `.gitignore`)
- [x] 10. Тесты: CryptoService roundtrip/IV/чужой ключ/мусор/нет ключа; authSlice — шифрование в хранилище, dev-fallback
- [x] 11. Проверки: lint (0 errors), tsc, check:fsd, vitest 77/77, build

## Результат

Токен в localStorage больше не лежит открытым JWT: значение вида `v1.<iv>.<ct>` (AES-GCM-256).
Честная оговорка из proposal.md сохраняется: ключ в бандле = obfuscation,
реальная защита — HttpOnly-куки (вариант C, требует бэкенд).
