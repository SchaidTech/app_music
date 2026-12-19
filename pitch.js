/* Motor do afinador: detecção de altura (McLeod Pitch Method, 2 estágios) + matemática de notas.
   Sem dependências; funciona no navegador (global Pitch) e no Node (module.exports) para testes. */
(function (root) {
  const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const SOL = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  /* "E♭" + oitava 2 -> midi 39. Aceita ♯ ♭ # b. */
  function parseNota(nome, oit) {
    const L = nome[0].toUpperCase(); let pc = PC[L];
    for (const ch of nome.slice(1)) { if (ch === '♯' || ch === '#') pc++; else if (ch === '♭' || ch === 'b') pc--; }
    return 12 * (oit + 1) + pc;
  }
  const solfejo = (nome) => SOL[nome[0].toUpperCase()] + nome.slice(1);
  const midiToFreq = (m, a4) => a4 * Math.pow(2, (m - 69) / 12);
  const freqToMidi = (f, a4) => 69 + 12 * Math.log2(f / a4);
  /* Nota cromática mais próxima: {midi, nome, oit, cents} */
  function notaMaisProxima(f, a4) {
    const mf = freqToMidi(f, a4), m = Math.round(mf);
    return { midi: m, nome: SHARP[((m % 12) + 12) % 12], oit: Math.floor(m / 12) - 1, cents: (mf - m) * 100 };
  }
  const cents = (f, alvo) => 1200 * Math.log2(f / alvo);

  /* ---------- detecção ---------- */
  const FREQ_MIN = 55, FREQ_MAX = 1100, K = 0.9;

  function nsdfFull(x, n, tau) {            // NSDF em um atraso, no sinal inteiro
    let r = 0, m = 0;
    for (let j = 0, e = n - tau; j < e; j++) { const a = x[j], b = x[j + tau]; r += a * b; m += a * a + b * b; }
    return m > 0 ? 2 * r / m : 0;
  }

  /* buf: Float32Array (quanto maior melhor; 4096 recomendado). fs: taxa de amostragem.
     Retorna {f, clarity, rms}; f = 0 quando não há tom confiável. */
  function detect(buf, fs, opc) {
    const o = Object.assign({ minRms: 0.008, minClarity: 0.88 }, opc || {});
    const N = buf.length;
    let s = 0; for (let i = 0; i < N; i++) s += buf[i];
    const dc = s / N; let e = 0;
    for (let i = 0; i < N; i++) e += (buf[i] - dc) * (buf[i] - dc);
    const rms = Math.sqrt(e / N);
    if (rms < o.minRms) return { f: 0, clarity: 0, rms };

    // 1) estágio grosso: sinal decimado (~12 kHz), NSDF do atraso 0 ao máximo
    const D = Math.max(1, Math.round(fs / 12000)), fsd = fs / D, M = Math.floor(N / D);
    const y = new Float32Array(M);
    for (let i = 0; i < M; i++) { let a = 0; for (let k = 0; k < D; k++) a += buf[i * D + k] - dc; y[i] = a / D; }
    const tauMax = Math.min(Math.ceil(fsd / FREQ_MIN) + 2, (M >> 1) - 2), tauMin = Math.max(2, Math.floor(fsd / FREQ_MAX));
    const ns = new Float32Array(tauMax + 2);
    for (let t = 0; t < ns.length; t++) {
      let r = 0, m = 0;
      for (let j = 0, en = M - t; j < en; j++) { const a = y[j], b = y[j + t]; r += a * b; m += a * a + b * b; }
      ns[t] = m > 0 ? 2 * r / m : 0;
    }
    // picos-chave: máximo de cada região positiva
    const n = ns.length, peaks = [];
    let p = 0;
    while (p < n - 1 && ns[p] > 0) p++;
    while (p < n - 1 && ns[p] <= 0) p++;
    let cur = 0;
    while (p < n - 1) {
      if (ns[p] > ns[p - 1] && ns[p] >= ns[p + 1] && p >= tauMin && (cur === 0 || ns[p] > ns[cur])) cur = p;
      p++;
      if (p < n - 1 && ns[p] <= 0) { if (cur > 0) { peaks.push(cur); cur = 0; } while (p < n - 1 && ns[p] <= 0) p++; }
    }
    if (cur > 0) peaks.push(cur);
    if (!peaks.length) return { f: 0, clarity: 0, rms };
    // posição e valor interpolados (parabólica) de cada pico-chave
    const info = peaks.map(q => {
      const a = ns[q - 1], b = ns[q], c = ns[q + 1], den = a - 2 * b + c, d = den !== 0 ? 0.5 * (a - c) / den : 0;
      return { tau: q + d, val: b - 0.25 * (a - c) * d };
    });
    let hi = 0; for (const q of info) if (q.val > hi) hi = q.val;
    if (hi < o.minClarity - 0.1) return { f: 0, clarity: hi, rms };
    const tauDec = info.find(q => q.val >= K * hi).tau;

    // 2) estágio fino: refina no sinal original perto de tauDec * D
    const t0 = Math.round(tauDec * D), lo = Math.max(2, t0 - D - 2), hiT = Math.min((N >> 1) - 2, t0 + D + 2);
    let bt = lo, bv = -2; const v = {};
    for (let t = lo - 1; t <= hiT + 1; t++) v[t] = nsdfFull(buf, N, t);
    for (let t = lo; t <= hiT; t++) if (v[t] > bv && v[t] >= v[t - 1] && v[t] >= v[t + 1]) { bv = v[t]; bt = t; }
    if (bv < -1) return { f: 0, clarity: 0, rms };
    const a2 = v[bt - 1], b2 = v[bt], c2 = v[bt + 1], d2 = a2 - 2 * b2 + c2;
    const tau = bt + (d2 !== 0 ? 0.5 * (a2 - c2) / d2 : 0);
    const clarity = Math.min(1, b2);
    if (clarity < o.minClarity) return { f: 0, clarity, rms };
    let f = fs / tau;
    const ff = refinaFundamental(buf, fs, f);
    if (ff && Math.abs(cents(ff, f)) < 25) f = ff;
    return { f, clarity, rms };
  }

  /* Frequência da fundamental pela diferença de fase entre dois quadros (vocoder de fase).
     Não é afetada pela inarmonicidade dos harmônicos agudos, que puxa a autocorrelação. */
  const _hann = {};
  function janela(L) { if (!_hann[L]) { const w = new Float64Array(L); for (let i = 0; i < L; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (L - 1)); _hann[L] = w; } return _hann[L]; }
  function dtft(x, off, L, w, om) {
    const c = Math.cos(om), s = Math.sin(om); let cr = 1, ci = 0, re = 0, im = 0;
    for (let n = 0; n < L; n++) {
      const v = w[n] * x[off + n]; re += v * cr; im -= v * ci;
      const t = cr * c - ci * s; ci = cr * s + ci * c; cr = t;
    }
    return [re, im];
  }
  function refinaFundamental(buf, fs, fEst) {
    const N = buf.length, H = Math.max(256, Math.min(N >> 2, Math.floor(fs / (0.05 * fEst)))), L = N - H;
    const w = janela(L), om = 2 * Math.PI * fEst / fs;
    const a = dtft(buf, 0, L, w, om), b = dtft(buf, H, L, w, om);
    if (a[0] * a[0] + a[1] * a[1] < 1e-12) return 0;
    const dphi = Math.atan2(b[1] * a[0] - b[0] * a[1], b[0] * a[0] + b[1] * a[1]);   // arg(X2 · conj(X1))
    const m = Math.round((om * H - dphi) / (2 * Math.PI));
    return (dphi + 2 * Math.PI * m) * fs / (2 * Math.PI * H);
  }

  const api = { SHARP, SOL, parseNota, solfejo, midiToFreq, freqToMidi, notaMaisProxima, cents, detect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Pitch = api;
})(typeof self !== 'undefined' ? self : this);
