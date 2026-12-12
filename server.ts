import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import type { ProxyCodec, UvProxyConfig } from './src/types/os.ts';
import {
  DEFAULT_UV_PROXY_CONFIG,
  decodeUvUrl,
  rewriteHtmlForProxy,
} from './src/utils/uvCodec.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let activeProxyConfig: UvProxyConfig = { ...DEFAULT_UV_PROXY_CONFIG };

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower === 'metadata.google.internal' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildBridgeHtml(options: {
  targetUrl: string;
  codec: ProxyCodec;
  statusLabel: string;
  message: string;
  youtubeEmbedId?: string | null;
}) {
  const safeUrl = escapeHtml(options.targetUrl);
  const safeStatus = escapeHtml(options.statusLabel);
  const safeMsg = escapeHtml(options.message);

  const ytSection = options.youtubeEmbedId
    ? `<div class="player-wrap">
         <iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(options.youtubeEmbedId)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
       </div>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Ultraviolet Proxy · ${safeUrl}</title>
  <style>
    body { margin:0; font-family: "Segoe UI", system-ui, sans-serif; background:#f3f6fb; color:#0f172a; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:24px; box-sizing:border-box; }
    .card { width:100%; max-width:680px; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:28px; box-shadow:0 12px 32px rgba(15,23,42,0.08); }
    .kicker { font-size:12px; font-weight:600; color:#0067C0; margin-bottom:6px; }
    h1 { margin:0 0 8px; font-size:20px; font-weight:700; }
    p { margin:0 0 16px; font-size:13px; line-height:1.55; color:#475569; }
    .url-box { background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px; font-family: ui-monospace, monospace; font-size:12px; word-break:break-all; color:#1e293b; margin-bottom:18px; }
    .actions { display:flex; flex-wrap:wrap; gap:10px; }
    .btn { display:inline-flex; align-items:center; justify-content:center; padding:9px 16px; border-radius:6px; font-size:13px; font-weight:600; text-decoration:none; cursor:pointer; border:1px solid transparent; }
    .btn-primary { background:#0067C0; color:#fff; }
    .btn-secondary { background:#fff; color:#0f172a; border-color:#cbd5e1; }
    .player-wrap { position:relative; width:100%; padding-top:56.25%; margin-bottom:18px; border-radius:8px; overflow:hidden; background:#000; }
    .player-wrap iframe { position:absolute; inset:0; width:100%; height:100%; border:0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="kicker">Ultraviolet Proxy (${escapeHtml(options.codec.toUpperCase())}) · ${safeStatus}</div>
    <h1>${options.youtubeEmbedId ? 'YouTube Player Bridge' : 'Protected External Web Portal'}</h1>
    <p>${safeMsg}</p>
    ${ytSection}
    <div class="url-box">${safeUrl}</div>
    <div class="actions">
      <a class="btn btn-primary" href="${safeUrl}" target="_blank" rel="noopener noreferrer">Open Target URL Directly</a>
      <button class="btn btn-secondary" type="button" onclick="window.location.reload()">Retry via Ultraviolet</button>
    </div>
  </div>
</body>
</html>`;
}

function extractYoutubeVideoId(urlStr: string): string | null {
  try {
    const u = new URL(urlStr);
    if (u.hostname.includes('youtube.com')) {
      return u.searchParams.get('v');
    }
    if (u.hostname === 'youtu.be') {
      return u.pathname.replace(/^\//, '') || null;
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '64kb' }));

  app.get(['/api/uv/config', '/proxy.json'], (_req, res) => {
    res.json(activeProxyConfig);
  });

  app.post('/api/uv/config', (req, res) => {
    const body = req.body as Partial<UvProxyConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid config payload' });
      return;
    }
    const codec: ProxyCodec =
      body.codec === 'plain' || body.codec === 'base64' ? body.codec : 'xor';
    activeProxyConfig = {
      prefix:
        typeof body.prefix === 'string' && body.prefix.startsWith('/')
          ? body.prefix.slice(0, 120)
          : DEFAULT_UV_PROXY_CONFIG.prefix,
      bare: DEFAULT_UV_PROXY_CONFIG.bare,
      codec,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : true,
      stripFrameHeaders:
        typeof body.stripFrameHeaders === 'boolean' ? body.stripFrameHeaders : true,
      searchEngine:
        typeof body.searchEngine === 'string' && body.searchEngine.length <= 256
          ? body.searchEngine
          : DEFAULT_UV_PROXY_CONFIG.searchEngine,
    };
    res.json(activeProxyConfig);
  });

  app.get('/api/uv/bare/', (_req, res) => {
    res.json({
      versions: ['v3'],
      language: 'NodeJS',
      project: { name: 'Ultraviolet-Bare', version: '3.0.0' },
    });
  });

  app.get('/api/uv/service/:codec/*', async (req, res) => {
    const rawCodec = req.params.codec;
    const codec: ProxyCodec =
      rawCodec === 'plain' || rawCodec === 'base64' ? rawCodec : 'xor';
    const prefixToken = `/api/uv/service/${rawCodec}/`;
    const pathOnly = req.originalUrl.split('?')[0];
    const idx = pathOnly.indexOf(prefixToken);
    const rawEncoded = idx >= 0 ? pathOnly.slice(idx + prefixToken.length) : '';
    const decodedUrl = decodeUvUrl(rawEncoded, codec);

    let parsed: URL;
    try {
      parsed = new URL(decodedUrl);
    } catch {
      res.status(400).send('Invalid proxied URL');
      return;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      res.status(403).send('Unsupported protocol');
      return;
    }

    if (isBlockedHostname(parsed.hostname)) {
      res.status(403).send('Target host is restricted');
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const upstream = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timer);

      const finalUrl = upstream.url || parsed.toString();
      const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';

      // If Google Workspace SSO login wall intercepts the server request, render a helpful Ultraviolet bridge
      if (finalUrl.includes('accounts.google.com') || finalUrl.includes('ServiceLogin')) {
        res.status(200).type('text/html').send(
          buildBridgeHtml({
            targetUrl: parsed.toString(),
            codec,
            statusLabel: 'Organization Sign-In Required',
            message:
              'This Google Sites page requires your browser session authentication (authuser=1). Open it directly in a new tab with your signed-in browser profile, or retry once signed in.',
          }),
        );
        return;
      }

      if (contentType.includes('text/html')) {
        const html = await upstream.text();

        // Check if YouTube returned a consent/bot wall or empty shell
        const ytId = extractYoutubeVideoId(parsed.toString());
        if (
          parsed.hostname.includes('youtube.com') &&
          (upstream.status >= 400 || html.includes('consent.youtube.com'))
        ) {
          res.status(200).type('text/html').send(
            buildBridgeHtml({
              targetUrl: parsed.toString(),
              codec,
              statusLabel: `HTTP ${upstream.status}`,
              message:
                'YouTube requested browser verification for server-side proxy fetching. Use the direct launch button or watch embedded videos below.',
              youtubeEmbedId: ytId,
            }),
          );
          return;
        }

        const rewritten = rewriteHtmlForProxy(
          html,
          finalUrl,
          activeProxyConfig.prefix,
          codec,
        );
        res.status(upstream.status).type('text/html; charset=utf-8').send(rewritten);
        return;
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status).type(contentType).send(buffer);
    } catch (error) {
      clearTimeout(timer);
      const ytId = extractYoutubeVideoId(parsed.toString());
      res.status(200).type('text/html').send(
        buildBridgeHtml({
          targetUrl: parsed.toString(),
          codec,
          statusLabel: 'Upstream Unreachable',
          message:
            error instanceof Error
              ? `Ultraviolet could not reach the upstream server directly (${error.message}). You can launch the target URL directly in a browser tab.`
              : 'Ultraviolet could not reach the upstream server directly.',
          youtubeEmbedId: ytId,
        }),
      );
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  // Real-time ??? device link WebSocket server on /api/link/ws (same port 3000)
  interface LinkRoom {
    code: string;
    host: WebSocket;
    guest: WebSocket | null;
    createdAt: number;
  }

  const linkRooms = new Map<string, LinkRoom>();
  const socketMembership = new Map<WebSocket, { code: string; role: 'host' | 'guest' }>();
  const linkWss = new WebSocketServer({ noServer: true });

  const sendJson = (ws: WebSocket | null | undefined, payload: unknown) => {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore closed socket writes
    }
  };

  const cleanupSocketFromRoom = (ws: WebSocket) => {
    const member = socketMembership.get(ws);
    if (!member) return;
    socketMembership.delete(ws);

    const room = linkRooms.get(member.code);
    if (!room) return;

    const peer = member.role === 'host' ? room.guest : room.host;
    if (peer && peer.readyState === 1) {
      socketMembership.delete(peer);
      sendJson(peer, { type: 'peer-disconnected' });
    }
    linkRooms.delete(member.code);
  };

  const generateUniqueRoomCode = (): string => {
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const candidate = String(Math.floor(100000 + Math.random() * 900000));
      if (!linkRooms.has(candidate)) return candidate;
    }
    return `${Date.now().toString(36).toUpperCase().slice(-6)}`;
  };

  linkWss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'create-code') {
        cleanupSocketFromRoom(ws);
        const code = generateUniqueRoomCode();
        linkRooms.set(code, { code, host: ws, guest: null, createdAt: Date.now() });
        socketMembership.set(ws, { code, role: 'host' });
        sendJson(ws, { type: 'code-created', code });
        return;
      }

      if (type === 'join-code') {
        if (msg.isLaptop !== true) {
          sendJson(ws, {
            type: 'join-error',
            error: 'Use Code is only supported on a laptop or desktop computer.',
          });
          return;
        }
        const rawCode = typeof msg.code === 'string' ? msg.code : '';
        const code = rawCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12);
        const room = linkRooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'join-error', error: 'Code not found. Check the code and try again.' });
          return;
        }
        if (room.host === ws) {
          sendJson(ws, {
            type: 'join-error',
            error: 'Enter this code on another laptop — not the device that created it.',
          });
          return;
        }
        if (room.guest && room.guest.readyState === 1) {
          sendJson(ws, { type: 'join-error', error: 'This code is already linked to another laptop.' });
          return;
        }

        cleanupSocketFromRoom(ws);
        room.guest = ws;
        socketMembership.set(ws, { code, role: 'guest' });
        sendJson(room.host, { type: 'paired', code, role: 'host' });
        sendJson(room.guest, { type: 'paired', code, role: 'guest' });
        return;
      }

      if (type === 'disconnect-link') {
        cleanupSocketFromRoom(ws);
        return;
      }

      const member = socketMembership.get(ws);
      if (!member) return;
      const room = linkRooms.get(member.code);
      if (!room) return;
      const peer = member.role === 'host' ? room.guest : room.host;
      if (!peer || peer.readyState !== 1) return;

      if (type === 'cursor:move') {
        const xPct = typeof msg.xPct === 'number' ? Math.max(0, Math.min(1, msg.xPct)) : 0.5;
        const yPct = typeof msg.yPct === 'number' ? Math.max(0, Math.min(1, msg.yPct)) : 0.5;
        sendJson(peer, { type: 'cursor:move', xPct, yPct, active: Boolean(msg.active) });
        return;
      }

      if (type === 'cursor:click') {
        const xPct = typeof msg.xPct === 'number' ? Math.max(0, Math.min(1, msg.xPct)) : 0.5;
        const yPct = typeof msg.yPct === 'number' ? Math.max(0, Math.min(1, msg.yPct)) : 0.5;
        sendJson(peer, { type: 'cursor:click', xPct, yPct });
        return;
      }

      if (type === 'keyboard:mode') {
        const initialText =
          typeof msg.initialText === 'string' ? msg.initialText.slice(0, 500) : undefined;
        sendJson(peer, {
          type: 'keyboard:mode',
          active: Boolean(msg.active),
          ...(initialText !== undefined ? { initialText } : {}),
        });
        return;
      }

      if (type === 'keyboard:key') {
        if (typeof msg.key !== 'string' || typeof msg.code !== 'string') return;
        sendJson(peer, {
          type: 'keyboard:key',
          key: msg.key.slice(0, 32),
          code: msg.code.slice(0, 32),
        });
        return;
      }

      if (type === 'popup:message') {
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 240) : '';
        if (!text) return;
        sendJson(peer, { type: 'popup:message', text });
      }
    });

    ws.on('close', () => {
      cleanupSocketFromRoom(ws);
    });
  });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      if (parsed.pathname === '/api/link/ws') {
        linkWss.handleUpgrade(req, socket, head, (ws) => {
          linkWss.emit('connection', ws, req);
        });
      }
    } catch {
      // Ignore malformed upgrade URLs
    }
  });

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Windows 11 Web Desktop + Ultraviolet server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
