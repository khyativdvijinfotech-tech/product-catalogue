import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import errorHandler from './middleware/errorHandler.js';
import notFound from './middleware/notFound.js';
import { uploadsDirectory } from './middleware/uploadProductImage.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import apiRouter from './routes/index.js';
import checkoutWebhookRoutes from './routes/checkoutWebhookRoutes.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet({
    crossOriginResourcePolicy: false
  }));
app.use(cors({ origin: env.clientOrigins }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(
  '/api/v1/checkout/webhook',
  express.raw({ type: 'application/json', limit: '100kb' }),
  checkoutWebhookRoutes
);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

app.use('/uploads', express.static(uploadsDirectory));
app.use('/api/v1', apiRouter);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
