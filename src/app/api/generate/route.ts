import { requestSchema } from '@/lib/tools';
import { serviceStatus, getAIModel } from '@/lib/config';
import { AppError, digest, reserveRequest, getCached, setCached } from '@/lib/limits';
import { callAI } from '@/lib/ai';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) throw new AppError(403, 'Запросы разрешены только с сайта MediaLab AI.');
    if (!request.headers.get('content-type')?.includes('application/json')) throw new AppError(415, 'Ожидается JSON.');
    // Check actual bytes too: Content-Length is not trusted.
    const reader = request.body?.getReader();
    if (!reader) throw new AppError(400, 'Добавьте исходный материал.');
    let size = 0; const chunks: Uint8Array[] = [];
    while (true) { const {done, value} = await reader.read(); if (done) break; size += value.byteLength;
      if (size > 60000) { await reader.cancel(); throw new AppError(413, 'Запрос слишком большой. Максимум 12 000 символов.'); } chunks.push(value); }
    let json: unknown;
    try { json = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new AppError(400, 'Некорректный формат запроса.'); }
    const parsed = requestSchema.safeParse(json);
    if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);
    if (!serviceStatus().ready) throw new AppError(503, serviceStatus().message);
    const ip = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown' : 'local';
    await reserveRequest(digest(ip));
    const key = digest(JSON.stringify({v: 2, provider: 'groq', model: getAIModel(), ...parsed.data}));
    const cached = await getCached(key);
    if (cached) return Response.json({result: cached, cached: true, tokens: 0}, {headers: {'Cache-Control':'no-store'}});
    const output = await callAI(parsed.data);
    // A successful result must still reach the user if only cache writing fails.
    try { await setCached(key, output.result); } catch { /* Safe to skip cache; reservation is already committed. */ }
    return Response.json({...output, cached: false}, {headers: {'Cache-Control':'no-store'}});
  } catch (error) {
    const known = error instanceof AppError;
    const timedOut = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name);
    return Response.json({error: known ? error.message : timedOut ? 'Время ожидания истекло. Попробуйте ещё раз.' : 'Не удалось выполнить запрос. Проверьте подключение и повторите.'},
      {status: known ? error.status : timedOut ? 504 : 503, headers: {'Cache-Control':'no-store'}});
  }
}
