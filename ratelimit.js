import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// 10 questions per minute per visitor, counted in Upstash Redis.
// Skipped if the Redis keys are missing, so the bot still works locally.
const ratelimit = process.env.UPSTASH_REDIS_REST_URL
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(10, '1 m'),
      prefix: 'rag-chatbot',
    })
  : null;

export async function rateLimit(req, res, next) {
  if (!ratelimit) return next();
  try {
const { success, reset, remaining } = await ratelimit.limit(req.ip);
console.log('Rate limit:', req.ip, 'allowed:', success, 'remaining:', remaining);
    if (!success) {
      res.set('Retry-After', String(Math.ceil((reset - Date.now()) / 1000)));
      return res.status(429).json({ error: 'Too many questions. Please wait a minute and try again.' });
    }
  } catch (err) {
    // If Redis is down, let the question through rather than break the bot
    console.error('Rate limit check failed:', err.message);
  }
  next();
}