// Ligação ao servidor próprio. Oferece as mesmas chamadas que a sala do Claude, para o jogo não notar a diferença.
window.SalaPropria = () => new Promise(done => {
  if (!location.protocol.startsWith('http')) return done(null);
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
  const rooms = new Map(), watchers = new Set(); let ws, me = '', up = false, wait = 500, first = true;
  const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const edge = v => { if (up !== v) { up = v; watchers.forEach(f => f(v)); } };
  function room(name) {
    if (rooms.has(name)) return rooms.get(name).api;
    const R = { mine: {}, others: new Map(), subs: new Set(), snap: [], due: false };
    const self = () => ({ peer: me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: R.mine, updatedAt: Date.now() });
    R.fire = () => { R.snap = [self(), ...R.others.values()]; if (!R.due) { R.due = true; queueMicrotask(() => { R.due = false; R.subs.forEach(f => f({ peers: R.snap })); }); } };
    R.api = {
      name, peers: () => R.snap, connected: () => up,
      presence: async p => { const n = { ...R.mine }; for (const k in p) p[k] === null ? delete n[k] : n[k] = p[k]; R.mine = JSON.parse(JSON.stringify(n)); send({ t: 'p', r: name, d: R.mine }); R.fire(); },
      onPeers: f => { R.subs.add(f); queueMicrotask(() => f({ peers: R.snap })); return () => R.subs.delete(f); },
      onConnection: f => { watchers.add(f); queueMicrotask(() => f(up)); return () => watchers.delete(f); },
      leave: async () => { rooms.delete(name); send({ t: 'l', r: name }); }
    };
    rooms.set(name, R); R.fire(); send({ t: 'j', r: name, d: R.mine }); return R.api;
  }
  function open() {
    ws = window.Steam && window.Steam.remote ? window.Steam.socket() : new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); const w0 = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'h', k: key }));
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'h') { me = m.p; wait = 500; for (const [n, R] of rooms) { R.others.clear(); send({ t: 'j', r: n, d: R.mine }); R.fire(); } edge(true); if (first) { first = false; const l = room('lobby'); l.join = async n => room(n); done(l); } return; }
      const R = rooms.get(m.r); if (!R) return;
      if (m.t === 'p') R.others.set(m.p, { peer: m.p, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: m.d, updatedAt: Date.now() }); else if (m.t === 'l') R.others.delete(m.p);
      R.fire();
    };
    ws.onclose = () => { if (ws !== w0) return; edge(false); if (first) { first = false; done(null); return; } setTimeout(open, wait); wait = Math.min(8000, wait * 2); };
  }
  window.SalaReligar = () => { wait = 300; try { ws.close(); } catch { } }; // muda de ligação (mesa própria <-> mesa de um amigo pelo Steam)
  open();
});
