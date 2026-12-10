import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { home, timeline } from '../controllers/homeController.js';
import { albumRouter } from './albumRoutes.js';
import { authRouter } from './authRoutes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: '506-api', timestamp: new Date().toISOString() });
});

apiRouter.use('/auth', authRouter);

apiRouter.get('/home', requireAuth, asyncHandler(home));
apiRouter.get('/timeline', requireAuth, asyncHandler(timeline));
apiRouter.use('/albums', albumRouter);
