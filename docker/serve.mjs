import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {Record<string, string>} */
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

export function uiServer(apiUrl = '/api') {
  if (!/^(?:https?:\/\/|\/(?!\/))/.test(apiUrl) || /[\s\\?#]/.test(apiUrl)) {
    throw new Error('Invalid PUBLIC_CONSOLE_API_URL');
  }
  const api = new URL(apiUrl, 'https://local.invalid');
  if (api.username || api.password) throw new Error('Credentials are forbidden in PUBLIC_CONSOLE_API_URL');
  const config = { PUBLIC_CONSOLE_API_URL: apiUrl.replace(/\/$/, '') };
  const runtime = Buffer.from('window.__RUNTIME_ENV__ = ' + JSON.stringify(config) + ';');
  const root = fileURLToPath(new URL('../build/', import.meta.url));
  // Serve only the build manifest, never an arbitrary path derived from an HTTP request.
  const files = new Map();
  for (const entry of readdirSync(root, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files.set('/' + relative(root, path).replaceAll('\\', '/'), readFileSync(path));
  }
  files.set('/runtime-env.js', runtime);
  const html = files.get('/index.html').toString('utf8');
  const hashes = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .filter((match) => match[1])
    .map((match) => "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'");
  const csp = [
    "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
    "style-src 'self' 'unsafe-inline'", "script-src 'self' " + hashes.join(' '),
    "connect-src 'self'" + (apiUrl.startsWith('/') ? '' : ' ' + api.origin)
  ].join('; ');

  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let path = (req.url ?? '/').split('?', 1)[0];
    if (!files.has(path) && !extname(path) && !path.startsWith('/_app/')) path = '/index.html';
    const body = files.get(path);
    if (!body) {
      res.writeHead(404).end();
      return;
    }
    if (path.startsWith('/_app/immutable/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.writeHead(200, {
      'Content-Type': mime[extname(path)] ?? 'application/octet-stream',
      'Content-Length': body.length
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

if (import.meta.main) {
  uiServer(process.env.PUBLIC_CONSOLE_API_URL).listen(Number(process.env.PORT ?? 4173), process.env.HOST ?? '127.0.0.1');
}
