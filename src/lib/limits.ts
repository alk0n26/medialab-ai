import { createHash } from 'node:crypto';
export class AppError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export function positiveLimit(value: string | undefined, fallback: number, max: number) {
  const n = Number(value); return Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
}
export async function redis(command: (string | number)[]) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command), signal: AbortSignal.timeout(5000), cache: 'no-store'
  });
  if (!response.ok) throw new AppError(503, 'Ограничитель расходов временно недоступен. Попробуйте позже.');
  const payload = await response.json();
  if (payload.error) throw new AppError(503, 'Не удалось проверить лимит запросов.');
  return payload.result;
}
const memory = new Map<string, {count: number; expires: number}>();
const cache = new Map<string, {value: string; expires: number}>();
export const hasRedis = () => Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
export async function reserveRequest(client: string, now = Date.now()) {
  const minute = Math.floor(now / 60000), day = Math.floor(now / 86400000);
  const minuteKey = `medialab:minute:${client}:${minute}`, dayKey = `medialab:day:${day}`;
  const perMinute = positiveLimit(process.env.PER_MINUTE_LIMIT, 3, 20);
  const daily = positiveLimit(process.env.DAILY_REQUEST_LIMIT, 20, 1000);
  if (hasRedis()) {
    // One atomic reservation, shared by all serverless instances; failed AI calls also count.
    const script = "local m=tonumber(redis.call('GET',KEYS[1]) or '0'); local d=tonumber(redis.call('GET',KEYS[2]) or '0'); if m>=tonumber(ARGV[1]) then return 1 end; if d>=tonumber(ARGV[2]) then return 2 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],120); redis.call('INCR',KEYS[2]); redis.call('EXPIRE',KEYS[2],172800); return 0";
    const result = await redis(['EVAL', script, 2, minuteKey, dayKey, perMinute, daily]);
    if (result === 1) throw new AppError(429, 'Слишком много запросов. Подождите минуту.');
    if (result === 2) throw new AppError(429, 'Суточный лимит сервиса исчерпан. Вернитесь завтра (после 00:00 UTC).');
    if (result !== 0) throw new AppError(503, 'Не удалось проверить лимит.');
    return;
  }
  // Simple educational mode: per-process best-effort limits. On serverless,
  // counters can reset or exist on multiple instances; this is not a hard spend cap.
  for (const [key, entry] of memory) if (entry.expires < now) memory.delete(key);
  if ((memory.get(minuteKey)?.count ?? 0) >= perMinute) throw new AppError(429, 'Слишком много запросов. Подождите минуту.');
  if ((memory.get(dayKey)?.count ?? 0) >= daily) throw new AppError(429, 'Суточный лимит исчерпан.');
  for (const [key, expires] of [[minuteKey, now + 120000], [dayKey, now + 172800000]] as const) {
    memory.set(key, {count: (memory.get(key)?.count ?? 0) + 1, expires});
  }
}
export async function getCached(key: string): Promise<string | null> {
  if (hasRedis()) return await redis(['GET', `medialab:cache:${key}`]);
  const entry = cache.get(key); return entry && entry.expires > Date.now() ? entry.value : null;
}
export async function setCached(key: string, value: string) {
  if (hasRedis()) { await redis(['SET', `medialab:cache:${key}`, value, 'EX', 3600]); return; }
  for (const [k, v] of cache) if (v.expires < Date.now()) cache.delete(k);
  if (cache.size >= 100) cache.delete(cache.keys().next().value!);
  cache.set(key, {value, expires: Date.now() + 3600000});
}
