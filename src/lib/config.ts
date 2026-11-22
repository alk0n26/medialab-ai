export const defaultModel = 'openai/gpt-oss-120b';
export function getAIModel() { return process.env.GROQ_MODEL || defaultModel; }
export function serviceStatus() {
  const configured=Boolean(process.env.GROQ_API_KEY);
  return {
    ready:configured,
    // Kept false for older page versions. Visitors never need a code or API key.
    requiresAccess:false,
    message:configured
      ? 'Сервис готов к отправке запросов. Результаты требуют редакторской проверки.'
      : 'Для генерации подключите ключ Groq Free. Пока можно изучить демонстрационный пример.'
  };
}
