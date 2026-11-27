const buckets = new Map();

/**
 * Simple sliding-window in-memory rate limiter middleware.
 */
export function createRateLimiter({ windowMs = 60_000, max = 60 } = {}) {
  return (req, res, next) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const entry = buckets.get(key) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    buckets.set(key, entry);

    if (entry.count > max) {
      return res.status(429).json({
        ok: false,
        error: 'Rate limit exceeded. Please wait a moment before running more code.',
      });
    }

    next();
  };
}
