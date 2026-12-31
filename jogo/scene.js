// Tasca em 3D: sala, mesa, cadeiras, personagens e cartas.
(function () {
  const T = THREE, S = window.Sueca, PI = Math.PI;
  const PANOS = [['#7e1a2c', '#a3243a'], ['#1f5a3c', '#2c7a52'], ['#1d3f7a', '#2b58a8'], ['#5a3a1c', '#7a5228'], ['#3a3f4a', '#555c6b']]; // cor da toalha: bordô, verde, azul, castanho, cinzento
  const SHIRTS = ['#8c1f33', '#1f4fb5', '#d99a1c', '#3f6f4a', '#d8d2c4', '#5b3a78'];
  const PEOPLE = ['Zé', 'Amélia', 'Quim', 'Nela', 'Tó', 'Lurdes'];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mat = (color, rough = .8, extra) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const canvasTex = (w, h, draw, rx, ry) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } return t;
  };
  const add = (parent, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = shadow; parent.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), ball = (r, n = 20) => new T.SphereGeometry(r, n, n * .7 | 0), caps = (r, l) => new T.CapsuleGeometry(r, l, 6, 14);

  let env = 1, paint, gfx = 2, R, scene, cam, holder, lamp, spot, chairs = [], W = 1, H = 1, offX = 0, offY = 0, last = 0, slow = 0, frames = 0;
  const api = { PEOPLE, SHIRTS, PANOS, auto: true, onCard() {}, onHover() {} };

  // ---------- cartas ----------
  const INK = ['#c3172b', '#15181f', '#c3172b', '#15181f'];
  function pip(g, s, x, y, k, flip) {
    g.save(); g.translate(x, y); if (flip) g.rotate(PI); g.scale(k, k); g.fillStyle = INK[s]; g.beginPath();
    if (s === 0) { g.moveTo(0, .5); g.bezierCurveTo(-.2, .22, -.52, .05, -.5, -.22); g.bezierCurveTo(-.48, -.52, -.1, -.54, 0, -.24); g.bezierCurveTo(.1, -.54, .48, -.52, .5, -.22); g.bezierCurveTo(.52, .05, .2, .22, 0, .5); }
    if (s === 1) { g.moveTo(0, -.52); g.bezierCurveTo(.18, -.24, .52, -.06, .48, .2); g.bezierCurveTo(.44, .42, .14, .42, .05, .2); g.quadraticCurveTo(.06, .42, .2, .5); g.lineTo(-.2, .5); g.quadraticCurveTo(-.06, .42, -.05, .2); g.bezierCurveTo(-.14, .42, -.44, .42, -.48, .2); g.bezierCurveTo(-.52, -.06, -.18, -.24, 0, -.52); }
    if (s === 2) { g.moveTo(0, -.54); g.quadraticCurveTo(.14, -.2, .4, 0); g.quadraticCurveTo(.14, .2, 0, .54); g.quadraticCurveTo(-.14, .2, -.4, 0); g.quadraticCurveTo(-.14, -.2, 0, -.54); }
    if (s === 3) { for (const [a, b] of [[0, -.27], [-.26, .1], [.26, .1]]) { g.moveTo(a + .235, b); g.arc(a, b, .235, 0, 7); } g.moveTo(-.05, 0); g.lineTo(.05, 0); g.quadraticCurveTo(.05, .38, .2, .5); g.lineTo(-.2, .5); g.quadraticCurveTo(-.05, .38, -.05, 0); }
    g.fill(); g.restore();
  }
  const tex = cv => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
  const azul = (g, w) => { // um azulejo
    const q = w / 2; g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#1d4aa8'; g.lineWidth = w * .045;
    for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { g.beginPath(); g.arc(x, y, w * .36, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, w * .16, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(q, q); g.rotate(i * PI / 2); g.beginPath(); g.ellipse(0, -w * .17, w * .075, w * .15, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#f0b323'; g.beginPath(); g.arc(q, q, w * .07, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,50,90,.28)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w);
  };
  const cards = []; let cardGeo, backMat;
  function makeCards() {
    const w = 1, h = 1.4, r = .062, sh = new T.Shape();
    sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    cardGeo = new T.ShapeGeometry(sh, 5); const p = cardGeo.attributes.position, uv = cardGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + .5, p.getY(i) / 1.4 + .5);
    const back = tex(Baralho.back()), shGeo = new T.PlaneGeometry(1.24, 1.67), shMat = new T.MeshBasicMaterial({ map: tex(Baralho.shade()), transparent: true, depthWrite: false, toneMapped: false, opacity: .8 });
    backMat = new T.MeshBasicMaterial({ map: back, toneMapped: false, color: '#e8e4dc' });
    for (let c = 0; c < 40; c++) {
      const m = new T.Mesh(cardGeo, new T.MeshBasicMaterial({ map: tex(Baralho.face(c)), toneMapped: false }));
      const b = new T.Mesh(cardGeo, backMat); b.rotation.y = PI; b.position.z = -.002; m.add(b); const sd = new T.Mesh(shGeo, shMat); sd.position.set(-.035, -.012, -.003); m.add(sd); m.castShadow = true;
      m.userData = { c, where: 'none', p: new T.Vector3(), q: new T.Quaternion(), k: .1, dim: 1, sd }; m.visible = false; scene.add(m); cards.push(m);
    }
  }

  // ---------- materiais com textura ----------
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const gray = (w, h, draw, rx, ry) => { const t = canvasTex(w, h, draw, rx, ry); t.colorSpace = T.NoColorSpace; return t; };
  const blot = (g, w, h, n, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = rn() * w, y = rn() * h, r = r0 + rn() * (r1 - r0), c = cols[rn() * cols.length | 0]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } };
  function woodMat(base, darkc, rx, ry, rough = .5) {
    const draw = (bump) => (g, w, h) => { g.fillStyle = bump ? '#999' : base; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = rn() * h, a = 2 + rn() * 9, f = 1 + (rn() * 3 | 0), ph = rn() * 6.3; g.strokeStyle = bump ? '#444' : darkc; g.globalAlpha = .05 + rn() * .2; g.lineWidth = .6 + rn() * 2.6; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * 6.283 * f + ph) * a); g.stroke(); } g.globalAlpha = 1; };
    const k = sd, m = canvasTex(512, 512, draw(false), rx, ry); sd = k; return new T.MeshStandardMaterial({ map: m, bumpMap: gray(512, 512, draw(true), rx, ry), bumpScale: 1.2, roughness: rough });
  }
  // ---------- sala ----------
  function room() {
    const h = 3.4, hi = 3.3;
    const NT = 20, TS = 2048 / NT, tone = [...Array(NT * NT)].map(() => rn()), ang = [...Array(NT * NT)].map(() => rn());
    const floor = canvasTex(2048, 2048, g => { g.fillStyle = '#4b2f24'; g.fillRect(0, 0, 2048, 2048);
      for (let k = 0; k < NT * NT; k++) { const x = (k % NT) * TS, y = (k / NT | 0) * TS, t = tone[k]; g.fillStyle = `hsl(${13 + t * 8} ${38 + ang[k] * 10}% ${29 + t * 9}%)`; g.beginPath(); g.roundRect(x + 2, y + 2, TS - 4, TS - 4, 5); g.fill(); }
      blot(g, 2048, 2048, 700, ['#2c1710', '#c98a63', '#6d3a26'], 16, 90, .16);
      for (let a = 0; a <= NT; a++) for (let b = (a % 2); b <= NT; b += 2) { g.save(); g.translate(a * TS, b * TS); g.rotate(PI / 4); g.fillStyle = '#4b2f24'; g.fillRect(-19, -19, 38, 38); g.fillStyle = '#d8cdb8'; g.fillRect(-16.5, -16.5, 33, 33); g.fillStyle = '#28509e'; g.fillRect(-5, -5, 10, 10); g.restore(); } });
    const fb = gray(2048, 2048, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 2048); for (let k = 0; k < NT * NT; k++) { const x = (k % NT) * TS, y = (k / NT | 0) * TS, v = 170 + tone[k] * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.roundRect(x + 3, y + 3, TS - 6, TS - 6, 6); g.fill(); } blot(g, 2048, 2048, 900, ['#ffffff', '#666666'], 8, 60, .12); });
    const f = add(scene, new T.PlaneGeometry(h * 2, h * 2), new T.MeshStandardMaterial({ map: floor, bumpMap: fb, bumpScale: 2.2, roughness: .42 })); f.rotation.x = -PI / 2; f.castShadow = false;
    const tile = canvasTex(256, 256, g => azul(g, 256), 28, 5), tb = gray(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#000'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128); }, 28, 5), tileM = new T.MeshStandardMaterial({ map: tile, bumpMap: tb, bumpScale: 1.4, roughness: .2, color: '#eef0f4' });
    const wallM = new T.MeshStandardMaterial({ map: canvasTex(1024, 512, (g, w, q) => { g.fillStyle = '#d39a3c'; g.fillRect(0, 0, w, q); blot(g, w, q, 160, ['#e8b75c', '#b87f2a', '#c98d33'], 40, 170, .22); blot(g, w, q, 300, ['#f0c77a', '#a8701f'], 4, 22, .14); }), bumpMap: gray(1024, 512, (g, w, q) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, q); blot(g, w, q, 1500, ['#ffffff', '#222222'], 4, 26, .22); }), bumpScale: 1.6, roughness: .93 });
    const wood = woodMat('#6b3e20', '#2b1409', 2, 1, .42), dark = woodMat('#4a2916', '#1c0d06', 3, 1, .55);
    for (let i = 0; i < 4; i++) {
      const w = new T.Group(); w.rotation.y = i * PI / 2; scene.add(w);
      add(w, new T.PlaneGeometry(h * 2, 1.22), tileM, 0, .61, -h).castShadow = false;
      add(w, new T.PlaneGeometry(h * 2, hi - 1.22), wallM, 0, (hi + 1.22) / 2, -h).castShadow = false;
      add(w, box(h * 2, .07, .06), wood, 0, 1.25, -h + .03, false); add(w, box(h * 2, .1, .04), dark, 0, .05, -h + .02, false);
    }
    const ce = add(scene, new T.PlaneGeometry(h * 2, h * 2), mat('#6b4022', .9), 0, hi, 0, false); ce.rotation.x = PI / 2;
    for (let x = -3; x <= 3; x += 1.2) add(scene, box(.16, .16, h * 2), dark, x, hi - .08, 0, false);
    // parede do fundo: balcão, garrafas e ardósia
    const top = new T.MeshStandardMaterial({ map: canvasTex(1024, 256, (g, w, q) => { g.fillStyle = '#d6d3cb'; g.fillRect(0, 0, w, q); blot(g, w, q, 60, ['#f4f2ec', '#a9a59c'], 20, 120, .3); g.strokeStyle = '#8d8a84'; for (let k = 0; k < 26; k++) { let x = rn() * w, y = rn() * q; g.globalAlpha = .15 + rn() * .3; g.lineWidth = .5 + rn() * 1.8; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 9; n++) { x += 20 + rn() * 40; y += (rn() - .45) * 46; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }), roughness: .16 });
    add(scene, box(3.6, .95, .5), wood, .9, .475, -3.05); for (let k = 0; k < 6; k++) { add(scene, box(.5, .68, .03), dark, -.6 + k * .6, .5, -2.79); add(scene, box(.4, .58, .03), wood, -.6 + k * .6, .5, -2.775); } add(scene, box(3.75, .06, .62), top, .9, .98, -3.02);
    for (const y of [1.55, 2.1]) add(scene, box(2.5, .05, .24), dark, 1.5, y, -3.27);
    const glass = ['#27502f', '#5a1a26', '#b98a2c', '#2d5f7a', '#3e2b1a'];
    if (Modelos.pronto) { const TINT = ['#27502f', '#5a1a26', '#8a5a1c', '#2d5f7a', '#2b2018'].map(h => { const m = Modelos.peca.garrafa_a.children[0]; let v; Modelos.peca.garrafa_a.traverse(o => { if (o.isMesh && o.material.name === 'garrafa') v = o.material; }); const n = v.clone(); n.color.set(h); return n; }); for (let k = 0; k < 24; k++) { const b = Modelos.nova('garrafa_' + 'abc'[k * 5 % 3]); b.position.set(.4 + (k % 12) * .2, k < 12 ? 1.575 : 2.125, -3.27); b.rotation.y = (k * 7 % 5 - 2) * .12; b.traverse(o => { if (o.isMesh && o.material.name === 'garrafa') o.material = TINT[k * 3 % 5]; }); scene.add(b); } }
    else for (let k = 0; k < 24; k++) { const y = k < 12 ? 1.575 : 2.125, x = .4 + (k % 12) * .2, hgt = .24 + (k * 7 % 5) * .02, m = mat(glass[k * 3 % 5], .2); add(scene, cyl(.042, .046, hgt, 12), m, x, y + hgt / 2, -3.27); add(scene, cyl(.014, .022, .1, 8), m, x, y + hgt + .05, -3.27); add(scene, box(.06, .07, .01), mat('#efe6cf'), x, y + hgt * .45, -3.222, false); }
    const chalk = canvasTex(512, 640, g => { g.fillStyle = '#22302b'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#f3f1e6'; g.textAlign = 'center'; g.font = '400 72px "Rozha One",Georgia,serif'; g.fillText('Petiscos', 256, 100); g.font = '500 44px "Alegreya Sans",sans-serif'; [['Bifana', '3,50'], ['Caldo verde', '2,50'], ['Moelas', '4,00'], ['Tremoços', '1,00'], ['Imperial', '1,50']].forEach(([a, b], i) => { const y = 200 + i * 84; g.textAlign = 'left'; g.fillText(a, 50, y); g.textAlign = 'right'; g.fillText(b, 462, y); }); });
    add(scene, box(1.02, 1.26, .05), dark, -1.9, 2.05, -3.36); add(scene, new T.PlaneGeometry(.92, 1.16), mat('#fff', 1, { map: chalk }), -1.9, 2.05, -3.33, false);
    for (const [x, y] of [[-2.2, .42], [-1.38, .42], [-1.79, 1.1]]) { const b = new T.Group(); b.position.set(x, y, -2.95); b.rotation.x = PI / 2; scene.add(b); if (Modelos.pronto) { const q = Modelos.nova('pipa'); q.rotation.y = PI + (x + 1.8) * .5; b.add(q); continue; } add(b, cyl(.33, .33, .7, 26), mat('#8a5328', .7)); add(b, cyl(.385, .385, .34, 26), mat('#95602f', .7)); for (const z of [-.3, -.17, .17, .3]) add(b, cyl(.39 - Math.abs(z) * .16, .39 - Math.abs(z) * .16, .035, 26), mat('#4a4a4d', .4, { metalness: .6 }), 0, z, 0); }
    // janela com a cidade ao fim da tarde
    const sky = canvasTex(640, 480, (g, w, hh) => { const q = g.createLinearGradient(0, 0, 0, hh); q.addColorStop(0, '#28407f'); q.addColorStop(.55, '#e58a5b'); q.addColorStop(1, '#ffd08a'); g.fillStyle = q; g.fillRect(0, 0, w, hh); const row = (y0, col, roof, n, k) => { for (let i = 0; i < n; i++) { const x = i * w / n, bw = w / n + 2, y = y0 + (i * k % 5) * 16; g.fillStyle = col[i % col.length]; g.fillRect(x, y, bw, hh); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + bw / 2, y - 26); g.lineTo(x + bw + 6, y); g.fill(); g.fillStyle = '#ffdf8e'; for (let j = 0; j < 3; j++) if ((i + j) % 3) g.fillRect(x + bw * .25 + (j % 2) * bw * .35, y + 22 + j * 34, bw * .16, 18); } }; row(270, ['#c77f77', '#b9828f', '#cf9a7c'], '#9c4a3b', 9, 3); row(340, ['#8b5a78', '#a5657a', '#7d5686'], '#6d3242', 6, 2); });
    const win = new T.Group(); win.position.set(3.37, 1.95, -.2); win.rotation.y = -PI / 2; scene.add(win);
    add(win, new T.PlaneGeometry(1.9, 1.25), new T.MeshBasicMaterial({ map: sky, color: new T.Color(1.9, 1.9, 1.9) }), 0, 0, 0, false);
    const white = mat('#f1efe8', .6); for (const x of [-.95, 0, .95]) add(win, box(.07, 1.3, .07), white, x, 0, .02); for (const y of [-.64, 0, .64]) add(win, box(1.97, .07, .07), white, 0, y, .02); add(win, box(2.15, .05, .2), white, 0, -.7, .08);
    // parede da entrada
    add(scene, box(1.05, 2.2, .06), white, -2.3, 1.1, 3.36); add(scene, box(.9, 2.05, .08), mat('#9b1f2e', .5), -2.3, 1.03, 3.34); add(scene, ball(.035), mat('#e0b34a', .3, { metalness: .8 }), -1.95, 1.05, 3.27);
    const clock = canvasTex(256, 256, g => { g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * PI / 6); g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -96); g.stroke(); g.restore(); } const n = new Date(), hand = (a, l, wd) => { g.save(); g.translate(128, 128); g.rotate(a); g.lineWidth = wd; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); }; hand((n.getHours() % 12 + n.getMinutes() / 60) * PI / 6, 58, 10); hand(n.getMinutes() * PI / 30, 88, 6); });
    const ck = add(scene, cyl(.27, .27, .06, 40), wood, .3, 2.35, 3.36); ck.rotation.x = PI / 2; const cf = add(scene, new T.CircleGeometry(.235, 40), mat('#fff', .5, { map: clock }), .3, 2.35, 3.325, false); cf.rotation.y = PI;
    // quadros na parede oeste
    [['#1d4aa8', '#f4f7fb'], ['#c3172b', '#f0b323'], ['#2f6b4d', '#f3e7c8']].forEach(([a, b], i) => { const z = -1.5 + i * 1.3; const o = add(scene, box(.72, .9, .04), dark, -3.37, 2.1, z); o.rotation.y = PI / 2; const t = canvasTex(200, 260, g => { g.fillStyle = b; g.fillRect(0, 0, 200, 260); g.fillStyle = a; if (i === 0) { g.beginPath(); g.moveTo(20, 190); g.quadraticCurveTo(100, 235, 180, 190); g.lineTo(160, 220); g.lineTo(40, 220); g.fill(); g.beginPath(); g.moveTo(96, 180); g.lineTo(96, 40); g.quadraticCurveTo(180, 110, 170, 176); g.fill(); g.beginPath(); g.moveTo(86, 176); g.lineTo(86, 70); g.lineTo(34, 172); g.fill(); } if (i === 1) { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(40 + k * 30, 200 - k % 2 * 60, 26, 0, 7); g.fill(); } pip(g, 0, 100, 84, 90); } if (i === 2) { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, 130 + k * 34); g.quadraticCurveTo(100, 90 + k * 36, 200, 140 + k * 30); g.lineTo(200, 150 + k * 30); g.quadraticCurveTo(100, 104 + k * 36, 0, 142 + k * 34); g.fill(); } g.fillStyle = '#d99a1c'; g.beginPath(); g.arc(140, 60, 26, 0, 7); g.fill(); } }); const p = add(scene, new T.PlaneGeometry(.6, .78), mat('#fff', .8, { map: t }), -3.34, 2.1, z, false); p.rotation.y = PI / 2; });
    // candeeiro
    lamp = new T.Group(); lamp.position.set(0, 2.3, 0); scene.add(lamp); if (Modelos.pronto) { const q = Modelos.nova('candeeiro'); q.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.material.name === 'lampada' || o.material.name === 'esmalte_dentro') { o.material = o.material.clone(); o.material.emissive.set('#ffdf9a'); o.material.emissiveIntensity = o.material.name === 'lampada' ? 1.6 : .35; } } }); lamp.add(q); return; } add(lamp, cyl(.012, .012, 1, 6), dark, 0, .6, 0, false);
    const sh = add(lamp, new T.ConeGeometry(.34, .24, 32, 1, true), mat('#9b1f2e', .5, { side: T.DoubleSide }), 0, .06, 0, false); sh.castShadow = false; add(lamp, ball(.07), new T.MeshBasicMaterial({ color: '#fff0c2' }), 0, -.02, 0, false);
  }
  // Coisas de tasca em cima da mesa: finos, cinzeiro, tremoços e cascas de amendoim
  let snack = null;
  const lathe = (pts, m, seg = 28) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), m); o.castShadow = true; o.receiveShadow = true; return o; };
  let finoM = null;
  function fino() { // copo alto e estreito de cerveja, com espuma
    if (!finoM) finoM = { vidro: new T.MeshStandardMaterial({ color: '#dfeef0', roughness: .25, transparent: true, opacity: .13, depthWrite: false, envMapIntensity: .25 }), cerveja: new T.MeshStandardMaterial({ color: '#d9900f', roughness: .35, emissive: '#8a4a00', emissiveIntensity: .5, envMapIntensity: .3 }), espuma: new T.MeshStandardMaterial({ color: '#fbf6e8', roughness: .95 }) };
    const g = new T.Group(), h = .125, lvl = .55 + rn() * .35;
    g.add(lathe([[0, .004], [.021, .004], [.0225, .02], [.027, h * lvl]], finoM.cerveja)); g.add(lathe([[0, h * lvl], [.027, h * lvl], [.0275, h * lvl + .012], [.02, h * lvl + .017], [0, h * lvl + .018]], finoM.espuma));
    const v = lathe([[0, 0], [.023, 0], [.0245, .02], [.0305, h], [.029, h], [.023, .006], [0, .006]], finoM.vidro); v.castShadow = false; v.renderOrder = 3; g.add(v); g.scale.setScalar(1.3); return g;
  }
  function petiscos() {
    snack = new T.Group(); scene.add(snack); const Y = .747, M = (c, ro = .6) => new T.MeshStandardMaterial({ color: c, roughness: ro });
    // cinzeiro de vidro castanho com duas beatas e cinza
    const cz = new T.Group(); cz.position.set(-.48, Y, -.49); cz.scale.setScalar(1.45); snack.add(cz);
    cz.add(lathe([[0, 0], [.058, 0], [.062, .008], [.06, .024], [.052, .024], [.048, .009], [0, .008]], new T.MeshStandardMaterial({ color: '#8a4a16', roughness: .08, transparent: true, opacity: .78, side: T.DoubleSide })));
    const cinza = new T.Mesh(new T.CircleGeometry(.04, 20), M('#8d8a86', 1)); cinza.rotation.x = -PI / 2; cinza.position.y = .0095; cz.add(cinza);
    for (const [a, x, z] of [[.5, .012, -.006], [2.3, -.014, .012]]) { const b = new T.Group(); b.position.set(x, .016, z); b.rotation.set(0, a, .22); cz.add(b);
      const p = new T.Mesh(new T.CylinderGeometry(.0042, .0042, .03, 10), M('#f4f1ea', .9)), f = new T.Mesh(new T.CylinderGeometry(.0043, .0043, .016, 10), M('#d58a3c', .8)), q = new T.Mesh(new T.CylinderGeometry(.0043, .0036, .005, 10), M('#3a3532', 1));
      p.rotation.z = f.rotation.z = q.rotation.z = PI / 2; f.position.x = -.023; q.position.x = .0175; b.add(p, f, q); [p, f].forEach(o => { o.castShadow = true; }); }
    // tigela de tremoços
    const tg = new T.Group(); tg.position.set(-.51, Y, .5); tg.scale.setScalar(1.45); snack.add(tg);
    tg.add(lathe([[0, 0], [.03, 0], [.034, .004], [.057, .034], [.054, .036], [.03, .008], [0, .008]], M('#f6f3ec', .35)));
    const tr = new T.InstancedMesh(new T.SphereGeometry(.0085, 10, 8), M('#f2c21f', .4), 46), o = new T.Object3D(); tr.castShadow = true;
    for (let i = 0; i < 46; i++) { const a = rn() * PI * 2, d = Math.sqrt(rn()) * .042; o.position.set(Math.cos(a) * d, .022 + (1 - d / .042) * .014 + rn() * .004, Math.sin(a) * d); o.rotation.set(rn() * 3, rn() * 3, rn() * 3); o.scale.set(1, .62, .85); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); } tg.add(tr);
    // amendoins e cascas espalhados na toalha à volta do cinzeiro (sem prato, para não ficarem debaixo da carta de trunfo)
    const am = new T.InstancedMesh(new T.CapsuleGeometry(.0095, .023, 4, 8), M('#c9a26a', .85), 18); am.castShadow = true; snack.add(am);
    for (let i = 0; i < 18; i++) { let x, z; do { x = -.6 + rn() * .25; z = -.6 + rn() * .25; } while (Math.hypot(x + .48, z + .49) < .105); o.position.set(x, Y + .009, z); o.rotation.set(PI / 2, 0, rn() * PI); o.scale.set(1, 1, i % 3 ? .95 : .5); o.updateMatrix(); am.setMatrixAt(i, o.matrix); }
  }
  function table() {
    const wood = mat('#6b3c1d', .5), drawCloth = (g, A, B2) => { g.fillStyle = A; g.fillRect(0, 0, 1024, 1024); const n = 28, s = 1024 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = Math.min(i, j, n - 1 - i, n - 1 - j); if (e < 3) { g.fillStyle = (i + j) % 2 ? '#f3ead9' : B2; g.fillRect(i * s, j * s, s + 1, s + 1); } } g.strokeStyle = '#f0b323'; g.lineWidth = 5; g.strokeRect(s * 3.4, s * 3.4, 1024 - s * 6.8, 1024 - s * 6.8); }, cloth = canvasTex(1024, 1024, g => drawCloth(g, ...PANOS[api.pano || 0])), side = mat(PANOS[api.pano || 0][0]);
    api.cloth = i => { api.pano = i; drawCloth(cloth.image.getContext('2d'), ...PANOS[i]); cloth.needsUpdate = true; side.color.set(PANOS[i][0]); };
    const B = Modelos.pronto; if (B) scene.add(Modelos.nova('mesa')); else add(scene, box(1.3, .05, 1.3), wood, 0, .71, 0); const c = add(scene, box(1.24, .012, 1.24), [0, 0, 1, 0, 0, 0].map(i => i ? new T.MeshStandardMaterial({ map: cloth, color: '#a08c8c', roughness: .94, bumpScale: .5, bumpMap: gray(128, 128, g => { for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { const v = ((x + y) / 4 % 2 ? 90 : 190) + rn() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, 4); } }, 14, 14) }) : side), 0, .741, 0); c.castShadow = false;
    if (!B) for (const x of [-.55, .55]) for (const z of [-.55, .55]) add(scene, box(.08, .7, .08), wood, x, .35, z);
    holder = new T.Group(); scene.add(holder); petiscos();
    const cane = mat('#c99a52', .9), leg = mat('#4c2912', .6), gl = new T.MeshStandardMaterial({ color: '#e8f1f3', roughness: .1, transparent: true, opacity: .45 }), wine = mat('#6b0f22', .2);
    for (let i = 0; i < 4; i++) {
      const g = new T.Group(); g.rotation.y = i * PI / 2; scene.add(g); const o = new T.Group(); o.position.z = 1.0; g.add(o); chairs.push(o); o.userData.out = 0; if (B) { o.add(Modelos.nova('cadeira')); o.userData.key = '0-0'; const q = fino(); q.position.set(-.3, .747, .53); g.add(q); drinks[i] = { g, o: q, d: 0 }; continue; }
      add(o, box(.44, .035, .42), leg, 0, .4, 0); add(o, box(.36, .02, .34), cane, 0, .421, 0);
      for (const x of [-.19, .19]) { add(o, cyl(.02, .016, .4, 8), leg, x, .2, -.18); const b = add(o, cyl(.018, .02, .92, 8), leg, x, .46, .2); b.rotation.x = .06; }
      for (const y of [.6, .72, .84]) add(o, box(.38, .055, .022), leg, 0, y, .2 + (y - .46) * .06);
      add(g, cyl(.034, .026, .085, 16), gl, -.3, .79, .53).castShadow = false; add(g, cyl(.029, .024, .045, 16), wine, -.3, .772, .53, false);
    }
  }

  // ---------- personagens ----------
  const LOOK = [ // pele, cabelo, barriga
    ['#e0a981', '#8f9096', 1.02], ['#efc4a2', '#c9cbd1', 1], ['#d99c78', '#3b2a22', 1.22], ['#e9b893', '#2c1b16', .92], ['#e8b48e', '#6b3f1f', .95], ['#7a4a30', '#17110f', 1.02]];
  function fanOf(j) {
    const fan = new T.Group(); fan.position.set(0, .33, .46); fan.rotation.x = -.25; j.torso.add(fan); j.fan = fan; const fr = mat('#fbf7ea', .9);
    for (let i = 0; i < 10; i++) { const o = new T.Group(); fan.add(o); const b = new T.Mesh(cardGeo, backMat), q = new T.Mesh(cardGeo, fr); q.rotation.y = PI; for (const m of [b, q]) { m.position.y = .062; m.scale.setScalar(.14); o.add(m); } o.position.z = i * .0015; }
    j.aR.traverse(o => { o.userData.arm = true; });
  }
  const FILE = ['ze', 'amelia', 'quim', 'nela', 'to', 'lurdes'];
  // ---------- Personalização: avatar, cadeira e bebida. Tudo de graça, para toda a gente ----------
  // O avatar viaja como 7 letras/algarismos: cabeça, corpo, chapéu, óculos, extra, cadeira, bebida.
  const AV0 = '0000000', avOf = a => (typeof a === 'string' && /^[0-9a-z]{7}$/.test(a) ? a : AV0).split('').map(ch => parseInt(ch, 36));
  api.AV0 = AV0; api.avOk = a => avOf(a).map((v, i) => (v < api.AVN[i] ? v : 0).toString(36)).join('');
  api.AV = [['Cabeça', ['Normal', 'Pequena', 'Grande', 'Cabeçudo']], ['Corpo', ['Normal', 'Magro', 'Forte', 'Pançudo']], ['Chapéu', ['Nenhum', 'Palha', 'Boné', 'Gorro de Natal', 'Cartola', 'Coroa', 'Cozinheiro', 'Festa']], ['Óculos', ['Nenhuns', 'De sol', 'Aviador', 'Corações']], ['Extra', ['Nada', 'Cachecol', 'Laço', 'Fio de ouro', 'Nariz de palhaço']], ['Cadeira', ['Madeira', 'Gamer', 'Esplanada', 'Banco', 'Trono', 'Sanita']], ['Bebida', ['Fino', 'Tinto', 'Bica', 'Galão', 'Água', 'Mini']]];
  api.AVN = api.AV.map(x => x[1].length);
  const PM = (c, ro = .6, x) => new T.MeshStandardMaterial({ color: c, roughness: ro, ...x });
  const put3 = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const BX = (w, h, d) => new T.BoxGeometry(w, h, d), CY = (a, b, h, n = 20, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open), SP = (r, n = 16) => new T.SphereGeometry(r, n, 12);
  // Medidas de cada personagem, tiradas da própria malha, para cada peça assentar no sítio certo
  const amostra = (raiz, quer, corta) => { const out = [], inv = new T.Matrix4().copy(raiz.matrixWorld).invert(), m = new T.Matrix4(), v = new T.Vector3(); (function anda(o) { if (corta && corta(o)) return; if (o.isMesh && quer(o)) { m.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position, st = Math.max(1, P.count / 6000 | 0); for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(m); out.push([v.x, v.y, v.z]); } } o.children.forEach(anda); })(raiz); return out; };
  const lim = (P, k) => { let a = 1e9, b = -1e9; for (const p of P) { if (p[k] < a) a = p[k]; if (p[k] > b) b = p[k]; } return [a, b]; };
  const nomeDe = o => (o.name || '') + ' ' + ((o.parent && o.parent.name) || ''), TEM = { chapeu: /boina|lapis/, oculos: /armacao|lente/ };
  // acertos à mão por personagem: [chapéu: dy, dz, escala] [óculos: dy, dz, escala]
  const AJ = api.AJ = [{ h: [0, 0, 1], o: [0, 0, 1] }, { h: [0, 0, 1], o: [0, 0, 1], d: .17 }, { h: [0, 0, 1], o: [0, 0, 1] }, { h: [0, 0, 1], o: [0, 0, 1] }, { h: [0, 0, 1], o: [0, 0, 1] }, { h: [0, 0, 1], o: [0, 0, 1] }];
  function dress(o, a) {
    const A = avOf(a), J = o.j, head = J.head; if (!head || !J.torso || !o.blender) return;
    o.g.updateMatrixWorld(true); const esc = [A[2] ? TEM.chapeu : null, A[3] ? TEM.oculos : null].filter(Boolean);
    head.traverse(x => { if (x.isMesh && esc.some(r => r.test(nomeDe(x)))) x.visible = false; });
    const olho = o2 => { let q = o2; while (q && q !== head) { if (q === J.eyes) return true; q = q.parent; } return false; };
    const HP = amostra(head, x => x.visible && !olho(x)), FP = amostra(head, x => /_cara_/.test(nomeDe(x))), EP = J.eyes ? amostra(head, x => olho(x)) : FP, aj = AJ[o.p] || AJ[0];
    const ts = [[1, 1], [.86, .88], [1.14, 1.08], [1.2, 1.36]][A[1]] || [1, 1], hs = [1, .84, 1.18, 1.42][A[0]] || 1;
    if (A[2] && HP.length) { // chapéus: assentam no cimo do que a cabeça tiver (careca, cabelo, carrapito), à largura desse cimo
      const dd = aj.d || .075, topo = lim(HP, 1)[1], S = HP.filter(p => p[1] > topo - dd), X = lim(S, 0), Z = lim(S, 2), w = Math.max(X[1] - X[0], (Z[1] - Z[0]) * .92), s = Math.max(.7, Math.min(1.75, w / .21)) * aj.h[2];
      const h = new T.Group(); h.position.set((X[0] + X[1]) / 2, topo - (dd - .075) - .05 * s + aj.h[0], (Z[0] + Z[1]) / 2 + aj.h[1]); h.scale.setScalar(s); head.add(h); const k = A[2];
      if (k === 1) { const pa = PM('#d8b565', .9); put3(h, CY(.17, .175, .01, 28), pa, 0, .012); put3(h, CY(.085, .1, .075, 24), pa, 0, .05); put3(h, CY(.101, .101, .022, 24), PM('#a3202c', .7), 0, .025); }
      else if (k === 2) { const c1 = PM('#b5202a', .7); const d = put3(h, new T.SphereGeometry(.105, 20, 10, 0, PI * 2, 0, PI / 2), c1, 0, -.005); d.scale.y = .8; put3(h, CY(.085, .085, .01, 20, false), c1, 0, .012, .1).scale.set(1, 1, .8); put3(h, SP(.012), PM('#f3ead9'), 0, .082); }
      else if (k === 3) { const r = PM('#c4161c', .85), w2 = PM('#f6f3ec', 1); const c = put3(h, new T.ConeGeometry(.1, .24, 20), r, .025, .12); c.rotation.z = -.3; put3(h, new T.TorusGeometry(.1, .026, 10, 24), w2, 0, .01).rotation.x = PI / 2; put3(h, SP(.032), w2, .065, .235); }
      else if (k === 4) { const b = PM('#16151a', .35); put3(h, CY(.135, .135, .01, 28), b, 0, .012); put3(h, CY(.088, .082, .17, 24), b, 0, .1); put3(h, CY(.089, .084, .03, 24), PM('#8c1f33', .5), 0, .035); }
      else if (k === 5) { const g2 = PM('#f0bf3a', .25, { metalness: .85 }); put3(h, CY(.095, .09, .05, 24, true), Object.assign(g2.clone(), { side: T.DoubleSide }), 0, .03); for (let i = 0; i < 6; i++) { const a2 = i / 6 * PI * 2; put3(h, new T.ConeGeometry(.02, .055, 8), g2, Math.cos(a2) * .092, .08, Math.sin(a2) * .092); put3(h, SP(.011, 8), PM(i % 2 ? '#c4161c' : '#2a5fd0', .2), Math.cos(a2) * .096, .035, Math.sin(a2) * .096); } }
      else if (k === 6) { const w2 = PM('#f8f6f0', .9); put3(h, CY(.088, .09, .09, 24), w2, 0, .05); put3(h, SP(.115, 20), w2, 0, .13).scale.y = .62; }
      else { put3(h, new T.ConeGeometry(.07, .22, 20), PM('#2a8fd0', .5), 0, .11); for (let i = 0; i < 3; i++) put3(h, new T.TorusGeometry(.058 - i * .019, .008, 8, 20), PM('#f2c21f', .5), 0, .03 + i * .06).rotation.x = PI / 2; put3(h, SP(.022), PM('#e8352e', .9), 0, .225); }
    }
    if (A[3] && EP.length && FP.length) { // óculos: centrados nos olhos, encostados à cara (sobrancelha e maçã do rosto), com hastes até às orelhas
      const EX = lim(EP, 0), EY = lim(EP, 1), ey = (EY[0] + EY[1]) / 2 + aj.o[0], cx = (EX[0] + EX[1]) / 2, ew = EX[1] - EX[0], dx = ew * .3, r = Math.max(.018, ew * .27) * aj.o[2], k = A[3];
      let fz = -1e9; for (const p of FP) if (Math.abs(p[1] - ey) < r * 1.1 && Math.abs(Math.abs(p[0] - cx) - dx) < r * 1.1 && p[2] > fz) fz = p[2]; for (const p of EP) if (p[2] > fz) fz = p[2];
      const g = new T.Group(); g.position.set(cx, ey, fz + .01 + aj.o[1]); head.add(g);
      const frame = PM(k === 2 ? '#e2b33a' : k === 3 ? '#d81e3a' : '#111116', .3, { metalness: k === 2 ? .8 : .1 }), lens = PM(k === 1 ? '#0c0c10' : k === 2 ? '#25402c' : '#ff5d7a', .08, { transparent: k !== 1, opacity: k === 1 ? 1 : .78 });
      for (const sx of [-1, 1]) {
        if (k === 3) { const sh = new T.Shape(); sh.moveTo(0, -r); sh.bezierCurveTo(r * 1.6, -r * .1, r * 1.1, r * 1.25, 0, r * .45); sh.bezierCurveTo(-r * 1.1, r * 1.25, -r * 1.6, -r * .1, 0, -r); put3(g, new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: false }), frame, sx * dx, 0, 0).scale.setScalar(1.15); }
        else { const l = put3(g, CY(r, r, .005, 24), lens, sx * dx, 0, 0); l.rotation.x = PI / 2; if (k === 2) l.scale.set(1.08, 1, .9); put3(g, new T.TorusGeometry(r, .0045, 8, 28), frame, sx * dx, 0, .002); }
        const hz = put3(g, BX(.005, .005, .1), frame, sx * (dx + r + .012), 0, -.048); hz.rotation.y = sx * .22;
      }
      put3(g, BX(Math.max(.004, dx * 2 - r * 1.7), .006, .006), frame, 0, r * .2, .002);
    }
    const E = A[4];
    if (E === 4 && FP.length) { let n = FP[0]; for (const p of FP) if (p[2] > n[2]) n = p; put3(head, SP(.03), PM('#e0201e', .25), n[0], n[1], n[2] - .008); }
    else if (E) { // ao pescoço e ao peito: mede o tronco para não ficar enterrado nem a flutuar
      // O queixo desce à frente do pescoço: tudo o que vai ao pescoço passa por baixo do queixo, à frente, e sobe na nuca
      const TP = amostra(J.torso, () => true, x => x === head || x === J.aR || x === J.aL || x === J.fan), hp = head.position, queixo = FP.length ? lim(FP, 1)[0] + hp.y : hp.y - .15;
      const frente = y => { let z = -1e9; for (const p of TP) if (Math.abs(p[1] - y) < .02 && Math.abs(p[0] - hp.x) < .05 && p[2] > z) z = p[2]; return z > -1e8 ? z : hp.z + .09; };
      const anel = y => { const S = TP.filter(p => Math.abs(p[1] - y) < .012); if (S.length < 6) return [hp.x, hp.z - .01, .08, .06]; const X = lim(S, 0), Z = lim(S, 2); return [(X[0] + X[1]) / 2, (Z[0] + Z[1]) / 2, (X[1] - X[0]) / 2, (Z[1] - Z[0]) / 2]; };
      const volta = (ySup, yInf, rx, tubo, m, folga) => { const n = anel(ySup), zb = n[1] - n[3] - folga, zf = frente(yInf) + folga, dy = yInf - ySup, dz = zf - zb, L = Math.hypot(dy, dz) / 2, g = new T.Group(); g.position.set(hp.x, (ySup + yInf) / 2, (zb + zf) / 2); g.rotation.x = Math.atan2(dz, dy) + PI; J.torso.add(g); const t = put3(g, new T.TorusGeometry(L, tubo, 12, 36), m); t.scale.x = rx / L; return { g, zf, L }; };
      if (E === 1 && FILE[o.p] !== 'to') { const c = PM('#1f8a3c', .9), yI = queixo - .028, rx = Math.max(.075, Math.min(.115, anel(yI)[2] * .9)), v = volta(queixo + .035, yI, rx, .027, c, .02); const q = put3(J.torso, BX(.062, .16, .024), PM('#c4161c', .9), hp.x + rx * .45, yI - .085, Math.max(frente(yI - .05), frente(yI - .15)) + .016); q.rotation.z = .07; put3(J.torso, BX(.062, .028, .025), c, hp.x + rx * .45 + .006, yI - .17, Math.max(frente(yI - .05), frente(yI - .17)) + .016); }
      else if (E === 2) { const c = PM('#c4161c', .5), y = queixo - .03, g = new T.Group(); g.position.set(hp.x, y, frente(y) + .016); J.torso.add(g); for (const sx of [-1, 1]) { const k = put3(g, new T.ConeGeometry(.034, .066, 4), c, sx * .033, 0, 0); k.rotation.z = sx * PI / 2; k.scale.z = .45; } put3(g, SP(.015), c); }
      else if (E === 3) { const g2 = PM('#f0bf3a', .22, { metalness: .9 }), yI = queixo - .11, v = volta(queixo + .03, yI, Math.min(.085, anel(queixo)[2] + .035), .0065, g2, .008); put3(J.torso, CY(.02, .02, .008, 16), g2, hp.x, yI - .016, v.zf + .004).rotation.x = PI / 2; }
    }
    J.torso.scale.x = ts[0]; J.torso.scale.z = ts[1]; head.scale.set(hs / ts[0], hs, hs / ts[1]); if (J.fan) J.fan.scale.set(1 / ts[0], 1, 1 / ts[1]);
  }
  function chairOf(k, cor) { // a frente da cadeira é −z (o lado da mesa); o assento fica a cerca de 0,43 m
    if (!k) return Modelos.nova('cadeira');
    const NM = ['', 'cadeira_gamer', 'cadeira_esplanada', 'cadeira_banco', 'cadeira_trono', 'cadeira_sanita'][k]; let feita = null; try { feita = NM && Modelos.nova(NM); } catch { }
    if (feita) { const mc = new Map(); feita.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; if (o.material && o.material.name === 'cor') { if (!mc.has(o.material)) { const m = o.material.clone(); m.color.set(cor); mc.set(o.material, m); } o.material = mc.get(o.material); } }); return feita; }
    const g = new T.Group();
    if (k === 1) { const pr = PM('#17171c', .55), c = PM(cor, .6), me = PM('#2b2b33', .35, { metalness: .6 });
      for (let i = 0; i < 5; i++) { const a2 = i / 5 * PI * 2, b = put3(g, BX(.05, .035, .3), me, Math.sin(a2) * .15, .06, Math.cos(a2) * .15); b.rotation.y = a2; put3(g, SP(.03, 10), pr, Math.sin(a2) * .29, .03, Math.cos(a2) * .29); }
      put3(g, CY(.03, .035, .3), me, 0, .2); put3(g, BX(.46, .09, .46), pr, 0, .385); for (const sx of [-1, 1]) { put3(g, BX(.07, .11, .44), c, sx * .2, .4, 0); put3(g, BX(.055, .03, .3), pr, sx * .285, .63, -.02); put3(g, BX(.03, .22, .03), me, sx * .285, .52, .08); }
      const b = new T.Group(); b.position.set(0, .44, .23); b.rotation.x = .1; g.add(b); put3(b, BX(.44, .78, .08), pr, 0, .39); for (const sx of [-1, 1]) { put3(b, BX(.075, .78, .09), c, sx * .15, .39, 0); put3(b, BX(.09, .26, .1), pr, sx * .24, .6, -.03); } put3(b, BX(.24, .1, .07), c, 0, .7, -.05); put3(b, BX(.28, .13, .07), c, 0, .2, -.05); }
    else if (k === 2) { const w = PM('#f1f0ec', .38); put3(g, BX(.46, .03, .44), w, 0, .415); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = put3(g, CY(.022, .017, .43, 10), w, sx * .2, .2, sz * .19); l.rotation.z = -sx * .06; l.rotation.x = sz * .06; }
      for (let i = -2; i <= 2; i++) put3(g, BX(.055, .4, .02), w, i * .085, .64, .215 + Math.abs(i) * -.006).rotation.x = .08; put3(g, BX(.48, .08, .03), w, 0, .87, .235); for (const sx of [-1, 1]) { put3(g, BX(.04, .03, .4), w, sx * .235, .62, .02); put3(g, BX(.035, .2, .035), w, sx * .235, .52, -.17); } }
    else if (k === 3) { const w = PM('#7a4520', .55), l = PM('#4c2912', .6); put3(g, CY(.2, .19, .045, 28), w, 0, .408); for (let i = 0; i < 4; i++) { const a2 = i / 4 * PI * 2 + PI / 4, c = put3(g, CY(.02, .016, .41, 10), l, Math.sin(a2) * .15, .2, Math.cos(a2) * .15); c.rotation.z = -Math.sin(a2) * .12; c.rotation.x = Math.cos(a2) * .12; } put3(g, new T.TorusGeometry(.14, .01, 8, 24), l, 0, .14).rotation.x = PI / 2; }
    else if (k === 4) { const go = PM('#e9b63a', .28, { metalness: .85 }), ve = PM('#8c1424', .8); put3(g, BX(.54, .34, .48), go, 0, .17); put3(g, BX(.48, .1, .44), ve, 0, .385, -.01); put3(g, BX(.56, 1.0, .09), go, 0, .9, .25); put3(g, BX(.42, .72, .03), ve, 0, .88, .2);
      for (const sx of [-1, 1]) { put3(g, BX(.07, .26, .44), go, sx * .285, .5, 0); put3(g, BX(.08, .03, .44), ve, sx * .285, .645, 0); put3(g, SP(.045), go, sx * .26, 1.44, .25); put3(g, SP(.04), go, sx * .285, .68, -.21); } for (let i = -1; i <= 1; i++) put3(g, new T.ConeGeometry(.055, i ? .13 : .2, 4), go, i * .14, i ? 1.46 : 1.5, .25).rotation.y = PI / 4; put3(g, SP(.03), PM('#2a5fd0', .15), 0, 1.3, .2); }
    else { const w = PM('#f7f7f4', .16), pts = [[0, 0], [.15, 0], [.16, .03], [.12, .1], [.115, .2], [.17, .33], [.205, .4], [.19, .41], [.13, .34], [0, .3]].map(([x, y]) => new T.Vector2(x, y)); const b = put3(g, new T.LatheGeometry(pts, 28), w, 0, 0, -.03); b.scale.z = 1.12; const r = put3(g, new T.TorusGeometry(.165, .032, 10, 30), PM('#fbfbf8', .3), 0, .415, -.03); r.rotation.x = PI / 2; r.scale.set(1, 1.12, 1);
      put3(g, BX(.42, .4, .17), w, 0, .64, .29); put3(g, BX(.44, .035, .19), w, 0, .855, .29); put3(g, CY(.025, .025, .012, 14), PM('#c9ccd0', .2, { metalness: .8 }), .1, .878, .29); const l = put3(g, CY(.2, .2, .025, 28), PM('#fbfbf8', .3), 0, .64, .19); l.rotation.x = PI / 2 - .12; l.scale.x = .95; }
    g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return g;
  }
  function drinkOf(d) {
    if (d === 5) { // mini: garrafa pequena de cerveja, de vidro castanho, com rótulo da casa
      const g = new T.Group(), vd = PM('#5a2c0c', .12, { transparent: true, opacity: .93, emissive: '#2a1204', emissiveIntensity: .4 }); g.add(lathe([[0, 0], [.027, 0], [.029, .004], [.029, .082], [.026, .098], [.014, .128], [.0125, .158], [.0135, .16], [.0135, .166], [0, .166]], vd, 32));
      const rot = canvasTex(256, 96, c => { c.fillStyle = '#f4ead2'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#b3161d'; c.fillRect(0, 0, 256, 16); c.fillRect(0, 80, 256, 16); c.fillStyle = '#b3161d'; c.font = '700 34px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MINI', 64, 40); c.fillText('MINI', 192, 40); c.fillStyle = '#3a2a16'; c.font = '600 15px Georgia,serif'; c.fillText('da tasca', 64, 66); c.fillText('da tasca', 192, 66); });
      const lb = put3(g, CY(.0296, .0296, .04, 32, true), new T.MeshStandardMaterial({ map: rot, roughness: .7 }), 0, .05); lb.castShadow = false; put3(g, CY(.0145, .0145, .008, 16), PM('#c9a227', .3, { metalness: .8 }), 0, .169); g.scale.setScalar(1.25); return g; }
    if (!d) return fino(); if (d === 1) { const q = Modelos.pronto ? Modelos.nova('copo') : fino(); q.scale.setScalar(1.25); return q; } const g = new T.Group(), gl = PM('#dfeef0', .25, { transparent: true, opacity: .14, depthWrite: false, envMapIntensity: .25 }), w = PM('#f7f5ef', .3);
    if (d === 2) { g.add(lathe([[0, 0], [.035, 0], [.058, .008], [.056, .011], [.035, .005], [0, .005]], w)); g.add(lathe([[0, .005], [.018, .005], [.03, .02], [.034, .055], [.031, .055], [.027, .022], [0, .012]], w)); const c = put3(g, new T.CircleGeometry(.03, 20), PM('#2a1508', .25), 0, .048); c.rotation.x = -PI / 2; c.castShadow = false; const h = put3(g, new T.TorusGeometry(.014, .0045, 8, 16), w, .042, .032); h.rotation.y = 0; }
    else { const col = d === 3 ? PM('#b98758', .45, { emissive: '#3a2412', emissiveIntensity: .3 }) : PM('#bfe3ef', .1, { transparent: true, opacity: .35 }), h = d === 3 ? .13 : .1, r = d === 3 ? .027 : .032; g.add(lathe([[0, .005], [r - .003, .005], [r - .002, h * .82], [0, h * .82]], col)); if (d === 3) g.add(lathe([[0, h * .82], [r - .002, h * .82], [r - .002, h * .9], [0, h * .92]], PM('#f1e2c8', .95))); const v = lathe([[0, 0], [r, 0], [r + .001, h], [r - .001, h], [r - .002, .005], [0, .005]], gl); v.castShadow = false; v.renderOrder = 3; g.add(v); }
    g.scale.setScalar(1.3); return g;
  }
  const drinks = [];
  function seatStuff(list) { // cada lugar mostra a cadeira e a bebida de quem lá está sentado
    if (!Modelos.pronto) return;
    for (let i = 0; i < chairs.length; i++) { const q = list.find(x => x.seat === i), A = avOf(q && q.a), ch = chairs[i], key = A[5] + '-' + (q ? q.c : 0), dk = drinks[i];
      if (ch.userData.key !== key) { ch.userData.key = key; ch.clear(); ch.add(chairOf(A[5], SHIRTS[q ? q.c : 0] || SHIRTS[0])); }
      if (dk && dk.d !== A[6]) { dk.d = A[6]; dk.g.remove(dk.o); dk.o = drinkOf(A[6]); dk.o.position.set(-.3, .747, .53); dk.g.add(dk.o); } }
  }
  function build(p, c, a) {
    if (!Modelos.pronto) return simple(p, c);
    const g = Modelos.nova(FILE[p]), j = {}, shirt = new Map(); g.traverse(o => {
      if (o.isMesh) { if (o.material.name === 'camisola') { if (!shirt.has(o.material)) { const m = o.material.clone(); m.color.set(SHIRTS[c]); m.envMapIntensity = .62; shirt.set(o.material, m); } o.material = shirt.get(o.material); } }
      else { const k = o.name.slice(FILE[p].length + 1); if (k) j[k] = o; }
    });
    g.traverse(o => { if (o.isMesh) o.material.envMapIntensity = .62; }); const root = new T.Group(); root.add(g); fanOf(j); const o = { g: root, j, p, c, a: a || AV0, blender: true }; dress(o, o.a); root.traverse(x => { if (x.isMesh) x.castShadow = true; }); fanOf.mark && fanOf.mark(j); return o;
  }
  function simple(p, c) {
    const [skin, hair, fat] = LOOK[p], g = new T.Group(), sk = mat(skin, .65), ha = mat(hair, .9), top = mat(SHIRTS[c], .85), tr = mat(p === 4 ? '#35538c' : '#2e2f38', .9), shoe = mat('#2a1a12', .5), blk = mat('#17151a', .3), gold = mat('#e8b93c', .3, { metalness: .7 });
    const hip = new T.Group(); hip.position.y = .8; g.add(hip); const j = { hip };
    const torso = new T.Group(); hip.add(torso); j.torso = torso;
    const t = add(torso, caps(.165, .24), top, 0, .25, 0); t.scale.set(1.04 * fat, 1, .82 * fat); add(torso, ball(.16), tr, 0, .02, 0).scale.set(1.05 * fat, .7, .88 * fat);
    add(torso, cyl(.055, .062, .12, 12), sk, 0, .47, 0);
    const col = add(torso, new T.TorusGeometry(.068, .018, 8, 20), p === 1 ? mat('#f0b323') : mat('#f3efe4'), 0, .455, .005); col.rotation.x = PI / 2 - .15;
    if (p === 0 || p === 2) { const v = add(torso, caps(.168, .2), mat(p ? '#efe9da' : '#4b4238', .9), 0, .22, p ? .012 : -.004); v.scale.set(1.03 * fat, .98, .84 * fat); if (p === 2) v.scale.set(.8 * fat, .95, .86 * fat); }
    const head = new T.Group(); head.position.y = .64; torso.add(head); j.head = head;
    add(head, ball(.145, 26), sk).scale.set(.96, 1.1, .98);
    const eyes = new T.Group(); head.add(eyes); j.eyes = eyes;
    for (const x of [-.05, .05]) { add(eyes, ball(.027, 12), mat('#fff', .3), x, .02, .122, false).scale.z = .55; add(eyes, ball(.0155, 10), blk, x, .018, .136, false).scale.z = .5; add(head, ball(.032, 10), sk, x * 2.85, 0, 0).scale.set(.5, 1, .8); }
    add(head, ball(p === 2 ? .034 : .025, 12), mat(new T.Color(skin).multiplyScalar(.9)), 0, -.018, .147);
    const mouth = add(head, new T.TorusGeometry(.032, .0065, 6, 14, PI), mat('#8d3a33'), 0, -.05, .128, false); mouth.rotation.z = PI;
    for (const x of [-.05, .05]) { const b = add(head, caps(p === 2 ? .012 : .007, .036), ha, x, .068, .13, false); b.rotation.z = PI / 2 + x * 3; }
    if (p === 0) { const b = add(head, cyl(.178, .152, .07, 26), mat('#36485c', .95), 0, .137, -.01); b.rotation.x = -.1; const v = add(head, cyl(.105, .105, .016, 24), mat('#2b3a4b', .95), 0, .102, .105); v.rotation.x = .14; for (const x of [-.032, .032]) { const m = add(head, caps(.017, .044), ha, x, -.04, .143); m.rotation.z = PI / 2 + x * 9; } add(head, ball(.147, 22), ha, 0, .012, -.018).scale.set(.98, .92, .95); }
    if (p === 1) { add(head, ball(.156, 24), ha, 0, .03, -.026).scale.set(1, 1.04, .98); add(head, ball(.07), ha, 0, .175, -.06); for (const x of [-.052, .052]) add(head, new T.TorusGeometry(.036, .006, 8, 22), blk, x, .018, .142, false); add(head, box(.034, .006, .006), blk, 0, .022, .147, false); for (const x of [-.146, .146]) add(head, ball(.013), gold, x, -.045, .01); }
    if (p === 2) { const r = add(head, new T.TorusGeometry(.122, .036, 10, 26, PI * 1.12), ha, 0, .012, -.012); r.rotation.set(PI / 2, 0, PI * .94 + PI); const b = add(head, ball(.112, 20), ha, 0, -.07, .046); b.scale.set(1.02, .72, .82); add(head, ball(.03), sk, 0, -.052, .136).scale.set(1.3, .6, .5); }
    if (p === 3) { add(head, ball(.158, 24), ha, 0, .026, -.024).scale.set(1.02, 1.06, 1); const l = add(head, caps(.11, .2), ha, 0, -.12, -.075); l.scale.set(1.2, 1, .62); add(head, ball(.036), mat('#d3203a'), .125, .1, .05); add(head, ball(.014), gold, .125, .1, .084); add(head, ball(.012), gold, -.146, -.05, .01); }
    if (p === 4) for (let k = 0; k < 26; k++) { const a = k * 2.4, u = 1 - k / 26 * .86, r = Math.sqrt(1 - u * u); add(head, ball(.047, 10), ha, Math.cos(a) * r * .132, .035 + u * .132, Math.sin(a) * r * .128 - .024 - (Math.sin(a) > .3 ? .02 : 0)); }
    if (p === 5) { add(head, ball(.178, 26), ha, 0, .058, -.045).scale.set(1.04, .98, .9); add(head, ball(.146, 24), sk, 0, -.004, .012).scale.set(.95, 1.02, .95); const b = add(head, new T.TorusGeometry(.16, .016, 8, 30), mat('#f0b323'), 0, .068, -.012); b.rotation.x = PI / 2 - .5; for (const x of [-.148, .148]) add(head, new T.TorusGeometry(.028, .005, 6, 18), gold, x, -.07, .012); }
    for (const sd of [-1, 1]) {
      const a = new T.Group(); a.position.set(.19 * sd * (fat > 1.1 ? 1.12 : 1), .4, 0); a.rotation.order = 'YXZ'; torso.add(a); add(a, caps(.054, .18), top, 0, -.12, 0);
      const e = new T.Group(); e.position.y = -.25; a.add(e); add(e, caps(.044, .15), p === 4 || p === 2 ? sk : top, 0, -.1, 0); add(e, ball(.05, 14), sk, 0, -.225, 0).scale.set(.85, 1.1, .7);
      const l = new T.Group(); l.position.set(.085 * sd, -.02, 0); hip.add(l); add(l, caps(.074, .24), tr, 0, -.17, 0);
      const k = new T.Group(); k.position.y = -.37; l.add(k); add(k, caps(.056, .24), tr, 0, -.17, 0); add(k, caps(.05, .1), shoe, 0, -.365, .045).rotation.x = PI / 2;
      const n = sd < 0 ? 'R' : 'L'; j['a' + n] = a; j['e' + n] = e; j['l' + n] = l; j['k' + n] = k;
    }
    fanOf(j);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { g, j, p, c };
  }
  const folk = new Map(), DOOR = [-2.3, 2.95], HOME = [.95, 1.45], RING = 1.62;
  const angOf = (x, z) => Math.atan2(x, z), seatA = s => s * PI / 2, wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
  const at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  function route(f, seat, end) {
    const pts = []; let [x, z] = f.pos;
    if (f.sit > .5) { const a = seatA(f.seat); [x, z] = at(1.05, a + .55); pts.push([x, z]); }
    if (seat == null && !end) end = HOME;
    const goal = seat != null ? seatA(seat) + .62 : angOf(...end), from = angOf(x, z), d = wrap(goal - from), n = Math.max(1, Math.ceil(Math.abs(d) / .45));
    if (Math.abs(d) > .5 || seat != null) for (let i = 0; i <= n; i++) pts.push(at(RING, from + d * i / n));
    pts.push(seat != null ? at(1.05, seatA(seat) + .55) : end); return pts;
  }
  // lista: [{id,p,c,seat}]; seat null = de pé, à espera
  api.people = (list, instant) => {
    seatStuff(list);
    const ids = new Set(list.map(x => x.id));
    for (const [id, f] of folk) if (!ids.has(id) && !f.gone) { f.path = route(f, null, DOOR); f.seat = null; f.gone = true; }
    for (const q of list) {
      let f = folk.get(q.id);
      if (f && (f.p !== q.p || f.c !== q.c || (f.a || AV0) !== (q.a || AV0))) { const o = build(q.p, q.c, q.a); o.g.position.copy(f.g.position); o.g.rotation.copy(f.g.rotation); scene.remove(f.g); scene.add(o.g); if (f.p !== q.p && f.seat == null) { f.spin = 1; f.cheer = .9; } Object.assign(f, o); f.own = null; }
      if (!f) { f = Object.assign(build(q.p, q.c, q.a), { pos: q.seat == null ? HOME.slice() : DOOR.slice(), rot: q.seat == null ? .1 : PI * .8, sit: 0, seat: null, path: [], n: 0, act: 0, cheer: 0, look: null, t: Math.random() * 9 }); folk.set(q.id, f); scene.add(f.g); }
      if (f.gone || f.seat !== q.seat) { f.gone = false; f.path = route(f, q.seat); f.seat = q.seat; }
      if (instant || calm) { f.path = []; f.sit = q.seat == null ? 0 : 1; f.pos = q.seat == null ? HOME.slice() : at(.98, seatA(q.seat)); f.rot = q.seat == null ? .1 : seatA(q.seat) + PI; }
    }
    if (calm) for (const [id, f] of folk) if (f.gone) { scene.remove(f.g); folk.delete(id); }
  };
  const bySeat = s => { for (const f of folk.values()) if (f.seat === s && !f.gone) return f; };
  api.act = s => { const f = bySeat(s); if (f) f.act = 1; };
  // Gestos de tasca: 'ri' (rir à gargalhada), 'goza' (apontar e abanar o dedo), 'chora' (mão na cara), 'nao' (abanar a cabeça), 'mesa' (bater na mesa), 'bate' (inclinar-se ao bater a carta)
  const EMT = { ri: 1.9, goza: 1.7, chora: 2, nao: 1.4, mesa: 1.3, bate: .6 };
  api.emote = (s, k) => { const f = bySeat(s); if (f && EMT[k] && f.sit > .9 && f.cheer <= 0) f.em = { k, t: 0, d: EMT[k] }; };
  api.cheer = team => { for (const f of folk.values()) if (f.seat != null && f.seat % 2 === team) f.cheer = 1; };
  const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
  const ikA = new T.Vector3(), ikB = new T.Vector3(), ikC = new T.Vector3(), DOWN = new T.Vector3(0, -1, 0), ikQ = new T.Quaternion();
  function reach(J, world, n = 'R', ox = .75, oy = .55, oz = -.35) { // ombro e cotovelo do braço direito para a mão chegar ao ponto
    const L1 = .25, L2 = .25; ikA.copy(world); J.torso.worldToLocal(ikA); ikA.sub(J['a' + n].position); let d = ikA.length(); ikA.multiplyScalar(1 / (d || 1)); d = Math.max(.1, Math.min(L1 + L2 - .004, d));
    const A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    ikB.set(n === 'R' ? -ox : ox, oy, oz); ikB.addScaledVector(ikA, -ikB.dot(ikA)).normalize(); ikC.copy(ikA).multiplyScalar(Math.cos(A)).addScaledVector(ikB, Math.sin(A)); J['a' + n].quaternion.setFromUnitVectors(DOWN, ikC);
    ikB.copy(ikA).multiplyScalar(d).addScaledVector(ikC, -L1).normalize(); ikQ.copy(J['a' + n].quaternion).invert(); ikB.applyQuaternion(ikQ); J['e' + n].quaternion.setFromUnitVectors(DOWN, ikB);
  }
  const ikR = new T.Quaternion(), ikS = new T.Quaternion(), ikT = new T.Vector3(), REST = api.REST = [.4, .17, .8, .5, -.55, -.7];
  function walkFolk(dt) {
    const want = [0, 0, 0, 0];
    for (const [id, f] of folk) {
      const J = f.j; f.t += dt; let moving = false;
      if (f.path.length) {
        if (f.sit > 0 && f.path.length) f.sit = Math.max(0, f.sit - dt * 2.4);
        if (f.sit <= .35) {
          const [tx, tz] = f.path[0], dx = tx - f.pos[0], dz = tz - f.pos[1], d = Math.hypot(dx, dz), st = dt * 2.1; moving = true;
          if (d <= st) { f.pos = [tx, tz]; f.path.shift(); } else { f.pos[0] += dx / d * st; f.pos[1] += dz / d * st; }
          if (d > .01) f.rot += wrap(Math.atan2(dx, dz) - f.rot) * (1 - Math.exp(-dt * 9));
        }
        if (f.seat != null && f.path.length < 3) want[f.seat] = .26;
      } else if (f.gone) { scene.remove(f.g); folk.delete(id); continue; }
      else if (f.seat != null) {
        const a = seatA(f.seat), [sx, sz] = at(.98, a); f.rot += wrap(a + PI - f.rot) * (1 - Math.exp(-dt * 7)); f.pos[0] = ease(f.pos[0], sx, dt, 6); f.pos[1] = ease(f.pos[1], sz, dt, 6);
        if (Math.hypot(f.pos[0] - sx, f.pos[1] - sz) < .16) f.sit = Math.min(1, f.sit + dt * 2); else want[f.seat] = .2;
      } else f.rot += wrap(.1 - f.rot) * (1 - Math.exp(-dt * 5));
      const s = f.sit * f.sit * (3 - 2 * f.sit), sw = moving ? Math.sin(f.t * 9.5) : 0, br = Math.sin(f.t * 1.9) * .012;
      f.g.position.set(f.pos[0], moving ? Math.abs(sw) * .018 : 0, f.pos[1]); f.spin = Math.max(0, (f.spin || 0) - dt * 1.5); f.g.rotation.y = f.rot - f.spin * f.spin * PI * 2;
      J.hip.position.y = .8 - .295 * s; f.lean = ease(f.lean || 0, f.hold > 0 && f.sit > .9 ? .33 : 0, dt, 9); let ek = 0, eg = ''; if (f.em) { f.em.t += dt; const u = f.em.t / f.em.d; if (u >= 1 || f.sit < .9) f.em = null; else { ek = Math.min(1, Math.sin(u * PI) * 1.7); eg = f.em.k; } }
      J.torso.rotation.x = .1 * s + (moving ? .05 : 0) + f.lean + (eg === 'ri' ? -.13 * ek : eg === 'bate' ? .2 * ek : eg === 'chora' ? .1 * ek : 0); if (eg === 'ri') J.hip.position.y += Math.abs(Math.sin(f.t * 17)) * .014 * ek;
      if (f.hold > 0 && f.sit > .9) { f.hold -= dt; J.torso.updateWorldMatrix(true, false); if (!f.gp) { f.gp = new T.Vector3(0, -.25, 0); J.eR.updateWorldMatrix(true, false); J.eR.localToWorld(f.gp); } if (f.back) { f.back = false; J.fan.getWorldPosition(f.grabT); f.grabT.y = Math.max(f.grabT.y, .86); } f.gp.lerp(f.grabT, 1 - Math.exp(-dt * 16)); } else f.gp = null; J.torso.scale.y = 1 + br * .6;
      for (const [n, sd] of [['R', -1], ['L', 1]]) {
        J['l' + n].rotation.x = -1.5 * s + sw * .55 * sd * (1 - s); J['l' + n].rotation.y = .12 * sd * s; J['k' + n].rotation.x = 1.5 * s + (moving ? Math.max(0, -sw * sd) * .7 : 0);
        let ax = -.72 * s - sw * .5 * sd * (1 - s), ex = -1.05 * s - (moving ? .35 : .12) * (1 - s), ay = -.42 * sd * s, az = .1 * sd * (1 - s);
        if (n === 'R' && f.act > 0) { const k = Math.sin(Math.min(1, f.act) * PI); ax -= .55 * k; ex += .85 * k; ay *= 1 - .4 * k; }
        if (f.cheer > 0) { const k = Math.min(1, Math.sin(f.cheer * PI) * 1.8); ax += (-2.75 + Math.sin(f.t * 13) * .12 - ax) * k; ex += (-.35 - ex) * k; ay *= 1 - k; }
        if (f.busy) { const w = Math.sin(f.t * 15 + (sd > 0 ? 1.6 : 0)); ax = -1.12 + w * .05; ex = -.42 + w * .08; ay = -.36 * sd; } else if (f.n > 0 && s > .9 && f.cheer <= 0 && !(n === 'R' && f.act > 0)) { ax = -.78; ex = -1.36; ay = -.62 * sd; }
        const livre = ek > 0 && !f.gp && f.act <= 0 && !f.busy, w = Math.sin(f.t * 11);
        if (livre && n === 'R') { if (eg === 'goza') { ax += (-1.5 - ax) * ek; ex += (-.12 - ex) * ek; ay = ay * (1 - ek) + (.1 + w * .22) * ek; } else if (eg === 'chora') { ax += (-1.15 - ax) * ek; ex += (-2.35 - ex) * ek; ay = ay * (1 - ek) + .32 * ek; } else if (eg === 'mesa') { const b = Math.abs(Math.sin(f.t * 12)); ax += (-.95 - b * .5 - ax) * ek; ex += (-.75 - b * .5 - ex) * ek; } }
        if (livre && eg === 'ri') { ax += w * .07 * ek; ex += w * .05 * ek; }
        const A0 = J['a' + n].rotation; if (f.sit > .95 && f.cheer <= 0) { const q = 1 - Math.exp(-dt * 12); ax = A0.x + (ax - A0.x) * q; ay = A0.y + (ay - A0.y) * q; ex = J['e' + n].rotation.x + (ex - J['e' + n].rotation.x) * q; }
        const rest = s > .97 && f.cheer <= 0 && !f.busy && !(n === 'R' && f.act > 0) && (f.n === 0 || n === 'R') && !(livre && (eg === 'ri' || (n === 'R' && eg !== 'nao' && eg !== 'bate')));
        if (n === 'R' && f.gp) reach(J, f.gp); else if (rest) { // mãos pousadas em cima da toalha, nunca dentro da mesa
          const sn = Math.sin(f.rot), cs = Math.cos(f.rot), A = J['a' + n], E = J['e' + n]; ikR.copy(A.quaternion); ikS.copy(E.quaternion);
          ikT.set(f.pos[0] + sn * REST[0] + cs * sd * REST[1], REST[2] + br, f.pos[1] + cs * REST[0] - sn * sd * REST[1]); J.torso.updateWorldMatrix(true, false); reach(J, ikT, n, REST[3], REST[4], REST[5]);
          const q = 1 - Math.exp(-dt * 10); ikQ.copy(A.quaternion); A.quaternion.copy(ikR).slerp(ikQ, q); ikQ.copy(E.quaternion); E.quaternion.copy(ikS).slerp(ikQ, q);
        } else { J['a' + n].rotation.set(ax, ay, az); J['e' + n].rotation.set(ex, 0, 0); }
      }
      if (mode === 'home' && f.seat != null && Math.random() < dt * .22) { f.act = 1; for (const o of folk.values()) o.look = f.seat; }
      f.act = Math.max(0, f.act - dt * 1.9); f.cheer = Math.max(0, f.cheer - dt * .5);
      let hy = Math.sin(f.t * .7) * .1, hx = .12 * s - (f.lean || 0) * .7; if (f.look != null && f.seat != null && f.look !== f.seat) hy = wrap(Math.atan2(at(1, seatA(f.look))[0] - f.pos[0], at(1, seatA(f.look))[1] - f.pos[1]) - f.rot) * .6;
      if (f.seat == null && mode === 'home' && !moving) { hy = Math.max(-.7, Math.min(.7, (px - .45) * .75)); hx = Math.max(-.25, Math.min(.35, (py + .35) * .35)); } f.hy = ease(f.hy || 0, hy, dt, 5); f.hx = ease(f.hx || 0, hx, dt, 4); { const w = Math.sin(f.t * 9.5); J.head.rotation.y = f.hy + (eg === 'nao' ? w * .5 : eg === 'chora' ? w * .16 : 0) * ek; J.head.rotation.x = f.hx + (eg === 'ri' ? -.32 + Math.sin(f.t * 17) * .06 : eg === 'chora' ? .42 : eg === 'goza' ? -.08 : 0) * ek; J.head.rotation.z = (eg === 'goza' ? .2 + w * .05 : 0) * ek; } J.eyes.scale.y = f.t % 3.7 < .12 ? .12 : 1; J.eyes.position.y = f.blender ? .024 * (1 - J.eyes.scale.y) : 0;
      if (f.n > 0) { J.torso.updateWorldMatrix(true, true); v1.set(0, -.235, 0); J.eL.localToWorld(v1); J.torso.worldToLocal(v1); v1.x *= .55; v1.y += .02; v1.z += .015; J.fan.position.copy(v1); }
      J.fan.visible = f.n > 0 && s > .9 && f.cheer <= 0 && !f.busy; J.fan.children.forEach((o, i) => { o.visible = i < f.n; o.rotation.z = -(i - (f.n - 1) / 2) * .13; });
      const own = mode === 'game' && view === 0 && f.seat === me && f.sit > .97; if (f.own !== own) { f.own = own; f.g.traverse(o => { if (o.isMesh) o.visible = !own || !!o.userData.arm; }); } f.g.visible = !own || !!f.gp; // na tua vista só se vê o teu braço, quando jogas
    }
    chairs.forEach((c, i) => { c.userData.out = ease(c.userData.out, want[i], dt, 6); c.position.z = 1.0 + c.userData.out; });
  }

  // ---------- câmara e cartas em jogo ----------
  let near = false, now0 = 0, mode = 'home', view = 0, me = 0, V = null, yaw = 0, drag = 0, px = 0, py = 0, hover = -1;
  const cp = new T.Vector3(0, 1.3, 4), ct = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion(), e1 = new T.Euler(), m1 = new T.Matrix4();
  api.mode = (m, seat) => { mode = m; if (seat != null) me = seat; };
  api.view = v => { view = v; if (V) place(); };
  api.near = v => { near = v; };
  api.offset = (x, y) => { offX = x; offY = y; };
  function camGoal() {
    const tall = W / H < .85;
    if (mode === 'home') { if (near) { v1.set(.45, 1.38 - py * .03, 2.95); v2.set(.62, 1.06, 0); } else { v1.set(.2, 1.42 - py * .05, 3.2); v2.set(.25, .98, 0); } }
    else if (mode === 'lobby') { v1.set(Math.sin(now0 / 9000) * .7, 2.1, 3.15); v2.set(0, .7, 0); }
    else {
      const g = [[[2.27, 1.3], [.74, -.07]], [[2.75, 2.35], [.76, -.02]], [[3.0, .5], [.7, -.02]]][view];
      v1.set(0, g[0][0] + (tall ? [.45, .1, .2][view] : 0), g[0][1]); v2.set(0, g[1][0], g[1][1] + (tall ? .1 : 0));
    }
    const a = (mode === 'game' ? seatA(me) : 0) + yaw + (calm ? 0 : -px * .05); v1.applyAxisAngle(T.Object3D.DEFAULT_UP, a); v2.applyAxisAngle(T.Object3D.DEFAULT_UP, mode === 'game' ? a : 0);
    v1.x = Math.max(-3.2, Math.min(3.2, v1.x)); if (mode !== 'home') v1.z = Math.max(-3.2, Math.min(3.2, v1.z));
    return tall;
  }
  let dragC = -1, dmoved = false; const DROP = .2; // arrastar: larga-se a carta acima desta altura do ecrã (em cima da mesa)
  const HD = .5, qBack = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI); let fresh = new Set(), lastTrick = [];
  // ---------- baralhar, partir, tirar o trunfo e dar ----------
  // Quem dá é D. Parte quem está à esquerda de D; baralha o parceiro de quem parte.
  let DL = null, tc = null; const bk = [], GAP = .06, FLY = .36, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const counts = () => { for (const f of folk.values()) f.n = DL ? (f.seat != null ? DL.n[f.seat] : 0) : V ? (f.seat != null ? V.counts[f.seat] : 0) : mode === 'home' && f.seat != null ? 7 : 0; };
  const clearDeal = () => { DL = null; bk.forEach(m => { m.visible = false; }); };
  api.dealing = () => !!DL; api.stage = () => DL ? DL.fase : '';
  api.ritual = (dealer, novo) => {
    if (calm || api.skip) return; if (!bk.length) for (let i = 0; i < 40; i++) { const m = new T.Mesh(cardGeo, backMat); m.rotation.order = 'YXZ'; m.scale.setScalar(.14); m.castShadow = true; scene.add(m); bk.push(m); }
    DL = { dealer, novo, cut: (dealer + 3) % 4, mix: (dealer + 1) % 4, i: 0, t: novo ? -1.3 : 0, n: [0, 0, 0, 0], last: 0, fase: '', give: null };
    DL.seq = [['junta', novo ? .01 : .95], ['baralha', 2.7], ['passa', .55], ['parte', 1.5], ['passa2', .6], ['escolha', 0], ['trunfo', 1.5], ['dar', 38 * GAP + FLY + .1]]; counts(); place();
  };
  api.give = (how, trump) => { if (DL) DL.give = { how, trump }; };
  const put = (m, seat, x, y, z, ry = 0, rx = -PI / 2) => { const a = seatA(seat); m.position.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); m.rotation.set(rx, a + ry, 0); m.visible = true; };
  const TH = .0022, Y0 = .753, DZ = .33;
  function trumpMesh(c) { if (!tc) { tc = new T.Mesh(cardGeo, new T.MeshBasicMaterial({ toneMapped: false })); const b = new T.Mesh(cardGeo, backMat); b.rotation.y = PI; b.position.z = -.002; tc.add(b); tc.rotation.order = 'YXZ'; tc.castShadow = true; scene.add(tc); } if (tc.userData.c !== c) { tc.userData.c = c; tc.material.map = cards[c].material.map; tc.material.needsUpdate = true; } tc.material.color.setScalar(1.3); return tc; }
  function dealStep(dt) {
    for (const f of folk.values()) f.busy = false;
    if (!DL) return; const D = DL; D.t += dt; let [k, len] = D.seq[D.i];
    if (k !== D.fase && D.t >= 0) { D.fase = k; if (k === 'dar') D.order = D.give.how === 'cima' ? [0, 3, 2, 1].map(o => (D.dealer + o) % 4) : [1, 2, 3, 0].map(o => (D.dealer + o) % 4); api.onStage && api.onStage(k, D); }
    if (D.t < 0) { bk.forEach((m, i) => put(m, D.mix, 0, Y0 + i * TH, DZ)); return; }
    const q = len ? D.t / len : 0, act = s => { const f = bySeat(s); if (f) f.busy = true; };
    if (k === 'junta') { const g = sm(q); bk.forEach((m, i) => { const c = i % 2 ? 1 : -1, a = seatA(me); put(m, D.mix, 0, Y0 + i * TH + Math.sin(g * PI) * .1, DZ); v2.set(c > 0 ? .49 : .47, 0, c > 0 ? .47 : -.49).applyAxisAngle(T.Object3D.DEFAULT_UP, a); m.position.x += (v2.x - m.position.x) * (1 - g); m.position.z += (v2.z - m.position.z) * (1 - g); m.rotation.y += (1 - g) * (i % 7); }); if (q > .4) act(D.mix); }
    if (k === 'baralha') { act(D.mix); const u = D.t / .9, r = Math.min(2, u | 0), w = u - r; if (D.r !== r && w > .35) { D.r = r; api.onDeal && api.onDeal('mistura'); }
      bk.forEach((m, i) => { const hi = i >= 20, sep = sm(w / .3), fall = sm((w - .38 - (i % 20) * .016) / .2), out = sep * (1 - fall), yA = Y0 + (hi ? i - 20 : i) * TH, yB = Y0 + (hi ? (i - 20) * 2 + 1 : i * 2) * TH, y = w < .38 ? Y0 + i * TH + (yA - Y0 - i * TH) * sep : yA + (yB - yA) * fall; put(m, D.mix, (hi ? 1 : -1) * .105 * out, y + (w > .3 ? Math.sin(fall * PI) * .05 : 0), DZ - .03, (hi ? -1 : 1) * .22 * out); }); }
    const slide = (a, b) => { const g = sm(q); bk.forEach((m, i) => { put(m, b, 0, Y0 + i * TH, DZ); const x = m.position.x, z = m.position.z, r = m.rotation.y; put(m, a, 0, Y0 + i * TH, DZ); m.position.x += (x - m.position.x) * g; m.position.z += (z - m.position.z) * g; m.rotation.y += wrap(r - m.rotation.y) * g; }); };
    if (k === 'passa') slide(D.mix, D.cut); if (k === 'passa2') slide(D.cut, D.dealer);
    if (k === 'parte') { act(D.cut); if (q > .55 && !D.pt) { D.pt = 1; api.onDeal && api.onDeal('mistura'); } bk.forEach((m, i) => { const top = i >= 22, a = sm(q / .38), b = sm((q - .5) / .42); if (top) put(m, D.cut, .2 * a, Y0 + i * TH - 22 * TH * a + Math.sin(a * PI) * .1, DZ); else put(m, D.cut, .2 * b, Y0 + i * TH + 18 * TH * b + Math.sin(b * PI) * .12, DZ); }); }
    if (k === 'escolha') { bk.forEach((m, i) => put(m, D.dealer, 0, Y0 + i * TH, DZ)); if (!D.give || D.t < .25) return; D.i++; D.t = 0; return; }
    if (k === 'trunfo') { act(D.dealer); const low = D.give.how === 'baixo', a = sm(q / .3), b = sm((q - .22) / .4), g = sm((q - .5) / .3); bk.forEach((m, i) => { put(m, D.dealer, 0, Y0 + i * TH + (low ? Math.sin(Math.min(1, q / .35) * PI) * .05 : 0), DZ); if (low ? i === 0 : i === 39) m.visible = false; }); const t = trumpMesh(D.give.trump); put(t, D.dealer, .24 * (.4 * a + .6 * b), Y0 + (low ? .004 : 39 * TH * (1 - b) + .004) + Math.sin(b * PI) * .16, DZ + .15 * b, 0, PI / 2 - PI * b); t.scale.setScalar(.16 + .06 * Math.sin(g * PI) + .02 * g); if (g > .1 && !D.tv) { D.tv = 1; api.onTrump && api.onTrump(D.give.trump); } }
    if (k === 'dar') {
      const o = D.order, own = D.give.how === 'cima', low = !own; let ch = false, sent = 0; const f = bySeat(D.dealer); if (f) f.busy = true;
      let j = 0; for (let c = 39; c >= 0; c--) { if (low ? c === 0 : c === 39) continue; const m = bk[c], g = own ? (j < 9 ? 0 : 1 + ((j - 9) / 10 | 0)) : Math.min(3, j / 10 | 0), s = o[g], p = (D.t - j * GAP) / FLY; j++;
        if (p <= 0) { put(m, D.dealer, 0, Y0 + (c - (low ? 1 : 0)) * TH, DZ); continue; } sent++; if (p >= 1) { m.visible = false; const n = own ? (g ? (j - 1 - 9) % 10 + 1 : j) : (j - 1) % 10 + 1; if (D.n[s] < n) { D.n[s] = n; ch = true; } continue; }
        const e = sm(p); put(m, s, 0, 0, .5); const x = m.position.x, z = m.position.z, r = m.rotation.y; put(m, D.dealer, 0, Y0 + c * TH, DZ); m.position.x += (x - m.position.x) * e; m.position.z += (z - m.position.z) * e; m.position.y += (.8 - m.position.y) * e + Math.sin(e * PI) * .07; m.rotation.y += wrap(r - m.rotation.y) * e; }
      if (sent > D.last) { D.last = sent; if (sent % 2) api.onDeal && api.onDeal('dar'); } if (ch) { counts(); place(); }
    }
    if (D.t >= len) { D.i++; D.t = 0; if (D.i >= D.seq.length) { clearDeal(); counts(); place(); showTrump(); api.onDealt && api.onDealt(); } }
  }
  function showTrump() { // a carta de trunfo fica virada junto de quem deu, até ser jogada
    if (DL) return; const on = V && (V.phase === 'play' || V.phase === 'show') && !V.h.includes(V.trump) && !(V.dealer === me && V.wt.length); if (!on) { if (tc) tc.visible = false; return; }
    const t = trumpMesh(V.trump); put(t, V.dealer, .24, Y0 + .004, DZ + .15); t.scale.setScalar(.14);
  }
  function place() { // destino de cada carta a partir do estado do jogo
    if (!V) { for (const m of cards) { m.visible = false; m.userData.where = 'none'; } return; }
    const mao = DL ? V.hand.slice(0, DL.n[me]) : V.hand;
    const n = mao.length, hh = 2 * HD * Math.tan(cam.fov * PI / 360), ww = hh * W / H, two = W / H < .85 && n > 5, cols = two ? Math.ceil(n / 2) : n;
    const cw = two ? ww * .178 : Math.min(hh * .245 / 1.4, ww * .14), ch = cw * 1.4, step = two ? ww * .188 : Math.min(cw * .64, (ww * .9 - cw) / Math.max(1, n - 1));
    const seen = new Map(); mao.forEach((c, i) => seen.set(c, ['hand', i])); V.trick.forEach((x, i) => seen.set(x.c, ['trick', x.s, i]));
    const cnt = [0, 0]; V.wt.forEach((t, k) => { for (let i = 0; i < 4; i++) seen.set(V.h[k * 4 + i], ['pile', t, cnt[t]++]); });
    for (const m of cards) {
      const u = m.userData, w = seen.get(u.c); if (!w) { m.visible = false; u.where = 'none'; continue; }
      if (u.where !== w[0]) {
        if (w[0] === 'hand') { cam.add(m); m.position.set(0, -hh * .9, -HD); m.quaternion.identity(); m.scale.setScalar(cw); }
        else {
          const live = w[0] === 'trick' && fresh.has(u.c) && !calm, f = live && bySeat(w[1]);
          if (u.where === 'trick' && w[0] === 'pile' && !calm) { u.a = null; u.g = { t: 0, s: w[1] === me % 2 ? me : (me + 1) % 4, i: w[2] % 4, p0: m.position.clone(), q0: m.quaternion.clone() }; } else u.g = null;
          if (u.where === 'hand') scene.attach(m);
          else if (u.where === 'none') { scene.add(m); u.snap = !live; if (f) { f.j.fan.getWorldPosition(m.position); f.j.fan.getWorldQuaternion(m.quaternion); m.quaternion.multiply(qBack); m.scale.setScalar(.14); } }
          if (live) u.a = { t: 0, s: w[1], wait: u.where === 'hand' ? 0 : .26, p0: m.position.clone(), q0: m.quaternion.clone(), k0: m.scale.x, forte: !!(api.isSlam && api.isSlam(u.c, w[1], V)) };
        }
        u.where = w[0];
      }
      { const L = w[0] === 'hand' ? 2 : 1; if (m.layers.mask !== L) { m.layers.mask = L; m.children.forEach(x => { x.layers.mask = L; }); } } m.visible = true; m.castShadow = w[0] !== 'hand'; u.sd.visible = w[0] !== 'pile';
      if (w[0] === 'hand') {
        const i = w[1], row = two && i < cols ? 1 : 0, k = two ? (row ? i : i - cols) : i, c = two ? (row ? cols : n - cols) : n, d = k - (c - 1) / 2, up = hover === u.c ? ch * .13 : V.hint === u.c ? ch * .1 : 0;
        const RR = ch * 4.6, an = two ? 0 : d * step / RR; u.p.set(two ? d * step : Math.sin(an) * (RR + up), -hh / 2 + ch * (two ? .47 : .56) + row * ch * .8 + (two ? up : Math.cos(an) * (RR + up) - RR), -HD + i * .0006); u.q.setFromEuler(e1.set(0, 0, -an)); u.k = cw; m.renderOrder = 10 + i;
        u.dim = V.myTurn ? (V.legal.includes(u.c) ? 1 : .5) : .8;
        if (u.c === dragC && dmoved) { u.p.set(px * ww / 2, -py * hh / 2 + ch * .1, -HD + .02); u.q.identity(); u.k = cw * (py < DROP ? .8 : 1); m.renderOrder = 40; if (!V.myTurn) dragC = -1; }
      } else {
        u.dim = 1; const A = seatA(me);
        if (w[0] === 'trick') { const rel = (w[1] - me + 4) % 4, [x, z] = at(.21, seatA(rel)); v2.set([0, .27, 0, -.27][rel], .7495 + w[2] * .0012, [.19, -.02, -.26, -.02][rel]).applyAxisAngle(T.Object3D.DEFAULT_UP, A); u.p.copy(v2); u.q.setFromEuler(e1.set(-PI / 2, 0, A + [.03, -.09, -.04, .1][rel], 'YXZ')); q1.setFromAxisAngle(v1.set(0, 1, 0), seatA(w[1])); u.q.copy(q1).multiply(new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, [.02, -.06, -.02, .06][rel]))); u.k = .14; u.dim = 1.3; if (V.win === w[1]) u.k = .15; else if (V.win != null) u.dim = .8; }
        else { const mine = w[1] === me % 2; v2.set(mine ? .49 : .47, .75 + w[2] * .0022, mine ? .47 : -.49).applyAxisAngle(T.Object3D.DEFAULT_UP, A); u.p.copy(v2); q1.setFromAxisAngle(v1.set(0, 1, 0), A + (w[2] % 5 - 2) * .05); u.q.copy(q1).multiply(new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, 0))); u.k = .14; }
        if (u.snap) { u.snap = false; m.position.copy(u.p); m.quaternion.copy(u.q); m.scale.setScalar(u.k); }
      }
    }
  }
  api.sync = v => { // v: {me, hand, legal, myTurn, trick, h, wt, win, turn, counts, hint} ou null
    fresh = new Set(); if (v && V) for (const x of v.trick) if (!lastTrick.includes(x.c)) fresh.add(x.c); lastTrick = v ? v.trick.map(x => x.c) : [];
    V = v; if (v) me = v.me; if (snack) snack.rotation.y = seatA(me); place(); if (!v && DL) clearDeal(); counts(); showTrump(); for (const f of folk.values()) f.look = v ? v.turn : null;
  };
  api.hover = c => { hover = c; if (V) place(); };
  api.head = s => { const f = bySeat(s); if (!f) return null; f.j.head.getWorldPosition(v1); v1.y += .27; v1.project(cam); return { x: (v1.x + 1) / 2 * W, y: (1 - v1.y) / 2 * H, ok: v1.z < 1 }; };

  // Sem limite próprio: desenha uma imagem por cada atualização do monitor (60, 144, 240 Hz…)
  let fc = 0, ft = 0, drawn = 0, shk = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (api.cap && now - drawn < 1000 / api.cap - 1.5) return; drawn = now; fc++; if (now - ft >= 500) { api.fps = Math.round(fc * 1000 / (now - ft)); fc = 0; ft = now; api.onFps && api.onFps(api.fps); } const dt = Math.min(.1, (now - last) / 1000 || .016) * (api.slow || 1); 
    if (now - last > 34) slow++; if (++frames % 90 === 0) { if (api.auto && slow > 70 && frames > 360 && gfx > 0) { api.gfx(gfx - 1); api.onGfx && api.onGfx(gfx); } slow = 0; }
    last = now; now0 = now; if (api.sala && api.sala.update) api.sala.update(now / 1000, dt); walkFolk(dt); dealStep(dt); if (!drag) yaw = ease(yaw, 0, dt, 3);
    const tall = camGoal(), k = calm ? 99 : 3.2; cp.lerp(v1, 1 - Math.exp(-dt * k)); ct.lerp(v2, 1 - Math.exp(-dt * k)); cam.position.copy(cp); cam.lookAt(ct); if (shk > 0) { shk = Math.max(0, shk - dt * 2.4); const j = calm ? 0 : Math.abs(Math.sin(shk * 10)) * .03 * shk; cam.position.y += Math.sin(now * .08) * .01 * shk * (calm ? 0 : 1); for (const d of drinks) if (d) d.o.position.y = .747 + j; if (snack) snack.position.y = j * .6; }
    const hf = mode === 'home' ? 30 : mode === 'lobby' ? 42 : view ? 40 : 58, base = mode === 'home' ? 50 : mode === 'lobby' ? 46 : view === 0 ? 50 : view === 2 ? 48 : W / H < 1.15 ? 46 : 41, want = Math.max(base, 2 * Math.atan(Math.tan(hf * PI / 360) / (W / H)) * 180 / PI);
    const nf = Math.abs(cam.fov - want) < .05 ? want : ease(cam.fov, want, dt, 5); if (nf !== cam.fov) { cam.fov = nf; cam.updateProjectionMatrix(); place(); }
    lamp.visible = mode !== 'game'; ox = ease(ox, offX, dt, 5); oy = ease(oy, offY, dt, 5); if (Math.abs(ox) > .5 || Math.abs(oy) > .5) cam.setViewOffset(W, H, -ox, -oy, W, H); else if (cam.view) cam.clearViewOffset();
    const a = 1 - Math.exp(-dt * (calm ? 60 : 9));
    for (const m of cards) if (m.visible) { const u = m.userData;
      if (u.a) { // levada pela mão: sai do leque (ou da tua mão), faz um arco e pousa
        const A = u.a, f = bySeat(A.s), D = A.forte ? .8 : A.wait ? .5 : .55; A.t += dt; const x = Math.max(0, Math.min(1, (A.t - A.wait) / D)), cai = Math.max(0, (x - .64) / .36), e = A.forte ? (x < .64 ? sm(x / .64) * .55 : .55 + .45 * cai * cai * cai) : sm(x);
        m.position.lerpVectors(A.p0, u.p, e); m.position.y += A.forte ? .3 * (x < .64 ? sm(x / .64) : 1 - cai * cai * cai) : Math.sin(e * PI) * (A.wait ? .08 : .03); if (A.forte && f && !A.lunge && x > .6) { A.lunge = 1; f.em = { k: 'bate', t: 0, d: .7 }; } m.quaternion.slerpQuaternions(A.q0, u.q, e); m.scale.setScalar(A.k0 + (u.k - A.k0) * e);
        if (f) { f.hold = .34; (f.grabT || (f.grabT = new T.Vector3())).copy(m.position).y += .075; f.grabT.y = Math.max(f.grabT.y, .84); }
        if (A.t - A.wait >= D) { u.a = null; if (f) f.back = true; if (A.forte) { shk = 1; api.onSlam ? api.onSlam(A.s) : api.onLand && api.onLand(); } else api.onLand && api.onLand(); }
      } else if (u.g) { // vaza recolhida à mão: a mão chega, junta as quatro cartas à frente de quem as guarda e arrasta-as, viradas, para o monte
        const G = u.g, f = bySeat(G.s), e1g = sm((G.t - .5) / .4), e2 = sm((G.t - 1.05) / .65); G.t += dt;
        v1.set(0, .7495 + G.i * .0012, .2).applyAxisAngle(T.Object3D.DEFAULT_UP, seatA(G.s)); v1.y = .7495 + G.i * .0012;
        m.position.lerpVectors(G.p0, v1, e1g); if (e2 > 0) { m.position.lerp(u.p, e2); m.position.y += Math.sin(e2 * PI) * .03; m.quaternion.slerpQuaternions(G.q0, u.q, e2); }
        m.scale.setScalar(m.scale.x + (u.k - m.scale.x) * a);
        if (f && G.i === 0) { f.hold = .3; (f.grabT || (f.grabT = new T.Vector3())).copy(G.t < .5 ? v1 : m.position).y += .07; f.grabT.y = Math.max(f.grabT.y, .84); }
        if (G.t >= 1.75) { u.g = null; if (f && G.i === 0) { f.back = true; api.onLand && api.onLand(); } }
      } else if (u.c === dragC && dmoved && u.where === 'hand') { m.position.copy(u.p); m.quaternion.slerp(u.q, .5); m.scale.setScalar(u.k);
      } else { m.position.lerp(u.p, a); m.quaternion.slerp(u.q, a); m.scale.setScalar(m.scale.x + (u.k - m.scale.x) * a); } const c = m.material.color; c.setScalar(c.r + (u.dim - c.r) * a); }
    gfx > 0 ? paint.render(scene, cam) : (cam.layers.enable(1), R.render(scene, cam)); api.onFrame && api.onFrame();
  }
  let ox = 0, oy = 0;
  // Resolução: 0 = a do ecrã; senão, a altura em píxeis a que o jogo é desenhado (720, 1080…)
  const pxr = () => api.res ? Math.max(.25, Math.min(3, api.res / (H || innerHeight))) : gfx === 2 ? Math.min(2, Math.max(1.5, devicePixelRatio || 1)) : 1;
  api.res = 0; api.cap = 0; api.setRes = h => { api.res = h | 0; if (R) size(); };
  function size() { const c = R.domElement; W = c.clientWidth || innerWidth; H = c.clientHeight || innerHeight; R.setPixelRatio(pxr()); R.setSize(W, H, false); paint.size(); cam.aspect = W / H; cam.updateProjectionMatrix(); if (V) place(); }
  const ray = new T.Raycaster(); ray.layers.enable(1); const pt = new T.Vector2();
  function hit(e) { const b = R.domElement.getBoundingClientRect(); pt.set((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - b.top) / H * 2); ray.setFromCamera(pt, cam); const o = ray.intersectObjects(cards.filter(m => m.visible && m.userData.where === 'hand'), false); return o.length ? o.sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0].object.userData.c : -1; }
  api.init = canvas => {
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio || 1))); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.AgXToneMapping; R.toneMappingExposure = 1.5; R.shadowMap.type = T.PCFSoftShadowMap; paint = Pintor(R);
    scene = new T.Scene(); scene.background = new T.Color('#2a1710'); cam = new T.PerspectiveCamera(42, 1, .05, 30); scene.add(cam);
    const hemi = new T.HemisphereLight('#ffe7c8', '#8a5a44', 1.2); scene.add(hemi);
    const sala = window.Sala ? Sala.build(T, scene, Modelos, { natal: !!api.natal }) : null; api.sala = sala;
    const spots = sala ? sala.spots : [[.17, .1], [-.13, .17], [-.06, -.2], [.2, -.12]].map(([x, z], i) => { const l = new T.SpotLight('#fff0d8', 4.6, 9, 1.22, .75, 1.75); l.position.set(x, 2.28, z); l.target.position.set(x * .3, 0, z * .3); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = .3; l.shadow.bias = -.0004; l.shadow.normalBias = .018; l.shadow.radius = 5; scene.add(l, l.target); return l; });
    const pt1 = (c, i, d, x, y, z) => { const l = new T.PointLight(c, i, d, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
    if (!sala) { pt1('#ffbd92', 2.8, 6.5, 2.7, 1.95, -.2); pt1('#ffe0b8', 3.2, 6, -.3, 2.75, -2.3); pt1('#ffe6c8', 2.2, 6, -2.6, 2.3, 1.6); pt1('#ffe6c8', 1.8, 6, 1.6, 2.4, 2.7); }
    const face = new T.DirectionalLight('#e6edff', 1.25); face.position.set(.3, .25, 1); face.target.position.set(0, 0, -1); cam.add(face, face.target); // enche as caras a partir da câmara
    makeCards(); if (sala) lamp = sala.lamp; else room(); table();
    // luz refletida: a própria sala vista da mesa ilumina tudo, em duas passagens
    { const pm = new T.PMREMGenerator(R), cr = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }), cc = new T.CubeCamera(.1, 20, cr); cc.position.set(0, 1.25, .1); const tm = R.toneMapping; R.toneMapping = T.NoToneMapping; for (let i = 0; i < 2; i++) { cc.update(R, scene); scene.environment = pm.fromCubemap(cr.texture).texture; hemi.intensity = i ? .62 : .6; } hemi.color.set('#e9edff'); scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = .62; }); }); env = .62; R.toneMapping = tm; cr.dispose(); }
    api.gfx = q => { gfx = q; R.setPixelRatio(pxr()); spots.forEach((l, i) => { l.castShadow = q === 2 || (q === 1 && i === 0);  }); paint.ao = q > 0; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); size(); };
    const pics = new Map();
    api.foto = (p, a, yaw, N = 384) => { const ps = new T.Scene(), q = build(p, 1, a), pc = new T.PerspectiveCamera(24, 1, .1, 10), pr = R.getPixelRatio(), l1 = new T.DirectionalLight('#fff0da', 2.6), l2 = new T.DirectionalLight('#cfe0ff', 1.6), l3 = new T.DirectionalLight('#ffb878', 2); l1.position.set(-1.2, 1.6, 2); l2.position.set(2, .3, 1); l3.position.set(1, 1.5, -2); ps.add(q.g, l1, l2, l3); ps.environment = scene.environment; ps.background = new T.Color('#9fb4c8'); q.g.rotation.y = yaw; q.j.fan.visible = false; pc.position.set(0, 1.45, 2.3); pc.lookAt(0, 1.42, 0); const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.setPixelRatio(1); R.setSize(N, N, false); R.render(ps, pc); const u = canvas.toDataURL('image/jpeg', .9); R.shadowMap.enabled = sh; R.setPixelRatio(pr); size(); return u; };
    api.portrait = (p, c, a) => { // retrato da personagem, tirado no próprio motor
      const k = p + '-' + c + '-' + (a || AV0); if (pics.has(k)) return pics.get(k); if (pics.size > 160) pics.clear(); const ps = new T.Scene(), q = build(p, c, a), pc = new T.PerspectiveCamera(24, 1, .1, 10), N = 256, pr = R.getPixelRatio(), l1 = new T.DirectionalLight('#fff0da', 2.6), l2 = new T.DirectionalLight('#cfe0ff', 1.3), l3 = new T.DirectionalLight('#ffb878', 2);
      l1.position.set(-1.2, 1.6, 2); l2.position.set(2, .3, 1); l3.position.set(1, 1.5, -2); ps.add(q.g, l1, l2, l3); ps.environment = scene.environment; ps.background = new T.Color(['#e9c46a', '#d9868f', '#7fae8c', '#b79bd0', '#8fb3e6', '#f0a868'][p]);
      q.j.head.rotation.y = .16; q.j.fan.visible = false; pc.position.set(.1, 1.5, 1.3); pc.lookAt(0, 1.485, 0);
      const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.setPixelRatio(1); R.setSize(N, N, false); R.render(ps, pc); const u = canvas.toDataURL('image/jpeg', .9); R.shadowMap.enabled = sh; R.setPixelRatio(pr); size(); pics.set(k, u); return u;
    };
    size(); addEventListener('resize', size); new ResizeObserver(size).observe(canvas);
    addEventListener('pointermove', e => { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; });
    let sx = 0, moved = false;
    let sy = 0; canvas.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; moved = false; const c = V && V.myTurn ? hit(e) : -1; if (c >= 0) { dragC = c; dmoved = false; try { canvas.setPointerCapture(e.pointerId); } catch { } canvas.style.cursor = 'grabbing'; } else drag = 1; });
    addEventListener('pointerup', () => { drag = 0; if (dragC >= 0) { const c = dragC, ok = dmoved && py < DROP; dragC = -1; canvas.style.cursor = ''; if (dmoved) moved = true; dmoved = false; if (ok) api.onCard(c); if (V) place(); } });
    addEventListener('pointercancel', () => { drag = 0; dragC = -1; dmoved = false; if (V) place(); });
    canvas.addEventListener('pointermove', e => { px = e.clientX / W * 2 - 1; if (dragC >= 0) { py = e.clientY / H * 2 - 1; if (Math.hypot(e.clientX - sx, e.clientY - sy) > 7) dmoved = true; if (dmoved && V) place(); } else if (drag) { const d = e.clientX - sx; if (Math.abs(d) > 9) moved = true; if (moved) yaw = Math.max(-.7, Math.min(.7, -d / W * 1.8)); } else if (e.pointerType === 'mouse') { const c = V ? hit(e) : -1; canvas.style.cursor = c >= 0 && V.myTurn ? 'pointer' : ''; if (c !== hover) api.hover(c); } });
    canvas.addEventListener('pointerleave', () => { if (hover >= 0) api.hover(-1); });
    canvas.addEventListener('click', e => { if (moved || !V) return; const c = hit(e); if (c >= 0) api.onCard(c); else api.onTap && api.onTap(); });
    requestAnimationFrame(frame);
  };
  window.Cena = api;
})();
