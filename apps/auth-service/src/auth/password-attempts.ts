import { HttpException, HttpStatus } from "@nestjs/common";

const LIMIT = 10;
const WINDOW_MS = 15 * 60 * 1000;

// shortcut: counts live in this process, so a restart clears them; move to Redis when auth-service runs more than one copy.
const attempts = new Map<string, { count: number; until: number }>();

/**
 * Counts one password try for an account, known or not, and refuses it once the limit is reached.
 * Called before the password is checked, so tries sent at the same time are all counted.
 */
export function countAttempt(email: string) {
  const now = Date.now();
  // Oldest first, so this stops at the first window still open and the map never keeps old entries.
  for (const [key, { until }] of attempts) {
    if (until > now) break;
    attempts.delete(key);
  }
  const entry = attempts.get(email) ?? { count: 0, until: now + WINDOW_MS };
  if (entry.count >= LIMIT) throw new HttpException("Nhập sai mật khẩu quá nhiều lần. Hãy thử lại sau 15 phút.", HttpStatus.TOO_MANY_REQUESTS);
  entry.count++;
  attempts.set(email, entry);
}

/** After a right password or an admin's reset. */
export const clearAttempts = (email: string) => attempts.delete(email);
