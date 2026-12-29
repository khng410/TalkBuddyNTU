import 'server-only';
import { log } from './audit';

/** One failing job, or one failing class in it, must not stop the others; the failure is logged without details that could hold a secret. */
export async function job(name: string, run: () => Promise<unknown>, meetingId?: string) {
  try {
    await run();
  } catch (e) {
    console.error(name, e);
    await log({ action: 'job.failed', reason: name, meetingId });
  }
}
