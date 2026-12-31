// Baralho desenhado em canvas, estilo clássico gravado: contorno a tinta e quatro cores.
// Medidas em unidades de carta: 250 x 350.
(function () {
  const INK = '#1c2248', RED = '#c41e2e', BLUE = '#1f479f', GOLD = '#f0b02c', BLK = '#17181f', PAPER = '#ffffff', FRAME = '#2a55c4', SKIN = '#fbe0c4', PI = Math.PI;
  const COL = [RED, BLK, RED, BLK], RK = ['2', '3', '4', '5', '6', 'Q', 'J', 'K', '7', 'A'];
  const SUIT = [
    g => { g.moveTo(0, .52); g.bezierCurveTo(-.12, .3, -.5, .06, -.5, -.21); g.bezierCurveTo(-.5, -.41, -.36, -.5, -.24, -.5); g.bezierCurveTo(-.11, -.5, -.03, -.4, 0, -.27); g.bezierCurveTo(.03, -.4, .11, -.5, .24, -.5); g.bezierCurveTo(.36, -.5, .5, -.41, .5, -.21); g.bezierCurveTo(.5, .06, .12, .3, 0, .52); },
    g => { g.moveTo(0, -.54); g.bezierCurveTo(.1, -.33, .47, -.1, .47, .15); g.bezierCurveTo(.47, .32, .34, .39, .24, .39); g.bezierCurveTo(.14, .39, .07, .33, .035, .25); g.bezierCurveTo(.05, .4, .1, .48, .2, .53); g.lineTo(-.2, .53); g.bezierCurveTo(-.1, .48, -.05, .4, -.035, .25); g.bezierCurveTo(-.07, .33, -.14, .39, -.24, .39); g.bezierCurveTo(-.34, .39, -.47, .32, -.47, .15); g.bezierCurveTo(-.47, -.1, -.1, -.33, 0, -.54); },
    g => { g.moveTo(0, -.56); g.bezierCurveTo(.1, -.36, .26, -.14, .41, 0); g.bezierCurveTo(.26, .14, .1, .36, 0, .56); g.bezierCurveTo(-.1, .36, -.26, .14, -.41, 0); g.bezierCurveTo(-.26, -.14, -.1, -.36, 0, -.56); },
    g => { for (const [x, y] of [[0, -.29], [-.26, .1], [.26, .1]]) { g.moveTo(x + .235, y); g.arc(x, y, .235, 0, 7); } g.moveTo(-.12, -.1); g.lineTo(.12, -.1); g.lineTo(.04, .12); g.bezierCurveTo(.05, .36, .1, .48, .2, .53); g.lineTo(-.2, .53); g.bezierCurveTo(-.1, .48, -.05, .36, -.04, .12); g.lineTo(-.12, -.1); }];
  const suit = (g, s, x, y, k, flip, col) => { g.save(); g.translate(x, y); if (flip) g.rotate(PI); g.scale(k, k); g.fillStyle = col || COL[s]; g.beginPath(); SUIT[s](g); g.fill(); g.restore(); };
  const P = (g, d, fill, w = 1.5, st = INK) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (w) { g.strokeStyle = st; g.lineWidth = w; g.stroke(p); } return p; };
  const O = (g, x, y, a, b, fill, w = 1.2) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } };
  const both = (g, f) => { f(1); g.save(); g.scale(-1, 1); f(-1); g.restore(); };
  const within = (g, p, f) => { g.save(); g.clip(p); f(); g.restore(); };

  // Meia figura, do centro da carta para cima. Caixa: x -76..76, y 0..-150
  function half(g, s, r) {
    const A = s % 2 ? BLUE : RED, B = s % 2 ? RED : BLUE, hair = r === 7 ? '#eceae4' : s % 2 ? '#3a2a24' : GOLD;
    g.lineJoin = g.lineCap = 'round';
    // manto
    const cape = P(g, 'M-76 0V-36C-66-55-44-63-24-68H24C44-63 66-55 76-36V0Z', A);
    within(g, cape, () => {
      if (r === 7) for (let i = -5; i <= 5; i++) for (let j = 0; j < 5; j++) suit(g, 2, i * 15 + (j % 2) * 7.5, -7 - j * 13, 8, false, GOLD);
      if (r === 5) for (let i = -6; i <= 6; i++) for (let j = 0; j < 5; j++) { const x = i * 14 + (j % 2) * 7, y = -7 - j * 13; for (let k = 0; k < 5; k++) O(g, x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 1.7, 1.7, '#fff', 0); O(g, x, y, 1.5, 1.5, GOLD, 0); }
      if (r === 6) for (let x = -80; x < 80; x += 13) P(g, `M${x} 6L${x * .72} -76H${x * .72 + 4.6}L${x + 6.5} 6Z`, GOLD, 0);
    });
    P(g, 'M-76 0V-36C-66-55-44-63-24-68H24C44-63 66-55 76-36V0', null, 1.8);
    // mangas com punho
    both(g, d => { P(g, 'M76 0V-26C62-38 47-30 41-14L38 0Z', B); P(g, 'M71 0C70-15 62-24 52-22M64 0C63-9 58-15 50-14', null, 1.1, GOLD); P(g, 'M41-14C47-30 62-38 76-26', null, 3.4, GOLD); P(g, 'M41-14C47-30 62-38 76-26', null, .9); });
    // peito
    const chest = P(g, 'M-15-68H15L27 0H-27Z', GOLD);
    within(g, chest, () => { P(g, 'M-7-68H7L13 0H-13Z', '#fff'); for (let y = -4; y > -66; y -= 15) { suit(g, 2, 0, y - 4, 15, false, B); O(g, 0, y - 11.5, 1.6, 1.6, A, 0); } both(g, () => { for (let y = -5; y > -66; y -= 9) O(g, 17.4 + y * .085, y, 2, 2, A, .6); }); });
    // adereço na mão direita da figura
    g.save(); g.translate(52, 0);
    if (r === 7) { if (s % 2) { P(g, 'M-3-20L-2-128L0-138L2-128L3-20Z', '#e4e9f3'); P(g, 'M0-24V-130', null, .8); P(g, 'M-13-24Q0-29 13-24L12-19Q0-23-12-19Z', GOLD); P(g, 'M-2.500-20H2.500V0H-2.500Z', B); } else { P(g, 'M-2.400 0L-1.600-112H1.600L2.400 0Z', GOLD); O(g, 0, -118, 8, 8, GOLD); P(g, 'M-8-118H8M0-126V-110', null, 1); P(g, 'M-2-126V-131H-6V-135H-2V-140H2V-135H6V-131H2V-126Z', GOLD, 1); } }
    if (r === 5) { P(g, 'M0 0C-3-24 2-46 0-66', null, 3.4, '#2d7a46'); P(g, 'M0-34C9-46 15-44 17-52C7-54 0-46 0-34M-1-22C-9-32-14-30-16-38C-7-40-1-32-1-22', '#3a9457', 1); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + .3; O(g, Math.cos(a) * 7, -76 + Math.sin(a) * 7, 6, 6, s % 2 ? '#fff' : RED, 1.1); } O(g, 0, -76, 4.6, 4.6, GOLD, 1.1); }
    if (r === 6) { P(g, 'M-2 0L-1.600-130H1.600L2 0Z', '#8a5a2e'); P(g, 'M0-146L6-128L0-120L-6-128Z', '#e4e9f3'); P(g, 'M2-118C14-126 20-112 17-100C13-106 8-108 2-106Z', '#e4e9f3'); P(g, 'M-2-116L-12-112L-2-107Z', '#e4e9f3'); O(g, 0, -103, 3.4, 3.4, GOLD, 1); }
    P(g, 'M-9-20C-10-27-5-30 0-29C6-30 10-26 9-19C8-13 5-11 0-11C-5-11-8-14-9-20Z', SKIN); P(g, 'M-8-23H6M-8.500-18.500H7M-7-14.500H5', null, .9); g.restore();
    // cabelo atrás
    if (r === 5) { P(g, 'M-30-104C-36-86-32-70-40-54C-30-50-20-56-16-64H16C20-56 30-50 40-54C32-70 36-86 30-104Z', hair); both(g, () => { P(g, 'M27-98C31-84 27-70 33-56M23-90C26-78 23-68 26-58', null, 1); }); }
    if (r === 6) { P(g, 'M-27-112C-32-92-30-80-34-72C-28-66-20-68-16-74H16C20-68 28-66 34-72C30-80 32-92 27-112Z', hair); both(g, () => P(g, 'M34-72C28-74 25-80 25-92M28-69C22-73 21-80 21-88', null, 1)); }
    if (r === 7) both(g, () => { P(g, 'M18-112C32-112 34-98 30-90C38-88 38-76 30-73C24-71 20-76 23-80C26-82 29-79 27-77M30-90C25-88 23-92 25-95', hair, 1.3); });
    // pescoço e cara
    P(g, 'M-9-82H9L12-64Q0-58-12-64Z', SKIN);
    P(g, 'M-20-108C-21-92-17-80-8-74Q0-70 8-74C17-80 21-92 20-108C20-120-20-120-20-108Z', SKIN);
    both(g, () => { P(g, 'M4-103Q9-107.500 15-103', null, 1.5); P(g, 'M4.500-98Q9.500-102 14.500-98Q9.500-95.500 4.500-98Z', '#fff', .9); O(g, 9.4, -98.6, 1.9, 1.9, INK, 0); O(g, 13, -89.5, 3.2, 2.2, 'rgba(214,70,60,.28)', 0); });
    P(g, 'M1-99C2-94 4-91 3-89Q1-87.500-2-88.500', null, 1.1);
    if (r !== 7) { P(g, 'M-5-81.500Q-2.500-83.500 0-82.300Q2.500-83.500 5-81.500Q0-77.500-5-81.500Z', '#cf3b43', .8); }
    // golas
    if (r === 7) { P(g, 'M-34-62Q0-44 34-62L38-50Q0-30-38-50Z', '#fff'); for (let i = -4; i <= 4; i++) P(g, `M${i * 7.6} ${-43.5 - Math.abs(i) * i * i * .0 - i * i * .62}v4.600`, null, 2, BLK); }
    if (r === 5) { for (let i = -4; i <= 4; i++) O(g, i * 6.6, -59 - i * i * .42, 4.6, 5.6, '#fff', 1); O(g, 0, -49, 3.6, 4.4, B, 1); }
    if (r === 6) both(g, () => P(g, 'M0-60L20-69L30-56L8-46Z', '#fff'));
    // barba, bigode e cabelo da frente
    if (r === 7) { P(g, 'M-19-92C-22-74-14-58-7-56Q-4-60 0-54Q4-60 7-56C14-58 22-74 19-92C14-84 8-86 0-86C-8-86-14-84-19-92Z', hair, 1.4); both(g, () => { P(g, 'M12-82C13-74 10-66 7-60M6-79C6-72 4-66 2-61', null, .9); P(g, 'M0-86C5-90 11-88 15-83C9-82 4-82 0-85Z', '#fff', 1.1); }); P(g, 'M-3.500-81Q0-79 3.500-81', '#cf3b43', 1.6, '#b5323b'); }
    if (r === 5) { P(g, 'M-21-100C-22-118-10-121 0-116C10-121 22-118 21-100C16-104 6-108 0-113C-6-108-16-104-21-100Z', hair, 1.3); }
    if (r === 6) { P(g, 'M-21-98C-23-116-12-120 0-118C12-120 23-116 21-98C17-106 12-110 8-109C4-105-2-107-6-109C-12-109-17-106-21-98Z', hair, 1.3); }
    // coroas e chapéu
    if (r === 7) { P(g, 'M-24-114L-31-141L-17-129L-11-147L0-131L11-147L17-129L31-141L24-114Z', GOLD); P(g, 'M-22-121L-27-134L-16-124L-11-138L0-124L11-138L16-124L27-134L22-121Z', A, .9); for (const [x, y] of [[-31, -143], [-11, -149], [11, -149], [31, -143]]) O(g, x, y, 2.8, 2.8, '#fff', 1); P(g, 'M-25-112Q0-122 25-112L24.500-118.500Q0-128.500-24.500-118.500Z', '#fff'); for (let i = -2; i <= 2; i++) i % 2 ? O(g, i * 8.4, -118.6 + i * i * .7, 2.2, 2.2, B, .7) : suit(g, 2, i * 8.6, -119 + i * i * .7, 7.5, false, A); }
    if (r === 5) { P(g, 'M-19-114C-22-124-24-128-23-135L-12-127L-7-139L0-129L7-139L12-127L23-135C24-128 22-124 19-114Q0-122-19-114Z', GOLD); for (const [x, y] of [[-23, -137], [-7, -141.5], [7, -141.5], [23, -137]]) O(g, x, y, 2.5, 2.5, '#fff', 1); for (let i = -2; i <= 2; i++) O(g, i * 7, -120.6 + i * i * .8, 2, 2.3, i % 2 ? '#fff' : A, .7); }
    if (r === 6) { P(g, 'M-29-111C-31-130-14-139 6-137C26-136 33-124 27-112C10-121-12-120-29-111Z', B); P(g, 'M-29-111C-12-120 10-121 27-112L28-106C10-115-12-114-28-105Z', GOLD); P(g, 'M14-126C30-150 48-142 42-124C40-112 30-108 26-112C36-118 34-132 14-126Z', '#fff', 1.3); P(g, 'M17-126C30-138 40-134 37-122M27-134L31-140M33-133L39-136M36-126L42-127', null, .9); O(g, 14, -125, 3.6, 3.6, A, 1); }
  }

  function face(c) {
    const s = c / 10 | 0, r = c % 10, cv = document.createElement('canvas'), K = 2.048; cv.width = 512; cv.height = 717; const g = cv.getContext('2d'); g.scale(K, K);
    const q = g.createLinearGradient(0, 0, 250, 350); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#f7f7f5'); g.fillStyle = q; g.fillRect(0, 0, 250, 350);
    const twice = f => { f(); g.save(); g.translate(250, 350); g.rotate(PI); f(); g.restore(); };
    twice(() => { g.fillStyle = COL[s]; g.save(); g.translate(23, 43); g.scale(.86, 1.1); g.font = '600 46px "Zilla Slab","Rockwell",Georgia,serif'; g.textAlign = 'center'; g.fillText(RK[r], 0, 0); g.restore(); suit(g, s, 23, 66, 27); });
    if (r === 9) {
      if (s === 1) { suit(g, 1, 125, 172, 140); g.save(); g.beginPath(); g.translate(125, 172); g.scale(140, 140); g.lineWidth = .012; g.strokeStyle = '#fff'; g.scale(.82, .82); SUIT[1](g); g.stroke(); g.restore(); suit(g, 2, 125, 186, 34, false, '#fff'); suit(g, 2, 125, 186, 21, false, GOLD); both2(g, 125, 186); }
      else suit(g, s, 125, 175, 84);
    } else if (r >= 5 && r <= 7) {
      g.save(); g.beginPath(); g.rect(48, 23, 154, 304); g.clip(); g.fillStyle = '#ffffff'; g.fill();
      twice(() => { g.save(); g.beginPath(); g.rect(48, 0, 154, 175); g.clip(); suit(g, s, 73, 50, 41); g.translate(125, 175); if (s > 1) g.scale(1, 1); half(g, s, r); g.restore(); });
      g.fillStyle = GOLD; g.fillRect(48, 172, 154, 6); g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(48, 172); g.lineTo(202, 172); g.moveTo(48, 178); g.lineTo(202, 178); g.stroke(); g.restore();
      g.strokeStyle = FRAME; g.lineWidth = 2.6; g.strokeRect(48, 23, 154, 304);
    } else {
      const X = [77, 125, 173], T = 60, M = 175, B = 290, L = { 0: [[1, T], [1, B]], 1: [[1, T], [1, M], [1, B]], 2: [[0, T], [2, T], [0, B], [2, B]], 3: [[0, T], [2, T], [1, M], [0, B], [2, B]], 4: [[0, T], [2, T], [0, M], [2, M], [0, B], [2, B]] }; L[8] = [...L[4], [1, 117]];
      for (const [x, y] of L[r]) suit(g, s, X[x], y, 57, y > 180);
    }
    g.strokeStyle = 'rgba(40,40,60,.32)'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(.8, .8, 248.4, 348.4, 15); g.stroke();
    return cv;
  }
  function both2(g, x, y) { g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = 1.6; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 20, 0); g.bezierCurveTo(d * 32, -14, d * 48, -6, d * 42, 6); g.bezierCurveTo(d * 37, 14, d * 28, 8, d * 33, 2); g.stroke(); } g.restore(); }
  function back() {
    const cv = document.createElement('canvas'), K = 2.048; cv.width = 512; cv.height = 717; const g = cv.getContext('2d'); g.scale(K, K);
    g.fillStyle = PAPER; g.fillRect(0, 0, 250, 350); g.fillStyle = BLUE; g.beginPath(); g.roundRect(13, 13, 224, 324, 7); g.fill();
    g.save(); g.beginPath(); g.roundRect(22, 22, 206, 306, 3); g.clip(); g.fillStyle = PAPER; g.fill(); g.strokeStyle = g.fillStyle = BLUE;
    const n = 34.33; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.save(); g.translate(22 + n * (i + .5), 22 + 34 * (j + .5)); g.lineWidth = 1.3; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(7, -6, 6, -13, 0, -16); g.bezierCurveTo(-6, -13, -7, -6, 0, -3); g.fill(); g.beginPath(); g.arc(17, 17, 9, PI, 1.5 * PI); g.stroke(); g.beginPath(); g.arc(17, 17, 4, PI, 1.5 * PI); g.lineTo(17, 17); g.fill(); } g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); g.restore(); }
    g.restore(); g.strokeStyle = GOLD; g.lineWidth = 1.6; g.beginPath(); g.roundRect(17.500, 17.500, 215, 315, 5); g.stroke();
    g.strokeStyle = 'rgba(40,40,60,.32)'; g.beginPath(); g.roundRect(.8, .8, 248.400, 348.400, 15); g.stroke(); return cv;
  }
  function shade() { // sombra suave que separa as cartas na mão
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 176; const g = cv.getContext('2d'); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(20,10,5,.75)'; g.beginPath(); g.roundRect(14, 14, 100, 148, 8); g.fill(); return cv;
  }
  window.Baralho = { face, back, shade };
})();
