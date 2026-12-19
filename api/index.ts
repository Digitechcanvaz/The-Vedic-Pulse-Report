// api/index.ts — Vercel serverless entry. vercel.json rewrites every /api/* request here.
import { createApp } from '../server/app.js';

export default createApp();
