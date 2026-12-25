import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import {
  getVapidConfig,
  handleCronPush,
  handlePublicKey,
  handleSubscribe,
  handleTestPush,
  handleUnsubscribe,
  runPushSchedulerTick,
} from './api/_lib/pushCore.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  getVapidConfig();

  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/push/public-key', (req: Request, res: Response) => {
    void handlePublicKey(req, res);
  });

  app.post('/api/push/subscribe', (req: Request, res: Response) => {
    void handleSubscribe(req, res);
  });

  app.post('/api/push/unsubscribe', (req: Request, res: Response) => {
    void handleUnsubscribe(req, res);
  });

  app.post('/api/push/test', (req: Request, res: Response) => {
    void handleTestPush(req, res);
  });

  app.all('/api/cron/push', (req: Request, res: Response) => {
    void handleCronPush(req, res);
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  setInterval(() => {
    void runPushSchedulerTick();
  }, 30_000);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Anchor server listening on port ${PORT}`);
  });
}

void startServer();
