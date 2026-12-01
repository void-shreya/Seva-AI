import env, { validateStartupEnv } from './config/env.js';
import { createApp } from './app.js';
import logger from './utils/logger.js';

const missingEnv = validateStartupEnv();
if (missingEnv.length > 0) {
  logger.warn('Some environment variables are missing or using placeholders', { missingEnv });
}

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`SEVA AI Backend listening on port ${env.port}`, {
    environment: env.nodeEnv,
    agentServiceUrl: env.agentServiceUrl,
  });
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, closing HTTP server');
  server.close(() => process.exit(0));
});
