import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getJwtSecret } from './middleware/auth';

dotenv.config();
getJwtSecret();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
import authRoutes from './routes/auth';
import authPublicRoutes from './routes/auth-public';
import facultyRoutes from './routes/faculty';
import hodRoutes from './routes/hod';
import deanRoutes from './routes/dean';
import adminRoutes from './routes/admin';
import notificationRoutes from './routes/notifications';
import configRoutes from './routes/config';

app.use('/api/auth', authRoutes);
app.use('/api/auth', authPublicRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/hod', hodRoutes);
app.use('/api/dean', deanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/config', configRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`FPAS Backend is running on port ${PORT}`);
});
