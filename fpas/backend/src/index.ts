import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { getJwtSecret } from './middleware/auth';
import prisma from './lib/prisma';
import { buildAllowedOrigins } from './lib/corsOrigins';

dotenv.config();
dotenv.config({ path: '.env.neon-storage' });
getJwtSecret();

const app = express();
app.disable('x-powered-by');

const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (Number.isInteger(proxyHops) && proxyHops >= 0) app.set('trust proxy', proxyHops);

const configuredOrigins = (process.env.FRONTEND_URL || 'http://localhost:5180,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
const allowedOrigins = buildAllowedOrigins(configuredOrigins, process.env.NODE_ENV);

app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    const error = new Error(`Origin ${origin} not allowed by CORS`);
    error.name = 'CorsOriginError';
    return callback(error);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(express.json({ limit: '1mb' }));

const rateLimit = (windowMs: number, max: number) => {
  return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = crypto.createHash('sha256').update(`${req.ip}:${req.baseUrl}`).digest('hex');
    try {
      const [bucket] = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
        INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
        VALUES (${key}, 1, NOW() + (${windowMs} * INTERVAL '1 millisecond'))
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
          "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW()
            THEN NOW() + (${windowMs} * INTERVAL '1 millisecond')
            ELSE "RateLimitBucket"."resetAt" END
        RETURNING "count", "resetAt"
      `;
      if (bucket.count > max) {
        res.setHeader('Retry-After', Math.max(1, Math.ceil((new Date(bucket.resetAt).getTime() - Date.now()) / 1000)));
        return res.status(429).json({ error: 'Too many requests. Please try again later.' });
      }
      next();
    } catch (error) {
      console.error('Rate limiter storage unavailable:', error);
      return res.status(503).json({ error: 'Authentication is temporarily unavailable. Please try again shortly.' });
    }
  };
};

const rateLimitCleanup = setInterval(() => {
  prisma.$executeRaw`DELETE FROM "RateLimitBucket" WHERE "resetAt" < NOW() - INTERVAL '1 hour'`
    .catch((error) => console.error('Rate limiter cleanup failed:', error));
}, 15 * 60 * 1000);
rateLimitCleanup.unref();
app.use('/api/auth/login', rateLimit(15 * 60 * 1000, 100));
app.use('/api/auth/set-password', rateLimit(15 * 60 * 1000, 10));
app.use('/api/auth/forgot-password', rateLimit(15 * 60 * 1000, 5));
app.use('/api/auth/admin/change-password', rateLimit(15 * 60 * 1000, 5));

// Routes
import authRoutes from './routes/auth';
import authPublicRoutes from './routes/auth-public';
import facultyRoutes from './routes/faculty';
import hodRoutes from './routes/hod';
import deanRoutes from './routes/dean';
import adminRoutes from './routes/admin';
import notificationRoutes from './routes/notifications';
import configRoutes from './routes/config';
import evidenceReviewRoutes from './routes/evidenceReview';

app.use('/api/auth', authRoutes);
app.use('/api/auth', authPublicRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/hod', hodRoutes);
app.use('/api/dean', deanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/config', configRoutes);
app.use('/api/evidence-review', evidenceReviewRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

app.get('/api/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ready' });
  } catch (error) {
    console.error('Readiness check failed:', error);
    res.status(503).json({ status: 'not_ready' });
  }
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err?.name === 'CorsOriginError' ? 403
    : err?.code === 'LIMIT_FILE_SIZE' ? 413
      : err?.name === 'MulterError' || err?.message?.startsWith('Invalid file type') ? 400 : 500;
  if (status === 500) console.error('Unhandled request error:', err);
  if (status === 403) console.warn('Rejected request from an unconfigured CORS origin.');
  res.status(status).json({ error: status === 413 ? 'Uploaded file exceeds the size limit' : status === 400 ? err.message : status === 403 ? 'Origin is not allowed' : 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`FPAS Backend is running on port ${PORT}`);
});
