// Ecrãs, jogo local e jogo online.
// Online: quem cria a mesa é o anfitrião e corre o jogo; os outros enviam a sua jogada e recebem o estado da mesa.
// Tudo passa pela "presença" da sala, e cada mão vai cifrada só para o dono.
{
  const ST = window.Steam || null; let stBusy = false, stErr = ''; let nVazas = -1, dVazas = -1; // só existe dentro do programa do Steam
  const OWN = !window.claude;  // servida por um servidor próprio, fora do Claude
  const PAGE = OWN ? '' : 'https://claude.ai/artifact/U9EFEU5jxMfGb3tC6NVnMb';  // ligação pública desta página, para os convites
  const E = window.Sueca, C = window.Cena, $ = id => document.getElementById(id);
  const store = (k, v, s = localStorage) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); v === null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'bcdfghjkmnpqrstvwxyz'[x % 20]).join('');
  const clean = (s, n = 14) => String(s ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, n);
  const int = (x, n) => Number.isInteger(x) && x >= 0 && x < n ? x : 0;
  const LV = ['Fácil', 'Médio', 'Difícil'], FR = ['Boa jogada!', 'Eh pá…', 'Toma lá!', 'Anda, joga!', 'Que sorte!', 'Mais uma?', 'Toma lá, embrulha!', 'Chora, chora!', 'Até dói…', 'É para hoje?', 'Isso é que é jogar?', 'Paga a rodada!'];
  // cada boca tem o seu gesto na mesa
  const GESTO = { 'Toma lá!': 'goza', 'Toma lá, embrulha!': 'goza', 'Vai buscar!': 'goza', 'Isso é que é jogar?': 'goza', 'Aprende que é de graça!': 'goza', 'Batoteiro!': 'goza', 'Trunfo, meu menino!': 'bate', 'Cortei!': 'bate', 'Trunfo!': 'bate', 'Essa é minha!': 'bate',
    'Chora, chora!': 'ri', 'Rica vaza!': 'ri', 'Venha a mim!': 'ri', 'Obrigadinho!': 'ri', 'Paga a rodada!': 'ri', 'Bandeira! Nem cheiraram!': 'ri', 'Mais uma?': 'ri',
    'Até dói…': 'chora', 'Eh pá…': 'chora', 'Ó parceiro…': 'chora', 'Assim não dá!': 'chora', 'Que sorte!': 'nao', 'Sorte de principiante!': 'nao', 'Isto está viciado!': 'nao', 'Para a próxima há mais…': 'nao',
    'Anda, joga!': 'mesa', 'É para hoje?': 'mesa', 'Anda lá, que o tasco fecha!': 'mesa', 'Joga, homem!': 'mesa', 'Renúncia!': 'mesa' };
  const prof = Object.assign({ n: '', p: Math.random() * 6 | 0, c: Math.random() * 6 | 0, lv: 1, pano: 1, gfx: null, natal: null, pts: true, som: true, fps: false }, store('sueca.prof'));
  let pid = store('sueca.pid', undefined, sessionStorage) || 'j' + rid(9); store('sueca.pid', pid, sessionStorage);
  let mode = 'home', G = null, st = null, hand0 = [], code = '', hint = null, tm = 0, sceneOn = false, bubbles = [null, null, null, null], shownRes = 0, cam = 0;
  const saveProf = () => store('sueca.prof', prof), myName = () => clean(prof.n) || C.PEOPLE[prof.p];

  saveProf();

  // ---------- som ----------
  // sons curtos e abafados: 'carta' = papel na toalha, 'toque' = nó dos dedos na madeira, 'entra' = duas notas baixas
  let ac; const note = (hz, to, t, len, vol) => { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = 'sine'; o.frequency.setValueAtTime(hz, n); o.frequency.exponentialRampToValueAtTime(to, n + len); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + len); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + len + .02); };
  const snd = k => {
    const v = (prof.vol ?? 60) / 100; if (!prof.som || !ac || !v) return;
    if (k === 'toque') return note(190, 120, 0, .07, .05 * v); if (k === 'entra') { note(330, 328, 0, .22, .04 * v); return note(440, 438, .11, .3, .04 * v); }
    // carta: um sopro curto de papel, com entrada e saída suaves e sem pancada
    if (k === 'autoclismo') { const n = ac.sampleRate * 2.2 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * .5; d[i] = y * Math.min(1, t / .04) * (1 - t) ** 1.6 * (1 + .35 * Math.sin(t * 90)); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime; s.buffer = b; f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(2600, t0); f.frequency.exponentialRampToValueAtTime(260, t0 + 2); g.gain.value = .42 * v; s.connect(f).connect(g).connect(ac.destination); s.start(); note(150, 55, 1.2, .8, .16 * v); return; }
    const forte = k === 'paulada'; if (forte) { note(120, 44, 0, .24, .55 * v); note(260, 90, 0, .07, .22 * v); }
    const len = k === 'mistura' ? .36 : .12, n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let y = 0;
    for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * .35; d[i] = y * Math.sin(Math.PI * Math.min(1, t / .3) / 2) ** 2 * (1 - t) ** 2.5; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 780 + Math.random() * 140; f.Q.value = .5; g.gain.value = (forte ? .32 : k === 'dar' ? .05 : k === 'mistura' ? .09 : .1) * v; if (forte) { f.frequency.value = 420; f.Q.value = .35; } s.connect(f).connect(g).connect(ac.destination); s.start();
  };

  const somOn = () => { try { ac = ac || new AudioContext(); ac.resume(); Musica.start(ac); } catch { } };
  addEventListener('pointerdown', somOn, { capture: true }); addEventListener('keydown', somOn, { capture: true });
  // O browser só deixa tocar som depois de um clique: se a música não puder arrancar sozinha, a tasca abre com uma porta de entrada.
  function porta() {
    try { ac = ac || new AudioContext(); } catch { return; }
    if (ac.state === 'running' || navigator.webdriver) { somOn(); return; }
    const p = $('porta'); p.hidden = false; $('entrar0').focus(); $('entrar0').onclick = () => { somOn(); p.hidden = true; };
  }

  // ---------- pessoas ----------
  const human = (id, n, p, c, a) => ({ id, n, p, c, a: C.avOk(a), bot: false });
  function bot(s, seats) { const used = seats.filter(Boolean).map(x => x.p); let p = [0, 5, 2, 1, 4, 3].slice(s).concat([0, 5, 2, 1, 4, 3]).find(x => !used.includes(x)) ?? s; const cs = seats.filter(Boolean).map(x => x.c); return { id: 'b' + s, n: C.PEOPLE[p], p, c: [[1, 0, 3, 5, 4, 2][p], 0, 1, 2, 3, 4, 5].find(c => !cs.includes(c)), a: ['0000000', '0000031', '0000022', '0000003'][s] || '0000000', bot: true }; }
  const fill = seats => { for (let s = 0; s < 4; s++) if (!seats[s]) seats[s] = bot(s, seats); };

  // ---------- estado visto por este jogador ----------
  const mySeat = seats => seats.findIndex(x => x && x.id === pid);
  function view() {
    const X = mode === 'client' ? st : G; if (!X) return null;
    const me = mySeat(X.seats), v = { ...X, me, res: X.res };
    v.hand = mode === 'client' ? hand0.filter(c => !X.h.includes(c)) : me >= 0 ? G.hands[me] : [];
    v.hand = v.hand.slice().sort((a, b) => ORD(X.trump, a) - ORD(X.trump, b));
    v.myTurn = !(sceneOn && C.dealing()) && X.phase === 'play' && X.turn === me && v.hand.length > 0 && sent !== key(X);
    v.legal = v.myTurn ? E.legal(v.hand, X.trick) : [];
    v.win = X.phase === 'show' ? E.winner(X.trick, E.suit(X.trump)).s : null;
    const inT = new Set(X.trick.map(x => x.s)), left = 10 - X.wt.length; v.counts = [0, 1, 2, 3].map(s => X.phase === 'count' || X.phase === 'lobby' || X.phase === 'dar' ? 0 : left - (inT.has(s) ? 1 : 0));
    v.hint = hint; return v;
  }
  const key = X => X.deal * 100 + X.h.length;
  let sent = -1;
  const ORD = (t, c) => { const s = E.suit(c), k = [0, 1, 2, 3].map(i => (E.suit(t) + 1 + i) % 4); return k.indexOf(s) * 10 + E.rank(c); }; // trunfos à direita

  // ---------- desenho ----------
  let lastH = 0, lastDeal = -1; C.onDeal = k => snd(k); C.onLand = () => snd('carta'); C.onSlam = () => snd('paulada');
  // Paulada na mesa: quem corta, ou ganha a vaza com uma carta gorda, bate com a carta como nos cafés
  C.isSlam = (c, s, v) => { try { const i = v.trick.findIndex(x => x.c === c); if (i < 1) return false; const part = v.trick.slice(0, i + 1), tr = E.suit(v.trump), w = E.winner(part, tr); if (w.s !== s) return false; const pot = part.reduce((a, x) => a + E.pts(x.c), 0); return (E.suit(c) === tr && E.suit(part[0].c) !== tr && pot >= 4) || (E.pts(c) >= 10 && pot >= 15); } catch { return false; } }; C.onDealt = () => render(); C.onStage = () => render(); C.onTrump = c => anuncia(c);
  function anuncia(c) { const a = $('anuncio'), s = E.suit(c); a.replaceChildren(Baralho.face(c)); const d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('span'); h.textContent = 'Trunfo: ' + E.SNAME[s]; p.textContent = E.name(c); d.append(h, p); a.append(d); a.hidden = false; clearTimeout(anuncia.t); anuncia.t = setTimeout(() => { a.hidden = true; }, 2600); snd('entra'); }
  function render() {
    let v = view(); const X = mode === 'client' ? st : G, inGame = !!X && X.phase !== 'lobby' && v.me >= 0;
    $('inicio').hidden = mode !== 'home'; $('lobby').hidden = mode === 'home' || inGame || mode === 'solo'; $('hud').hidden = !inGame;
    if (sceneOn) {
      C.mode(mode === 'home' ? 'home' : inGame ? 'game' : 'lobby', inGame ? v.me : 0);
      const L = []; if (X) X.seats.forEach((x, s) => x && L.push({ id: x.id, p: x.p, c: x.c, a: x.a, seat: s })); else if (mode === 'home') { L.push({ id: pid, p: prof.p, c: prof.c, a: prof.a, seat: null }); }
      if (mode === 'home') { const b = [{ p: prof.p, c: prof.c }]; for (const s of [1, 2, 3]) { b[s] = bot(s, b); L.push({ ...b[s], seat: s }); } } else if (!X) L.push({ id: pid, p: prof.p, c: prof.c, a: prof.a, seat: null });
      vigia(X); C.people(L, first); first = false; if (inGame && !X.h.length && (X.phase === 'dar' || X.phase === 'play') && lastDeal !== X.deal) { const novo = lastDeal < 0; lastDeal = X.deal; C.sync(v); C.ritual(X.dealer, novo); v = view(); } if (!inGame) lastDeal = -1; else lastDeal = X.deal; if (inGame && X.phase === 'play' && C.dealing()) C.give(X.how, X.trump); C.sync(inGame ? v : null);
      C.offset(0, !inGame && mode !== 'home' ? -innerHeight * .2 : 0);
    }
    Musica.vol(prof.som ? (prof.mus ?? 15) / 100 : 0); Musica.on(!inGame);
    if (mode === 'home') home(); else if (!inGame) lobby(X, v); else hud(X, v);
    if (!inGame) { $('conta').hidden = $('escolha').hidden = $('anuncio').hidden = true; }
    lastH = X ? X.h.length : 0; tags(X, inGame, v);
  }
  let first = true, tela = 'menu', drawn = '';
  function press(box, i) { [...box.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
  // menu: um leque de cartas; cada carta é uma opção
  const MENU = { menu: [[9, 'Jogar sozinho', () => go('solo'), 'solo'], [17, 'Com amigos', () => go('amigos'), 'amigos'], [25, 'Continuar jogo', () => { const g = store('sueca.solo'); g && startSolo(g); }, 'continuar'], [36, 'Opções', () => go('opcoes'), 'opcoes']],
    solo: LV.map((t, i) => [[30, 28, 19][i], t, () => { prof.lv = i; saveProf(); startSolo(); }, 'nv' + i]) };
  function go(t) { tela = t; snd('toque'); if (sceneOn) C.near(t !== 'menu' && t !== 'solo'); render(); }
  function leque() {
    const L = (MENU[tela] || []).filter(x => x[3] !== 'continuar' || store('sueca.solo')), k = tela + L.length; $('leque').hidden = !L.length; if (!L.length) { drawn = ''; return; } if (k === drawn) return; drawn = k; const n = L.length;
    $('leque').replaceChildren(...L.map(([c, t, f, id], i) => {
      const b = document.createElement('button'), s = document.createElement('span'), d = i - (n - 1) / 2; b.className = 'mc'; b.id = id; b.style.cssText = `--r:${d * 6}deg;--y:${d * d * 2.2}%;--i:${i}`; s.textContent = t; const cv = Baralho.face(c); cv.setAttribute('aria-hidden', 'true'); b.append(cv, s); b.onclick = f;
      b.onpointermove = e => { const q = b.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height; b.style.setProperty('--ry', (x - .5) * 34 + 'deg'); b.style.setProperty('--rx', (.5 - y) * 26 + 'deg'); b.style.setProperty('--gx', x * 100 + '%'); b.style.setProperty('--gy', y * 100 + '%'); };
      return b;
    }));
  }
  function home() {
    leque(); $('dizer').textContent = tela === 'solo' ? 'Escolhe os adversários' : ''; $('v-amigos').hidden = tela !== 'amigos'; $('v-opcoes').hidden = tela !== 'opcoes'; $('v-avatar').hidden = tela !== 'avatar'; $('personalizar').hidden = tela === 'avatar'; if (tela === 'avatar') C.AV.forEach((x, i) => press($('av' + i), parseInt(prof.a[i], 36))); $('volta').hidden = tela === 'menu'; $('volta').className = 'volta' + (tela === 'solo' ? ' alto' : '');
    if (sceneOn) [...$('gente').children].forEach((b, i) => { const u = C.portrait(i, i === prof.p ? prof.c : [1, 0, 3, 5, 4, 2][i], i === prof.p ? prof.a : null); if (b.firstChild.src !== u) b.firstChild.src = u; });
    press($('gente'), prof.p); press($('cores'), prof.c); press($('gfx'), prof.gfx ?? 3); press($('pano'), int(prof.pano, C.PANOS.length));
    $('o-cheio').textContent = document.fullscreenElement ? 'Ecrã inteiro' : 'Janela'; $('o-res').value = String(prof.res | 0); $('o-cap').value = String(prof.cap | 0);
    $('o-som').textContent = prof.som ? 'Ligado' : 'Desligado'; $('o-vol').value = prof.vol ?? 60; $('o-mus').value = prof.mus ?? 15; $('o-pts').textContent = prof.pts ? 'Sim' : 'Não'; $('o-fps').textContent = prof.fps ? 'Sim' : 'Não'; $('o-natal').textContent = natalOn() ? 'Sim' : 'Não'; $('o-natal').parentNode.hidden = !window.Sala;
    const ok = Net.state === 'ok'; $('criar').disabled = $('entrar').disabled = !ok;
    const h = hashCode(); $('entrarlink').hidden = !h; $('entrarlink').disabled = !ok; $('entrarlink').textContent = 'Entrar na mesa ' + h.toUpperCase();
    $('rede').textContent = homeMsg || { wait: 'A ligar ao modo online…', ok: 'Online pronto. Cria uma mesa e convida até três amigos.', no: OWN ? 'O modo online precisa do servidor do jogo. Abre o jogo pelo endereço que o servidor mostra.' : 'O modo online não está disponível aqui. É preciso ter sessão iniciada no Claude e um convite por email de quem criou a página.' }[Net.state];
  }
  let homeMsg = '', pick = -1;
  function lobby(X, v) {
    $('cod').textContent = code.toUpperCase(); const host = mode === 'host'; $('anf').hidden = !host || !X;
    $('lig').value = ST ? ST.lobby : (PAGE || location.origin + location.pathname) + '#mesa-' + code; if (ST) { $('steamconv').hidden = mode !== 'host' || !ST.lobby; $('acesso').textContent = mode === 'host' && !ST.lobby ? (stErr || 'A abrir a mesa no Steam…') : 'No Steam, os teus amigos também podem carregar no teu nome e escolher «Juntar-se ao jogo». Ou manda-lhes este código do Steam para escreverem no menu.'; $('lig').setAttribute('aria-label', 'Código do Steam desta mesa'); }
    $('ldica').textContent = !X ? '' : host ? 'Para trocar lugares, toca numa pessoa e depois no lugar para onde vai. Os parceiros ficam frente a frente.' : 'Toca num lugar vazio para mudares de equipa. Quem criou a mesa também pode trocar lugares.';
    $('lmsg').textContent = !X ? lmsg || 'À procura da mesa…' : host ? 'És o anfitrião. Mantém esta página aberta durante o jogo.' : 'À espera que ' + (Net.hostName() || 'o anfitrião') + ' comece o jogo.';
    press($('nivel2'), X ? X.level : 0);
    $('equipas').replaceChildren(...(X ? [['Equipa da casa', 0, 2], ['Visitantes', 1, 3]] : []).map(([t, a, b]) => {
      const d = document.createElement('div'); d.className = 'eq'; const h = document.createElement('h3'); h.textContent = t; d.append(h);
      for (const s of [a, b]) {
        const x = X.seats[s], e = document.createElement('button'), n = document.createElement('b'); n.textContent = x ? x.n : 'Lugar vazio'; e.className = 'lug' + (x ? x.id === pid ? ' eu' : '' : ' vago') + (pick === s ? ' pego' : ''); e.setAttribute('aria-label', n.textContent + ', ' + t);
        if (x) { const m = document.createElement('img'); m.alt = ''; if (sceneOn) m.src = C.portrait(x.p, x.c, x.a); e.append(m, n); if (x.id === pid || x.away) { const i = document.createElement('i'); i.textContent = x.away ? 'saiu' : 'tu'; e.append(i); } } else e.append(Baralho.back(), n);
        e.onclick = () => seatTap(s); d.append(e);
      }
      return d;
    }));
    const on = Net.friends(), box = $('online');
    box.replaceChildren(...on.map(f => { const d = document.createElement('div'), n = document.createElement('span'), b = document.createElement('button'); n.textContent = f.n + (f.tb === code ? ', nesta mesa' : f.tb ? ', noutra mesa' : ''); b.textContent = Net.inv[f.peer] ? 'Convidado' : 'Convidar'; b.disabled = f.tb === code || !!Net.inv[f.peer]; b.onclick = () => Net.invite(f.peer); d.append(n); if (f.tb !== code) d.append(b); return d; }));
    if (!on.length) { const p = document.createElement('p'); p.className = 'nota'; p.textContent = 'Os amigos que abrirem a página aparecem aqui.'; box.append(p); }
  }
  let lmsg = '';
  let trumpEl = -1;
  const risc = n => `<svg width="50" height="24" viewBox="0 0 50 24" role="img" aria-label="${n} de 4 jogos">${[0, 1, 2, 3].map(i => `<path d="M${7 + i * 12} 3q2 8-1 18" fill="none" stroke-width="${i < n ? 4 : 2}" stroke-linecap="round" stroke="${i < n ? '#1d4aa8' : '#c9d4ea'}"/>`).join('')}</svg>`;
  function hud(X, v) {
    const t = v.me % 2, o = 1 - t, sp = prof.pts;
    $('riscos').innerHTML = `<span>Nós</span>${risc(X.games[t])}<span>${sp ? X.taken[t] : ''}</span><span>Eles</span>${risc(X.games[o])}<span>${sp ? X.taken[o] : ''}</span>`;
    const ts = E.suit(X.trump), dl = X.seats[X.dealer]; const sabe = X.phase !== 'dar' && !(sceneOn && ['junta', 'baralha', 'passa', 'parte', 'passa2', 'escolha', ''].includes(C.stage()) && C.dealing()); if (!sabe) { trumpEl = -1; $('trunfo').innerHTML = '<div><b>Trunfo</b><span>ainda por sair</span></div>'; } else if (trumpEl !== X.trump) { trumpEl = X.trump; $('trunfo').innerHTML = '<div><b></b><span></span></div>'; const t = document.createElement('canvas'), x = t.getContext('2d'); t.width = 108; t.height = 151; x.imageSmoothingQuality = 'high'; x.drawImage(Baralho.face(X.trump), 0, 0, 108, 151); $('trunfo').prepend(t); }
    if (sabe) $('trunfo').querySelector('b').textContent = 'Trunfo: ' + E.SNAME[ts];
    if (sabe) $('trunfo').querySelector('span').textContent = E.name(X.trump) + (X.h.includes(X.trump) ? ', já saiu' : X.dealer === v.me ? ', é tua' : ', ' + dl.n);
    const s = $('estado'), nm = i => i === v.me ? 'Tu' : X.seats[i].n; let msg = '';
    if (mode === 'client' && Net.hostGone) msg = 'O anfitrião saiu. À espera que volte…';
    else if (X.phase === 'dar' || (sceneOn && C.dealing())) { const k = sceneOn ? C.stage() : 'escolha', D = X.dealer, f = (i, a, b) => i === v.me ? 'Tu ' + b : nm(i) + ' ' + a; msg = k === 'junta' || k === 'baralha' || k === '' ? f((D + 1) % 4, 'baralha', 'baralhas') : k === 'passa' || k === 'parte' ? f((D + 3) % 4, 'parte', 'partes') : k === 'dar' ? f(D, 'dá', 'dás') + ' as cartas' : k === 'trunfo' ? f(D, 'tira', 'tiras') + ' o trunfo por ' + X.how : D === v.me ? 'És tu a dar' : f(D, 'vai', 'vais') + ' dar as cartas'; }
    else if (v.myTurn) { const f = X.trick[0] && E.suit(X.trick[0].c); msg = X.trick.length ? v.legal.length < v.hand.length || v.hand.every(c => E.suit(c) === f) ? 'É a tua vez: assiste a ' + E.SNAME[f] : 'É a tua vez: não tens ' + E.SNAME[f] : 'É a tua vez: começa a vaza'; }
    else if (v.win != null) { const p = X.trick.reduce((a, x) => a + E.pts(x.c), 0); msg = (v.win === v.me ? 'Ganhas' : nm(v.win) + ' ganha') + ' a vaza' + (sp ? p === 1 ? ', 1 ponto' : `, ${p} pontos` : ''); }
    else if (X.phase === 'play') msg = X.turn === v.me ? 'A enviar…' : X.seats[X.turn].away ? nm(X.turn) + ' saiu, joga o computador' : 'Joga ' + nm(X.turn);
    s.textContent = msg; s.hidden = !msg; s.className = v.myTurn ? 'vez' : X.phase === 'dar' || (sceneOn && C.dealing()) ? 'alto' : '';
    $('acusa').hidden = v.me < 0 || !['play', 'show', 'count'].includes(X.phase) || !!(X.res && X.res.ren) || (sceneOn && C.dealing());
    $('dica').disabled = !v.myTurn || mode !== 'solo'; $('dica').hidden = mode !== 'solo'; $('vaza').disabled = !X.last.length;
    $('pontos').textContent = sp ? 'Esconder pontos' : 'Mostrar pontos'; $('som').textContent = prof.som ? 'Desligar som' : 'Ligar som'; $('bfps').textContent = prof.fps ? 'Esconder FPS' : 'Mostrar FPS'; $('camara').title = ['À mesa', 'Por cima do ombro', 'De cima'][cam];
    $('escolha').hidden = !(X.phase === 'dar' && X.dealer === v.me && (!sceneOn || !C.dealing() || C.stage() === 'escolha'));
    const m = $('mao'), foc = document.activeElement && document.activeElement.dataset.c;
    m.replaceChildren(...v.hand.map(c => { const b = document.createElement('button'); b.textContent = E.name(c); b.dataset.c = c; b.disabled = !v.myTurn; b.onclick = () => playMine(c); b.onfocus = () => b.matches(':focus-visible') && C.hover(c); b.onblur = () => C.hover(-1); return b; }));
    if (foc) (m.querySelector(`[data-c="${foc}"]:enabled`) || m.querySelector(':enabled'))?.focus();
    document.body.style.setProperty('--mh', v.hand.length > 5 ? `${Math.min(46, innerWidth / innerHeight * 49)}%` : `${Math.min(30, innerWidth / innerHeight * 28)}%`);
    if (X.phase === 'count' && X.res) { if (shownRes !== X.deal) { shownRes = X.deal; clearTimeout(ctm); ctm = setTimeout(() => { count(X, v); if (X.res.win >= 0) C.cheer(X.res.win); if (X.res.win >= 0 && !X.res.ren && X.res.pts[X.res.win] <= 66) { const s = [0, 1, 2, 3].find(i => i % 2 === X.res.win && naSanita(X.seats[i])); if (s != null) autoclismo(s); } if (mode === 'solo' && X.res.win >= 0) { const bw = [0, 1, 2, 3].filter(i => G.seats[i].bot && i % 2 === X.res.win), bl = [0, 1, 2, 3].filter(i => G.seats[i].bot && i % 2 !== X.res.win); setTimeout(() => { if (!G || mode !== 'solo') return; if (bw.length) say(rnd(bw), X.res.ren ? 'Batoteiro!' : X.res.all ? 'Bandeira! Nem cheiraram!' : rnd(['Chora, chora!', 'Paga a rodada!', 'Aprende que é de graça!'])); if (bl.length) setTimeout(() => { if (G && mode === 'solo') say(rnd(bl), rnd(['Para a próxima há mais…', 'Sorte de principiante!', 'Isto está viciado!'])); }, 1100); }, 2300); } }, 900); } else if (!$('conta').hidden) count(X, v); } else { clearTimeout(ctm); if (X.phase !== 'count') shownRes = 0; $('conta').hidden = true; }
  }
  let ctm = 0;
  function count(X, v) {
    const r = X.res, t = v.me % 2, won = r.win === t; $('conta').hidden = false;
    const N = i => i === v.me ? 'Tu' : X.seats[i].n, rn = r.ren; $('ct').textContent = rn ? rn.ok ? won ? 'Renúncia apanhada!' : 'Apanhados em renúncia' : won ? 'Acusação falhada' : 'Não houve renúncia' : r.over ? won ? 'Ganhámos a partida!' : 'Perdemos a partida' : r.win < 0 ? 'Empate a 60' : r.all ? 'Bandeira!' : won ? 'Esta é nossa' : 'Esta foi deles';
    $('cn').textContent = r.pts[t]; $('ce').textContent = r.pts[1 - t]; $('cb').style.width = r.pts[t] / 1.2 + '%';
    const w = r.win < 0 ? [v.me, (v.me + 2) % 4] : [r.win, r.win + 2]; $('cw').replaceChildren(...w.map(i => { const x = X.seats[i], d = document.createElement('div'), n = document.createElement('b'), m = document.createElement('img'); d.className = 'lug'; m.alt = ''; if (sceneOn) m.src = C.portrait(x.p, x.c, x.a); n.textContent = x.n; d.append(m, n); return d; }));
    $('cr').innerHTML = `<span>Nós</span>${risc(X.games[t])}<span>Eles</span>${risc(X.games[1 - t])}`;
    const j = n => n === 1 ? '1 jogo' : n + ' jogos'; $('cx').textContent = (rn ? rn.ok ? `${N(rn.by)} ${rn.by === v.me ? 'acusaste' : 'acusou'} e com razão: ${N(rn.s)} ${rn.s === v.me ? 'jogaste' : 'jogou'} ${E.name(rn.c).toLowerCase()} sem assistir. ` : `${N(rn.by)} ${rn.by === v.me ? 'acusaste' : 'acusou'} renúncia, mas ninguém a fez. ` : '') + (r.win < 0 ? 'Ninguém marca. A próxima mão vale mais um jogo.' : `${won ? 'Marcamos' : 'Marcam'} ${j(r.val)}. ` + (r.over ? `Partidas ganhas: nós ${X.sets[t]}, eles ${X.sets[1 - t]}.` : `Estamos ${X.games[t]} a ${X.games[1 - t]}.`));
    $('prox').disabled = mode === 'client'; $('prox').textContent = mode === 'client' ? 'À espera do anfitrião' : r.over ? 'Nova partida' : 'Baralhar outra vez';
  }
  const tagEl = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'tag'; d.append(document.createElement('q'), document.createElement('b')); d.hidden = true; $('tags').append(d); return d; });
  function tags(X, inGame, v) {
    tagEl.forEach((d, s) => {
      const x = X && X.seats[s], b = d.lastChild; d.hidden = !x || !inGame; if (!x || !inGame) return; const own = inGame && s === v.me; b.hidden = own; b.textContent = x.n; if (inGame && X.dealer === s) { const i = document.createElement('i'); i.textContent = 'deu'; b.append(i); }
      d.classList.toggle('vez', inGame && X.phase === 'play' && X.turn === s && !(sceneOn && C.dealing())); const q = d.firstChild, u = bubbles[s]; q.hidden = !u; q.textContent = u || '';
    });
  }
  C.onFrame = () => { const small = innerWidth <= 860, lf = 0, top = $('hud').hidden ? 6 : small ? 128 : 6; tagEl.forEach((d, s) => { if (d.hidden) return; const p = C.head(s); if (!p || !p.ok || p.x < lf) { d.style.visibility = 'hidden'; return; } d.style.visibility = ''; const w = d.offsetWidth, h = d.offsetHeight; d.style.transform = `translate(${Math.max(lf + 4, Math.min(innerWidth - w - 4, p.x - w / 2))}px,${Math.max(!small && !$('hud').hidden && (p.x < 390 || p.x > innerWidth - 430) ? 108 : top, p.y - h)}px)`; }); };
  // Quem joga sentado na sanita ouve o autoclismo quando entrega uma carta gorda aos adversários ou ganha à justa
  const naSanita = x => !!x && typeof x.a === 'string' && x.a[5] === '5';
  function autoclismo(s) { snd('autoclismo'); say(s, 'Fssshhh…'); if (sceneOn) C.emote(s, 'chora'); }
  function vigia(X) { if (!X || !X.wt) return; if (X.deal !== dVazas) { dVazas = X.deal; nVazas = X.wt.length; return; } if (X.wt.length > nVazas && X.last && X.last.length === 4) { const w = X.wt[X.wt.length - 1]; for (const q of X.last) if (q.s % 2 !== w && E.pts(q.c) >= 10 && naSanita(X.seats[q.s])) { autoclismo(q.s); break; } } nVazas = X.wt.length; }
  function say(s, txt) { if (sceneOn && GESTO[txt]) { C.emote(s, GESTO[txt]); if (GESTO[txt] === 'mesa') { snd('carta'); setTimeout(() => snd('carta'), 260); } } bubbles[s] = txt; clearTimeout(say[s]); say[s] = setTimeout(() => { bubbles[s] = null; const X = mode === 'client' ? st : G; if (X) tags(X, X.phase !== 'lobby', view()); }, 2400); const X = mode === 'client' ? st : G; if (X) tags(X, X.phase !== 'lobby', view()); }
  const rnd = a => a[Math.random() * a.length | 0];

  // ---------- anfitrião e jogo a solo ----------
  const running = () => mode === 'solo' || mode === 'host';
  function save() { const d = snap(); store('sueca.sess', d, sessionStorage); if (mode === 'solo') store('sueca.solo', G); }
  const snap = () => ({ mode, code, pid, G: running() ? G : null });
  function changed() { save(); render(); if (mode === 'host') Net.publish(); step(); }
  function step(first) {
    clearTimeout(tm); if (!running() || !G) return; botAcusa();
    if (G.phase === 'dar') { const x = G.seats[G.dealer], robo = x.bot || x.away; tm = setTimeout(() => { E.give(G, Math.random() < .5 ? 'cima' : 'baixo'); changed(); }, robo ? 1200 : 32000); return; }
    if (G.phase === 'show') tm = setTimeout(sweep, 1600);
    else if (G.phase === 'play') {
      const x = G.seats[G.turn]; if (!x.bot && !x.away) { if (mode === 'solo') { const d = G.deal, n = G.h.length + G.trick.length, bs = [0, 1, 2, 3].filter(i => G.seats[i].bot); tm = setTimeout(() => { if (G && mode === 'solo' && G.deal === d && G.h.length + G.trick.length === n && G.phase === 'play' && bs.length) say(rnd(bs), rnd(['Anda lá, que o tasco fecha!', 'É para hoje?', 'Joga, homem!'])); }, 14000); } return; }
      tm = setTimeout(function joga() { if (sceneOn && !document.hidden && C.dealing()) { tm = setTimeout(joga, 300); return; } const s = G.turn, lv = x.away || (mode === 'solo' && s === 2) ? 2 : G.level, ch = x.bot && !x.away && G.seats[(s + 2) % 4].bot && Math.random() < .3 ? E.cheat(G, s) : -1, c = ch >= 0 ? ch : E.choose(G, s, lv), pot = G.trick.reduce((a, q) => a + E.pts(q.c), 0), cut = G.trick.length && E.suit(c) === E.suit(G.trump) && E.suit(G.trick[0].c) !== E.suit(G.trump); E.play(G, s, c); if (x.bot && mode === 'solo' && cut && pot > 5) say(s, rnd(['Cortei!', 'Trunfo, meu menino!', 'Essa é minha!', 'Toma lá, embrulha!'])); changed(); }, !G.h.length ? 1200 : first ? 2600 : 850 + Math.random() * 450 + (G.trick.length ? 0 : 1100)); // depois de uma vaza, espera que a recolham
    }
  }
  function tira(how) { if (running()) { if (E.give(G, how)) changed(); } else { Net.send({ dar: { d: st.deal, m: how } }); $('escolha').hidden = true; } }
  function sweep() { clearTimeout(tm); if (!G || G.phase !== 'show') return; const p = G.trick.reduce((a, x) => a + E.pts(x.c), 0), w = E.winner(G.trick, E.suit(G.trump)).s; E.collect(G); if (mode === 'solo' && p >= 20) { if (G.seats[w].bot) say(w, rnd(['Rica vaza!', 'Venha a mim!', 'Vai buscar!', 'Obrigadinho!'])); const l = [(w + 1) % 4, (w + 3) % 4].filter(i => G.seats[i].bot); if (l.length && Math.random() < .6) { const q = rnd(l); setTimeout(() => { if (G && mode === 'solo') say(q, rnd(['Até dói…', 'Ó parceiro…', 'Assim não dá!', 'Isto está viciado!'])); }, 900); } } snd('junta'); changed(); }
  C.onTap = () => { closeMenus(); if (mode === 'solo' && G && G.phase === 'show') sweep(); };
  let renAsk = -1, acTm = 0, acAsk = 0;
  function acusar() { // dois cliques, para não acusar sem querer
    const X = mode === 'client' ? st : G, v = view(); if (!X || !v || v.me < 0 || !['play', 'show', 'count'].includes(X.phase) || (X.res && X.res.ren)) return;
    if (Date.now() - acAsk > 5000) { acAsk = Date.now(); $('acusa').textContent = 'Confirmar'; const s = $('estado'); s.hidden = false; s.textContent = 'Acusar renúncia? Se não houve, perdem vocês 4 jogos'; setTimeout(() => { $('acusa').textContent = 'Renúncia!'; }, 5000); return; }
    acAsk = 0; $('acusa').textContent = 'Renúncia!'; if (running()) { if (E.accuse(G, v.me)) { clearTimeout(tm); changed(); } } else Net.send({ acusa: { d: st.deal } });
  }
  function botAcusa() { // um computador adversário repara quando alguém mostra um naipe a que não assistiu
    if (!running() || !G || G.fresh < 0 || !['play', 'show'].includes(G.phase)) return; const s = G.fresh, d = G.deal; G.fresh = -1;
    const b = [(s + 1) % 4, (s + 3) % 4].filter(i => G.seats[i].bot); if (!b.length || Math.random() > [.3, .6, .9][G.level]) return;
    clearTimeout(acTm); acTm = setTimeout(() => { if (running() && G && G.deal === d && E.accuse(G, b[0])) { clearTimeout(tm); say(b[0], 'Renúncia!'); changed(); } }, 1300);
  }
  function playMine(c) {
    const v = view(); if (!v || !v.myTurn) return; if (!v.legal.includes(c) && renAsk !== c) { renAsk = c; $('estado').textContent = 'Tens ' + E.SNAME[E.suit(v.trick[0].c)] + '. Clica outra vez para fazer renúncia'; return; } renAsk = -1;
    hint = null; C.hover(-1); if (running()) { if (E.play(G, v.me, c)) changed(); } else { sent = key(st); Net.act(sent, c); render(); setTimeout(() => { if (st && sent === key(st)) { sent = -1; render(); } }, 6000); }
  }
  C.onCard = playMine;
  function startSolo(saved) {
    mode = 'solo'; code = ''; if (saved) G = saved; else { const s = [human(pid, myName(), prof.p, prof.c, prof.a), null, null, null]; fill(s); G = E.newMatch(s, prof.lv); E.deal(G); }
    const k = G.seats.findIndex(x => !x.bot); G.seats[k] = human(pid, myName(), prof.p, prof.c, prof.a); save(); render(); step(true);
  }
  function leave(msg) { clearTimeout(tm); if (mode === 'host' || mode === 'client') { Net.leave(); if (ST) ST.leave(); } mode = 'home'; G = st = null; hand0 = []; code = ''; lmsg = ''; homeMsg = msg || ''; tela = msg ? 'amigos' : 'menu'; if (sceneOn) C.near(!!msg); pick = -1; hint = null; store('sueca.sess', null, sessionStorage); if (hashCode()) try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } closeMenus(); render(); }
  function seatTap(s) {
    if (mode === 'client') { if (!st.seats[s] && mySeat(st.seats) !== s) Net.want(s); return; }
    if (pick >= 0) { [G.seats[pick], G.seats[s]] = [G.seats[s], G.seats[pick]]; pick = -1; changed(); }
    else if (G.seats[s]) { pick = s; render(); } else { const m = mySeat(G.seats); G.seats[s] = G.seats[m]; G.seats[m] = null; changed(); }
  }

  // ---------- rede ----------
  const b64 = u => btoa(String.fromCharCode(...u)), ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), sub = window.crypto && crypto.subtle;
  const Net = {
    state: 'wait', room: null, table: null, inv: {}, kp: null, pub: '', host: null, hostGone: false, seenWant: {}, seenEm: {}, enc: {}, lost: {}, no: new Set(), off: [],
    async init() {
      let r = null; try { r = OWN ? await window.SalaPropria() : await window.claude.use('room'); } catch { }
      if (!r) { this.state = 'no'; if (mode === 'home') render(); return; }
      this.room = r; const dead = () => { this.state = 'no'; if (mode === 'home') render(); };
      r.onConnection(c => { this.state = c ? 'ok' : this.state === 'ok' && mode !== 'home' ? 'ok' : 'wait'; if (c) this.hello(); if (mode === 'home') render(); }, dead);
      r.onPeers(() => this.lobbyNews(), dead); if (resume) { const f = resume; resume = null; f(); }
    },
    hello() { this.room && this.room.presence({ n: myName(), tb: code || null, inv: Object.keys(this.inv).length ? this.inv : null }).catch(() => { }); },
    friends() { return this.room ? this.room.peers().filter(p => !p.isMe && p.kind === 'viewer' && p.presence.n).map(p => ({ peer: p.peer, n: clean(p.presence.n) || 'Alguém', tb: typeof p.presence.tb === 'string' ? p.presence.tb : '' })).slice(0, 20) : []; },
    invite(peer) { this.inv[peer] = code; this.hello(); render(); },
    lobbyNews() {
      const P = this.room.peers(), my = P.find(p => p.sameTab); if (my) for (const p of P) { const c = p.presence.inv && p.presence.inv[my.peer]; if (typeof c === 'string' && /^[a-z]{4}$/.test(c) && c !== code && !p.sameTab) { const k = p.peer + c; if (!this.no.has(k)) { this.no.add(k); notice(`${clean(p.presence.n) || 'Alguém'} convidou-te para a mesa ${c.toUpperCase()}`, 'Entrar', () => { if (mode !== 'home') leave(); join(c); }); } } }
      if (mode !== 'home' && !$('lobby').hidden) render();
    },
    async keys() { if (this.pub) return; if (!sub) { this.pub = 'x'; return; } try { this.kp = await sub.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']); this.pub = b64(new Uint8Array(await sub.exportKey('raw', this.kp.publicKey))); } catch { this.pub = 'x'; } },
    async shared(k) { return sub.deriveKey({ name: 'ECDH', public: await sub.importKey('raw', ub64(k), { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, this.kp.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
    async seal(k, cards) { const d = Uint8Array.from(cards); if (k === 'x' || this.pub === 'x') return 'x' + b64(d); const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, await this.shared(k), d))); },
    async open(k, s) { if (s[0] === 'x' && !s.includes('.')) return [...ub64(s.slice(1))]; const [a, b] = s.split('.'); return [...new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: ub64(a) }, await this.shared(k), ub64(b)))]; },
    async enter(c) { await this.keys(); const t = await this.room.join('mesa-' + c); this.table = t; this.hello(); this.off = [t.onPeers(() => this.tableNews(), () => { if (this.table === t && mode !== 'home') leave('A ligação à mesa caiu. Entra outra vez com o código ' + c.toUpperCase() + '.'); })]; return t; },
    leave() { this.off.forEach(f => f()); this.off = []; const t = this.table; this.table = null; t && t.leave().catch(() => { }); this.inv = {}; this.host = null; this.hostGone = false; this.seenWant = {}; this.seenEm = {}; this.enc = {}; this.lost = {}; code = ''; clearTimeout(this.find); setTimeout(() => this.hello(), 0); },
    send(p) { this.table && this.table.presence(p).catch(() => { }); },
    act(k, c) { this.send({ act: { k, c } }); }, want(s) { this.send({ want: { s, t: Date.now() } }); },
    emote(i) { const X = mode === 'client' ? st : G, m = X ? mySeat(X.seats) : -1; if (m >= 0) say(m, FR[i]); this.send({ em: { i, t: Date.now() } }); },
    hostName() { const h = this.table && this.table.peers().find(p => p.peer === this.host); return h && clean(h.presence.n); },
    async publish() { // o anfitrião mostra o estado público, com cada mão cifrada
      if (this.pubBusy) { this.pubAgain = true; return; } this.pubBusy = true;
      do {
        this.pubAgain = false; if (mode !== 'host' || !this.table) break; const X = G, enc = ['', '', '', ''];
        if (X.phase !== 'lobby' && X.phase !== 'dar') for (let s = 0; s < 4; s++) { const x = X.seats[s]; if (!x || x.bot || x.id === pid || !x.k) continue; const id = X.deal + x.id + x.k + s; try { this.enc[id] = this.enc[id] || await this.seal(x.k, X.dealt[s]); enc[s] = this.enc[id]; } catch { } }
        const { phase, level, dealer, turn, trump, deal, trick, h, wt, last, taken, games, sets, stake, res } = X;
        this.send({ pid, host: true, n: myName(), k: this.pub, st: { phase, level, dealer, turn, trump: phase === 'lobby' || phase === 'dar' ? 0 : trump, how: X.how || '', deal, trick, h, wt, last, taken, games, sets, stake, res, enc, seats: X.seats.map(x => x && { id: x.id, n: x.n, p: x.p, c: x.c, a: x.a, bot: x.bot, away: !!x.away }) } });
      } while (this.pubAgain); this.pubBusy = false;
    },
    tableNews() {
      const P = this.table ? this.table.peers() : [];
      const X0 = mode === 'client' ? st : G; for (const p of P) { const e = p.presence.em; if (!p.sameTab && e && e.t && this.seenEm[p.peer] !== e.t) { const old = this.seenEm[p.peer] === undefined && Date.now() - e.t > 5000; this.seenEm[p.peer] = e.t; const s = X0 ? X0.seats.findIndex(x => x && x.id === p.presence.pid) : -1; if (s >= 0 && !old && FR[e.i]) say(s, FR[e.i]); } }
      mode === 'host' ? this.asHost(P) : mode === 'client' && this.asClient(P);
    },
    asHost(P) {
      let ch = false; const here = new Map(); for (const p of P) { const q = p.presence; if (!p.sameTab && !q.host && typeof q.pid === 'string' && q.pid !== pid && /^j[a-z]{9}$/.test(q.pid) && !here.has(q.pid)) here.set(q.pid, { peer: p.peer, q }); }
      for (const [id, { peer, q }] of here) {
        let s = G.seats.findIndex(x => x && x.id === id);
        if (s < 0) { s = [2, 1, 3, 0].find(i => !G.seats[i]) ?? G.seats.findIndex(x => x.bot); if (s < 0) continue; G.seats[s] = { ...human(id, clean(q.n) || 'Amigo', int(q.p, 6), int(q.c, 6), q.a), k: '' }; ch = true; snd('entra'); }
        const x = G.seats[s]; if (x.away) { x.away = false; ch = true; } if (this.lost[id]) { clearTimeout(this.lost[id]); delete this.lost[id]; }
        if (typeof q.k === 'string' && q.k.length < 120 && x.k !== q.k) { x.k = q.k; ch = true; }
        const w = q.want; if (w && w.t !== this.seenWant[id]) { this.seenWant[id] = w.t; if (G.phase === 'lobby' && [0, 1, 2, 3].includes(w.s) && !G.seats[w.s]) { G.seats[w.s] = x; G.seats[s] = null; ch = true; continue; } }
        const dr = q.dar; if (dr && G.phase === 'dar' && G.dealer === s && dr.d === G.deal && (dr.m === 'cima' || dr.m === 'baixo') && E.give(G, dr.m)) ch = true;
        const ac = q.acusa; if (ac && ac.d === G.deal && E.accuse(G, s)) { clearTimeout(tm); ch = true; }
        const a = q.act; if (a && G.phase === 'play' && a.k === key(G) && G.turn === s && Number.isInteger(a.c) && E.play(G, s, a.c)) ch = true;
      }
      for (const x of G.seats) if (x && !x.bot && x.id !== pid && !here.has(x.id) && !x.away && !this.lost[x.id]) this.lost[x.id] = setTimeout(() => { delete this.lost[x.id]; if (mode !== 'host' || !G) return; const s = G.seats.findIndex(y => y && y.id === x.id); if (s < 0) return; if (G.phase === 'lobby') G.seats[s] = null; else G.seats[s].away = true; changed(); }, G.phase === 'lobby' ? 4000 : 9000);
      if (ch) changed(); else render();
    },
    async asClient(P) {
      const h = P.find(p => p.peer === this.host) || P.find(p => p.presence.host === true && p.presence.st && !p.sameTab);
      if (!h || !h.presence.st) { if (this.host && !this.hostGone) { this.hostGone = true; render(); } return; }
      this.host = h.peer; this.hostGone = false; clearTimeout(this.find); const n = safe(h.presence.st); if (!n) return; const s = mySeat(n.seats);
      if (s < 0) { if (!this.full) this.full = setTimeout(() => { this.full = 0; if (mode === 'client' && st && mySeat(st.seats) < 0) leave('A mesa ' + code.toUpperCase() + ' está cheia.'); }, 5000); } else { clearTimeout(this.full); this.full = 0; }
      const e = s >= 0 && n.enc[s]; if (n.phase !== 'lobby' && n.phase !== 'dar' && e && e !== this.lastEnc) { try { const cards = await this.open(h.presence.k, e); hand0 = cards.filter(c => Number.isInteger(c) && c >= 0 && c < 40).slice(0, 10); this.lastEnc = e; } catch { } }
      if (mode !== 'client' || (st && this.at > h.updatedAt)) return; this.at = h.updatedAt; st = n; render();
    }
  };
  // O estado vem de outro browser: só entra o que tem a forma certa
  function safe(x) {
    try {
      const ar = (a, n, f) => (Array.isArray(a) ? a : []).slice(0, n).map(f), card = c => int(c, 40), t = q => ({ s: int(q.s, 4), c: card(q.c) }), num = v => Math.max(0, Math.min(999, v | 0)), two = a => [num(a[0]), num(a[1])];
      return { phase: ['lobby', 'dar', 'play', 'show', 'count'].includes(x.phase) ? x.phase : 'lobby', how: x.how === 'cima' ? 'cima' : 'baixo', level: int(x.level, 3), dealer: int(x.dealer, 4), turn: int(x.turn, 4), trump: card(x.trump), deal: num(x.deal), stake: num(x.stake), trick: ar(x.trick, 4, t), last: ar(x.last, 4, t), h: ar(x.h, 40, card), wt: ar(x.wt, 10, v => v ? 1 : 0), taken: two(x.taken), games: two(x.games).map(v => Math.min(4, v)), sets: two(x.sets), enc: ar(x.enc, 4, String),
        res: x.res ? { pts: two(x.res.pts), win: x.res.win === 0 || x.res.win === 1 ? x.res.win : -1, val: num(x.res.val), all: !!x.res.all, over: !!x.res.over, ren: x.res.ren ? { by: int(x.res.ren.by, 4), ok: !!x.res.ren.ok, s: int(x.res.ren.s, 4), c: card(x.res.ren.c) } : null } : null, seats: [0, 1, 2, 3].map(i => { const s = x.seats[i]; return s ? { id: String(s.id), n: clean(s.n) || 'Alguém', p: int(s.p, 6), c: int(s.c, 6), a: C.avOk(s.a), bot: !!s.bot, away: !!s.away } : null; }) };
    } catch { return null; }
  }
  const hashCode = () => (/^#mesa-([a-z]{4})$/.exec(location.hash) || [])[1] || '';
  const setHash = c => { try { history.replaceState(null, '', '#mesa-' + c); } catch { location.hash = 'mesa-' + c; } };
  async function create(saved) {
    code = saved ? saved.code : rid(4); mode = 'host'; if (saved) G = saved.G; else G = E.newMatch([human(pid, myName(), prof.p, prof.c, prof.a), null, null, null], prof.lv); setHash(code); pick = -1; changed();
    try { if (ST) { await ST.local(); const r = await ST.host(code); stErr = r.err || ''; } await Net.enter(code); Net.send({ pid, host: true, n: myName() }); if (saved) for (const x of G.seats) if (x) x.k = x.k || ''; changed(); } catch { leave('Não foi possível abrir a mesa. Tenta outra vez.'); }
  }
  // Dentro do programa do Steam: as mesas encontram-se pelo Steam (convite, lista de amigos ou código)

  async function steamJoin(id) {
    if (stBusy) return; stBusy = true; try { if (mode !== 'home') leave(); homeMsg = 'A entrar na mesa do teu amigo…'; tela = 'amigos'; render();
      const r = await ST.join(id); if (r.err) { homeMsg = r.err; render(); return; } homeMsg = ''; await new Promise(f => setTimeout(f, 900)); await join(r.mesa); } finally { stBusy = false; }
  }
  if (ST) { ST.onInvited(steamJoin); ST.caiu = () => { if (mode === 'client') leave('O dono da mesa saiu ou a ligação pelo Steam caiu.'); }; $('codigo').maxLength = 20; $('codigo').placeholder = 'Código do Steam'; $('codigo').setAttribute('aria-label', 'Código do Steam da mesa'); $('codigo').autocapitalize = 'off';
    ST.pronto.then(() => { if (!ST.ok) { homeMsg = 'Abre o Steam e volta a abrir o jogo para jogares com amigos. Sozinho podes jogar já.'; if (mode === 'home') render(); } }); }
  async function join(c) {
    code = c; mode = 'client'; st = null; hand0 = []; Net.lastEnc = ''; Net.at = 0; sent = -1; homeMsg = ''; setHash(c); save(); render();
    try { await Net.enter(c); Net.send({ pid, n: myName(), p: prof.p, c: prof.c, a: prof.a, k: Net.pub }); Net.tableNews(); Net.find = setTimeout(() => { if (mode === 'client' && !st) { lmsg = `Não encontrei a mesa ${c.toUpperCase()}. Confirma o código e pede ao anfitrião para ter o jogo aberto.`; render(); } }, 7000); } catch { leave('Não foi possível entrar na mesa. Tenta outra vez.'); }
  }
  let nt = 0; function notice(t, yes, f) { const a = $('aviso'), s = document.createElement('span'), y = document.createElement('button'), n = document.createElement('button'); s.textContent = t; y.textContent = yes; y.className = 'go'; n.textContent = 'Agora não'; a.replaceChildren(s, y, n); a.hidden = false; y.onclick = () => { a.hidden = true; f(); }; n.onclick = () => { a.hidden = true; }; clearTimeout(nt); nt = setTimeout(() => { a.hidden = true; }, 30000); }

  // ---------- botões ----------
  const opts = (id, arr, f) => { $(id).append(...arr.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => f(i); return b; })); };
  // Avatar: tudo à escolha e de graça
  prof.a = C.avOk(prof.a);
  $('avlista').append(...C.AV.map(([nome, ops], i) => { const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('div'); t.className = 'rot'; t.id = 'avr' + i; t.textContent = nome; b.className = 'lin sel'; b.id = 'av' + i; b.setAttribute('role', 'group'); b.setAttribute('aria-labelledby', t.id); d.append(t, b); return d; }));
  C.AV.forEach(([nome, ops], i) => opts('av' + i, ops, k => { const a = prof.a.split(''); a[i] = k.toString(36); prof.a = a.join(''); saveProf(); snd('toque'); render(); }));
  $('personalizar').onclick = () => go('avatar'); $('avsorte').onclick = () => { prof.a = C.AVN.map(n => (Math.random() * n | 0).toString(36)).join(''); saveProf(); render(); };
  $('avlimpa').onclick = () => { prof.a = C.AV0; saveProf(); render(); };
  opts('gente', C.PEOPLE, i => { prof.p = i; saveProf(); render(); }); opts('cores', C.SHIRTS.map(() => ''), i => { prof.c = i; saveProf(); render(); });
  [...$('cores').children].forEach((b, i) => { b.style.background = C.SHIRTS[i]; b.setAttribute('aria-label', ['Bordô', 'Azul', 'Amarelo', 'Verde', 'Branco', 'Roxo'][i]); });
  [...$('gente').children].forEach((b, i) => { const m = document.createElement('img'); m.alt = ''; b.setAttribute('aria-label', C.PEOPLE[i]); b.title = C.PEOPLE[i]; b.replaceChildren(m); });
  opts('gfx', ['Baixo', 'Médio', 'Alto', 'Automático'], i => { prof.gfx = i === 3 ? null : i; saveProf(); C.auto = i === 3; if (sceneOn) C.gfx(i === 3 ? 2 : i); render(); }); opts('nivel2', LV, i => { G.level = i; changed(); });
  opts('mfrases', FR, i => { closeMenus(); if (mode === 'solo') say(mySeat(G.seats), FR[i]); else Net.emote(i); });
  $('nome').value = prof.n; $('nome').oninput = e => { prof.n = e.target.value; saveProf(); clearTimeout(nt.n); Net.hello(); };
  $('volta').onclick = () => go('menu');
  addEventListener('keydown', e => { if (mode !== 'home' || document.querySelector('dialog[open]')) return; if (e.key === 'Escape' && tela !== 'menu') go('menu'); if (/^Arrow(Left|Right)$/.test(e.key) && e.target.tagName !== 'INPUT') { const L = [...document.querySelectorAll('.mc')], i = L.indexOf(document.activeElement); if (L.length) L[(i + (e.key === 'ArrowRight' ? 1 : L.length - (i < 0 ? 0 : 1))) % L.length].focus(); } });
  // Ecrã, resolução e limite de FPS
  { const alt = Math.round(screen.height * (devicePixelRatio || 1)), R0 = [[0, `Do ecrã (${Math.round(screen.width * (devicePixelRatio || 1))}×${alt})`], [2160, '3840×2160 (4K)'], [1440, '2560×1440'], [1080, '1920×1080'], [900, '1600×900'], [720, '1280×720'], [540, '960×540']];
    $('o-res').replaceChildren(...R0.map(([v, t]) => new Option(t, v))); $('o-cap').replaceChildren(...[[0, 'Sem limite (segue o monitor)'], [240, '240'], [165, '165'], [144, '144'], [120, '120'], [60, '60'], [30, '30']].map(([v, t]) => new Option(t, v)));
    if (![...$('o-res').options].some(o => +o.value === (prof.res | 0))) prof.res = 0; if (![...$('o-cap').options].some(o => +o.value === (prof.cap | 0))) prof.cap = 0;
    C.res = prof.res | 0; C.cap = prof.cap | 0;
    $('o-res').onchange = e => { prof.res = +e.target.value; saveProf(); C.setRes(prof.res); }; $('o-cap').onchange = e => { prof.cap = +e.target.value; saveProf(); C.cap = prof.cap; };
    $('o-cheio').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }); };
    document.addEventListener('fullscreenchange', () => { $('o-cheio').textContent = document.fullscreenElement ? 'Ecrã inteiro' : 'Janela'; }); }
  $('o-natal').onclick = () => { prof.natal = !natalOn(); saveProf(); location.reload(); };
  opts('pano', C.PANOS.map(() => ''), i => { prof.pano = i; saveProf(); if (sceneOn) C.cloth(i); render(); }); [...$('pano').children].forEach((b, i) => { b.style.background = C.PANOS[i][0]; b.setAttribute('aria-label', ['Bordô', 'Verde', 'Azul', 'Castanho', 'Cinzento'][i]); });
  $('o-mus').oninput = e => { prof.mus = +e.target.value; saveProf(); Musica.vol(prof.som ? prof.mus / 100 : 0); };
  $('o-vol').oninput = e => { prof.vol = +e.target.value; saveProf(); snd('carta'); };
  $('o-som').onclick = () => { prof.som = !prof.som; saveProf(); render(); }; $('o-pts').onclick = () => { prof.pts = !prof.pts; saveProf(); render(); }; $('o-fps').onclick = () => { prof.fps = !prof.fps; saveProf(); $('fps').hidden = !prof.fps; render(); }; $('o-regras').onclick = () => $('dregras').showModal();
  const conv = v => { $('convite').hidden = !v; $('abreconv').setAttribute('aria-expanded', v); }; $('abreconv').onclick = () => conv($('convite').hidden); conv(innerWidth >= 1000);
  $('criar').onclick = () => create(); $('entrarlink').onclick = () => join(hashCode());
  $('fcod').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.trim().toLowerCase(); if (ST && /^\d{5,20}$/.test(c)) steamJoin(c); else if (ST) { homeMsg = 'Escreve o código do Steam que o teu amigo te mandou (só números).'; render(); } else if (/^[a-z]{4}$/.test(c)) join(c); else { homeMsg = 'O código tem quatro letras.'; render(); } };
  $('sair1').onclick = $('sair2').onclick = () => leave();
  $('sortear').onclick = () => { E.shuffle(G.seats); pick = -1; changed(); };
  $('comecar').onclick = () => { fill(G.seats); pick = -1; E.deal(G); save(); render(); Net.publish(); step(true); };
  $('prox').onclick = () => { if (!running() || G.phase !== 'count') return; $('conta').hidden = true; E.deal(G); changed(); };
  $('steamconv').onclick = async () => { const ok = await ST.invite(); if (!ok) { lmsg = 'Não consegui abrir os convites do Steam. Manda o código aos teus amigos.'; render(); } };
  $('copiar').onclick = async () => { const b = $('copiar'); try { await navigator.clipboard.writeText($('lig').value); b.textContent = 'Copiado'; } catch { $('lig').select(); b.textContent = 'Seleciona'; } setTimeout(() => { b.textContent = 'Copiar'; }, 1800); };
  $('cima').onclick = () => tira('cima'); $('baixo').onclick = () => tira('baixo');
  $('dica').onclick = () => { const v = view(); if (v.myTurn) { hint = E.choose(G, v.me, 2); render(); $('estado').textContent = 'Eu jogava ' + E.name(hint).replace(/^./, c => c.toLowerCase()); } };
  $('camara').onclick = () => { cam = (cam + 1) % 3; C.view(cam); render(); $('estado').hidden = false; };
  const togg = (b, m) => { $(b).onclick = () => { const o = $(m).hidden; closeMenus(); $(m).hidden = !o; $(b).setAttribute('aria-expanded', o); }; }; togg('frases', 'mfrases'); togg('mais', 'mmais');
  function closeMenus() { for (const [b, m] of [['frases', 'mfrases'], ['mais', 'mmais']]) { $(m).hidden = true; $(b).setAttribute('aria-expanded', false); } }
  $('pontos').onclick = () => { prof.pts = !prof.pts; saveProf(); render(); }; $('som').onclick = () => { prof.som = !prof.som; saveProf(); render(); };
  C.onFps = n => { $('fps').hidden = !prof.fps; $('fps').textContent = n + ' FPS'; }; $('bfps').onclick = () => { prof.fps = !prof.fps; saveProf(); render(); $('fps').hidden = !prof.fps; };
  $('regras').onclick = () => { closeMenus(); $('dregras').showModal(); };
  $('acusa').onclick = acusar;
  $('vaza').onclick = () => { const v = view(); if (!v.last.length) return; const w = E.winner(v.last, E.suit(v.trump)); $('lv').replaceChildren(...v.last.map(x => { const d = document.createElement('div'); d.className = x === w ? 'g' : ''; const cv = Baralho.face(x.c); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', E.name(x.c)); d.append(cv); d.append(x.s === v.me ? 'Tu' : v.seats[x.s].n); return d; })); const p = v.last.reduce((a, x) => a + E.pts(x.c), 0); $('lvt').textContent = (w.s === v.me ? 'Ganhaste a vaza' : v.seats[w.s].n + ' ganhou a vaza') + (p === 1 ? ', 1 ponto.' : `, ${p} pontos.`); $('dvaza').showModal(); };
  document.querySelectorAll('.fecha').forEach(b => { b.onclick = () => b.closest('dialog').close(); }); document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  addEventListener('resize', () => render()); addEventListener('hashchange', () => { const c = hashCode(); if (c && c !== code) { if (mode === 'home') render(); else notice('Mudar para a mesa ' + c.toUpperCase() + '?', 'Mudar', () => { leave(); join(c); }); } });

  if (OWN) $('acesso').textContent = 'Envia esta ligação aos teus amigos. Não precisam de conta nem de instalar nada.';

  // Natal: ligado por omissão de 1 de dezembro a 6 de janeiro
  function natalOn() { if (prof.natal != null) return prof.natal; const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); }

  // ---------- arranque ----------
  let resume = null; const hot = window.claude && window.claude.hot; hot && hot.snapshot && hot.snapshot(snap);
  const boot = data => {
    const d = data && data.mode ? data : store('sueca.sess', undefined, sessionStorage);
    if (d && d.pid) { pid = d.pid; store('sueca.pid', pid, sessionStorage); }
    if (d && d.mode === 'solo' && d.G) startSolo(d.G); else if (d && d.mode === 'host' && d.G) resume = () => create(d); else if (d && d.mode === 'client' && d.code) resume = () => join(d.code);
    if (hashCode()) tela = 'amigos'; render(); Net.init();
    Promise.race([Promise.all([document.fonts.load('40px "Rozha One"'), document.fonts.load('500 40px "Alegreya Sans"'), document.fonts.load('600 40px "Zilla Slab"')]).catch(() => { }), new Promise(r => setTimeout(r, 2500))]).then(() => Promise.race([Modelos.carregar('modelos.glb').then(() => Modelos.carregar('sala.glb')).then(() => Modelos.carregar('cadeiras.glb')).catch(e => console.warn(e)), new Promise(r => setTimeout(r, 20000))])).then(() => { try { C.pano = int(prof.pano, C.PANOS.length); C.natal = natalOn(); C.init($('c')); $('carga').hidden = true; if (prof.gfx != null) { C.auto = false; C.gfx(prof.gfx); } sceneOn = true; if (tela === 'amigos') C.near(true); render(); porta(); } catch (e) { console.error(e); $('carga').textContent = 'Este browser não consegue mostrar 3D (WebGL). Ativa a aceleração gráfica ou usa outro browser.'; } });
  };
  hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
}
