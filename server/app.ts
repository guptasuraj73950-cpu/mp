import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import adminRoutes from './routes/admin.ts';
import authRoutes from './routes/auth.ts';
import messageRoutes from './routes/messages.ts';
import notificationRoutes from './routes/notifications.ts';
import orderRoutes from './routes/orders.ts';
import profileRoutes from './routes/profiles.ts';
import publicRoutes from './routes/public.ts';
import { initDatabase } from './services/store.ts';

dotenv.config();

let appInstance: Express | null = null;

export async function getExpressApp(): Promise<Express> {
  await initDatabase();
  if (appInstance) return appInstance;

  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/profiles', profileRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    if (err?.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'File exceeds the 10 MB size limit.' });
      return;
    }
    res.status(err?.status || 400).json({ error: err?.message || 'Request failed.' });
  });

  appInstance = app;
  return app;
}
