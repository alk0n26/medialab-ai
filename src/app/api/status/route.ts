import { serviceStatus } from '@/lib/config';
export const dynamic = 'force-dynamic';
export function GET() { return Response.json(serviceStatus(), {headers: {'Cache-Control': 'no-store'}}); }
