import type { T } from './lang';

/**
 * Runs `load` at once, then again `ms` after each answer. Returns a way to stop.
 * It waits for the answer because Next sends server actions one at a time: on a slow connection a plain setInterval
 * adds them faster than they are answered, and everything the person presses waits behind them.
 */
export function poll(load: () => Promise<void>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const next = async () => {
    try {
      await load();
    } catch {
      // a lost connection: the next round tries again
    }
    if (!stopped) timer = setTimeout(next, ms);
  };
  void next();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

export const noAnswer = (t: T) => t('No answer from the server. Check your connection and try again.', 'Máy chủ không trả lời. Bạn kiểm tra kết nối rồi thử lại nhé.');
