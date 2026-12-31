// Só faz alguma coisa dentro do programa do Steam (onde existe window.SteamBridge). No browser este ficheiro não muda nada.
(() => {
  const B = window.SteamBridge; if (!B) return;
  let cur = null;
  const S = window.Steam = {
    ok: false, err: '', name: '', remote: false, lobby: '',
    // "Tomada" com o mesmo feitio de um WebSocket, mas que fala com o dono da mesa pelo Steam
    socket() {
      const s = { readyState: 0, send: d => { if (s.readyState === 1) B.send(String(d)); }, close() { if (s.readyState > 1) return; s.readyState = 3; if (cur === s) { cur = null; B.close(); } queueMicrotask(() => s.onclose && s.onclose({})); } };
      cur = s; B.open(); queueMicrotask(() => { if (cur === s) { s.readyState = 1; s.onopen && s.onopen({}); } }); return s;
    },
    async host(code) { const r = await B.host(code); S.lobby = r.id || ''; return r; },
    async join(id) { const r = await B.join(String(id).trim()); if (r.err) return r; S.remote = true; S.lobby = String(id).trim(); window.SalaReligar && window.SalaReligar(); return r; },
    async local() { if (S.remote) { S.remote = false; window.SalaReligar && window.SalaReligar(); await new Promise(r => setTimeout(r, 1200)); } },
    leave() { B.leave(); S.lobby = ''; if (S.remote) { S.remote = false; window.SalaReligar && window.SalaReligar(); } },
    invite: () => B.invite(), onInvited: f => B.onInvited(f)
  };
  B.onMsg(d => { if (cur && cur.readyState === 1 && cur.onmessage) cur.onmessage({ data: d }); });
  B.onDown(() => { const s = cur; if (s) { cur = null; s.readyState = 3; s.onclose && s.onclose({}); } if (S.remote && S.caiu) S.caiu(); });
  S.pronto = B.info().then(i => { S.ok = !!i.ok; S.err = i.err || ''; S.name = i.name || ''; return S; });
})();
