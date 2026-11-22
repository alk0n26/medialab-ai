import { z } from 'zod';
import { requestSchema, type Generation } from './tools';
const key = 'medialab-history-v1';
const schema = requestSchema.extend({id: z.string(), result: z.string().max(30000), createdAt: z.iso.datetime(), demo: z.boolean(), cached: z.boolean().optional(), tokens: z.number().optional()});
export function loadHistory(): Generation[] {
  const raw = localStorage.getItem(key); if (!raw) return [];
  const parsed = JSON.parse(raw); if (!Array.isArray(parsed)) throw new Error('History corrupted');
  return parsed.flatMap(item => { const result = schema.safeParse(item); return result.success ? [result.data] : []; }).slice(0, 50);
}
export function saveHistory(history: Generation[]) { localStorage.setItem(key, JSON.stringify(history.slice(0, 50))); }
