import { exportLog } from '@/lib/audit';
import { requireOwner } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { stampVN } from '@/lib/time';
import { readFilter } from '../filter';

export async function GET(request: Request) {
  try {
    const owner = await requireOwner();
    const filter = await readFilter(Object.fromEntries(new URL(request.url).searchParams));
    const csv = filter ? await exportLog(owner.id, filter) : '';
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="talkbuddy-log-${stampVN(new Date()).slice(0, 10)}.csv"`,
        'cache-control': 'no-store',
      },
    });
  } catch (e) {
    if (e instanceof AppError) return new Response(e.message, { status: 403 });
    throw e;
  }
}
