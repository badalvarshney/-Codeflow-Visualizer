import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createRateLimiter } from './middleware/rateLimit.js';
import executeRouter from './routes/execute.js';
import snippetsRouter from './routes/snippets.js';

export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: '64kb' }));

  const limiter = createRateLimiter({ windowMs: 60_000, max: 90 });
  app.use('/api', limiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'CodeFlow Visualizer API',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/execute', executeRouter);
  app.use('/api/snippets', snippetsRouter);

  app.use((err, _req, res, _next) => {
    res.status(500).json({
      ok: false,
      error: err?.message || 'Unexpected server error',
    });
  });

  return app;
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`CodeFlow Visualizer backend running on http://localhost:${port}`);
  });
}
