import express from 'express';
import http from 'http';
import net from 'net';
import path from 'path';
import fs from 'fs';
import { spawn, ChildProcess } from 'child_process';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
// Avoid port 8000 (reserved by container control-plane-api)
const DJANGO_PORT = Number(process.env.DJANGO_PORT || 8001);
const DJANGO_HOST = '127.0.0.1';
const IS_PROD = process.env.NODE_ENV === 'production';

function findLocalPython(): string | null {
  const candidates = [
    path.join(__dirname, '.venv', 'bin', 'python'),
    '/tmp/mesam-venv/bin/python',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function startDjangoBackend(): ChildProcess {
  const localPy = findLocalPython();
  const bootstrapScript = `
set -e
PY_BIN=""
REQ_CHECK="import django, daphne, channels, rest_framework, openpyxl"
if [ -x "${path.join(__dirname, '.venv', 'bin', 'python')}" ] && "${path.join(__dirname, '.venv', 'bin', 'python')}" -c "$REQ_CHECK" >/dev/null 2>&1; then
  PY_BIN="${path.join(__dirname, '.venv', 'bin', 'python')}"
elif [ -x "/tmp/mesam-venv/bin/python" ] && "/tmp/mesam-venv/bin/python" -c "$REQ_CHECK" >/dev/null 2>&1; then
  PY_BIN="/tmp/mesam-venv/bin/python"
elif python3 -c "$REQ_CHECK" >/dev/null 2>&1; then
  PY_BIN="python3"
else
  echo "[django] Bootstrapping Python runtime in /tmp/mesam-venv..."
  if [ ! -x "/tmp/mesam-venv/bin/python" ]; then
    python3 -m venv --without-pip /tmp/mesam-venv
  fi
  if [ ! -x "/tmp/mesam-venv/bin/pip" ]; then
    curl -sS https://bootstrap.pypa.io/get-pip.py | /tmp/mesam-venv/bin/python
  fi
  /tmp/mesam-venv/bin/pip install -q -r requirements.txt
  PY_BIN="/tmp/mesam-venv/bin/python"
fi
"$PY_BIN" manage.py migrate --noinput
"$PY_BIN" manage.py seed_marketplace
exec "$PY_BIN" -m daphne -b ${DJANGO_HOST} -p ${DJANGO_PORT} mesam_backend.asgi:application
`;

  const child = spawn('bash', ['-lc', bootstrapScript], {
    cwd: __dirname,
    env: {
      ...process.env,
      PYTHONUNBUFFERED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (localPy) {
    console.log(`[django] Launching backend on ${DJANGO_HOST}:${DJANGO_PORT} using ${localPy}`);
  } else {
    console.log(`[django] Launching backend on ${DJANGO_HOST}:${DJANGO_PORT} (auto-checking Python deps)`);
  }

  child.stdout?.on('data', (chunk) => {
    process.stdout.write(`[django] ${chunk}`);
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[django] ${chunk}`);
  });
  child.on('exit', (code) => {
    console.warn(`[django] backend process exited with code ${code}`);
  });

  return child;
}

function collectRequestBody(req: express.Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function forwardBufferedRequest(
  req: express.Request,
  res: express.Response,
  body: Buffer,
  attempt = 0
) {
  const headers: http.OutgoingHttpHeaders = {
    ...req.headers,
    host: `${DJANGO_HOST}:${DJANGO_PORT}`,
  };
  if (body.length > 0) {
    headers['content-length'] = String(body.length);
  }

  const proxyReq = http.request(
    {
      hostname: DJANGO_HOST,
      port: DJANGO_PORT,
      path: req.originalUrl,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('error', (err) => {
    if ((err as NodeJS.ErrnoException).code === 'ECONNREFUSED' && attempt < 20) {
      setTimeout(() => forwardBufferedRequest(req, res, body, attempt + 1), 300);
      return;
    }
    if (!res.headersSent) {
      res.status(503).json({
        error: 'Django backend is initializing. Please retry in a moment.',
      });
    }
  });

  if (body.length > 0) {
    proxyReq.write(body);
  }
  proxyReq.end();
}

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);

  const djangoChild = startDjangoBackend();

  const cleanup = () => {
    if (!djangoChild.killed) {
      djangoChild.kill('SIGTERM');
    }
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', cleanup);

  app.use((req, res, next) => {
    if (
      req.originalUrl.startsWith('/api/') ||
      req.originalUrl === '/api' ||
      req.originalUrl.startsWith('/django-admin/') ||
      req.originalUrl === '/django-admin' ||
      req.originalUrl.startsWith('/django-static/')
    ) {
      collectRequestBody(req)
        .then((body) => forwardBufferedRequest(req, res, body))
        .catch(() => {
          if (!res.headersSent) {
            res.status(400).json({ error: 'Invalid request stream.' });
          }
        });
      return;
    }
    next();
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        allowedHosts: true,
        ws: {
          server,
          path: '/__vite_hmr',
          ...(process.env.VITE_HMR_HOST ? { host: process.env.VITE_HMR_HOST } : {}),
          ...(process.env.VITE_HMR_PROTOCOL ? { protocol: process.env.VITE_HMR_PROTOCOL } : {}),
          ...(process.env.VITE_HMR_CLIENT_PORT
            ? { clientPort: Number(process.env.VITE_HMR_CLIENT_PORT) }
            : {}),
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.on('upgrade', (req, socket, head) => {
    const reqUrl = req.url || '';
    const wsProtocol = req.headers['sec-websocket-protocol'];

    // Let Vite's WebSocket server handle its own HMR / ping upgrade requests
    if (
      reqUrl.startsWith('/__vite_hmr') ||
      wsProtocol === 'vite-hmr' ||
      wsProtocol === 'vite-ping'
    ) {
      return;
    }

    if (!reqUrl.startsWith('/ws/')) {
      socket.destroy();
      return;
    }

    const upstream = net.connect(DJANGO_PORT, DJANGO_HOST, () => {
      const headerLines: string[] = [`${req.method || 'GET'} ${reqUrl} HTTP/${req.httpVersion || '1.1'}`];
      const rawHeaders = req.rawHeaders || [];
      for (let i = 0; i < rawHeaders.length; i += 2) {
        const key = rawHeaders[i];
        const val = rawHeaders[i + 1] ?? '';
        if (key.toLowerCase() === 'host') {
          headerLines.push(`Host: ${DJANGO_HOST}:${DJANGO_PORT}`);
        } else {
          headerLines.push(`${key}: ${val}`);
        }
      }
      upstream.write(headerLines.join('\r\n') + '\r\n\r\n');
      if (head && head.length > 0) {
        upstream.write(head);
      }
      socket.pipe(upstream);
      upstream.pipe(socket);
    });

    upstream.on('error', () => {
      socket.destroy();
    });
    socket.on('error', () => {
      upstream.destroy();
    });
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    cleanup();
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Mesam Enterprises server listening on http://0.0.0.0:${PORT} (Vite WS /__vite_hmr + Daphne WS /ws/* -> ${DJANGO_HOST}:${DJANGO_PORT})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
