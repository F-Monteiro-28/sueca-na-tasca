// A sala da tasca: chão, paredes, teto, balcão, adereços, enfeites de Natal e as luzes da sala.
// Não depende de mais nada além do THREE (r160) e do leitor Modelos. Uso:
//   const sala = Sala.build(THREE, scene, Modelos, { natal: true });   ->  { lamp, spots, update(t, dt) }
// Tudo o que é fixo fica fundido em poucas malhas (uma por material), para custar poucas chamadas de desenho.
(function () {
  'use strict';
  const PI = Math.PI;
  // ---------- medidas (metros); a mesa de jogo está na origem ----------
  const X0 = 3.43, ZS = 3.43, ZN = -4.13, HT = 3.36;      // paredes em x = ±X0, z = ZS (entrada) e z = ZN (balcão); altura do teto
  const AZ = .14, RP = .09, NF = 8, DADO = RP + NF * AZ + .035; // azulejo de 14 cm, rodapé de pedra, 8 fiadas e friso: lambril até 1,245 m
  const sm = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

  function build(T, scene, Modelos, opts) {
    const natal = !!(opts && opts.natal), M = Modelos || {}, pecas = M.peca || {}, tem = n => !!pecas[n];
    let sd = 20261225; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rn() * (b - a);
    const L = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    const root = new T.Group(); root.name = 'sala'; scene.add(root);

    // ---------- texturas pintadas em canvas ----------
    const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
    const tx = (c, o) => { const t = new T.CanvasTexture(c); o = o || {}; t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); } return t; };
    const hex2 = a => Math.round(a * 255).toString(16).padStart(2, '0');
    const blot = (g, w, h, n, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = rn() * w, y = rn() * h, r = r0 + rn() * (r1 - r0), c = cols[rn() * cols.length | 0]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, c + hex2(a)); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } };

    // chão: lajes de granito gasto, em fiadas de larguras diferentes. A textura cobre meia sala e repete 2x2.
    const FW = X0, FD = (ZS - ZN) / 2, lajes = [];
    { const nf = 7, hs = [...Array(nf)].map(() => rr(.85, 1.15)), tot = hs.reduce((a, b) => a + b); let y = 0;
      for (let f = 0; f < nf; f++) { const h = hs[f] / tot * FD, n = 4 + (rn() * 2 | 0), ws = [...Array(n)].map(() => rr(.7, 1.3)), tw = ws.reduce((a, b) => a + b); let x = rn() * FW; for (let k = 0; k < n; k++) { const w = ws[k] / tw * FW; lajes.push({ x: x % FW, y, w, h, t: rn(), q: rn(), u: rn() }); x += w; } y += h; } }
    const cadaLaje = (s, sy, f) => { for (const l of lajes) for (const dx of [0, -FW]) { if (l.x + l.w + dx <= 0) continue; f(l, (l.x + dx) * s, l.y * sy, l.w * s, l.h * sy); } };
    const chaoCor = cv(2048, 2048, (g, w, h) => { const s = w / FW, sy = h / FD; g.fillStyle = '#322d27'; g.fillRect(0, 0, w, h);
      cadaLaje(s, sy, (l, x, y, a, b) => { const frio = l.u > .72, v = 37 + l.t * 7.5, hh = frio ? 40 : 26 + l.q * 14, st = frio ? 2 + l.q * 2 : 7 + l.u * 7; g.fillStyle = `hsl(${hh} ${st}% ${v}%)`; g.beginPath(); g.roundRect(x + 2.2, y + 2.2, a - 4.4, b - 4.4, 4); g.fill(); });
      blot(g, w, h, 240, ['#2e2a25', '#b9b0a0', '#5d5248', '#8a7f6c'], 30, 170, .1);
      for (let i = 0; i < 52000; i++) { const x = rn() * w, y = rn() * h, k = rn(); g.fillStyle = k < .45 ? 'rgba(38,34,30,.3)' : k < .8 ? 'rgba(226,220,206,.22)' : 'rgba(120,96,70,.25)'; const r = 1 + rn() * 1.8; g.fillRect(x, y, r, r); }
      cadaLaje(s, sy, (l, x, y, a, b) => { for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(30,26,22,${.085 - k * .018})`; g.lineWidth = 3 + k * 5; g.strokeRect(x + 2, y + 2, a - 4, b - 4); } if (l.u > .82) { g.strokeStyle = 'rgba(36,31,27,.5)'; g.lineWidth = 1.3; g.beginPath(); let px = x + a * (.2 + l.t * .6), py = y + 3; g.moveTo(px, py); while (py < y + b - 6) { px += (rn() - .5) * 26; py += 8 + rn() * 22; g.lineTo(px, Math.min(py, y + b - 3)); } g.stroke(); } });
      g.strokeStyle = 'rgba(40,36,31,.55)'; g.lineWidth = 1.5; cadaLaje(s, sy, (l, x, y, a, b) => { g.strokeRect(x + 1.4, y + 1.4, a - 2.8, b - 2.8); }); });
    const chaoDet = cv(1024, 1024, (g, w, h) => { const s = w / FW, sy = h / FD; g.fillStyle = 'rgb(40,238,0)'; g.fillRect(0, 0, w, h);   // R = relevo, G = rugosidade
      cadaLaje(s, sy, (l, x, y, a, b) => { g.fillStyle = `rgb(${150 + l.t * 30 | 0},${150 + l.q * 34 | 0},0)`; g.beginPath(); g.roundRect(x + 2.4, y + 2.4, a - 4.8, b - 4.8, 3); g.fill(); g.fillStyle = `rgb(${188 + l.t * 30 | 0},${104 + l.q * 36 | 0},0)`; g.beginPath(); g.roundRect(x + 4.5, y + 4.5, a - 9, b - 9, 5); g.fill(); });
      blot(g, w, h, 500, ['#ffff00', '#000000', '#553300'], 6, 60, .1); });
    const tChao = tx(chaoCor, { rep: [2, 2] }), tChaoD = tx(chaoDet, { rep: [2, 2], data: 1 });

    // azulejos: atlas de 4x2 células (padrão pintado à mão em quatro versões, cercadura em duas, friso e branco)
    const AZUL = '#1c3a86', AGUA = 'rgba(50,90,170,.62)', OCRE = '#d29a2b', VID = '#f1efe5';
    const tremor = S => (rn() - .5) * .014 * S;
    function vidrado(g, S) { g.fillStyle = VID; g.fillRect(0, 0, S, S); for (let i = 0; i < 7; i++) { const x = rn() * S, y = rn() * S, r = S * rr(.2, .5), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rn() < .5 ? 'rgba(214,224,236,.32)' : 'rgba(250,246,230,.4)'); q.addColorStop(1, 'rgba(240,238,228,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); } }
    function junta(g, S) { g.strokeStyle = 'rgba(70,84,110,.16)'; g.lineWidth = S * .05; g.strokeRect(0, 0, S, S); g.strokeStyle = '#bdb6a4'; g.lineWidth = S * .016; g.strokeRect(0, 0, S, S); }
    function padrao(g, S) { // um azulejo: quarto de medalhão num canto, roseta pequena no canto oposto; rodado quatro vezes faz o tapete
      g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); vidrado(g, S);
      const arco = (r, lw, c) => { g.beginPath(); g.arc(0, 0, r * S, 0, 7); g.lineWidth = lw * S; g.strokeStyle = c; g.stroke(); }, disco = (x, y, r, c) => { g.beginPath(); g.arc(x * S, y * S, r * S, 0, 7); g.fillStyle = c; g.fill(); };
      const petala = (a, d, la, lb, fill, line) => { g.save(); g.rotate(a); g.beginPath(); g.ellipse(d * S, 0, la * S, lb * S, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = AZUL; g.lineWidth = line * S; g.stroke(); g.beginPath(); g.moveTo((d - la * .7) * S, 0); g.lineTo((d + la * .7) * S, 0); g.lineWidth = line * .6 * S; g.stroke(); } g.restore(); };
      g.save(); g.translate(S + tremor(S), S + tremor(S));                                  // medalhão
      disco(0, 0, .58, 'rgba(110,142,205,.2)'); arco(.585, .042, AZUL); arco(.662, .016, AZUL); arco(.18, .026, AZUL); disco(0, 0, .1, AZUL);
      for (const a of [PI + PI / 8, PI + PI * 3 / 8]) petala(a + tremor(1) * 2, .375, .125, .066, AGUA, .02);
      for (const a of [PI + .02, PI + PI / 4, PI * 1.5 - .02]) { g.save(); g.rotate(a); disco(.74, 0, .026, AZUL); g.restore(); }
      g.restore(); g.save(); g.translate(tremor(S), tremor(S));                              // roseta
      arco(.13, .016, AZUL); petala(PI / 4, .235, .09, .042, AZUL, 0); disco(0, 0, .068, OCRE); arco(.068, .016, AZUL); g.restore();
      for (const [x, y] of [[1, 0], [0, 1]]) { g.save(); g.translate(x * S, y * S); disco(0, 0, .05, AZUL); arco(.1, .014, AZUL); g.restore(); }
      junta(g, S); g.restore();
    }
    function cercadura(g, S) { g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); vidrado(g, S);
      g.fillStyle = AZUL; g.fillRect(0, S * .06, S, S * .055); g.fillRect(0, S * .885, S, S * .055); g.fillRect(0, S * .155, S, S * .012); g.fillRect(0, S * .833, S, S * .012);
      g.strokeStyle = AZUL; g.lineWidth = S * .016; for (const sgn of [-1, 1]) { g.beginPath(); for (let x = 0; x <= S; x += S / 32) g.lineTo(x, S * .5 + sgn * Math.sin(x / S * 2 * PI) * S * .17 + tremor(S) * .3); g.stroke(); }
      for (const x of [0, 1]) { g.save(); g.translate(x * S, S * .5); g.rotate(PI / 4); g.fillStyle = AZUL; g.fillRect(-S * .05, -S * .05, S * .1, S * .1); g.restore(); }
      for (let k = 0; k < 4; k++) { g.save(); g.translate(S * .5, S * .5); g.rotate(k * PI / 2); g.beginPath(); g.ellipse(S * .115, 0, S * .075, S * .036, 0, 0, 7); g.fillStyle = AGUA; g.fill(); g.strokeStyle = AZUL; g.lineWidth = S * .012; g.stroke(); g.restore(); }
      g.beginPath(); g.arc(S * .5, S * .5, S * .05, 0, 7); g.fillStyle = OCRE; g.fill(); g.strokeStyle = AZUL; g.lineWidth = S * .012; g.stroke(); junta(g, S); g.restore(); }
    const azCor = cv(1024, 512, g => { const S = 256; for (let k = 0; k < 8; k++) { g.save(); g.translate((k % 4) * S, (k / 4 | 0) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); if (k < 4) padrao(g, S); else if (k < 6) cercadura(g, S); else { g.fillStyle = k === 6 ? '#1c3a82' : VID; g.fillRect(0, 0, S, S); if (k === 7) vidrado(g, S); else blot(g, S, S, 12, ['#2c50a0', '#142c66'], 30, 110, .3); junta(g, S); } g.restore(); } });
    const azRel = cv(512, 256, g => { const S = 128; for (let k = 0; k < 8; k++) { const x = (k % 4) * S, y = (k / 4 | 0) * S; g.fillStyle = '#3a3a3a'; g.fillRect(x, y, S, S); for (let i = 1; i <= 7; i++) { const v = 90 + i * 17; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + i, y + i, S - 2 * i, S - 2 * i); } } blot(g, 512, 256, 60, ['#ffffff', '#000000'], 10, 50, .08); });
    const tAz = tx(azCor), tAzR = tx(azRel, { data: 1 });
    const celula = k => { const e = .004, u = (k % 4) / 4, v = 1 - ((k / 4 | 0) + 1) / 2; return [u + e, v + e * 2, u + .25 - e, v + .5 - e * 2]; };   // [u0,v0,u1,v1]

    // cal: branco quente, mais escurecido pelo fumo junto ao teto
    const tCal = tx(cv(1024, 512, (g, w, h) => { g.fillStyle = '#dccfb5'; g.fillRect(0, 0, w, h); blot(g, w, h, 130, ['#ece2cc', '#c4b596', '#d2c4a8'], 40, 190, .2); blot(g, w, h, 260, ['#f4ecd9', '#bdae90'], 4, 22, .1);
      let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(104,80,50,.5)'); q.addColorStop(.35, 'rgba(110,88,56,.14)'); q.addColorStop(.75, 'rgba(120,96,62,0)'); q.addColorStop(1, 'rgba(96,84,66,.16)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), { rep: [1, 1] });
    const tCalR = tx(cv(512, 512, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); blot(g, w, h, 900, ['#ffffff', '#222222'], 4, 30, .2); }), { rep: [1, 1], data: 1 });
    // madeira: só o veio, em cinzento claro; a cor vem dos vértices (serve para madeira escura, clara ou pintada)
    const veio = bump => (g, w, h) => { g.fillStyle = bump ? '#999' : '#d9d9d9'; g.fillRect(0, 0, w, h); for (let i = 0; i < 280; i++) { const y = rn() * h, a = 2 + rn() * 9, f = 1 + (rn() * 3 | 0), ph = rn() * 6.3; g.strokeStyle = bump ? '#444' : '#4a4a4a'; g.globalAlpha = bump ? .05 + rn() * .2 : .035 + rn() * .12; g.lineWidth = .6 + rn() * 2.6; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * 6.283 * f + ph) * a); g.stroke(); } g.globalAlpha = 1; };
    const k0 = sd, tMad = tx(cv(512, 512, veio(false)), { rep: [1, 1] }); sd = k0; const tMadR = tx(cv(512, 512, veio(true)), { rep: [1, 1], data: 1 });
    const tMarm = tx(cv(1024, 256, (g, w, h) => { g.fillStyle = '#dedbd3'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, ['#f6f4ee', '#b3aea5'], 20, 120, .3); g.strokeStyle = '#85827c'; for (let k = 0; k < 30; k++) { let x = rn() * w, y = rn() * h; g.globalAlpha = .15 + rn() * .3; g.lineWidth = .5 + rn() * 1.8; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 9; n++) { x += 20 + rn() * 40; y += (rn() - .45) * 46; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }), { rep: [1, 1] });
    const tToalha = tx(cv(128, 128, (g, w) => { const n = 4, s = w / n; g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i % 2, b = j % 2; if (a || b) { g.fillStyle = a && b ? '#2f5aa6' : '#93acd6'; g.fillRect(i * s, j * s, s, s); } } }), { rep: [1, 1] });
    const F1 = '"Rozha One",Georgia,serif', F2 = '"Alegreya Sans","Segoe UI",sans-serif';
    const tGiz = tx(cv(1024, 276, (g, w, h) => { g.fillStyle = '#1f2b27'; g.fillRect(0, 0, w, h); blot(g, w, h, 40, ['#33433d', '#16201c'], 40, 200, .35); g.fillStyle = '#f2efe2'; g.textBaseline = 'middle';
      g.textAlign = 'center'; g.font = '400 82px ' + F1; g.fillText('Petiscos', w / 2, 66); g.strokeStyle = '#f2efe2'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 155, 114); g.quadraticCurveTo(w / 2, 124, w / 2 + 155, 114); g.stroke();
      g.font = '500 43px ' + F2; const linha = (x0, x1, y, a, b) => { g.textAlign = 'left'; g.fillText(a, x0, y); g.textAlign = 'right'; g.fillText(b, x1, y); };
      [['Bifana', '3,50'], ['Caldo verde', '2,50'], ['Moelas', '4,00']].forEach(([a, b], i) => linha(34, 338, 64 + i * 66, a, b)); [['Pataniscas', '3,00'], ['Tremoços', '1,00'], ['Super Bock', '1,50']].forEach(([a, b], i) => linha(686, 990, 64 + i * 66, a, b));
      g.textAlign = 'center'; g.font = '500 44px ' + F2; if (natal) { g.fillStyle = '#f0c14a'; g.fillText('Hoje há bolo-rei', w / 2, 170); g.fillStyle = '#e8695f'; g.font = '400 44px ' + F1; g.fillText('Boas Festas!', w / 2, 230); } else { g.fillStyle = '#f0c14a'; g.fillText('Vinho da casa', w / 2, 170); g.fillStyle = '#f2efe2'; g.font = '500 38px ' + F2; g.fillText('tinto · branco', w / 2, 228); } }));
    // quadros, placa, relógio, calendário e tapete: tudo no mesmo atlas
    const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const tQuad = tx(cv(1024, 1024, g => { g.fillStyle = '#888'; g.fillRect(0, 0, 1024, 1024);
      // placa esmaltada
      g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#1f3f8b'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 228); g.lineWidth = 3; g.strokeRect(28, 28, 456, 200); g.fillStyle = '#1f3f8b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 84px ' + F1; g.fillText('FIADO', 256, 96); g.font = '400 58px ' + F1; g.fillText('só amanhã', 256, 176);
      // relógio (marca a hora a que a sala foi feita)
      g.save(); g.translate(640, 128); g.fillStyle = '#fbf8ee'; g.fillRect(-128, -128, 256, 256); g.strokeStyle = '#222'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -96); g.stroke(); g.restore(); } const n = new Date(), mao = (a, l, wd) => { g.save(); g.rotate(a); g.lineWidth = wd; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); }; mao((n.getHours() % 12 + n.getMinutes() / 60) * PI / 6, 58, 10); mao(n.getMinutes() * PI / 30, 88, 6); g.restore();
      // calendário de parede
      g.save(); g.translate(768, 0); g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#a81e2c'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 40px ' + F1; g.fillText(MESES[n.getMonth()], 128, 38); g.fillStyle = '#2a2a2e'; g.font = '700 20px ' + F2; const d0 = new Date(n.getFullYear(), n.getMonth(), 1).getDay(), nd = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(); for (let d = 1; d <= nd; d++) { const c = (d0 + d - 1) % 7, r = (d0 + d - 1) / 7 | 0; g.fillStyle = c === 0 ? '#a81e2c' : '#2a2a2e'; if (d === n.getDate()) { g.strokeStyle = '#a81e2c'; g.lineWidth = 3; g.beginPath(); g.arc(22 + c * 35.5, 98 + r * 30, 14, 0, 7); g.stroke(); } g.fillText(d, 22 + c * 35.5, 99 + r * 30); } g.restore();
      // quadro 1: barco ao fim da tarde
      const moldura = (x, f) => { g.save(); g.translate(x, 256); g.beginPath(); g.rect(0, 0, 256, 320); g.clip(); g.fillStyle = '#efe7d3'; g.fillRect(0, 0, 256, 320); g.save(); g.beginPath(); g.rect(22, 22, 212, 276); g.clip(); f(); g.restore(); g.strokeStyle = 'rgba(60,45,30,.35)'; g.lineWidth = 2; g.strokeRect(22, 22, 212, 276); g.restore(); };
      moldura(0, () => { let q = g.createLinearGradient(0, 22, 0, 210); q.addColorStop(0, '#f0b76a'); q.addColorStop(1, '#f6dfa8'); g.fillStyle = q; g.fillRect(0, 0, 256, 320); g.fillStyle = '#f7ead0'; g.beginPath(); g.arc(176, 150, 30, 0, 7); g.fill(); g.fillStyle = '#2f5d8a'; g.fillRect(0, 200, 256, 120); g.fillStyle = '#3f74a3'; for (let k = 0; k < 5; k++) g.fillRect(30 + k * 37 % 150, 216 + k * 17, 70, 3); g.fillStyle = '#1d2f4a'; g.beginPath(); g.moveTo(52, 196); g.quadraticCurveTo(128, 236, 204, 192); g.lineTo(186, 222); g.lineTo(74, 222); g.fill(); g.fillStyle = '#f6f1e2'; g.beginPath(); g.moveTo(122, 186); g.lineTo(122, 62); g.quadraticCurveTo(198, 128, 190, 182); g.fill(); g.fillStyle = '#b5352c'; g.beginPath(); g.moveTo(113, 184); g.lineTo(113, 90); g.lineTo(66, 180); g.fill(); });
      // quadro 2: guitarra portuguesa
      moldura(256, () => { g.fillStyle = '#7c1f2b'; g.fillRect(0, 0, 256, 320); g.save(); g.translate(128, 170); g.rotate(.32); g.fillStyle = '#d9a04a'; g.beginPath(); g.ellipse(0, 52, 62, 70, 0, 0, 7); g.fill(); g.fillStyle = '#b8782c'; g.beginPath(); g.ellipse(0, 52, 62, 70, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = '#8a5520'; g.stroke(); g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(0, 40, 17, 0, 7); g.fill(); g.fillStyle = '#5b3a1e'; g.fillRect(-9, -122, 18, 112); g.fillStyle = '#d9a04a'; g.beginPath(); g.moveTo(-26, -150); g.quadraticCurveTo(0, -112, 26, -150); g.quadraticCurveTo(0, -166, -26, -150); g.fill(); g.strokeStyle = '#f3e9cf'; g.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 3, -140); g.lineTo(k * 5, 96); g.stroke(); } g.fillStyle = '#2a1a12'; g.fillRect(-20, 92, 40, 7); g.restore(); });
      // quadro 3: socalcos de vinha e rio
      moldura(512, () => { g.fillStyle = '#f1dfae'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#e39a3c'; g.beginPath(); g.arc(180, 84, 26, 0, 7); g.fill(); const cols = ['#8fa863', '#6d8f4e', '#4f7641', '#3b5f38']; for (let k = 0; k < 4; k++) { g.fillStyle = cols[k]; g.beginPath(); g.moveTo(0, 150 + k * 34); g.quadraticCurveTo(110, 96 + k * 40, 256, 162 + k * 26); g.lineTo(256, 320); g.lineTo(0, 320); g.fill(); g.strokeStyle = 'rgba(40,60,34,.5)'; g.lineWidth = 2; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(0, 150 + k * 34 + j * 8); g.quadraticCurveTo(110, 96 + k * 40 + j * 8, 256, 162 + k * 26 + j * 8); g.stroke(); } } g.fillStyle = '#4b79a8'; g.beginPath(); g.moveTo(0, 290); g.quadraticCurveTo(120, 250, 256, 284); g.lineTo(256, 320); g.lineTo(0, 320); g.fill(); });
      // quadro 4: cartaz do vinho da casa
      moldura(768, () => { g.fillStyle = '#efe3c2'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#5a1730'; for (let r = 0; r < 4; r++) for (let k = 0; k <= 3 - r; k++) { g.beginPath(); g.arc(128 - (3 - r) * 15 + k * 30, 118 + r * 25, 15, 0, 7); g.fill(); } g.fillStyle = '#3f6b3a'; g.beginPath(); g.ellipse(150, 84, 30, 15, -.5, 0, 7); g.fill(); g.strokeStyle = '#4a3320'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 104); g.lineTo(124, 70); g.stroke(); g.fillStyle = '#7c1f2b'; g.textAlign = 'center'; g.font = '400 34px ' + F1; g.fillText('VINHO', 128, 248); g.font = '400 26px ' + F1; g.fillText('da casa', 128, 280); g.font = '400 30px ' + F1; g.fillText('Há', 128, 52); });
      // tapete da entrada
      g.save(); g.translate(0, 576); g.fillStyle = '#8b6a3e'; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 9000; i++) { g.fillStyle = rn() < .5 ? 'rgba(60,42,22,.35)' : 'rgba(190,158,104,.3)'; g.fillRect(rn() * 512, rn() * 320, 2, 2 + rn() * 4); } g.strokeStyle = '#3b2a1a'; g.lineWidth = 14; g.strokeRect(22, 22, 468, 276); g.fillStyle = '#33241a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 70px ' + F1; g.fillText('Bem-vindos', 256, 160); g.restore();
    }));
    const RQ = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
    // rua ao anoitecer, vista pela janela e pelos vidros da porta
    const tCeu = tx(cv(512, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#16224c'); q.addColorStop(.22, '#2f4788'); q.addColorStop(.42, '#8d6f9c'); q.addColorStop(.58, '#e79a72'); q.addColorStop(1, '#f4b77c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 22; i++) g.fillRect(rn() * w, rn() * h * .2, 2, 2);
      const casas = (y0, cols, roof, n, k, lit) => { for (let i = 0; i < n; i++) { const x = i * w / n - 4, bw = w / n + 8, y = y0 + (i * k % 5) * 18; g.fillStyle = cols[i % cols.length]; g.fillRect(x, y, bw, h); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + bw / 2, y - 30); g.lineTo(x + bw + 6, y); g.fill(); for (let j = 0; j < 6; j++) { g.fillStyle = (i * 3 + j * 5) % 4 < lit ? '#ffd98a' : '#2a2f52'; g.fillRect(x + bw * (.18 + (j % 2) * .42), y + 22 + (j / 2 | 0) * 44, bw * .2, 26); } } };
      casas(168, ['#3d3a6c', '#4a4274', '#353463'], '#28254d', 6, 3, 2); casas(292, ['#262848', '#2d2b52'], '#1a1b36', 4, 2, 3);
      if (natal) { const cs = ['#ffd27a', '#ff6a5c', '#7fe08a', '#7ab8ff']; for (let k = 0; k < 2; k++) for (let i = 0; i <= 22; i++) { const x = i / 22 * w, y = 214 + k * 96 + Math.sin(i / 22 * PI) * 30; g.fillStyle = cs[(i + k) % 4]; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = cs[(i + k) % 4] + '44'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } } }));
    const tRenda = tx(cv(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(250,246,236,.2)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,253,246,.8)'; g.fillStyle = 'rgba(255,253,246,.7)'; g.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32; g.beginPath(); g.arc(x, y, 20, 0, 7); g.stroke(); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * PI / 3) * 11, y + Math.sin(k * PI / 3) * 11, 7, 3.4, k * PI / 3, 0, 7); g.fill(); } g.beginPath(); g.arc(x + 32, y + 32, 5, 0, 7); g.fill(); }
      g.fillRect(0, 0, w, 10); for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 32 + 16, h - 2, 15, PI, 0); g.fill(); } }), { rep: [1, 1] });
    const tFogo = tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#120603'; g.fillRect(0, 0, w, h); let q = g.createRadialGradient(64, 118, 4, 64, 100, 84); q.addColorStop(0, '#fff2b0'); q.addColorStop(.3, '#ffb23a'); q.addColorStop(.65, '#d9480f'); q.addColorStop(1, 'rgba(60,10,2,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 9; k++) { const x = 14 + k * 12.5, t = 36 + rn() * 54; q = g.createLinearGradient(0, 128, 0, t); q.addColorStop(0, 'rgba(255,236,150,.95)'); q.addColorStop(.6, 'rgba(255,150,40,.75)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 11, 128); g.quadraticCurveTo(x - 9, (128 + t) / 2, x + rr(-5, 5), t); g.quadraticCurveTo(x + 9, (128 + t) / 2, x + 11, 128); g.fill(); }
      g.fillStyle = '#1a0a05'; g.fillRect(0, 112, w, 16); for (let k = 0; k < 16; k++) { g.fillStyle = rn() < .5 ? '#ff9a3a' : '#ffd070'; g.fillRect(rn() * w, 113 + rn() * 12, 3 + rn() * 5, 2); } }));

    // ---------- materiais ----------
    const SM = o => new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
    const mChao = SM({ map: tChao, bumpMap: tChaoD, bumpScale: 1.5, roughnessMap: tChaoD, roughness: 1 });
    const mCal = SM({ map: tCal, bumpMap: tCalR, bumpScale: 1.1, roughness: .93 });
    const mAz = SM({ map: tAz, bumpMap: tAzR, bumpScale: .9, roughness: .2 });
    const mMad = SM({ map: tMad, bumpMap: tMadR, bumpScale: 1.1, roughness: .5 });
    const mMarm = SM({ map: tMarm, roughness: .16 });
    const mToalha = SM({ map: tToalha, roughness: .93 });
    const mGiz = SM({ map: tGiz, roughness: .9 });
    const mQuad = SM({ map: tQuad, roughness: .62 });
    const mLiso = SM({ roughness: .68 }), mBrilho = SM({ roughness: .22 }), mMetal = SM({ roughness: .36, metalness: .55 });
    const mRenda = SM({ map: tRenda, transparent: true, depthWrite: false, roughness: .9, side: T.DoubleSide });
    const mCeu = new T.MeshBasicMaterial({ map: tCeu, vertexColors: true });
    const mLuz = new T.MeshBasicMaterial({ vertexColors: true });
    const mFogo = new T.MeshBasicMaterial({ map: tFogo });
    // materiais que vêm dos modelos (mesmo nome = mesmo material, para fundir tudo)
    const GLB = {}; for (const k in pecas) pecas[k].traverse(o => { if (o.isMesh && !GLB[o.material.name]) GLB[o.material.name] = o.material; });
    const clone = (n, f) => { if (!GLB[n]) return null; const m = GLB[n].clone(); f(m); return m; };
    const mGarrafa = clone('garrafa', m => { m.color.set('#ffffff'); }), mEsmalte = clone('esmalte', m => { m.color.set('#ffffff'); }), mDentro = clone('esmalte_dentro', m => { m.emissive.set('#ffdf9a'); m.emissiveIntensity = .45; });
    const mEstrela = clone('estrela', m => { m.emissive.set('#ffc74a'); m.emissiveIntensity = 1.4; });

    // ---------- construtor: junta toda a geometria fixa por material ----------
    const B = new Map(), v = new T.Vector3(), nm = new T.Matrix3(), UM = [1, 1, 1];
    const X = (x, y, z, ry, sx, sy, sz, rx, rz) => { sx = sx == null ? 1 : sx; return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(sx, sy == null ? sx : sy, sz == null ? sx : sz)); };
    const balde = (mat, cast) => { const k = mat.uuid + (cast ? 'c' : ''); let b = B.get(k); if (!b) B.set(k, b = { mat, cast: !!cast, P: [], N: [], U: [], C: [], I: [], n: 0 }); return b; };
    function put(mat, geo, m, o) { // junta uma geometria, já transformada
      o = o || {}; const b = balde(mat, o.cast), pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, col = geo.attributes.color, c = o.col || UM, f = o.fn, u = o.uv;
      nm.getNormalMatrix(m);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m); b.P.push(v.x, v.y, v.z); const k = f ? f(v.x, v.y, v.z) : 1;
        v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z);
        if (uv) u ? b.U.push(uv.getX(i) * u[0] + (u[2] || 0), uv.getY(i) * u[1] + (u[3] || 0)) : b.U.push(uv.getX(i), uv.getY(i)); else b.U.push(0, 0);
        if (col) b.C.push(col.getX(i) * c[0] * k, col.getY(i) * c[1] * k, col.getZ(i) * c[2] * k); else b.C.push(c[0] * k, c[1] * k, c[2] * k);
      }
      const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i++) b.I.push(ix.getX(i) + b.n); else for (let i = 0; i < pos.count; i++) b.I.push(i + b.n);
      b.n += pos.count;
    }
    // quadrilátero a,b,c,d (anti-horário visto de frente), com uv [u0,v0,u1,v1] e cor por canto opcional
    function quad(mat, a, b_, c, d, n, uv, col, cast, rot) {
      const b = balde(mat, cast), P = [a, b_, c, d], k = rot || 0, U = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null;
      for (let i = 0; i < 4; i++) { b.P.push(P[i][0], P[i][1], P[i][2]); b.N.push(n[0], n[1], n[2]); const q = U ? U[(i + k) % 4] : [0, 0]; b.U.push(q[0], q[1]); const cc = col ? (col[0].length ? col[i] : col) : UM; b.C.push(cc[0], cc[1], cc[2]); }
      b.I.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4;
    }
    // caixa com o veio ao longo de um eixo (g: 'x' | 'y' | 'z'); gw e gh = metros por repetição ao longo e através do veio
    const EIXOS = [[0, 2, 1, 1], [0, 2, 1, -1], [1, 0, 2, 1], [1, 0, 2, -1], [2, 0, 1, 1], [2, 0, 1, -1]]; // [normal, a, b, sinal]
    function cx(mat, w, h, d, x, y, z, o) {
      o = o || {}; const m = X(x, y, z, o.ry, 1, 1, 1, o.rx, o.rz), S = [w / 2, h / 2, d / 2], ga = o.g === 'y' ? 1 : o.g === 'z' ? 2 : 0, gw = o.gw || .9, gh = o.gh || .3, ou = rn(), ov = rn(), b = balde(mat, o.cast), c = o.col || UM, f = o.fn;
      nm.getNormalMatrix(m);
      for (const [ni, ai, bi, sg] of EIXOS) {
        if (o.sem && o.sem.includes(ni * 2 + (sg < 0 ? 1 : 0))) continue;
        const N = [0, 0, 0]; N[ni] = sg; const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        // ordem anti-horária vista de fora: a x b tem de apontar para a normal
        const A = [0, 0, 0], Bv = [0, 0, 0]; A[ai] = 1; Bv[bi] = 1; const cr = [A[1] * Bv[2] - A[2] * Bv[1], A[2] * Bv[0] - A[0] * Bv[2], A[0] * Bv[1] - A[1] * Bv[0]], fl = (cr[ni] * sg) < 0;
        for (let i = 0; i < 4; i++) {
          const q = fl ? cs[3 - i] : cs[i], p = [0, 0, 0]; p[ni] = sg * S[ni]; p[ai] = q[0] * S[ai]; p[bi] = q[1] * S[bi];
          v.set(p[0], p[1], p[2]).applyMatrix4(m); b.P.push(v.x, v.y, v.z); const k = f ? f(v.x, v.y, v.z) : 1; b.C.push(c[0] * k, c[1] * k, c[2] * k);
          v.set(N[0], N[1], N[2]).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z);
          const along = ai === ga ? p[ai] : bi === ga ? p[bi] : p[ai], across = ai === ga ? p[bi] : bi === ga ? p[ai] : p[bi], fim = ai !== ga && bi !== ga;
          b.U.push(along / (fim ? gh : gw) + ou, across / gh + ov);
        }
        b.I.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4;
      }
    }
    const GC = new T.CylinderGeometry(1, 1, 1, 14), GC6 = new T.CylinderGeometry(1, 1, 1, 6), GS = new T.SphereGeometry(1, 12, 8);
    const cil = (mat, r, h, x, y, z, o) => { o = o || {}; put(mat, o.fino ? GC6 : GC, X(x, y, z, o.ry, r, h, r, o.rx, o.rz), o); };
    const bola = (mat, r, x, y, z, o) => put(mat, GS, X(x, y, z, 0, r), o);
    const torno = (mat, perfil, x, y, z, o) => put(mat, new T.LatheGeometry(perfil.map(p => new T.Vector2(p[0], p[1])), 20), X(x, y, z), o);
    // uma peça dos modelos, fundida no sítio; o: { cast, tint: {material: cor}, swap: {material: outro}, skip: [materiais] }
    function peca(nome, m, o) {
      const p = pecas[nome]; if (!p) return false; o = o || {}; p.updateMatrixWorld(true);
      p.traverse(c => { if (!c.isMesh) return; const n = c.material.name; if (o.skip && o.skip.includes(n)) return; const mat = (o.swap && o.swap[n]) || GLB[n] || c.material; put(mat, c.geometry, new T.Matrix4().multiplyMatrices(m, c.matrixWorld), { cast: o.cast && !mat.transparent, col: o.tint && o.tint[n] }); });
      return true;
    }
    const pontos = (nome, pref, m) => { const p = pecas[nome], out = []; if (!p) return out; p.updateMatrixWorld(true); p.traverse(c => { if ((c.name || '').startsWith(pref)) out.push(new T.Vector3().setFromMatrixPosition(c.matrixWorld).applyMatrix4(m)); }); return out; };
    const luzinhas = []; // [x, y, z, r, g, b, velocidade, fase]
    const QUENTE = [8.5, 5.4, 2.2], CORES = [[9, 1.6, 1.2], [9, 6, 1.4], [1.4, 7.5, 2.2], [1.6, 4.2, 9.5], QUENTE];
    const luzinha = (p, c, s) => luzinhas.push([p.x, p.y, p.z, c[0], c[1], c[2], rr(.7, 2.2), rn() * 6.3, s || 1]);

    // cores de madeira e de tinta (multiplicam o veio)
    const ESC = L('#4a2c1a'), ESC2 = L('#3a2214'), MED = L('#8a5630'), CLA = L('#b98a55'), VERDE = L('#27493a'), CREME = L('#efe6d0'), FERRO = L('#2a2a2c'), LATAO = L('#c9972f'), PEDRA = [.78, .76, .72];

    // ---------- chão ----------
    { const W = 2 * X0, D = ZS - ZN, g = new T.PlaneGeometry(W, D, 28, 30); g.rotateX(-PI / 2);
      put(mChao, g, X(0, 0, (ZS + ZN) / 2), { fn: (x, y, z) => .62 + .38 * sm(Math.min(X0 - Math.abs(x), ZS - z, z - ZN) / .85) }); }

    // ---------- paredes: cal por cima, lambril de azulejo por baixo, com vãos ----------
    // o = canto esquerdo (visto de dentro), d = direção para a direita; a normal para dentro é (-dz, dx)
    function parede(ox, oz, dx, dz, Lw, vaos) {
      const nx = -dz, nz = dx, N = [nx, 0, nz], P = (a, y, t) => [ox + dx * a - nx * (t || 0), y, oz + dz * a - nz * (t || 0)], dentro = (a, y) => vaos.some(q => a > q.a0 && a < q.a1 && y > q.y0 && y < q.y1);
      const cortes = (lo, hi, passo, extra) => { const s = new Set([lo, hi]); for (let x = lo + passo; x < hi - passo * .3; x += passo) s.add(+x.toFixed(4)); extra.forEach(e => { if (e > lo && e < hi) s.add(e); }); return [...s].sort((p, q) => p - q); };
      const as = cortes(0, Lw, .42, vaos.flatMap(q => [q.a0, q.a1])), ys = cortes(DADO, HT, .5, vaos.flatMap(q => [q.y0, q.y1]));
      const tom = (a, y) => { const k = 1 - .22 * sm(1 - Math.min(a, Lw - a) / .8) - .06 * sm(1 - (y - DADO) / .25) - .16 * sm((y - 2.3) / 1.0); return [k, k * .985, k * .95]; };
      for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const a0 = as[i], a1 = as[i + 1], y0 = ys[j], y1 = ys[j + 1]; if (dentro((a0 + a1) / 2, (y0 + y1) / 2)) continue;
        const b = balde(mCal, false), pts = [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]; for (const [a, y] of pts) { const p = P(a, y); b.P.push(p[0], p[1], p[2]); b.N.push(nx, 0, nz); b.U.push(a / 3.6, (y - DADO) / (HT - DADO)); const c = tom(a, y); b.C.push(c[0], c[1], c[2]); } b.I.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4; }
      // azulejos, um a um, com a rotação que fecha o padrão e um tom ligeiramente diferente em cada
      const n = Math.round(Lw / AZ), tw = Lw / n;
      for (let c = 0; c < n; c++) for (let r = 0; r < NF; r++) { const a0 = c * tw, y0 = RP + r * AZ; if (dentro(a0 + tw / 2, y0 + AZ / 2)) continue; const topo = r === NF - 1, k = .93 + rn() * .07, e = Math.min(a0 + tw / 2, Lw - a0 - tw / 2), q = k * (1 - .22 * sm(1 - e / .6)), w = rn() * .03;
        quad(mAz, P(a0, y0, -.004), P(a0 + tw, y0, -.004), P(a0 + tw, y0 + AZ, -.004), P(a0, y0 + AZ, -.004), N, celula(topo ? 4 + (rn() * 2 | 0) : rn() * 4 | 0), [q, q * (1 - w * .4), q * (1 - w)], false, topo ? 0 : (5 - ((c % 2) + 2 * (r % 2) === 0 ? 0 : (c % 2) && !(r % 2) ? 1 : (c % 2) && (r % 2) ? 2 : 3)) % 4); }
      // rodapé de pedra e friso azul, aos troços entre vãos que chegam ao chão
      const chaoV = vaos.filter(q => q.y0 <= 0).sort((p, q) => p.a0 - q.a0); let a = 0; const trocos = []; for (const q of chaoV) { trocos.push([a, q.a0]); a = q.a1; } trocos.push([a, Lw]);
      const ry = Math.atan2(nx, nz);
      for (const [p, q] of trocos) { if (q - p < .02) continue; const c1 = P((p + q) / 2, RP / 2, -.012), c2 = P((p + q) / 2, DADO - .0175, -.011); cx(mChao, q - p, RP, .024, c1[0], c1[1], c1[2], { ry, col: [.8, .78, .75], gw: 1.7, gh: 1.7 }); cx(mBrilho, q - p, .035, .022, c2[0], c2[1], c2[2], { ry, col: L('#1c3a82') }); }
      return { P, N, ry, Lw };
    }
    const JZ0 = -2.08, JZ1 = -.9, JY0 = 1.36, JY1 = 2.56, PX0 = -2.76, PX1 = -1.84, PY = 2.12;  // janela (parede nascente) e porta (parede sul)
    const pN = parede(-X0, ZN, 1, 0, 2 * X0, []);
    const pE = parede(X0, ZN, 0, 1, ZS - ZN, [{ a0: JZ0 - ZN, a1: JZ1 - ZN, y0: JY0, y1: JY1 }]);
    const pS = parede(X0, ZS, -1, 0, 2 * X0, [{ a0: X0 - PX1, a1: X0 - PX0, y0: -1, y1: PY }]);
    const pW = parede(-X0, ZS, 0, -1, ZS - ZN, []);
    // coisas planas na parede: (parede, a = posição ao longo, y, largura, altura, material, uv, afastamento)
    const plano = (p, a, y, w, h, mat, uv, t, col) => quad(mat, p.P(a - w / 2, y - h / 2, -t), p.P(a + w / 2, y - h / 2, -t), p.P(a + w / 2, y + h / 2, -t), p.P(a - w / 2, y + h / 2, -t), p.N, uv, col);
    const naParede = (p, a, y, t) => { const q = p.P(a, y, -(t || 0)); return q; };
    function quadro(p, a, y, w, h, uv, cor) { const c = naParede(p, a, y, .018); cx(mMad, w + .09, h + .09, .036, c[0], c[1], c[2], { ry: p.ry, col: cor || ESC, g: 'x' }); plano(p, a, y, w, h, mQuad, uv, .038); }

    // ---------- teto: tábuas e vigas ----------
    { const D = ZS - ZN, zc = (ZS + ZN) / 2, n = 36, tw = D / n, TAB = L('#7a5232');
      for (let i = 0; i < n; i++) { const z0 = ZN + i * tw, k = .8 + rn() * .3, c = mul(TAB, k), u = rn(); quad(mMad, [-X0, HT, z0], [X0, HT, z0], [X0, HT, z0 + tw], [-X0, HT, z0 + tw], [0, -1, 0], [u, u * .7, u + 2 * X0 / 1.2, u * .7 + .55], c); }
      for (const x of [-2.06, -.69, .69, 2.06]) cx(mMad, .17, .15, D, x, HT - .07, zc, { g: 'z', col: ESC2, gw: 1.4 });
      for (const x of [-X0 + .05, X0 - .05]) cx(mMad, .1, .15, D, x, HT - .07, zc, { g: 'z', col: ESC2 });
      for (const z of [ZN + .04, ZS - .04]) cx(mMad, 2 * X0, .13, .08, 0, HT - .065, z, { g: 'x', col: ESC2 }); }

    // ---------- janela (nascente), com rua ao anoitecer e cortina de renda ----------
    { const zc = (JZ0 + JZ1) / 2, w = JZ1 - JZ0, h = JY1 - JY0, yc = (JY0 + JY1) / 2, F = .17, x = X0;
      quad(mCeu, [x + F, JY0, JZ0], [x + F, JY0, JZ1], [x + F, JY1, JZ1], [x + F, JY1, JZ0], [-1, 0, 0], [.1, .16, .9, .96], [1.3, 1.3, 1.3]);
      const cal = [.82, .8, .76]; // ombreiras em cal
      quad(mCal, [x, JY0, JZ0], [x + F, JY0, JZ0], [x + F, JY1, JZ0], [x, JY1, JZ0], [0, 0, 1], [0, .2, .05, .6], cal); quad(mCal, [x + F, JY0, JZ1], [x, JY0, JZ1], [x, JY1, JZ1], [x + F, JY1, JZ1], [0, 0, -1], [0, .2, .05, .6], cal);
      quad(mCal, [x + F, JY1, JZ0], [x + F, JY1, JZ1], [x, JY1, JZ1], [x, JY1, JZ0], [0, -1, 0], [0, .2, .3, .25], mul(cal, .8));
      cx(mChao, .26, .05, w + .16, x + .06, JY0 - .01, zc, { col: [.95, .93, .9], gw: 2, gh: 2 });                                   // peitoril de pedra
      const fx = x + F - .035, t = .055; for (const z of [JZ0 + t / 2, JZ1 - t / 2, zc]) cx(mMad, .05, h, z === zc ? .06 : t, fx, yc, z, { g: 'y', col: CREME });
      for (const y of [JY0 + t / 2 + .02, JY1 - t / 2]) cx(mMad, .05, t, w, fx, y, zc, { g: 'z', col: CREME });
      for (const y of [JY0 + h / 3, JY0 + 2 * h / 3]) cx(mMad, .035, .028, w, fx, y, zc, { g: 'z', col: CREME });
      const yr = JY0 + h * .56; cil(mMetal, .008, w - .04, x + .05, yr, zc, { rx: PI / 2, col: LATAO, fino: 1 });                       // varão e cortina
      quad(mRenda, [x + .05, JY0 + .04, JZ0 + .03], [x + .05, JY0 + .04, JZ1 - .03], [x + .05, yr, JZ1 - .03], [x + .05, yr, JZ0 + .03], [-1, 0, 0], [0, 0, 4, 2]);
      if (natal) for (let i = 0; i <= 26; i++) { const k = i / 26, u = k * 3; let y, z; if (u < 1) { y = JY0 + .1 + u * (h - .14); z = JZ0 + .03; } else if (u < 2) { y = JY1 - .04 - Math.sin((u - 1) * PI) * .05; z = JZ0 + .03 + (u - 1) * (w - .06); } else { y = JY1 - .04 - (u - 2) * (h - .14); z = JZ1 - .03; } luzinha(new T.Vector3(x - .012, y, z), QUENTE, .8); } }

    // ---------- porta (sul): madeira pintada de verde, vidros em cima ----------
    { const xc = (PX0 + PX1) / 2, w = PX1 - PX0, z = ZS, F = .1;
      for (const sx of [PX0 - .045, PX1 + .045]) cx(mMad, .09, PY + .09, .07, sx, (PY + .09) / 2, z - .02, { g: 'y', col: ESC }); cx(mMad, w + .18, .09, .07, xc, PY + .045, z - .02, { g: 'x', col: ESC });   // aro
      cx(mMad, w, PY, .05, xc, PY / 2, z + .045, { g: 'y', col: VERDE });                                                  // folha (frente em z-)
      const zf = z + .018; for (const sx of [-1, 1]) cx(mMad, w / 2 - .11, .62, .02, xc + sx * w / 4, .5, zf, { g: 'y', col: mul(VERDE, .8) });  // almofadas
      const gy0 = 1.02, gy1 = 1.98, gw = w - .2; quad(mCeu, [xc + gw / 2, gy0, z + .015], [xc - gw / 2, gy0, z + .015], [xc - gw / 2, gy1, z + .015], [xc + gw / 2, gy1, z + .015], [0, 0, -1], [.2, .0, .8, .62], [.75, .75, .75]);
      cx(mMad, .03, gy1 - gy0, .02, xc, (gy0 + gy1) / 2, zf, { g: 'y', col: VERDE }); cx(mMad, gw, .03, .02, xc, (gy0 + gy1) / 2, zf, { g: 'x', col: VERDE });
      for (const y of [gy0 - .02, gy1 + .02]) cx(mMad, gw + .06, .04, .022, xc, y, zf, { g: 'x', col: mul(VERDE, .85) });
      cx(mMetal, w - .06, .16, .008, xc, .1, zf + .002, { col: LATAO }); bola(mMetal, .032, PX1 - .09, 1.02, zf - .03, { col: LATAO }); cil(mMetal, .012, .05, PX1 - .09, 1.02, zf, { rx: PI / 2, col: LATAO, fino: 1 });
      cx(mChao, w + .1, .025, .2, xc, .0125, z - .06, { col: [.9, .88, .85], gw: 2, gh: 2 });                                         // soleira
      quad(mQuad, [xc - .42, .012, 3.24], [xc + .42, .012, 3.24], [xc + .42, .012, 2.72], [xc - .42, .012, 2.72], [0, 1, 0], RQ(0, 576, 512, 320)); cx(mLiso, .86, .011, .54, xc, .0055, 2.98, { col: L('#4a3622') });   // tapete
      if (natal && tem('coroa')) { const m = X(xc, 1.52, zf - .055, PI); peca('coroa', m); pontos('coroa', 'coroa_luz', m).forEach(p => luzinha(p, QUENTE, .8)); } }

    // ---------- balcão: madeira almofadada, tampo de mármore, varão de latão para os pés ----------
    const BX0 = -1.5, BZ0 = -2.8, BZ1 = -3.32, BY = 1.04;
    { const w = X0 - BX0, xc = (X0 + BX0) / 2, zc = (BZ0 + BZ1) / 2, d = BZ0 - BZ1;
      cx(mMad, w, BY - .1, d, xc, .1 + (BY - .1) / 2, zc, { g: 'x', col: ESC2, cast: 1 }); cx(mMad, w - .04, .1, d - .08, xc + .02, .05, zc, { g: 'x', col: mul(ESC2, .5), cast: 1 });
      const n = 8, mw = w / n, zf = BZ0 + .012; for (let i = 0; i <= n; i++) cx(mMad, .075, BY - .1, .026, Math.min(BX0 + i * mw, X0 - .0375), .1 + (BY - .1) / 2, zf, { g: 'y', col: ESC });
      cx(mMad, w, .1, .026, xc, BY - .05, zf, { g: 'x', col: ESC }); cx(mMad, w, .12, .026, xc, .16, zf, { g: 'x', col: ESC });
      for (let i = 0; i < n; i++) cx(mMad, mw - .2, BY - .5, .014, BX0 + (i + .5) * mw, .58, BZ0 + .006, { g: 'y', col: mul(MED, .62) });
      // topo poente
      const xf = BX0 - .012; for (const z of [BZ0 - .0375, BZ1 + .0375]) cx(mMad, .026, BY - .1, .075, xf, .1 + (BY - .1) / 2, z, { g: 'y', col: ESC }); cx(mMad, .026, .1, d, xf, BY - .05, zc, { g: 'z', col: ESC }); cx(mMad, .026, .12, d, xf, .16, zc, { g: 'z', col: ESC }); cx(mMad, .014, BY - .5, d - .2, BX0 - .006, .58, zc, { g: 'y', col: mul(MED, .62) });
      cx(mMarm, w + .07, .04, d + .13, xc - .035, BY + .02, zc + .005, { g: 'x', gw: 2.3, gh: .62, cast: 1 });                         // tampo
      cil(mMetal, .017, w - .06, xc, .17, BZ0 + .1, { rz: PI / 2, col: LATAO }); for (let x = BX0 + .3; x < X0; x += 1.15) cx(mMetal, .022, .022, .1, x, .17, BZ0 + .05, { col: LATAO });
      // em cima do balcão
      const ty = BY + .04;
      if (peca('torneira', X(.5, ty, -3.0))) cx(mMetal, .17, .012, .11, .5, ty + .006, -3.1, { col: [.6, .6, .62] });
      cx(mMetal, .36, .012, .24, 1.2, ty + .006, -3.04, { col: [.62, .62, .64] }); for (let i = 0; i < 6; i++) peca('copo', X(1.09 + (i % 3) * .11, ty + .012 + .085, -3.1 + (i / 3 | 0) * .115, i, 1, 1, 1, PI), { skip: ['vinho'] });
      peca('jarro', X(2.25, ty, -3.03, 2.2)); for (let i = 0; i < 5; i++) cil(mBrilho, .095, .012, 1.78, ty + .006 + i * .013, -3.08, { col: L('#f1ede2') });
      peca('galo', X(-1.22, ty, -3.08, PI / 2 + .5, 1.35));
      if (natal) { peca('bolo_rei', X(-.72, ty, -3.03, .4));
        for (let i = 0; i < 4; i++) { const m = X(-1 + i, .985, BZ0 + .052); peca('grinalda', m); pontos('grinalda', 'grinalda_luz', m).forEach((p, k) => luzinha(p, k % 2 ? QUENTE : CORES[0], .8)); }
        for (let i = 0; i < 5; i++) peca('laco', X(-1.5 + i + (i ? 0 : .04), 1.0, BZ0 + .07, 0, 1.05)); }
      else peca('jarro', X(-.72, ty, -3.03, .9)); }
    for (const [x, r] of [[-.8, .3], [.42, 1.1], [1.62, 2.4]]) peca('banco', X(x, 0, -2.4, r), { cast: 1 });

    // ---------- atrás do balcão: armário, prateleiras com garrafas e a ardósia dos petiscos ----------
    { const x0 = -.35, x1 = 2.95, xc = (x0 + x1) / 2, w = x1 - x0, zw = ZN, PR = L('#5a3620');
      cx(mMad, w, .9, .34, xc, .45, zw + .17, { g: 'x', col: ESC2 }); cx(mMad, w + .05, .035, .38, xc, .9175, zw + .19, { g: 'x', col: MED });
      for (let i = 0; i < 6; i++) cx(mMad, w / 6 - .1, .62, .012, x0 + (i + .5) * w / 6, .47, zw + .346, { g: 'y', col: ESC });
      for (const x of [x0, xc, x1]) cx(mMad, .045, 2.36 - .935, .25, x, (2.36 + .935) / 2, zw + .125, { g: 'y', col: PR });
      const SH = [1.4, 1.86]; for (const y of SH) cx(mMad, w, .035, .25, xc, y, zw + .125, { g: 'x', col: PR });
      cx(mMad, w + .12, .1, .29, xc, 2.41, zw + .145, { g: 'x', col: ESC }); cx(mMad, w + .16, .03, .31, xc, 2.475, zw + .155, { g: 'x', col: ESC });
      // garrafas: três feitios, cinco cores de vidro
      if (mGarrafa && tem('garrafa_a')) { const VID5 = [L('#1d4a2a'), L('#4a1420'), L('#7a4a14'), L('#b9b46a'), L('#231a14'), L('#24506a')];
        let k = 0; for (const y of SH) for (const b0 of [x0 + .045, xc + .045]) for (let i = 0; i < 8; i++, k++) { if ((k * 7) % 11 === 3) continue; const x = b0 + .11 + i * .192 + (rn() - .5) * .03; peca('garrafa_' + 'abcab'[k * 3 % 5], X(x, y + .0175, zw + .13 + (rn() - .5) * .05, rn() * 6), { swap: { garrafa: mGarrafa }, tint: { garrafa: VID5[(k * 5 + (k / 8 | 0)) % 6] } }); }
        for (let i = 0; i < 5; i++) peca('garrafa_c', X(1.62 + i * .13, .935, zw + .16 + (i % 2) * .05, i * 2), { swap: { garrafa: mGarrafa }, tint: { garrafa: VID5[(i * 2 + 1) % 6] } }); }
      for (let i = 0; i < 7; i++) peca('copo', X(.02 + (i % 4) * .085 + (i > 3 ? .04 : 0), .935, zw + .14 + (i > 3 ? .085 : 0), i), { skip: ['vinho'] });
      peca('jarro', X(.62, .935, zw + .17, 1.9)); peca('jarro', X(2.62, .935, zw + .17, 2.6, 1.15));
      // ardósia
      const ay = 2.83, aw = 2.3, ah = .62, axc = 1.47; cx(mMad, aw + .1, ah + .1, .04, axc, ay, zw + .02, { g: 'x', col: MED }); plano(pN, axc + X0, ay, aw, ah, mGiz, [0, 0, 1, 1], .042);
      if (natal) { for (let i = 0; i <= 32; i++) { const x = x0 - .06 + i * (w + .12) / 32; luzinha(new T.Vector3(x, 2.352 - Math.abs(Math.sin(i * PI / 4)) * .028, zw + .3), QUENTE); }
        for (let i = 0; i <= 30; i++) { const x = x0 + .03 + i * (w - .06) / 30; luzinha(new T.Vector3(x, 1.838 - Math.abs(Math.sin(i * PI / 5)) * .02, zw + .262), CORES[i % 4], .85); } } }

    // ---------- presuntos, alhos, cebolas e chouriços pendurados num varão ----------
    if (tem('presunto')) { const y = 2.22, z = ZN + .15, xa = -2.05, xb = -.95; cil(mMetal, .011, xb - xa, (xa + xb) / 2, y, z, { rz: PI / 2, col: FERRO, fino: 1 }); for (const x of [xa + .05, xb - .05]) cx(mMetal, .016, .016, .15, x, y, z - .075, { col: FERRO });
      peca('cebolas', X(-1.95, y, z, 2)); peca('presunto', X(-1.69, y, z, .22)); peca('presunto', X(-1.36, y - .02, z, -.3)); peca('chouricos', X(-1.07, y, z, .1)); peca('alhos', X(3.12, 2.3, ZN + .2, .3)); }

    // ---------- pipas no canto, em cima de um cavalete ----------
    { const z = -3.7, y0 = .5, x1 = -2.96, x2 = -2.13; for (const zz of [z - .2, z + .2]) cx(mMad, 1.78, .13, .12, (x1 + x2) / 2, .065, zz, { g: 'x', col: ESC, cast: 1 });
      const pipa = (x, y, a) => peca('pipa', new T.Matrix4().multiplyMatrices(X(x, y, z, 0, 1, 1, 1, PI / 2), X(0, 0, 0, PI + a)), { cast: 1 });
      if (tem('pipa')) { pipa(x1, y0, -.2); pipa(x2, y0, .25); pipa((x1 + x2) / 2, y0 + .655, .05); for (const x of [x1 - .33, x2 + .33]) for (const zz of [z - .2, z + .2]) cx(mMad, .1, .1, .12, x, .17, zz, { g: 'z', col: ESC, rz: x < -2.5 ? -.6 : .6 }); }
      quadro(pW, ZS - (-3.25), 1.93, .54, .27, RQ(0, 0, 512, 256), ESC2);                                                         // placa «Fiado só amanhã»
      const c = [-2.55, 2.0]; cil(mMad, .225, .05, c[0], c[1], ZN + .025, { rx: PI / 2, col: ESC, g: 'x' }); const G = new T.CircleGeometry(.19, 28); put(mQuad, G, X(c[0], c[1], ZN + .052), { uv: [.25, .25, 512 / 1024, 1 - 256 / 1024] }); }

    // ---------- salamandra, lenha e grades ----------
    const SAL = [-2.96, -2.05];
    { const m = X(SAL[0], .03, SAL[1], PI / 2);
      if (peca('salamandra', m, { cast: 1 })) { cx(mChao, .86, .03, .9, -2.98, .015, SAL[1], { col: [.42, .42, .44], gw: 2, gh: 2 });
      torno(mBrilho, [[0, 0], [.07, 0], [.085, .02], [.085, .1], [.09, .105], [.0, .105]], SAL[0] + .1, .03 + .768, SAL[1] - .13, { col: L('#b3472b') }); bola(mLiso, .016, SAL[0] + .1, .03 + .885, SAL[1] - .13, { col: FERRO }); }
      peca('lenha', X(-3.15, 0, -2.82), { cast: 1 }); peca('lenha', X(-3.12, 0, -1.42, .12), { cast: 1 });
      // grades de madeira com garrafas
      const grade = (x, y, z, ry) => { const W = .44, D = .3, H = .26, mm = X(x, y, z, ry), at = (dx, dy, dz, w, h, d) => { v.set(dx, dy, dz).applyMatrix4(mm); cx(mMad, w, h, d, v.x, v.y, v.z, { ry, col: CLA, cast: 1, g: w > d ? 'x' : 'z' }); };
        at(0, .01, 0, W, .02, D); for (const s of [-1, 1]) { at(0, .08, s * (D / 2 - .008), W, .06, .016); at(0, .2, s * (D / 2 - .008), W, .06, .016); at(s * (W / 2 - .008), .08, 0, .016, .06, D); at(s * (W / 2 - .008), .2, 0, .016, .06, D); for (const t of [-1, 1]) at(s * (W / 2 - .02), H / 2, t * (D / 2 - .02), .03, H, .03); }
        if (mGarrafa) for (let i = 0; i < 6; i++) peca('garrafa_c', new T.Matrix4().multiplyMatrices(mm, X(-.14 + (i % 3) * .14, .02, -.07 + (i / 3 | 0) * .14, i)), { swap: { garrafa: mGarrafa }, tint: { garrafa: L('#1d4a2a') } }); };
      grade(-3.14, 0, -.72, PI / 2); grade(-3.12, .262, -.74, PI / 2 + .12);
      quadro(pW, ZS + 1.1, 1.82, .34, .34, RQ(768, 0, 256, 256), CLA); }

    // ---------- mesas pequenas com toalha aos quadrados ----------
    function mesinha(x, z, cad, jr) {
      const s = .58; peca('mesa', X(x, 0, z, 0, s, 1, s), { cast: 1 }); const tw = 1.3 * s + .05;
      cx(mToalha, tw, .012, tw, x, .743, z, { gw: .1, gh: .1, cast: 1 }); for (const [dx, dz, w, d] of [[0, 1, tw, .004], [0, -1, tw, .004], [1, 0, .004, tw], [-1, 0, .004, tw]]) cx(mToalha, w, .1, d, x + dx * tw / 2, .699, z + dz * tw / 2, { gw: .1, gh: .1, g: dx ? 'z' : 'x' });
      for (const [dx, dz] of cad) peca('cadeira', X(x + dx, 0, z + dz, Math.atan2(dx, dz) + (rn() - .5) * .25), { cast: 1 });
      peca('jarro', X(x + .12, .749, z - .08, jr)); peca('copo', X(x - .14, .749, z + .12)); peca('copo', X(x + .02, .749, z + .2, 2)); torno(mBrilho, [[0, 0], [.05, 0], [.075, .012], [.078, .016], [.05, .008], [0, .006]], x - .16, .749, z - .14, { col: L('#f1ede2') });
    }
    const pendente = (x, y, z) => { if (!tem('candeeiro') || !mEsmalte) return; peca('candeeiro', X(x, y, z, 0, .62), { swap: { lampada: mLuz, esmalte_dentro: mDentro, esmalte: mEsmalte }, tint: { lampada: [9, 6.6, 3.4], esmalte: L('#1f4a3a') } }); cil(mLiso, .0035, HT - y - .6, x, (HT + y + .6) / 2, z, { col: [.03, .03, .03], fino: 1 }); cil(mMetal, .04, .02, x, HT - .01, z, { col: LATAO }); };
    mesinha(-2.78, .95, [[0, -.71], [0, .71]], 1); pendente(-2.78, 1.98, .95);
    mesinha(2.62, 2.55, [[-.71, 0], [0, -.71]], 4); pendente(2.62, 1.98, 2.55);
    if (natal) mesinha(2.97, -1.92, [[-.71, 0]], 2.5); else { mesinha(2.97, -1.5, [[0, -.71], [0, .71]], 2.5); pendente(2.97, 1.98, -1.5); }
    for (const x of [-.3, 1.3, 2.9]) pendente(x, 2.0, -3.06);
    quadro(pW, ZS - 1.52, 1.9, .5, .62, RQ(0, 256, 256, 320)); quadro(pW, ZS - .4, 1.9, .5, .62, RQ(256, 256, 256, 320)); quadro(pE, .55 - ZN, 1.9, .5, .62, RQ(512, 256, 256, 320)); quadro(pE, 1.3 - ZN, 1.84, .42, .52, RQ(768, 256, 256, 320), CLA);

    // ---------- bancos corridos, cabide, bengaleiro e vassoura ----------
    const corrido = (x, z, len, ry) => { const mm = X(x, 0, z, ry), at = (dx, dy, dz, w, h, d, g) => { v.set(dx, dy, dz).applyMatrix4(mm); cx(mMad, w, h, d, v.x, v.y, v.z, { ry, col: MED, cast: 1, g }); }; at(0, .44, 0, len, .045, .3, 'x'); for (const s of [-1, 1]) at(s * (len / 2 - .16), .21, 0, .045, .42, .26, 'y'); at(0, .2, 0, len - .36, .07, .035, 'x'); };
    corrido(.62, ZS - .2, 1.9, 0); corrido(X0 - .2, .9, 1.25, PI / 2);
    { const a0 = X0 + 1.62, y = 1.74; const c = pS.P(a0 - .45, y, -.012); cx(mMad, .96, .1, .024, c[0], c[1], c[2], { g: 'x', col: ESC }); for (let i = 0; i < 4; i++) { const q = pS.P(a0 - .1 - i * .235, y, -.045); cil(mMetal, .008, .06, q[0], q[1], q[2], { rx: PI / 2, col: LATAO, fino: 1 }); bola(mMetal, .013, q[0], q[1], q[2] - .032, { col: LATAO }); }
      peca('casaco', X(-1.52, y + .005, ZS - .035, PI)); peca('boina', X(-1.05, y + .01, ZS - .03, PI));
      torno(mBrilho, [[0, 0], [.105, 0], [.11, .008], [.118, .5], [.108, .5], [.1, .02], [0, .02]], -.58, 0, ZS - .2, { col: L('#1f4a3a'), cast: 1 }); peca('guarda_chuva', X(-.58, .03, ZS - .2, .5, 1, 1, 1, .1, .09));
      cil(mMad, .012, 1.35, -3.27, .68, ZS - .16, { rx: -.1, rz: .06, col: CLA, fino: 1 }); cx(mLiso, .26, .17, .05, -3.305, .085, ZS - .23, { col: L('#b8924e'), ry: .1 }); }

    // ---------- Natal: pinheiro com luzes, prendas ----------
    if (natal) { const tx0 = 2.76, tz0 = -.55;
      if (tem('pinheiro')) { const m = X(tx0, 0, tz0, .6); peca('pinheiro', m, { cast: 1, swap: mEstrela ? { estrela: mEstrela } : null }); pontos('pinheiro', 'pinheiro_luz', m).forEach((p, i) => luzinha(p, CORES[i % 5], 1)); }
      const PR = [[2.24, -.2, .3, .2, .24, '#a81e2c', '#e9c46a', .3], [2.5, -1.12, .24, .17, .24, '#2f6b45', '#f1ede2', -.4], [3.06, .1, .32, .25, .28, '#d9a11e', '#a81e2c', .15], [2.3, -.72, .17, .12, .2, '#2a5aa6', '#f1ede2', .8], [2.72, .22, .2, .15, .2, '#f1ede2', '#a81e2c', -.2]];
      for (const [x, z, w, h, d, c1, c2, r] of PR) { cx(mLiso, w, h, d, x, h / 2, z, { ry: r, col: L(c1), cast: 1 }); cx(mBrilho, w + .006, h + .006, d * .16, x, h / 2, z, { ry: r, col: L(c2) }); cx(mBrilho, w * .16, h + .006, d + .006, x, h / 2, z, { ry: r, col: L(c2) }); } }

    // ---------- fundir e pôr na cena ----------
    let malhas = 0, tris = 0;
    for (const b of B.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.C, 3)); g.setIndex(b.I);
      const me = new T.Mesh(g, b.mat); me.castShadow = b.cast; me.receiveShadow = !b.mat.transparent && !b.mat.isMeshBasicMaterial; me.name = 'sala:' + (b.mat.name || b.mat.type) + (b.cast ? ':sombra' : ''); root.add(me); malhas++; tris += b.I.length / 3; }
    B.clear();

    // ---------- lume da salamandra (mexe) ----------
    const fogo = new T.Mesh(new T.PlaneGeometry(.262, .222), mFogo); fogo.position.set(SAL[0] + .209, .03 + .5, SAL[1]); fogo.rotation.y = PI / 2; if (tem('salamandra')) { root.add(fogo); malhas++; }
    // ---------- luzinhas: uma só malha repetida ----------
    let bulbos = null, cores = null; const NB = luzinhas.length;
    if (NB) { bulbos = new T.InstancedMesh(new T.SphereGeometry(.0125, 8, 6), new T.MeshBasicMaterial(), NB); const mt = new T.Matrix4(), c = new T.Color(); luzinhas.forEach((l, i) => { mt.makeScale(l[8], l[8], l[8]).setPosition(l[0], l[1], l[2]); bulbos.setMatrixAt(i, mt); bulbos.setColorAt(i, c.setRGB(l[3], l[4], l[5])); }); bulbos.frustumCulled = false; cores = bulbos.instanceColor.array; root.add(bulbos); malhas++; }

    // ---------- candeeiro da mesa de jogo (o jogo esconde-o enquanto se joga) ----------
    const lamp = new T.Group(); lamp.position.set(0, 2.3, 0); scene.add(lamp);
    if (tem('candeeiro')) { const q = M.nova('candeeiro'); q.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.material.name === 'lampada' || o.material.name === 'esmalte_dentro') { o.material = o.material.clone(); o.material.emissive.set('#ffdf9a'); o.material.emissiveIntensity = o.material.name === 'lampada' ? 1.6 : .35; } } }); lamp.add(q); }
    else { const sh = new T.Mesh(new T.ConeGeometry(.34, .24, 32, 1, true), new T.MeshStandardMaterial({ color: '#9b1f2e', roughness: .5, side: T.DoubleSide })); sh.position.y = .06; const bl = new T.Mesh(new T.SphereGeometry(.07, 16, 12), new T.MeshBasicMaterial({ color: '#fff0c2' })); bl.position.y = -.02; const fio = new T.Mesh(new T.CylinderGeometry(.008, .008, 1, 6), new T.MeshStandardMaterial({ color: '#1a1210' })); fio.position.y = .6; lamp.add(sh, bl, fio); }

    // ---------- luzes ----------
    // mesa de jogo: quatro focos quase juntos (sombra suave), quentes mas sem alaranjar; caem depressa para os cantos
    const spots = [[.17, .1], [-.13, .17], [-.06, -.2], [.2, -.12]].map(([x, z]) => { const l = new T.SpotLight('#fff1dc', 5.2, 9, 1.02, .9, 1.75); l.position.set(x, 2.28, z); l.target.position.set(x * .3, 0, z * .3); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = .3; l.shadow.bias = -.0004; l.shadow.normalBias = .018; l.shadow.radius = 5; scene.add(l, l.target); return l; });
    const pt = (c, i, d, x, y, z) => { const l = new T.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); return l; };
    pt('#ffc98c', 5.5, 7, .85, 2.05, -3.0);                                   // balcão
    const lume = pt('#ff7a2c', tem('salamandra') ? 2.6 : 0, 4.6, SAL[0] + .55, .5, SAL[1]);         // salamandra
    // os candeeiros das mesas pequenas só alumiam para baixo: poças de luz quente, paredes mais escuras em cima
    const foco = (c, i, d, x, y, z) => { const l = new T.SpotLight(c, i, d, 1.18, 1, 1.8); l.position.set(x, y, z); l.target.position.set(x, 0, z); scene.add(l, l.target); return l; };
    foco('#ffd29a', 3.6, 5, -2.78, 1.9, .95);                                // mesa poente
    foco('#ffd29a', 3.6, 5, 2.62, 1.9, 2.55);                                // mesa do canto
    if (natal) pt('#ffbf6e', 2.4, 3.6, 2.3, 1.0, -.5); else foco('#ffd29a', 3.6, 5, 2.97, 1.9, -1.5);   // pinheiro, ou mesa da janela
    pt('#7090ff', 2.6, 4.2, X0 - .35, 1.95, (JZ0 + JZ1) / 2);                // anoitecer pela janela

    // ---------- o que mexe: lume a tremer e luzinhas a piscar (sem criar nada por imagem) ----------
    let salto = 0, parado = false; const aceso = tem('salamandra'); const calmo = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
    function update(t, dt) {
      if (parado) return; if (calmo) { parado = true; t = 0; }   // quem pede menos movimento fica com o lume e as luzes quietos
      const f = .5 + .5 * (Math.sin(t * 7.3) + Math.sin(t * 12.7 + 1.3) * .6 + Math.sin(t * 23.1 + .7) * .3) / 1.9;
      if (aceso) lume.intensity = 1.9 + 1.5 * f; const k = 2.6 + 2.6 * f; mFogo.color.setRGB(k, k * .82, k * .6); fogo.scale.y = .94 + .1 * f;
      if (cores && (salto ^= 1)) { for (let i = 0; i < NB; i++) { const l = luzinhas[i], a = .74 + .26 * Math.sin(t * l[6] + l[7]), j = i * 3; cores[j] = l[3] * a; cores[j + 1] = l[4] * a; cores[j + 2] = l[5] * a; } bulbos.instanceColor.needsUpdate = true; }
    }
    update(0, 0);
    return { lamp, spots, update, root, info: { malhas, triangulos: tris, luzinhas: NB, luzes: 6 + spots.length } };
  }
  // Natal de 1 de dezembro ao Dia de Reis
  const eNatal = d => { d = d || new Date(); const m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); };
  window.Sala = { build, eNatal, medidas: { X0, ZS, ZN, HT } };
})();
