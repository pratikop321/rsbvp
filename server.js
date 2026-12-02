import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeAudio, analyzeImage, analyzeUrl, analyzeVideo, replyChat } from './lib/analyzer.js';
import { generateScanPdf } from './lib/pdf.js';
import { PNG_ICONS } from './lib/icons.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(__dirname, 'web', 'site');
const PORT = Number(process.env.PORT) || 3000;

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; " +
    "connect-src 'self'; manifest-src 'self'; worker-src 'self'; font-src 'self'; " +
    "base-uri 'none'; form-action 'none'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=*, microphone=*, geolocation=(), payment=(), usb=()',
};

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8', 'no-cache'],
  '/index.html': ['index.html', 'text/html; charset=utf-8', 'no-cache'],
  '/style.css': ['style.css', 'text/css; charset=utf-8', 'no-cache'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8', 'no-cache'],
  '/manifest.json': ['manifest.json', 'application/manifest+json', 'no-cache'],
  '/sw.js': ['sw.js', 'text/javascript; charset=utf-8', 'no-cache'],
};

const LOGO_SVG = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 192 192">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#0a2850"/>
      <stop offset="65%" stop-color="#050d1e"/>
      <stop offset="100%" stop-color="#02060f"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="50%" stop-color="#b8dcff"/>
      <stop offset="100%" stop-color="#58b4ff"/>
    </linearGradient>
    <linearGradient id="cyan" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7ef2ff"/>
      <stop offset="100%" stop-color="#0095ff"/>
    </linearGradient>
  </defs>
  <rect width="192" height="192" rx="40" fill="url(#bg)"/>
  <ellipse cx="96" cy="150" rx="60" ry="12" fill="none" stroke="#00b4ff" stroke-width="4" opacity="0.75"/>
  <path d="M96 28L40 144h20l36-74 28 58h24L96 28z" fill="url(#metal)" stroke="#00b4ff" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M96 62L72 114h15l9-20 9 20h15L96 62z" fill="url(#cyan)"/>
  <path d="M52 142L134 80l-8 14-60 48z" fill="url(#metal)" stroke="#38d4ff" stroke-width="1.5"/>
</svg>`;

const SPLASH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <radialGradient id="glow" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="#0a2c5a"/>
      <stop offset="55%" stop-color="#040b18"/>
      <stop offset="100%" stop-color="#02050d"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="50%" stop-color="#b8dcff"/>
      <stop offset="100%" stop-color="#58b4ff"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#glow)"/>
  <ellipse cx="640" cy="490" rx="180" ry="30" fill="none" stroke="#00b4ff" stroke-width="6" opacity="0.75"/>
  <g transform="translate(510,125) scale(1.35)">
    <path d="M96 24L40 144h20l36-74 28 58h24L96 24z" fill="url(#metal)" stroke="#00b4ff" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M96 60L72 114h15l9-20 9 20h15L96 60z" fill="#38e8ff"/>
    <path d="M52 142L134 80l-8 14-60 48z" fill="url(#metal)" stroke="#38d4ff" stroke-width="1.5"/>
  </g>
  <text x="640" y="575" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="64" font-weight="800" letter-spacing="3">AgnyRon</text>
</svg>`;

const IMAGES = {
  i192: LOGO_SVG(192),
  i512: LOGO_SVG(512),
  splash: SPLASH_SVG,
};

const DAILY_LIMIT = 20;
const COOLDOWN_MS = 5000;
const scanUsage = new Map();
const lastScanAt = new Map();
const feedbackLog = [];

function getScansLeft(req) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = req.ip || 'local';
  const key = `${day}:${ip}`;
  const used = scanUsage.get(key) || 0;
  return { key, ip, used, left: Math.max(0, DAILY_LIMIT - used) };
}

function consumeScan(key, ip, used) {
  scanUsage.set(key, used + 1);
  lastScanAt.set(ip, Date.now());
  if (scanUsage.size > 2000) scanUsage.clear();
  if (lastScanAt.size > 2000) lastScanAt.clear();
  return Math.max(0, DAILY_LIMIT - (used + 1));
}

function normalizeLang(v) {
  return v === 'hindi' || v === 'hinglish' || v === 'english' ? v : 'hinglish';
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 55 * 1024 * 1024 },
});

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

function applySecurityHeaders(res, cacheControl) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
  res.setHeader('Cache-Control', cacheControl);
}

function send(res, body, contentType, cacheControl, status = 200) {
  res.status(status);
  applySecurityHeaders(res, cacheControl);
  res.setHeader('Content-Type', contentType);
  res.send(body);
}

function sendJson(res, payload, status = 200) {
  res.status(status);
  applySecurityHeaders(res, 'no-store');
  res.json(payload);
}

app.get('/api/health', (_req, res) => {
  sendJson(res, { ok: true, status: 'online' });
});

app.post('/api/scan/:kind', upload.single('file'), async (req, res) => {
  const kind = String(req.params.kind || '').toLowerCase();
  const lang = normalizeLang(req.body?.lang);
  const quota = getScansLeft(req);

  if (quota.left <= 0) {
    return sendJson(res, { ok: false, code: 'DAILY_LIMIT', message: 'Daily limit reached.' }, 429);
  }

  const prevTs = lastScanAt.get(quota.ip) || 0;
  if (Date.now() - prevTs < COOLDOWN_MS) {
    return sendJson(res, { ok: false, code: 'COOLDOWN', message: 'Please wait 5 seconds between scans.' }, 429);
  }

  let result;
  if (kind === 'url') {
    result = await analyzeUrl(req.body?.url, lang, quota.left - 1);
  } else if (kind === 'image' || kind === 'video' || kind === 'audio') {
    if (!req.file || !req.file.buffer) {
      return sendJson(res, { ok: false, message: 'No file uploaded.' }, 400);
    }
    const maxBytes = { image: 15, video: 50, audio: 20 }[kind] * 1024 * 1024;
    if (req.file.size > maxBytes) {
      return sendJson(res, { ok: false, code: 'TOO_LARGE', message: 'File exceeds size limit.' }, 413);
    }
    if (kind === 'image') {
      result = await analyzeImage(req.file.buffer, req.file.originalname, req.file.mimetype, lang, quota.left - 1);
    } else if (kind === 'video') {
      result = await analyzeVideo(req.file.buffer, req.file.originalname, req.file.mimetype, lang, quota.left - 1);
    } else {
      result = await analyzeAudio(req.file.buffer, req.file.originalname, req.file.mimetype, lang, quota.left - 1);
    }
  } else {
    return sendJson(res, { ok: false, message: 'Unsupported scan type.' }, 400);
  }

  if (result && result.error) {
    return sendJson(res, { ok: false, message: result.message }, result.error);
  }

  const leftAfter = consumeScan(quota.key, quota.ip, quota.used);
  result.scans_left_today = leftAfter;
  return sendJson(res, result, 200);
});

app.post('/api/chat', (req, res) => {
  const message = String(req.body?.message || '').trim();
  const lang = normalizeLang(req.body?.lang);
  if (!message) {
    return sendJson(res, { ok: false, message: 'Message is required.' }, 400);
  }
  return sendJson(res, { ok: true, reply: replyChat(message, lang) });
});

app.post('/api/feedback', (req, res) => {
  const rating = Number(req.body?.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return sendJson(res, { ok: false, message: 'Invalid rating.' }, 400);
  }
  feedbackLog.push({
    rating: Math.round(rating),
    comment: String(req.body?.comment || '').slice(0, 500),
    lang: normalizeLang(req.body?.lang),
    at: new Date().toISOString(),
  });
  if (feedbackLog.length > 200) feedbackLog.shift();
  return sendJson(res, { ok: true });
});

app.post('/api/pdf', (req, res) => {
  const pdf = generateScanPdf(req.body);
  res.status(200);
  applySecurityHeaders(res, 'no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="AgnyRon_report.pdf"');
  res.send(pdf);
});

app.use('/api', (_req, res) => {
  sendJson(res, { ok: false, message: 'API route not found.' }, 404);
});

app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return sendJson(res, { ok: false, code: 'TOO_LARGE', message: 'File is too large.' }, 413);
  }
  return sendJson(res, { ok: false, message: 'Server error while processing request.' }, 500);
});

app.use('/assets', (req, res, next) => {
  applySecurityHeaders(res, 'public, max-age=86400');
  next();
}, express.static(path.join(__dirname, 'public', 'assets')));

app.get('/img/:name.png', (req, res) => {
  const png = PNG_ICONS[req.params.name];
  if (!png) {
    return send(res, 'Not found', 'text/plain', 'no-store', 404);
  }
  return send(res, png, 'image/png', 'public, max-age=86400');
});

app.get('/img/:name.webp', (req, res) => {
  const svg = IMAGES[req.params.name];
  if (!svg) {
    return send(res, 'Not found', 'text/plain', 'no-store', 404);
  }
  return send(res, svg, 'image/svg+xml', 'public, max-age=86400');
});

app.get('/robots.txt', (_req, res) => {
  send(res, 'User-agent: *\nAllow: /\n', 'text/plain', 'public, max-age=3600');
});

app.get('*', (req, res) => {
  const entry = FILES[req.path];
  if (!entry) {
    return send(res, 'Not found', 'text/plain', 'no-store', 404);
  }
  const [filename, contentType, cacheControl] = entry;
  const filePath = path.join(SITE, filename);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      return send(res, 'Not found', 'text/plain', 'no-store', 404);
    }
    return send(res, data, contentType, cacheControl);
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AgnyRon server listening on http://0.0.0.0:${PORT}`);
});
