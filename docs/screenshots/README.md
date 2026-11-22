# Скриншоты интерфейса

В текущей среде запуск автоматического Chromium запрещён системными ограничениями macOS (`MachPortRendezvousServer: Permission denied`). Снимок `editor-desktop.png` получен вручную от владельца; он показывает настоящий интерфейс. Полная визуальная приёмка и остальные снимки пока не завершены.

Чтобы получить их на обычном компьютере из корня проекта:

```bash
npm ci
npx playwright install chromium
npm run screenshots
```

Команда запускает приложение, проверяет демопример, историю, скачивание PDF, мобильную навигацию, загрузку и ошибки. Она использует подменённый ответ API и не расходует платные токены. Скриншоты сохраняются здесь:

- `editor-desktop.png` — начальное состояние редактора, 1440 px;
- `history-desktop.png` — история с демонстрационной записью;
- `editor-mobile.png` — редактор с примером, 390 px.

После успешного запуска добавьте изображения в Git и вставьте их в README:

```markdown
![Редактор](docs/screenshots/editor-desktop.png)
![История](docs/screenshots/history-desktop.png)
<img src="docs/screenshots/editor-mobile.png" alt="Мобильный интерфейс" width="390" />
```

Тест также можно запустить в GitHub Actions. Не передавайте для него реальные ключи API.
