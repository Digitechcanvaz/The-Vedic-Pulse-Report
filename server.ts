// server.ts — entry for Google AI Studio preview and local `npm run dev` / `npm start`.
import express from 'express';
import path from 'node:path';
import { createApp } from './server/app.js';

const app = createApp();
const PORT = Number(process.env.PORT ?? 3000);
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = path.resolve('dist');
  app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true }));
  app.get(/^\/(?!api\/).*/, (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}
app.listen(PORT, () => console.log(`The Vedic Pulse running on http://localhost:${PORT}`));
