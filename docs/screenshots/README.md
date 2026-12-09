# Скриншоты

`editor-desktop.png` — снимок ранней версии редактора. В текущей версии поле кода доступа удалено.

Для создания новых снимков:

```bash
npx playwright install chromium
npm run test:e2e
```

Сценарии находятся в `e2e/workspace.spec.ts`, параметры запуска — в `playwright.config.ts`. Для запуска требуется доступный Chromium.
