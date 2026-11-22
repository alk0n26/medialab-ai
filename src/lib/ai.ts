import { AppError } from './limits';
import { getAIModel } from './config';
import { makePrompt } from './prompts';
import type { GenerateInput } from './tools';
export async function callAI(input: GenerateInput) {
  const model = getAIModel();
  const response = await fetch('https://api.groq.com/openai/v1/responses', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    // Groq Responses does not accept OpenAI's store parameter. No tools, retries,
    // or paid-provider fallback are enabled. Read only final output_text below.
    body: JSON.stringify({model, ...makePrompt(input), max_output_tokens: input.tool === 'longread' ? 2400 : 1400,
      ...(model === 'openai/gpt-oss-120b' || model === 'openai/gpt-oss-20b' ? {reasoning:{effort:'low'}} : {})}),
    signal: AbortSignal.timeout(45000), cache: 'no-store'
  });
  if (!response.ok) {
    if (response.status === 429) throw new AppError(429, 'Достигнут лимит Groq Free. Подождите восстановления квоты и повторите запрос.');
    if (response.status === 401 || response.status === 403) throw new AppError(503, 'Проверьте ключ Groq и доступ к модели в настройках сервера.');
    throw new AppError(502, 'Сервис ИИ не ответил. Попробуйте немного позже.');
  }
  const data = await response.json();
  if (data.status === 'incomplete') throw new AppError(502, 'Ответ ИИ не завершён. Сократите исходник и повторите запрос.');
  const result = (data.output ?? []).flatMap((item: {content?: {type: string; text?: string}[]}) => item.content ?? [])
    .filter((part: {type: string}) => part.type === 'output_text').map((part: {text: string}) => part.text).join('\n').trim();
  if (!result) throw new AppError(502, 'ИИ не вернул текст. Попробуйте изменить исходный материал.');
  return {result, tokens: data.usage?.total_tokens ?? 0};
}
