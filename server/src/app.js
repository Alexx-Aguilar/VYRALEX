import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getEnv } from './config/env.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import campaignsRouter from './routes/campaigns.js';
import prospectsRouter from './routes/prospects.js';
import opportunitiesRouter from './routes/opportunities.js';
import clientsRouter from './routes/clients.js';
import dashboardRouter from './routes/dashboard.js';
import agentsRouter from './routes/agents.js';
import salesRouter from './routes/sales.js';
import bccrRouter from './routes/bccr.js';
import privacyRouter from './routes/privacy.js';
import automationsRouter from './routes/automations.js';
import customerExperienceRouter from './routes/customerExperience.js';
import contentRouter from './routes/content.js';
import interactionsRouter from './routes/interactions.js';
import usersRouter from './routes/users.js';
import { apiRateLimit, loginRateLimit } from './middlewares/rateLimit.js';
import { securityHeaders } from './middlewares/securityHeaders.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.disable('x-powered-by');
  // Preserve the API's strict CSP and HTTPS-only HSTS from securityHeaders.
  app.use(helmet({ contentSecurityPolicy: false, strictTransportSecurity: false }));
  app.use(securityHeaders);
  app.use(cors({ origin: (origin, callback) => callback(null, origin === env.clientUrl) }));
  app.use(express.json({ limit: '1mb' }));
  app.use(apiRateLimit);
  app.use('/api', healthRouter);
  app.use('/api/auth/login', loginRateLimit);
  app.use('/api/auth', authRouter);
  app.use('/api/campanas', campaignsRouter);
  app.use('/api/prospectos', prospectsRouter);
  app.use('/api/oportunidades', opportunitiesRouter);
  app.use('/api/clientes', clientsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/agentes', agentsRouter);
  app.use('/api/ventas', salesRouter);
  app.use('/api/bccr', bccrRouter);
  app.use('/api/privacy', privacyRouter);
  app.use('/api/automations', automationsRouter);
  app.use('/api/cx', customerExperienceRouter);
  app.use('/api/contenidos', contentRouter);
  app.use('/api/interacciones', interactionsRouter);
  app.use('/api/usuarios', usersRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

