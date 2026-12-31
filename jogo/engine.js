// Motor da sueca: regras, contagem e jogadores do computador. Sem DOM nem 3D.
// Carta = 0..39: naipe = c/10|0, força = c%10 (2,3,4,5,6,Dama,Valete,Rei,7,Ás)
(function (root) {
  const RANKS = ['2', '3', '4', '5', '6', 'D', 'V', 'R', '7', 'A'];
  const RNAME = ['Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Dama', 'Valete', 'Rei', 'Sete', 'Ás'];
  const SNAME = ['copas', 'espadas', 'ouros', 'paus'];
  const PTS = [0, 0, 0, 0, 0, 2, 3, 4, 10, 11];
  const suit = c => c / 10 | 0, rank = c => c % 10, pts = c => PTS[c % 10];
  const name = c => RNAME[rank(c)] + ' de ' + SNAME[suit(c)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const beats = (a, b, tr) => suit(a) === suit(b) ? a > b : suit(a) === tr; // a, jogada depois de b, ganha a b?
  const winner = (t, tr) => { let w = t[0]; for (const x of t) if (x !== w && beats(x.c, w.c, tr)) w = x; return w; };
  const legal = (hand, trick) => { if (!trick.length) return hand; const s = suit(trick[0].c), f = hand.filter(c => suit(c) === s); return f.length ? f : hand; };

  function newMatch(seats, level) {
    return { seats, level: level ?? 2, phase: 'lobby', deal: 0, dealer: Math.random() * 4 | 0, turn: 0, trump: 0, hands: [[], [], [], []], voids: [0, 0, 0, 0],
      trick: [], h: [], wt: [], last: [], taken: [0, 0], games: [0, 0], sets: [0, 0], stake: 0, res: null, ren: [], fresh: -1 };
  }
  // Baralha-se e parte-se primeiro; quem dá escolhe se tira o trunfo por cima ou por baixo do baralho.
  // Entre mãos o baralho não nasce de novo: juntam-se as vazas como ficaram, baralha-se à mão e parte-se.
  const gather = G => { const p = [[], []]; G.wt.forEach((t, k) => p[t].push(...G.h.slice(k * 4, k * 4 + 4))); return Math.random() < .5 ? p[0].concat(p[1]) : p[1].concat(p[0]); };
  function mix(d) { // baralhar à mão: uns molhos passados de cima para baixo, três a cinco vezes. Não desfaz tudo
    for (let p = 0, n = 3 + (Math.random() * 3 | 0); p < n; p++) { const o = []; for (let i = 0; i < d.length;) { const k = 2 + (Math.random() * 6 | 0); o.unshift(...d.slice(i, i + k)); i += k; } d = o; }
    return d;
  }
  const cut = d => { const k = 10 + (Math.random() * 21 | 0); return d.slice(k).concat(d.slice(0, k)); };
  function deal(G) {
    if (G.res) G.dealer = (G.dealer + 1) % 4;
    if (G.res && G.res.over) G.games = [0, 0];
    Object.assign(G, { deck: G.h && G.h.length === 40 && new Set(G.h).size === 40 ? cut(mix(gather(G))) : shuffle([...Array(40).keys()]), how: '', hands: [[], [], [], []], dealt: [[], [], [], []], trump: 0, deal: G.deal + 1, turn: G.dealer, trick: [], h: [], wt: [], last: [], voids: [0, 0, 0, 0], taken: [0, 0], res: null, ren: [], fresh: -1, prev: null, phase: 'dar' });
  }
  function give(G, how) {
    if (G.phase !== 'dar') return false; const d = G.deck, D = G.dealer, up = how === 'cima';
    // por cima: o trunfo e nove para quem dá, o resto pela esquerda; por baixo: dez para a direita e as últimas para quem dá
    (up ? [0, 3, 2, 1] : [1, 2, 3, 0]).forEach((o, i) => { G.hands[(D + o) % 4] = d.slice(i * 10, i * 10 + 10); });
    G.trump = up ? d[0] : d[39]; G.how = up ? 'cima' : 'baixo'; G.dealt = G.hands.map(h => h.slice()); delete G.deck; G.turn = (D + 1) % 4; G.phase = 'play'; return true;
  }
  function play(G, s, c) {
    if (G.phase !== 'play' || G.turn !== s || !G.hands[s].includes(c)) return false;
    // Renúncia: pode jogar-se outro naipe tendo o pedido. Fica guardado em segredo (ren) até alguém acusar.
    if (!legal(G.hands[s], G.trick).includes(c)) (G.ren = G.ren || []).push({ s, c, k: G.wt.length });
    if (G.voids[s] >> suit(c) & 1) G.fresh = s;      // mostrou um naipe a que antes não assistiu: quem estiver atento repara
    if (G.trick.length && suit(c) !== suit(G.trick[0].c)) G.voids[s] |= 1 << suit(G.trick[0].c);
    G.hands[s] = G.hands[s].filter(x => x !== c);
    G.trick.push({ s, c }); G.h.push(c);
    if (G.trick.length === 4) G.phase = 'show'; else G.turn = (s + 1) % 4;
    return true;
  }
  function collect(G) {
    if (G.phase !== 'show') return;
    const w = winner(G.trick, suit(G.trump)).s;
    G.taken[w % 2] += G.trick.reduce((a, x) => a + pts(x.c), 0);
    G.wt.push(w % 2); G.last = G.trick; G.trick = []; G.turn = w; G.phase = 'play';
    if (G.h.length === 40) score(G);
  }
  function score(G) {
    const [a, b] = G.taken, win = a === b ? -1 : a > b ? 0 : 1, all = G.wt.every(t => t === G.wt[0]);
    let val = 0; const prev = { games: G.games.slice(), sets: G.sets.slice(), stake: G.stake };
    if (win >= 0) { val = all ? 4 : (Math.max(a, b) > 90 ? 2 : 1) + G.stake; G.stake = 0; G.games[win] = Math.min(4, G.games[win] + val); }
    else G.stake++;                                   // 60-60: a mão seguinte vale mais um jogo
    G.prev = prev;
    const over = win >= 0 && G.games[win] >= 4;
    if (over) G.sets[win]++;
    G.res = { pts: [a, b], win, val, all, over }; G.phase = 'count';
  }

  // Acusar renúncia, em qualquer altura da mão ou na contagem, antes de se voltar a baralhar.
  // Se a outra equipa renunciou, quem acusa marca 4 jogos; se não, marcam os acusados.
  function accuse(G, by) {
    if (!['play', 'show', 'count'].includes(G.phase) || (G.res && G.res.ren)) return false;
    if (G.phase === 'count') { if (!G.prev) return false; G.games = G.prev.games.slice(); G.sets = G.prev.sets.slice(); }
    const t = by % 2, f = (G.ren || []).find(x => x.s % 2 !== t), win = f ? t : 1 - t;
    G.games[win] = 4; G.sets[win]++; G.stake = 0; G.fresh = -1;
    G.res = { pts: G.taken.slice(), win, val: 4, all: false, over: true, ren: { by, ok: !!f, s: f ? f.s : 0, c: f ? f.c : 0 } }; G.phase = 'count'; return true;
  }
  // Um computador às vezes arrisca a renúncia para não entregar uma carta gorda ao adversário
  function cheat(G, s) {
    const h = G.hands[s], t = G.trick, tr = suit(G.trump); if (!t.length || h.length < 4) return -1;
    const L = legal(h, t), w = winner(t, tr); if (L.length === h.length || w.s % 2 === s % 2 || L.some(c => pts(c) < 10 || beats(c, w.c, tr))) return -1;
    const o = h.filter(c => !L.includes(c) && suit(c) !== tr && pts(c) === 0); return o.length ? Math.min(...o) : -1;
  }

  // Jogada "de senso comum", também usada nas simulações
  function heur(hand, trick, tr, seen) {
    const L = legal(hand, trick);
    if (L.length === 1) return L[0];
    const isTop = c => { for (let x = c + 1; suit(x) === suit(c) && x < 40; x++) if (!seen[x] && !hand.includes(x)) return false; return true; };
    const low = a => { let b = a[0], v = 1e9; for (const c of a) { const k = pts(c) * 10 + rank(c) + (suit(c) === tr ? 45 : 0); if (k < v) { v = k; b = c; } } return b; };
    const fat = a => { let b = a[0], v = -1e9; for (const c of a) { const k = (suit(c) === tr ? -60 : 0) + pts(c) * 5 - rank(c); if (k > v) { v = k; b = c; } } return b; };
    if (!trick.length) {
      const top = L.filter(c => suit(c) !== tr && rank(c) > 4 && isTop(c));
      return top.length ? fat(top) : low(L);
    }
    const w = winner(trick, tr), mate = trick.length > 1 && trick[trick.length - 2] === w, end = trick.length === 3;
    const W = L.filter(c => beats(c, w.c, tr)), pot = trick.reduce((a, x) => a + pts(x.c), 0);
    if (mate && (end || isTop(w.c) || suit(w.c) === tr)) { const f = L.filter(c => suit(c) !== tr); return fat(f.length ? f : L); }
    if (W.length) {
      const own = W.filter(c => suit(c) !== tr || suit(trick[0].c) === tr);
      if (own.length) { if (end) return fat(own); const t = own.filter(isTop); if (t.length) return fat(t); if (!mate && pot > 3) return Math.min(...own.filter(c => rank(c) !== 8).concat(own.length ? [Math.max(...own)] : [])); }
      else if (!mate && (pot >= 4 || (end && pot > 0))) return Math.min(...W);
    }
    return low(L);
  }

  // Dificuldade alta: imagina distribuições possíveis (sem espreitar as mãos) e joga-as até ao fim
  function think(G, s, N) {
    const hand = G.hands[s], L = legal(hand, G.trick), tr = suit(G.trump);
    if (L.length === 1) return L[0];
    const seen = new Uint8Array(40); for (const c of G.h) seen[c] = 1;
    const fixed = !seen[G.trump] && s !== G.dealer;
    const unk = []; for (let c = 0; c < 40; c++) if (!seen[c] && !hand.includes(c) && !(fixed && c === G.trump)) unk.push(c);
    const need = G.hands.map((h, i) => i === s ? 0 : h.length - (fixed && i === G.dealer ? 1 : 0)); // só o número de cartas, que é público
    const sum = new Float64Array(L.length);
    for (let n = 0; n < N; n++) {
      let H;
      for (let t = 0; t < 12; t++) {
        H = [[], [], [], []]; H[s] = hand; const left = need.slice(), u = shuffle(unk.slice()); let ok = true;
        const el = c => [0, 1, 2, 3].filter(i => i !== s && need[i] && !(G.voids[i] >> suit(c) & 1));
        u.sort((a, b) => el(a).length - el(b).length);
        for (const c of u) {
          let o = el(c).filter(i => left[i]); if (!o.length) { ok = false; if (t < 11) break; o = [0, 1, 2, 3].filter(i => left[i]); }
          let r = Math.random() * o.reduce((a, i) => a + left[i], 0), k = 0; while ((r -= left[o[k]]) >= 0 && k < o.length - 1) k++;
          H[o[k]].push(c); left[o[k]]--;
        }
        if (ok) break;
      }
      if (fixed) H[G.dealer].push(G.trump);
      L.forEach((c, i) => { sum[i] += rollout(G, H, s, c, tr, seen); });
    }
    let b = 0; for (let i = 1; i < L.length; i++) if (sum[i] > sum[b] + 1e-9 || (Math.abs(sum[i] - sum[b]) < 1e-9 && pts(L[i]) * 10 + rank(L[i]) < pts(L[b]) * 10 + rank(L[b]))) b = i;
    return L[b];
  }
  function rollout(G, H, s, c, tr, seen0) {
    const h = H.map(x => x.slice()), seen = seen0.slice(), tk = G.taken.slice(); let trick = G.trick.slice(), p = s, m = c;
    for (;;) {
      h[p].splice(h[p].indexOf(m), 1); trick.push({ s: p, c: m }); seen[m] = 1;
      if (trick.length === 4) { const w = winner(trick, tr).s; tk[w % 2] += trick.reduce((a, x) => a + pts(x.c), 0); trick = []; p = w; if (!h[p].length) break; }
      else p = (p + 1) % 4;
      m = heur(h[p], trick, tr, seen);
    }
    const me = tk[s % 2], ot = 120 - me;
    return me + (me > 60 ? 30 : me === 60 ? 15 : 0) + (me > 90 ? 20 : 0) - (ot > 90 ? 20 : 0);
  }
  function choose(G, s, level) {
    const L = legal(G.hands[s], G.trick);
    if (level === 0 && Math.random() < .4) return L[Math.random() * L.length | 0];
    if (level === 2) return think(G, s, 250);
    const seen = new Uint8Array(40); for (const c of G.h) seen[c] = 1;
    return heur(G.hands[s], G.trick, suit(G.trump), seen);
  }
  root.Sueca = { RANKS, SNAME, PTS, suit, rank, pts, name, winner, legal, newMatch, deal, give, play, collect, choose, shuffle, accuse, cheat };
  if (typeof module !== 'undefined') module.exports = root.Sueca;
})(typeof window !== 'undefined' ? window : globalThis);
