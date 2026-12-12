import { connectDatabase } from '@mahii/database';
import { createApp } from './app';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);
  const app = createApp();

  app.listen(env.API_PORT, () => {
    console.info(`[MAHII.IN API] Listening on http://localhost:${env.API_PORT} (${env.NODE_ENV})`);
  });
}

bootstrap().catch((err) => {
  console.error('[MAHII.IN API] Fatal startup error:', err);
  process.exit(1);
});
