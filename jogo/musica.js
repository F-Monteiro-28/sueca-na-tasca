// Música do menu e do lobby: uma valsa lenta de guitarra em lá menor, tocada por síntese (cordas dedilhadas), sem ficheiros de som.
(function () {
  const BAR = [ // [baixo, acorde[3], melodia[6]] em notas MIDI; 0 = pausa
    [45, [57, 60, 64], [76, 0, 72, 0, 69, 0]], [45, [57, 60, 64], [71, 72, 69, 0, 0, 0]],
    [50, [57, 62, 65], [77, 0, 74, 0, 69, 0]], [50, [57, 62, 65], [74, 72, 69, 0, 0, 0]],
    [40, [56, 62, 64], [76, 0, 71, 0, 68, 0]], [40, [56, 62, 64], [74, 71, 68, 0, 71, 0]],
    [45, [57, 60, 64], [72, 0, 69, 0, 64, 0]], [40, [56, 59, 64], [68, 71, 76, 0, 0, 0]]];
  const STEP = .36, cache = {}; let ac, out, timer = 0, next = 0, pos = 0, vol = .4, want = false;
  function corda(m) { // corda dedilhada (Karplus-Strong)
    if (cache[m]) return cache[m]; const sr = ac.sampleRate, f = 440 * 2 ** ((m - 69) / 12), N = Math.round(sr / f), len = sr * 2.2 | 0, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(N);
    let p = 0; for (let i = 0; i < N; i++) { p += (Math.random() * 2 - 1 - p) * .45; line[i] = p; }
    const k = .5 * Math.pow(m < 52 ? .4 : .16, 1 / f);
    for (let i = 0, j = 0; i < len; i++) { const a = line[j], c = line[(j + 1) % N]; d[i] = a * Math.min(1, i / 60); line[j] = (a + c) * k; j = (j + 1) % N; }
    let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= pk || 1; // todas as notas com a mesma força
    return cache[m] = b;
  }
  function toca(m, t, g) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = corda(m); v.gain.value = g * (.85 + Math.random() * .3); s.connect(v).connect(out); s.start(t + Math.random() * .012); }
  function passo() {
    while (next < ac.currentTime + .35) {
      const [bx, ch, mel] = BAR[(pos / 6 | 0) % BAR.length], k = pos % 6;
      if (k === 0) toca(bx, next, .5); else toca(ch[[0, 0, 1, 2, 1, 0][k]], next, .16);
      if (mel[k]) toca(mel[k], next, .3); next += STEP; pos++;
    }
  }
  // Se existir um ficheiro musica.mp3 na pasta do jogo, toca esse em vez da guitarra sintetizada.
  let mp3 = null, pronto = false, ptm = 0; // mp3: elemento <audio>, que lê o ficheiro aos poucos e gasta pouca memória
  const nivel = () => mp3 ? Math.pow(vol, 1.5) : vol * 2.5;
  function liga(go) {
    out.gain.setTargetAtTime(go ? nivel() : 0, ac.currentTime, go ? .6 : .25);
    if (mp3) {
      clearTimeout(ptm); if (go) mp3.play().catch(() => { }); else ptm = setTimeout(() => mp3.pause(), 900); // em pausa fica onde estava
    } else {
      if (go && !timer) { next = ac.currentTime + .1; timer = setInterval(passo, 120); } if (!go && timer) { clearInterval(timer); timer = 0; }
    }
  }
  window.Musica = {
    start(ctx) {
      if (ac) return; ac = ctx; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; out = ac.createGain(); out.gain.value = 0;
      const fim = () => { pronto = true; this.on(want); }, cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 6;
      const el = new Audio(); let feito = false; el.loop = true; el.preload = 'auto';
      el.addEventListener('canplay', () => { if (feito) return; feito = true; mp3 = el; ac.createMediaElementSource(el).connect(out); out.connect(ac.destination); fim(); });
      el.addEventListener('error', () => { if (feito) return; feito = true; out.connect(lp).connect(cp).connect(ac.destination); fim(); });
      el.src = 'musica.mp3';
    },
    vol(v) { vol = v; if (pronto) this.on(want); },
    on(v) { want = v; if (pronto) liga(v && vol > 0); },
    get mp3() { return !!mp3; }
  };
})();
