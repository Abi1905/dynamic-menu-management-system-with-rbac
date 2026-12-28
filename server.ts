import express from 'express';
import http from 'http';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Spawn Python Flask backend
let flaskProcess: any = null;
function startFlask() {
  console.log('[Server] Spawning Python Flask backend on port 5001...');
  flaskProcess = spawn('python3', ['backend/run.py'], {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, FLASK_PORT: '5001' },
  });

  flaskProcess.on('exit', (code: number) => {
    console.log(`[Server] Python Flask process exited with code ${code}.`);
    // Restart if unexpected exit
    if (code !== 0) {
      setTimeout(startFlask, 2000);
    }
  });
}

// Start Flask process
startFlask();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Reverse proxy all /api requests to Flask backend on port 5001
  app.use('/api', (req, res) => {
    const options = {
      hostname: '127.0.0.1',
      port: 5001,
      path: req.originalUrl,
      method: req.method,
      headers: {
        ...req.headers,
        host: '127.0.0.1:5001',
      },
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', (err) => {
      console.error('[Express Proxy Error]:', err.message);
      if (!res.headersSent) {
        res.status(502).json({
          success: false,
          error: 'Flask backend is initializing, please retry in a moment.',
        });
      }
    });

    req.pipe(proxyReq, { end: true });
  });

  // Mount Vite development middlewares
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Dynamic Menu RBAC Application running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
