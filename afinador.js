/* Afinador: microfone -> Pitch.detect (pitch.js) -> mostrador, histórico e cabeçote.
   Modos: automático (acha a corda mais próxima), manual (corda escolhida), cromático (qualquer nota). */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const KEY = 'appMusica.afinador.v1';
  const N_FFT = 8192, TOL = 3.5, TOL_SAI = 6;

  const AFIN = [
    { id: 'padrao', g: 'Padrão e rebaixadas', nome: 'Padrão', n: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
    { id: 'meio', g: 'Padrão e rebaixadas', nome: 'Meio tom abaixo', n: ['E♭2', 'A♭2', 'D♭3', 'G♭3', 'B♭3', 'E♭4'] },
    { id: 'tom', g: 'Padrão e rebaixadas', nome: 'Um tom abaixo', n: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
    { id: 'dropd', g: 'Padrão e rebaixadas', nome: 'Drop D', n: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
    { id: 'dropc', g: 'Padrão e rebaixadas', nome: 'Drop C', n: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
    { id: 'dadgad', g: 'Alternativas e abertas', nome: 'DADGAD', n: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
    { id: 'opend', g: 'Alternativas e abertas', nome: 'Open D', n: ['D2', 'A2', 'D3', 'F♯3', 'A3', 'D4'] },
    { id: 'openg', g: 'Alternativas e abertas', nome: 'Open G', n: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
    { id: 'opene', g: 'Alternativas e abertas', nome: 'Open E', n: ['E2', 'B2', 'E3', 'G♯3', 'B3', 'E4'] },
  ];
  const cordasDe = (a) => a.n.map((t, i) => { const n = t.slice(0, -1), o = +t.slice(-1); return { n, o, midi: Pitch.parseNota(n, o), num: 6 - i }; });

  let S = { modo: 'auto', afin: 'padrao', a4: 440 };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  if (!AFIN.some((a) => a.id === S.afin)) S.afin = 'padrao';
  S.a4 = Math.min(466, Math.max(415, +S.a4 || 440));
  const salvar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const afinAtual = () => AFIN.find((a) => a.id === S.afin);
  let cordas = cordasDe(afinAtual()), alvo = 0;       // alvo = corda escolhida no modo manual
  let feitas = new Array(6).fill(false);

  /* ---------- mostrador (SVG) ---------- */
  const CX = 170, CY = 178, TH = 65, R = 118;
  const rad = (d) => d * Math.PI / 180;
  const pt = (r, d) => [CX + r * Math.sin(rad(d)), CY - r * Math.cos(rad(d))];
  const f2 = (v) => v.toFixed(2);
  const arco = (r, a0, a1) => { const p = pt(r, a0), q = pt(r, a1); return `M${f2(p[0])} ${f2(p[1])}A${r} ${r} 0 0 ${a1 >= a0 ? 1 : 0} ${f2(q[0])} ${f2(q[1])}`; };
  const ang = (c) => Math.max(-50, Math.min(50, c)) / 50 * TH;
  (function montaMostrador() {
    let h = `<path class="g-trilho" d="${arco(R, -TH, TH)}"/><path class="g-zona" d="${arco(R, ang(-TOL), ang(TOL))}"/>`;
    for (let c = -50; c <= 50; c += 5) {
      const mj = c % 25 === 0, z = c === 0, a = ang(c), p = pt(128, a), q = pt(z ? 146 : mj ? 142 : 135, a);
      h += `<line class="g-tick${mj ? ' mj' : ''}${z ? ' z' : ''}" x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(q[0])}" y2="${f2(q[1])}"/>`;
      if (mj) { const l = pt(158, a); h += `<text class="g-lab" x="${f2(l[0])}" y="${f2(l[1] + 3.5)}">${c > 0 ? '+' + c : c < 0 ? '−' + (-c) : '0'}</text>`; }
    }
    h += '<path class="g-fill" id="gFill" d=""/>';
    h += `<g id="gInd"><line class="g-glow" x1="${CX}" y1="${CY - 104}" x2="${CX}" y2="${CY - 148}"/><line class="g-ind" x1="${CX}" y1="${CY - 106}" x2="${CX}" y2="${CY - 146}"/></g>`;
    h += `<text class="g-lado" x="22" y="186">♭ GRAVE</text><text class="g-lado" x="318" y="186" text-anchor="end">AGUDO ♯</text>`;
    $('#gSvg').innerHTML = h;
  })();
  const gInd = $('#gInd'), gFill = $('#gFill');
  let angAtual = 0;
  function pintaAngulo(a) {
    gInd.setAttribute('transform', `rotate(${f2(a)} ${CX} ${CY})`);
    gFill.setAttribute('d', Math.abs(a) < 0.4 ? '' : arco(R, 0, a));
  }

  /* ---------- cabeçote (SVG) ---------- */
  const XS = [0, 1, 2, 3, 4, 5].map((i) => 180 + (i - 2.5) * 13.5);
  const PEG = [{ x: 62, y: 168, px: 128 }, { x: 62, y: 112, px: 128 }, { x: 62, y: 56, px: 128 },
    { x: 298, y: 56, px: 232 }, { x: 298, y: 112, px: 232 }, { x: 298, y: 168, px: 232 }];
  const LARG = [2.6, 2.1, 1.7, 1.3, 1, .8];
  function montaCabecote() {
    let h = `<defs><linearGradient id="hMad" x1="0" x2="1"><stop offset="0" stop-color="#1b1714"/><stop offset=".5" stop-color="#262019"/><stop offset="1" stop-color="#1b1714"/></linearGradient></defs>`;
    h += `<rect class="h-braco" x="136" y="204" width="88" height="62"/>`;
    h += `<path class="h-corpo" d="M136 210C136 188 118 170 116 140L112 46Q112 14 142 12L218 12Q248 14 248 46L244 140C242 170 224 188 224 210Z"/>`;
    h += `<rect class="h-pestana" x="134" y="206" width="92" height="5" rx="2"/>`;
    cordas.forEach((c, i) => {
      const p = PEG[i], x = XS[i], d = `M${p.px} ${p.y}L${x} 206L${x} 262`;
      h += `<g class="cd" data-i="${i}"><path class="h-corda" stroke-width="${LARG[i]}" d="${d}"/><path class="h-vib" stroke-width="${LARG[i] + 2}" d="${d}"/></g>`;
    });
    cordas.forEach((c, i) => {
      const p = PEG[i], nomeAria = `${c.num}ª corda, ${c.n}${c.o}`;
      h += `<g class="peg" data-i="${i}" tabindex="0" role="button" aria-label="${nomeAria}. Tocar nota de referência">`
        + `<line class="h-eixo" x1="${p.x + (p.x < 180 ? 20 : -20)}" y1="${p.y}" x2="${p.px}" y2="${p.y}"/><circle class="h-poste" cx="${p.px}" cy="${p.y}" r="5.5"/>`
        + `<circle class="p-aura" cx="${p.x}" cy="${p.y}" r="27"/><circle class="p-bot" cx="${p.x}" cy="${p.y}" r="25"/><circle class="p-brilho" cx="${p.x}" cy="${p.y}" r="21"/>`
        + `<text class="p-n" x="${p.x}" y="${p.y + 2}">${c.n}</text><text class="p-c" x="${p.x}" y="${p.y + 15}">${c.num}ª</text>`
        + `<g class="p-ok"><circle cx="${p.x + (p.x < 180 ? 20 : -20)}" cy="${p.y - 19}" r="9" fill="#4ee08a"/><path d="M${p.x + (p.x < 180 ? 16 : -24)} ${p.y - 19}l3 3.2 6-6.4" fill="none" stroke="#06210f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`
        + `<circle cx="${p.x}" cy="${p.y}" r="29" fill="transparent"/></g>`;
    });
    $('#hSvg').innerHTML = h;
  }

  /* ---------- áudio: microfone ---------- */
  let ctx = null, stream = null, an = null, buf = null, raf = 0, ligado = false, quis = false;
  let wake = null;
  const el = { card: $('#card'), nota: $('#nota'), sub: $('#sub'), cents: $('#cents'), status: $('#status'), mic: $('#mic'), micTxt: $('#micTxt'), erro: $('#erro'), hist: $('#hist'), cab: $('#cab') };
  const niv = [...document.querySelectorAll('#nivel i')];

  function mostraErro(msg) { el.erro.textContent = msg; el.erro.hidden = !msg; }
  function pegaCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  async function ligar() {
    mostraErro('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mostraErro('Este navegador não liberou o microfone. Abra o app por uma conexão segura (https) em um navegador atualizado.'); return;
    }
    try {
      const c = pegaCtx();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      const src = c.createMediaStreamSource(stream), hp = c.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 45; hp.Q.value = 0.6;
      an = c.createAnalyser(); an.fftSize = N_FFT; an.smoothingTimeConstant = 0;
      src.connect(hp); hp.connect(an);                 // não liga na saída: sem microfonia
      buf = new Float32Array(N_FFT);
      ligado = quis = true; zera();
      try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {}
      if (window.Diario) Diario.ativo(true);
      atualizaUI(); raf = requestAnimationFrame(tick);
    } catch (e) {
      ligado = false;
      mostraErro(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
        ? 'O acesso ao microfone está bloqueado. Permita o microfone para este site (ícone de cadeado na barra de endereço; no iPhone: Ajustes › Safari › Microfone) e toque de novo.'
        : e && e.name === 'NotFoundError' ? 'Nenhum microfone foi encontrado neste aparelho.' : 'Não foi possível abrir o microfone. Feche outros apps que o estejam usando e tente de novo.');
      atualizaUI();
    }
  }
  function desligar(manual) {
    if (manual) quis = false;
    ligado = false; cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; an = null;
    if (wake) { wake.release().catch(() => {}); wake = null; }
    if (window.Diario) Diario.ativo(false);
    zera(); atualizaUI(); renderTudo(performance.now());
  }
  el.mic.addEventListener('click', () => (ligado ? desligar(true) : ligar()));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ligado) desligar(false);
    else if (!document.hidden && quis && !ligado) ligar();
  });

  /* ---------- acompanhamento da altura ---------- */
  let rec = [], sm = null, ult = 0, ultDet = 0, nivel = 0, mudoAte = 0, afinado = false, desde = [], hist = [];
  const mediana = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  function zera() { rec = []; sm = null; ult = 0; afinado = false; desde = []; hist = []; angAtual = 0; nivel = 0; feitas.fill(false); }
  function aceita(lf, now) {
    rec.push(lf); if (rec.length > 3) rec.shift();
    if (rec.length < 3) return;
    const med = mediana(rec), juntos = Math.max(...rec) - Math.min(...rec) < 30;
    if (sm === null || now - ult > 800) { if (juntos) { sm = med; ult = now; } }
    else if (Math.abs(med - sm) < 35) { sm += 0.45 * (med - sm); ult = now; }
    else if (juntos) { sm = med; ult = now; }
  }
  function processa(now) {
    const r = Pitch.detect(buf, ctx.sampleRate);
    nivel = nivel * 0.6 + r.rms * 0.4;
    if (now < mudoAte) { hist.push(NaN); return; }      // tocando a nota de referência: ignora o microfone
    if (r.f > 0) aceita(1200 * Math.log2(r.f / S.a4), now);
    else if (now - ult > 250) rec = [];
    if (sm !== null && now - ult > 1400) { sm = null; rec = []; afinado = false; }
    hist.push(sm !== null && now - ult < 300 ? Math.max(-50, Math.min(50, modelo(now).cents)) : NaN);
    if (hist.length > 160) hist.shift();
  }
  /* o que mostrar agora: nota-alvo, oitava e desvio em centésimos */
  function modelo(now) {
    if (sm === null) return null;
    const f = S.a4 * Math.pow(2, sm / 1200), age = now - ult;
    if (S.modo === 'cromatico') { const n = Pitch.notaMaisProxima(f, S.a4); return { nome: n.nome, oit: n.oit, cents: n.cents, idx: -1, age }; }
    const cand = S.modo === 'manual' ? [alvo] : cordas.map((_, i) => i);
    let b = -1, bs = 1e9, bc = 0;
    cand.forEach((i) => {
      const raw = 1200 * Math.log2(f / Pitch.midiToFreq(cordas[i].midi, S.a4)), fold = raw - 1200 * Math.round(raw / 1200);
      const sc = Math.abs(fold) + 0.002 * Math.abs(raw);   // desempata oitavas pela mais próxima
      if (sc < bs) { bs = sc; b = i; bc = fold; }
    });
    return { nome: cordas[b].n, oit: cordas[b].o, cents: bc, idx: b, age };
  }

  /* ---------- desenho ---------- */
  const ultimo = {};
  const set = (k, v, fn) => { if (ultimo[k] !== v) { ultimo[k] = v; fn(v); } };
  const fmtC = (c) => { const r = Math.round(c); return (r < 0 ? '−' : r > 0 ? '+' : '') + Math.abs(r) + ' ¢'; };
  const notaHtml = (n, oit) => { const L = n[0], ac = n.slice(1); return `${L}${ac ? `<sup>${ac}</sup>` : ''}${oit !== undefined ? `<sub>${oit}</sub>` : ''}`; };
  let ultTxt = 0, centsTxt = 0;

  function renderTudo(now, dt) {
    const m = ligado ? modelo(now) : null;
    const vivo = m && m.age < 1400;
    let estado = 'off';
    if (ligado) estado = 'idle';
    if (vivo) {
      const a = Math.abs(m.cents);
      afinado = afinado ? a <= TOL_SAI : a <= TOL;
      estado = afinado ? 'ok' : a <= 12 ? 'mid' : 'far';
    } else afinado = false;

    // ponteiro (suavizado)
    const alvoAng = vivo ? ang(m.cents) : 0, k = 1 - Math.exp(-(dt || 16) / 70);
    angAtual += (alvoAng - angAtual) * k; if (Math.abs(alvoAng - angAtual) < 0.02) angAtual = alvoAng;
    pintaAngulo(angAtual);

    set('s', estado, (v) => { el.card.dataset.s = v; });
    set('seco', !!(vivo && m.age > 600), (v) => el.card.classList.toggle('seco', v));

    // textos
    if (vivo) {
      set('nota', m.nome + m.oit, () => { el.nota.innerHTML = notaHtml(m.nome, m.oit); });
      set('sub', Pitch.solfejo(m.nome) + (m.idx >= 0 ? ` · ${cordas[m.idx].num}ª corda` : ''), (v) => { el.sub.textContent = v; });
      if (now - ultTxt > 90) { ultTxt = now; centsTxt = m.cents; }
      set('cents', fmtC(centsTxt), (v) => { el.cents.textContent = v; });
      const c = m.cents;
      set('st', afinado ? 'ok' : c < 0 ? 'g' : 'a', (v) => {
        el.status.innerHTML = v === 'ok' ? 'Afinado' : v === 'g' ? '↑ Aperte a corda <small>está grave</small>' : '↓ Afrouxe a corda <small>está aguda</small>';
      });
    } else {
      let nt = '–', sb = 'microfone desligado', st = 'Ative o microfone para começar';
      if (ligado) {
        sb = 'ouvindo…';
        if (S.modo === 'manual') { nt = notaHtml(cordas[alvo].n, cordas[alvo].o); st = `Toque a ${cordas[alvo].num}ª corda`; sb = Pitch.solfejo(cordas[alvo].n) + ` · ${cordas[alvo].num}ª corda`; }
        else st = S.modo === 'auto' ? 'Toque uma corda' : 'Toque uma nota';
      }
      set('nota', nt, (v) => { el.nota.innerHTML = v; });
      set('sub', sb, (v) => { el.sub.textContent = v; });
      set('cents', '', () => { el.cents.innerHTML = '&nbsp;'; });
      set('st', st, (v) => { el.status.textContent = v; });
    }

    // cabeçote: alvo, vibração e corda concluída
    const idx = vivo ? m.idx : -1, tm = performance.now();
    cordas.forEach((_, i) => {
      if (vivo && idx === i) {
        if (afinado && m.age < 300) { desde[i] = desde[i] || tm; if (!feitas[i] && tm - desde[i] > 550) { feitas[i] = true; if (navigator.vibrate) navigator.vibrate(25); } }
        else desde[i] = 0;
        if (Math.abs(m.cents) > 8) feitas[i] = false;
      } else desde[i] = 0;
    });
    pegas.forEach((g, i) => {
      const ehAlvo = S.modo === 'manual' ? i === alvo : (vivo && idx === i && S.modo === 'auto');
      set('p' + i + 'a', ehAlvo, (v) => g.classList.toggle('alvo', v));
      set('p' + i + 'o', feitas[i], (v) => g.classList.toggle('ok', v));
      set('c' + i + 'a', ehAlvo, (v) => cds[i].classList.toggle('alvo', v));
      set('c' + i + 'o', feitas[i], (v) => cds[i].classList.toggle('ok', v));
      set('c' + i + 'v', !!(vivo && idx === i && m.age < 500), (v) => cds[i].classList.toggle('vibra', v));
    });
    const todos = feitas.every(Boolean);
    set('todos', todos, (v) => { el.cab.classList.toggle('todos', v); $('#dica').textContent = v ? 'Tudo afinado. Bom treino!' : DICA; });

    // nível do microfone
    const lv = ligado ? Math.max(0, Math.min(niv.length, Math.round(Math.log10(Math.max(nivel, 1e-4) / 0.002) / Math.log10(100) * niv.length))) : 0;
    niv.forEach((b, i) => b.classList.toggle('l', i < lv));
  }

  /* histórico (últimos ~5 s) */
  function desenhaHist() {
    const cv = el.hist, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const y = (c) => h / 2 - (c / 50) * (h / 2 - 5);
    g.fillStyle = 'rgba(78,224,138,.16)'; g.fillRect(0, y(TOL), w, y(-TOL) - y(TOL));
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    const n = 160, dx = w / (n - 1), off = n - hist.length;
    g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round';
    for (let i = 1; i < hist.length; i++) {
      const a = hist[i - 1], b = hist[i]; if (isNaN(a) || isNaN(b)) continue;
      g.strokeStyle = Math.abs(b) <= TOL ? '#4ee08a' : Math.abs(b) <= 12 ? '#ffb02e' : '#ff6a4d';
      g.beginPath(); g.moveTo((off + i - 1) * dx, y(a)); g.lineTo((off + i) * dx, y(b)); g.stroke();
    }
  }

  let tAnt = 0;
  function tick(now) {
    if (!ligado) return;
    raf = requestAnimationFrame(tick);
    const dt = now - tAnt; tAnt = now;
    an.getFloatTimeDomainData(buf);
    if (now - ultDet >= 33) { ultDet = now; processa(now); desenhaHist(); }
    renderTudo(now, dt);
  }

  /* ---------- nota de referência (osciladores: afinação exata, sem depender de bibliotecas) ---------- */
  let refAtual = null;
  function paraRef() {
    if (!refAtual) return;
    const { g, osc, i } = refAtual, t = ctx.currentTime;
    try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.03); osc.forEach((o) => o.stop(t + 0.2)); } catch (e) {}
    pegas[i] && pegas[i].classList.remove('toca');
    clearTimeout(refAtual.timer); refAtual = null; mudoAte = performance.now() + 250;
  }
  function tocaRef(i) {
    const c = pegaCtx(), f = Pitch.midiToFreq(cordas[i].midi, S.a4), era = refAtual && refAtual.i === i;
    paraRef(); if (era) return;
    const DUR = 2.6, t = c.currentTime, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = Math.min(5000, f * 10);
    const pesos = f < 160 ? [1, .9, .6, .35, .2] : [1, .5, .25, .12, .06];
    const osc = pesos.map((a, k) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * (k + 1); og.gain.value = a * 0.16; o.connect(og); og.connect(lp); o.start(t); o.stop(t + DUR + 0.1); return o; });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.55, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + DUR);
    lp.connect(g); g.connect(c.destination);
    pegas[i].classList.add('toca');
    const timer = setTimeout(() => { if (refAtual && refAtual.i === i) paraRef(); }, DUR * 1000);
    refAtual = { g, osc, i, timer };
    mudoAte = performance.now() + DUR * 1000 + 250;
  }

  /* ---------- interface ---------- */
  let pegas = [], cds = [];
  const DICA = 'Toque numa tarraxa para ouvir a nota de referência.';
  function montaTudo() {
    cordas = cordasDe(afinAtual()); alvo = Math.min(alvo, 5);
    montaCabecote();
    pegas = [...document.querySelectorAll('#hSvg .peg')]; cds = [...document.querySelectorAll('#hSvg .cd')];
    pegas.forEach((g) => {
      const i = +g.dataset.i, ativa = () => { if (S.modo === 'manual') { alvo = i; sm = null; rec = []; } tocaRef(i); renderTudo(performance.now()); };
      g.addEventListener('click', ativa);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ativa(); } });
    });
    Object.keys(ultimo).forEach((k) => delete ultimo[k]);
    $('#afinNome').textContent = afinAtual().nome;
    $('#afinNotas').textContent = afinAtual().n.map((t) => t.slice(0, -1)).join(' ');
    $('#a4Txt').textContent = S.a4;
  }
  function atualizaUI() {
    el.mic.classList.toggle('on', ligado);
    el.micTxt.textContent = ligado ? 'Parar microfone' : 'Ativar microfone';
    document.querySelectorAll('#modos button').forEach((b) => b.setAttribute('aria-selected', b.dataset.modo === S.modo));
    $('#dica').textContent = DICA;
    Object.keys(ultimo).forEach((k) => delete ultimo[k]);
  }
  document.querySelectorAll('#modos button').forEach((b) => b.addEventListener('click', () => {
    S.modo = b.dataset.modo; salvar(); sm = null; rec = []; afinado = false; atualizaUI(); renderTudo(performance.now());
  }));

  /* folha de ajustes: afinação e Lá de referência */
  const CORES = ['#ff9437', '#35e0ff'];
  function abreFolha() {
    const fundo = document.createElement('div'); fundo.className = 'afn-fundo';
    const grupos = [...new Set(AFIN.map((a) => a.g))];
    fundo.innerHTML = `<div class="afn-folha" role="dialog" aria-modal="true" aria-label="Afinação"><div class="afn-topo"><b>Afinação</b><button type="button" class="afn-x" aria-label="Fechar">✕</button></div><div class="afn-corpo">`
      + grupos.map((g, gi) => `<h4 style="--c:${CORES[gi % 2]}">${g}</h4>` + AFIN.filter((a) => a.g === g).map((a) => `<button type="button" class="afn-item${a.id === S.afin ? ' on' : ''}" style="--c:${CORES[gi % 2]}" data-id="${a.id}"><b>${a.nome}</b><span>${a.n.map((t) => `<i>${t.slice(0, -1)}</i>`).join('')}</span></button>`).join('')).join('')
      + `<h4 style="--c:#b88cff">Lá de referência</h4><div class="afn-ajuste"><div><b>Lá central</b><small>Padrão: 440 Hz</small></div><div class="afn-step"><button type="button" data-d="-1" aria-label="Diminuir 1 Hz">−</button><output id="a4Out">${S.a4}</output><button type="button" data-d="1" aria-label="Aumentar 1 Hz">+</button></div></div>`
      + `<button type="button" class="afn-reset" id="a4Reset">Voltar para 440 Hz</button></div></div>`;
    const fechar = () => { fundo.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', tecla); $('#btnAfin').focus(); };
    const tecla = (e) => { if (e.key === 'Escape') fechar(); };
    const mudaA4 = (v) => { S.a4 = Math.min(466, Math.max(415, v)); fundo.querySelector('#a4Out').textContent = S.a4; $('#a4Txt').textContent = S.a4; salvar(); sm = null; rec = []; };
    fundo.addEventListener('click', (e) => {
      const it = e.target.closest('.afn-item'), st = e.target.closest('.afn-step button');
      if (it) { S.afin = it.dataset.id; salvar(); paraRef(); feitas.fill(false); sm = null; rec = []; montaTudo(); atualizaUI(); renderTudo(performance.now()); fechar(); }
      else if (st) mudaA4(S.a4 + +st.dataset.d);
      else if (e.target.id === 'a4Reset') mudaA4(440);
      else if (e.target === fundo || e.target.closest('.afn-x')) fechar();
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(fundo); document.body.style.overflow = 'hidden';
    (fundo.querySelector('.afn-item.on') || fundo.querySelector('.afn-x')).focus();
  }
  $('#btnAfin').addEventListener('click', abreFolha);

  montaTudo(); atualizaUI(); pintaAngulo(0); renderTudo(performance.now());
  window.__afinador = { S, get ligado() { return ligado; } };
})();
