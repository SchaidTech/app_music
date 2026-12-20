/* Metrônomo: agendador com antecedência (WebAudio) para ritmo estável, tap tempo e treino de velocidade. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEY = 'appMusica.metronomo.v1';
  const MIN = 30, MAX = 300;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const E = { bpm: 100, beats: 4, sub: 1, som: 'clique', vol: 80, vib: false, acc: [2, 1, 1, 1], tr: { on: false, meta: 140, passo: 5, cada: 4 } };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(E, s); E.tr = Object.assign({ on: false, meta: 140, passo: 5, cada: 4 }, s.tr); } } catch (e) {}
  E.bpm = clamp(Math.round(E.bpm) || 100, MIN, MAX); E.beats = clamp(E.beats | 0 || 4, 1, 12);
  if (![1, 2, 3, 4].includes(E.sub)) E.sub = 1;
  if (!Array.isArray(E.acc)) E.acc = [];
  while (E.acc.length < E.beats) E.acc.push(1);
  if (!E.acc.some((n) => n)) E.acc[0] = 2;
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (e) {} };

  const ANDAMENTOS = [[40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [999, 'Prestissimo']];
  const andamento = (b) => ANDAMENTOS.find(([m]) => b < m)[1];

  /* ---------- som ---------- */
  const SONS = {
    clique: { w: 'square', a: 1900, n: 1300, s: 950, d: 0.028, g: 0.34 },
    madeira: { w: 'sine', a: 1050, n: 760, s: 560, d: 0.075, g: 0.9 },
    bip: { w: 'sine', a: 1320, n: 880, s: 660, d: 0.1, g: 0.8 },
  };
  let ctx = null, master = null;
  function pegaCtx() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      master = ctx.createGain(); master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.value = Math.pow(E.vol / 100, 2);
    return ctx;
  }
  function toca(t, nivel, ehSub) {
    const p = SONS[E.som], o = ctx.createOscillator(), g = ctx.createGain();
    const f = ehSub ? p.s : nivel === 2 ? p.a : p.n, v = (ehSub ? 0.4 : nivel === 2 ? 1 : 0.7) * p.g;
    o.type = p.w; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + p.d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + p.d + 0.02);
  }

  /* ---------- agendador ---------- */
  let timer = 0, raf = 0, rodando = false, proxT = 0, beat = 0, sp = 0, comp = 0, desde = 0, fila = [], t0 = 0, wake = null;
  function agenda() {
    const olha = document.hidden ? 1.5 : 0.12;
    while (proxT < ctx.currentTime + olha) {
      const nivel = E.acc[beat];
      if (sp === 0) { if (nivel > 0) toca(proxT, nivel, false); } else toca(proxT, 1, true);
      fila.push([proxT, beat, sp, comp]);
      proxT += 60 / E.bpm / E.sub;
      if (++sp >= E.sub) {
        sp = 0;
        if (++beat >= E.beats) { beat = 0; comp++; passoTreino(); }
      }
    }
  }
  function passoTreino() {
    if (!E.tr.on || E.bpm >= E.tr.meta) return;
    if (++desde >= E.tr.cada) { desde = 0; E.bpm = Math.min(E.tr.meta, E.bpm + E.tr.passo); mostraBpm(); salva(); }
  }
  function inicia() {
    pegaCtx(); beat = 0; sp = 0; comp = 0; desde = 0; fila = [];
    if (E.tr.on && E.bpm >= E.tr.meta) { /* já na meta: segue no BPM atual */ }
    proxT = ctx.currentTime + 0.08; rodando = true; t0 = performance.now();
    timer = setInterval(agenda, 25); agenda();
    raf = requestAnimationFrame(quadro);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wake = w; }).catch(() => {}); } catch (e) {}
    if (window.Diario) Diario.ativo(true);
    ui();
  }
  function para() {
    rodando = false; clearInterval(timer); cancelAnimationFrame(raf); fila = [];
    if (wake) { wake.release().catch(() => {}); wake = null; }
    document.querySelectorAll('.mt-p.ativo').forEach((p) => p.classList.remove('ativo'));
    if (window.Diario) Diario.ativo(false);
    ui(); infoTreino();
  }
  let acentoTm = 0;
  function quadro() {
    if (!rodando) return;
    raf = requestAnimationFrame(quadro);
    const agora = ctx.currentTime;
    while (fila.length && fila[0][0] <= agora) {
      const [, b, s, c] = fila.shift();
      if (s === 0) {
        pulsos.forEach((p, i) => p.classList.toggle('ativo', i === b));
        const forte = E.acc[b] === 2; $('bpm').parentNode.classList.toggle('acento', forte); clearTimeout(acentoTm); acentoTm = setTimeout(() => $('bpm').parentNode.classList.remove('acento'), 90);
        if (E.vib && b === 0 && navigator.vibrate) navigator.vibrate(20);
        compAtual = c; infoTreino();
      }
    }
    const seg = Math.floor((performance.now() - t0) / 1000); $('tpTxt').textContent = Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0');
  }
  let compAtual = 0;

  /* ---------- interface ---------- */
  let pulsos = [];
  function montaPulsos() {
    const box = $('pulsos'); box.innerHTML = '';
    while (E.acc.length < E.beats) E.acc.push(1);
    pulsos = [];
    for (let i = 0; i < E.beats; i++) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mt-p'; b.dataset.n = E.acc[i]; b.textContent = i + 1;
      b.setAttribute('aria-label', `Tempo ${i + 1}`);
      b.addEventListener('click', () => {
        const prox = { 2: 1, 1: 0, 0: 2 }[E.acc[i]]; E.acc[i] = prox; b.dataset.n = prox;
        if (!E.acc.some((n) => n)) { E.acc[i] = 1; b.dataset.n = 1; }
        salva();
      });
      box.appendChild(b); pulsos.push(b);
    }
  }
  function mostraBpm() {
    if (document.activeElement !== $('bpm')) $('bpm').value = E.bpm;
    $('slider').value = E.bpm; $('andamento').textContent = andamento(E.bpm);
    document.querySelectorAll('#presets button').forEach((b) => b.classList.toggle('on', +b.dataset.v === E.bpm));
    infoTreino();
  }
  function setBpm(v) { E.bpm = clamp(Math.round(v), MIN, MAX); desde = 0; mostraBpm(); salva(); }
  function ui() {
    const pl = $('play'); pl.classList.toggle('on', rodando); pl.setAttribute('aria-label', rodando ? 'Parar metrônomo' : 'Iniciar metrônomo');
    $('icoPlay').innerHTML = rodando ? '<rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>' : '<path d="M8 5l11 7-11 7z"/>';
  }

  /* botão que repete ao segurar */
  function repete(el, fn) {
    let t1 = 0, t2 = 0; const solta = () => { clearTimeout(t1); clearInterval(t2); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 80); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, solta));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }
  /* linha com − valor + */
  function stepper(el, { rot, sub, get, set, min, max, passo, fmt }) {
    el.innerHTML = `<span>${rot}${sub ? `<small>${sub}</small>` : ''}</span><div><button type="button" aria-label="Diminuir">−</button><output></output><button type="button" aria-label="Aumentar">+</button></div>`;
    const [m, o, p] = [el.querySelectorAll('button')[0], el.querySelector('output'), el.querySelectorAll('button')[1]];
    const pinta = () => { o.textContent = fmt ? fmt(get()) : get(); };
    repete(m, () => { set(clamp(get() - passo, min, max)); pinta(); });
    repete(p, () => { set(clamp(get() + passo, min, max)); pinta(); });
    pinta(); return pinta;
  }

  /* treino de velocidade */
  function infoTreino() {
    const el = $('trInfo'); if (!el) return;
    el.classList.remove('fim');
    if (!E.tr.on) { el.textContent = ''; return; }
    if (E.bpm > E.tr.meta) { el.textContent = `Escolha uma meta acima do BPM atual (${E.bpm}) para o treino funcionar.`; return; }
    if (E.bpm === E.tr.meta) { el.classList.add('fim'); el.textContent = rodando ? `Meta de ${E.tr.meta} BPM atingida. Segue nesse andamento.` : `Já está na meta de ${E.tr.meta} BPM.`; return; }
    const falta = E.tr.cada - (rodando ? desde : 0), prox = Math.min(E.tr.meta, E.bpm + E.tr.passo);
    el.innerHTML = rodando ? `Próximo aumento em <b>${falta}</b> ${falta === 1 ? 'compasso' : 'compassos'}: <b>${prox} BPM</b>` : `De <b>${E.bpm}</b> até <b>${E.tr.meta} BPM</b>, +${E.tr.passo} a cada ${E.tr.cada} ${E.tr.cada === 1 ? 'compasso' : 'compassos'}.`;
  }
  function trVisivel() { $('trCorpo').classList.toggle('on', E.tr.on); $('trOn').setAttribute('aria-checked', E.tr.on); infoTreino(); }

  /* tap tempo */
  let taps = [];
  function tap() {
    const agora = performance.now();
    if (taps.length && agora - taps[taps.length - 1] > 2000) taps = [];
    taps.push(agora); if (taps.length > 7) taps.shift();
    if (taps.length >= 2) { const ints = []; for (let i = 1; i < taps.length; i++) ints.push(taps[i] - taps[i - 1]); setBpm(60000 / (ints.reduce((a, b) => a + b, 0) / ints.length)); }
  }

  /* ---------- ligações ---------- */
  function liga() {
    $('presets').innerHTML = [60, 80, 100, 120, 140].map((v) => `<button type="button" data-v="${v}">${v}</button>`).join('');
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setBpm(+b.dataset.v); });
    montaPulsos(); mostraBpm(); ui();
    $('slider').addEventListener('input', (e) => setBpm(+e.target.value));
    repete($('menos'), () => setBpm(E.bpm - 1)); repete($('mais'), () => setBpm(E.bpm + 1));
    const inp = $('bpm');
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 3); });
    const ok = () => { const v = parseInt(inp.value, 10); setBpm(isNaN(v) ? E.bpm : v); inp.value = E.bpm; };
    inp.addEventListener('change', ok); inp.addEventListener('blur', ok);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    $('tap').addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
    $('tap').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    $('play').addEventListener('click', () => (rodando ? para() : inicia()));
    $('tempoPratica').addEventListener('click', () => { t0 = performance.now(); $('tpTxt').textContent = '0:00'; });

    stepper($('stBeats'), { rot: 'Tempos por compasso', get: () => E.beats, set: (v) => { E.beats = v; montaPulsos(); if (beat >= v) beat = 0; salva(); }, min: 1, max: 12, passo: 1 });
    const marca = (id, k, val) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle('active', String(b.dataset.v) === String(val)));
    marca('segSub', 'sub', E.sub); marca('segSom', 'som', E.som);
    $('segSub').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; E.sub = +b.dataset.v; marca('segSub', 'sub', E.sub); sp = 0; salva(); });
    $('segSom').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; E.som = b.dataset.v; marca('segSom', 'som', E.som); salva(); try { pegaCtx(); const t = ctx.currentTime + 0.02; toca(t, 2, false); } catch (x) {} });
    $('vol').value = E.vol; $('vol').addEventListener('input', (e) => { E.vol = +e.target.value; if (master) master.gain.value = Math.pow(E.vol / 100, 2); salva(); });
    $('vibra').setAttribute('aria-pressed', E.vib); if (!navigator.vibrate) $('vibra').style.display = 'none';
    $('vibra').addEventListener('click', () => { E.vib = !E.vib; $('vibra').setAttribute('aria-pressed', E.vib); salva(); });

    $('trOn').addEventListener('click', () => { E.tr.on = !E.tr.on; desde = 0; trVisivel(); salva(); });
    stepper($('stMeta'), { rot: 'Meta', sub: 'BPM final', get: () => E.tr.meta, set: (v) => { E.tr.meta = v; infoTreino(); salva(); }, min: 40, max: MAX, passo: 5 });
    stepper($('stPasso'), { rot: 'Aumentar', sub: 'BPM de cada vez', get: () => E.tr.passo, set: (v) => { E.tr.passo = v; infoTreino(); salva(); }, min: 1, max: 20, passo: 1, fmt: (v) => '+' + v });
    stepper($('stCada'), { rot: 'A cada', sub: 'compassos', get: () => E.tr.cada, set: (v) => { E.tr.cada = v; infoTreino(); salva(); }, min: 1, max: 32, passo: 1 });
    trVisivel();

    document.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); rodando ? para() : inicia(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && rodando && ctx.state === 'suspended') ctx.resume(); });
    window.__metronomo = { E, get rodando() { return rodando; } };
  }
  liga();
})();
