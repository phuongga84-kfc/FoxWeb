import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { authRouter } from './auth/auth.routes';
import { accountsRouter } from './accounts/accounts.routes';
import { classesRouter } from './classes/classes.routes';
import { studentsRouter } from './students/students.routes';
import { fundsRouter } from './funds/funds.routes';
import { authenticate, handleError } from './http/middleware';

export function createApp() {
  const app = express();
  app.disable('etag');
  app.disable('x-powered-by');
  app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(cors({ origin: (process.env.WEB_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim()) }));
  app.use(express.json(), express.urlencoded({ extended: false }));
  app.use('/api', authRouter);
  app.use('/api', authenticate, accountsRouter, classesRouter, studentsRouter, fundsRouter);
  app.use((req, res) => res.status(404).json({ statusCode: 404, error: 'Not Found', message: `Cannot ${req.method} ${req.originalUrl}` }));
  app.use(handleError);
  return app;
}
