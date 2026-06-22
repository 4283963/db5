import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { MSG, ERR, safeParse } from '../shared/protocol.js';
import { SessionManager } from './session.js';
import { transition, getInitPayload, rest } from './stateMachine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.resolve(__dirname, '../client');
const SHARED_DIR = path.resolve(__dirname, '../shared');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function serveStatic(req, res) {
  let urlPath = req.url ? req.url.split('?')[0] : '/';
  if (urlPath === '/') urlPath = '/index.html';
  let baseDir;
  let relPath = urlPath;
  if (urlPath.startsWith('/shared/')) {
    baseDir = SHARED_DIR;
    relPath = urlPath.slice('/shared'.length);
  } else {
    baseDir = CLIENT_DIR;
  }
  const filePath = path.resolve(baseDir, '.' + relPath);
  if (filePath !== baseDir && !filePath.startsWith(baseDir + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

function isPrivateIp(host) {
  return /^10\.\d+\.\d+\.\d+$/.test(host)
    || /^192\.168\.\d+\.\d+$/.test(host)
    || /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  if (LOCAL_HOSTS.has(host) || isPrivateIp(host)) return true;
  const reqHost = req.headers.host || '';
  const originHostPort = origin.replace(/^https?:\/\//, '');
  return originHostPort === reqHost;
}

const server = http.createServer(serveStatic);
const wss = new WebSocketServer({
  server,
  verifyClient: (info, cb) => {
    if (originAllowed(info.req)) cb(true);
    else cb(false, 403, 'Forbidden origin');
  }
});

const sessions = new SessionManager();
const wsToSession = new Map();

function send(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

wss.on('connection', (ws) => {
  const session = sessions.create();
  wsToSession.set(ws, session);
  console.log(`[ws] connect ${session.id} (online ${wsToSession.size})`);

  ws.on('message', (raw) => {
    const data = safeParse(raw.toString());
    if (!data) {
      send(ws, { type: 'error', code: ERR.PARSE, message: '消息解析失败' });
      return;
    }
    switch (data.type) {
      case MSG.HELLO:
        send(ws, getInitPayload(session));
        break;
      case MSG.CHOOSE: {
        if (typeof data.choiceIndex !== 'number' || !Number.isFinite(data.choiceIndex)) {
          send(ws, { type: 'error', code: ERR.BAD_CHOICE, message: '无效的选项', actionPoints: session.actionPoints });
          break;
        }
        const result = transition(session, data.choiceIndex);
        send(ws, result);
        break;
      }
      case MSG.REST:
        send(ws, rest(session));
        break;
      case MSG.HEARTBEAT:
        send(ws, { type: MSG.HEARTBEAT });
        break;
      default:
        send(ws, { type: 'error', code: ERR.PARSE, message: '未知消息' });
        break;
    }
  });

  ws.on('close', () => {
    const s = wsToSession.get(ws);
    if (s) sessions.remove(s.id);
    wsToSession.delete(ws);
    console.log(`[ws] disconnect ${s ? s.id : '?'} (online ${wsToSession.size})`);
  });
});

const PORT = process.env.PORT || 8099;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
