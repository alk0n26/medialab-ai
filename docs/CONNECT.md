# Настройка Groq API

## Локально

1. Создать API-ключ в [Groq Console](https://console.groq.com/keys).
2. Скопировать `.env.example` в `.env.local`.
3. Заполнить `GROQ_API_KEY` и запустить приложение.

Модель задаётся переменной `GROQ_MODEL`. Значение по умолчанию — `openai/gpt-oss-120b`.

## На Vercel

Добавить `GROQ_API_KEY` в Environment Variables проекта для Production, затем выполнить Redeploy. Ключ используется только сервером. Посетители работают с сервисом без ключа и регистрации.

## Квоты

Все запросы используют квоту аккаунта, которому принадлежит ключ. При превышении лимита сервер возвращает сообщение об ограничении запросов. Условия и доступные квоты зависят от тарифа Groq.

[Лимиты Groq](https://console.groq.com/docs/rate-limits) · [Тарифы и оплата](https://console.groq.com/docs/billing-faqs)
