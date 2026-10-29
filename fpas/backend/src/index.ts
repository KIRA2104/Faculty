import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getJwtSecret } from './middleware/auth';

dotenv.config();
getJwtSecret();

const app = express();
app.disable('x-powered-by');

const configuredOrigins = (process.env.FRONTEND_URL || 'http://localhost:5180,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    if (
      configuredOrigins.includes(normalized) ||
      configuredOrigins.includes('*') ||
      normalized.endsWith('.vercel.app')
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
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
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const key = req.ip;
    let bucket = hits.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      hits.set(key, bucket);
    }
    bucket.count++;
    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    if (hits.size > 10000) {
      for (const [ip, value] of hits) if (value.resetAt <= now) hits.delete(ip);
    }
    next();
  };
};
app.use('/api/auth/login', rateLimit(15 * 60 * 1000, 10));
app.use('/api/auth/set-password', rateLimit(15 * 60 * 1000, 10));
app.use('/api/auth/forgot-password', rateLimit(15 * 60 * 1000, 5));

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

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err?.code === 'LIMIT_FILE_SIZE' ? 413 : err?.name === 'MulterError' || err?.message?.startsWith('Invalid file type') ? 400 : 500;
  if (status === 500) console.error('Unhandled request error:', err);
  res.status(status).json({ error: status === 413 ? 'Uploaded file exceeds the size limit' : status === 400 ? err.message : 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`FPAS Backend is running on port ${PORT}`);
});
