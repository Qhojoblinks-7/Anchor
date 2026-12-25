import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { handleAnchorApiRequest } from './api/_lib/anchorRoutes.js';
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
  app.use(express.json({ limit: '512kb' }));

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

  app.use(async (req: Request, res: Response, next) => {
    if (!req.path.startsWith('/api/')) {
      next();
      return;
    }
    const handled = await handleAnchorApiRequest(req, res);
    if (!handled) {
      next();
    }
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const NO_WS_VITE_CLIENT = `
export class ErrorOverlay extends HTMLElement {}
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || !queryToInject) return url;
  return url + (url.includes('?') ? '&' : '?') + queryToInject;
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
`;

    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(NO_WS_VITE_CLIENT);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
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
