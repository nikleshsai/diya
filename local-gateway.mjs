import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FRONTEND_DIST = path.join(__dirname, 'frontend', 'dist');
const ADMIN_DIST = path.join(__dirname, 'admin', 'dist');

const GATEWAY_PORT = Number(process.env.GATEWAY_PORT) || 8080;
const hasDistBuilds = fs.existsSync(FRONTEND_DIST) && fs.existsSync(ADMIN_DIST);
const GATEWAY_MODE = (
  process.env.GATEWAY_MODE ||
  (process.argv.includes('--proxy') ? 'proxy' : hasDistBuilds ? 'static' : 'proxy')
).toLowerCase(); // 'proxy' | 'static'
const FRONTEND_TARGET = new URL(process.env.FRONTEND_TARGET || 'http://localhost:5173');
const ADMIN_TARGET = new URL(process.env.ADMIN_TARGET || 'http://localhost:5174');
const BACKEND_TARGET = new URL(process.env.BACKEND_TARGET || 'http://localhost:5000');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
};

function proxyHttp(req, res, targetUrl) {
  const proxyReq = http.request(
    {
      hostname: targetUrl.hostname,
      port: Number(targetUrl.port),
      path: req.url,
      method: req.method,
      headers: {
        ...req.headers,
        host: targetUrl.host,
      },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          error: {
            code: 'GATEWAY_UPSTREAM_UNAVAILABLE',
            message: `Upstream ${targetUrl.origin} is unavailable: ${err.message}`,
          },
        })
      );
    }
  });

  req.pipe(proxyReq);
}

function serveStaticSpa(reqUrlPath, distDir, stripPrefix, res) {
  let cleanPath = decodeURIComponent(reqUrlPath.split('?')[0]);
  if (stripPrefix && cleanPath.startsWith(stripPrefix)) {
    cleanPath = cleanPath.slice(stripPrefix.length) || '/';
  }

  let filePath = path.join(distDir, cleanPath === '/' ? 'index.html' : cleanPath);
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = req.url || '/';

  if (url === '/admin') {
    res.writeHead(301, { Location: '/admin/' });
    res.end();
    return;
  }

  if (url === '/api' || url.startsWith('/api/')) {
    proxyHttp(req, res, BACKEND_TARGET);
    return;
  }

  if (GATEWAY_MODE === 'static') {
    if (url.startsWith('/admin/')) {
      serveStaticSpa(url, ADMIN_DIST, '/admin', res);
    } else {
      serveStaticSpa(url, FRONTEND_DIST, '', res);
    }
    return;
  }

  if (url.startsWith('/admin/')) {
    proxyHttp(req, res, ADMIN_TARGET);
    return;
  }

  proxyHttp(req, res, FRONTEND_TARGET);
});

server.on('upgrade', (req, socket, head) => {
  const url = req.url || '/';
  const target = url.startsWith('/admin') ? ADMIN_TARGET : FRONTEND_TARGET;
  const upstream = net.connect(Number(target.port), target.hostname, () => {
    const reqLines = [
      `${req.method} ${req.url} HTTP/${req.httpVersion}`,
      ...Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`),
      '',
      '',
    ].join('\r\n');
    upstream.write(reqLines);
    if (head.length > 0) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error', () => socket.destroy());
});

server.listen(GATEWAY_PORT, () => {
  console.log(`Diya Boutique local gateway (${GATEWAY_MODE} mode) listening on http://localhost:${GATEWAY_PORT}`);
  console.log(`  /       -> Customer Frontend`);
  console.log(`  /admin/ -> Admin Panel`);
  console.log(`  /api/*  -> Backend API (${BACKEND_TARGET.origin})`);
});
