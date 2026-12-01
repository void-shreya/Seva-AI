import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import env, { isSupabaseConfigured } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { generalApiLimiter } from './middleware/rateLimit.middleware.js';
import { createAgentRouter } from './routes/agent.routes.js';
import { createApprovalRouter } from './routes/approval.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createChatRouter } from './routes/chat.routes.js';
import { createDocumentRouter } from './routes/document.routes.js';
import { createReportRouter } from './routes/report.routes.js';
import { createSchemeRouter } from './routes/scheme.routes.js';
import { createUserRouter } from './routes/user.routes.js';
import { agentServiceClient } from './services/agent.service.js';
import { supabaseService } from './services/supabase.service.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp({ db = supabaseService, agentClient = agentServiceClient, extraRouters = {} } = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());

  const configuredOrigins = env.frontendUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .map((origin) => {
      try {
        return new URL(origin).origin;
      } catch {
        return origin.replace(/\/+$/, '');
      }
    });
  const allowedOrigins = new Set([
    ...configuredOrigins,
    // Production Vercel domains used by this project. Keep this allowlist
    // explicit so missing/mistyped Render FRONTEND_URL cannot block sign-up.
    'https://seva-ai-im6p.vercel.app',
    'https://seva-ai-ivory.vercel.app',
  ]);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || env.nodeEnv === 'development' || env.nodeEnv === 'test') {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('combined'));
  }

  app.use('/api', generalApiLimiter);

  const apiInfoHandler = (req, res) => {
    return sendSuccess(res, {
      message: 'SEVA AI Express API is running.',
      data: {
        status: 'ok',
        service: 'seva-ai-backend',
        environment: env.nodeEnv,
        supabaseConfigured: isSupabaseConfigured(),
        endpoints: [
          '/api/health',
          '/api/auth',
          '/api/users',
          '/api/schemes',
          '/api/agent',
          '/api/chat',
          '/api/documents',
          '/api/reports',
          '/api/approvals',
        ],
      },
    });
  };

  app.get('/', apiInfoHandler);
  app.get('/api', apiInfoHandler);

  app.get('/api/health', (req, res) => {
    return sendSuccess(res, {
      message: 'SEVA AI Express Backend is running.',
      data: {
        status: 'ok',
        service: 'seva-ai-backend',
        environment: env.nodeEnv,
        supabaseConfigured: isSupabaseConfigured(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/chat', createChatRouter(agentClient));
  app.use('/api/users', createUserRouter(db));
  app.use('/api/schemes', createSchemeRouter(db));
  app.use('/api/agent', createAgentRouter(db, agentClient));
  app.use('/api/documents', createDocumentRouter(db, agentClient));
  app.use('/api/reports', createReportRouter(db));
  app.use('/api/approvals', createApprovalRouter(db, agentClient));

  for (const [mountPath, router] of Object.entries(extraRouters)) {
    app.use(mountPath, router);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
