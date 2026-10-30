export function buildAllowedOrigins(configured: string[], nodeEnv: string | undefined): Set<string> {
  const origins = new Set(configured.map((origin) => origin.trim().replace(/\/$/, '')).filter(Boolean));
  if (nodeEnv === 'production') return origins;

  for (const origin of origins) {
    try {
      const url = new URL(origin);
      if (url.hostname === 'localhost') {
        url.hostname = '127.0.0.1';
        origins.add(url.origin);
      } else if (url.hostname === '127.0.0.1') {
        url.hostname = 'localhost';
        origins.add(url.origin);
      }
    } catch {
      // Invalid values are not allowed, but are left for startup configuration checks.
    }
  }
  return origins;
}
