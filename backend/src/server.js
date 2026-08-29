import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import skuRoutes from './routes/skuRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
app.use(cors({ origin: env.frontendUrl, credentials: false }));
app.use(express.json({ limit: '2mb' }));
app.get('/api/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/auth', authRoutes);
app.use('/api/documents', requireAuth, documentRoutes);
app.use('/api/masters/sku', requireAuth, skuRoutes);
app.use('/api', requireAuth, matchRoutes);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  connectDatabase().then(() => {
    app.listen(env.port, () => console.log(`Backend running on http://localhost:${env.port}`));
  }).catch((error) => {
    console.error('Failed to connect to MongoDB:', error.message);
    process.exit(1);
  });
}

export default app;
