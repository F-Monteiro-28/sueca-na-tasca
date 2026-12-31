// Servidor da Sueca na tasca: serve o jogo e passa as mensagens entre os jogadores de cada mesa.
// Uso: node server.js [porta]
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { createHash } = require('crypto'), { WebSocketServer } = require('ws');
const PORT = +(process.argv[2] || process.env.PORT || 3000), ROOT = path.join(__dirname, 'jogo');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };

const server = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  const f = path.join(ROOT, p === '/' ? 'index.html' : p), type = TYPE[path.extname(f)];
  if (!f.startsWith(ROOT + path.sep) || !type || (q.method !== 'GET' && q.method !== 'HEAD')) { r.writeHead(404).end('Não encontrado'); return; }
  fs.readFile(f, (e, b) => {
    if (e) { r.writeHead(404).end('Não encontrado'); return; }
    const h = { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); let code = 200;
    if (m && (m[1] || m[2])) { // pedaços de um ficheiro, para a música poder andar para trás e repetir
      let i = m[1] ? +m[1] : Math.max(0, b.length - +m[2]), j = m[1] && m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1;
      if (i > j || i >= b.length) { r.writeHead(416, { 'Content-Range': 'bytes */' + b.length }).end(); return; }
      h['Content-Range'] = `bytes ${i}-${j}/${b.length}`; b = b.subarray(i, j + 1); code = 206;
    }
    h['Content-Length'] = b.length; r.writeHead(code, h); r.end(q.method === 'HEAD' ? undefined : b);
  });
});

// sala -> Map(jogador -> { ws, d }). Nada é guardado em disco.
const rooms = new Map(), NAME = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192, perMessageDeflate: false });
const tell = (name, from, msg) => { const s = JSON.stringify(msg); for (const [p, x] of rooms.get(name) || []) if (p !== from && x.ws.readyState === 1) x.ws.send(s); };
function leave(ws, name) { const R = rooms.get(name); ws.rooms.delete(name); if (!R || !R.get(ws.id) || R.get(ws.id).ws !== ws) return; R.delete(ws.id); tell(name, ws.id, { t: 'l', r: name, p: ws.id }); if (!R.size) rooms.delete(name); }

wss.on('connection', ws => {
  if (wss.clients.size > 400) { ws.close(1013); return; }
  Object.assign(ws, { id: '', rooms: new Set(), alive: true, n: 0 });
  ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => { });
  ws.on('close', () => { for (const n of [...ws.rooms]) leave(ws, n); });
  ws.on('message', raw => {
    if (++ws.n > 300) { ws.terminate(); return; }           // mais de 300 mensagens em 10 s
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'h') { if (!ws.id && typeof m.k === 'string' && m.k.length === 32) { ws.id = 'p' + createHash('sha256').update(m.k).digest('hex').slice(0, 16); ws.send(JSON.stringify({ t: 'h', p: ws.id })); } return; }
    if (!ws.id || !NAME.test(m.r)) return; const d = m.d && typeof m.d === 'object' ? m.d : {};
    if (m.t === 'j') {
      if (ws.rooms.size >= 4) return; if (!rooms.has(m.r)) rooms.set(m.r, new Map()); const R = rooms.get(m.r);
      for (const [p, x] of R) if (p !== ws.id) ws.send(JSON.stringify({ t: 'p', r: m.r, p, d: x.d }));
      R.set(ws.id, { ws, d }); ws.rooms.add(m.r); tell(m.r, ws.id, { t: 'p', r: m.r, p: ws.id, d });
    } else if (m.t === 'p' && ws.rooms.has(m.r)) { rooms.get(m.r).get(ws.id).d = d; tell(m.r, ws.id, { t: 'p', r: m.r, p: ws.id, d }); }
    else if (m.t === 'l' && ws.rooms.has(m.r)) leave(ws, m.r);
  });
});
setInterval(() => { for (const ws of wss.clients) { ws.n = 0; } }, 10000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);

server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORT} já está a ser usada. Experimenta: node server.js ${PORT + 1}` : e.message); process.exit(1); });
server.listen(PORT, () => {
  console.log('\n  Sueca na tasca está a correr.\n\n  Neste computador:   http://localhost:' + PORT);
  for (const l of Object.values(os.networkInterfaces())) for (const i of l) if (i.family === 'IPv4' && !i.internal) console.log('  Na tua rede:        http://' + i.address + ':' + PORT);
  console.log('\n  Deixa esta janela aberta enquanto jogam. Ctrl+C para parar.\n');
});
