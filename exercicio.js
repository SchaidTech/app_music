/* Player do exercício do Desafio 365: palco 3D + tab rolando + áudio (relógio do Tone.js). */
(async () => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEY = 'appMusica.exercicio.v2';
  const dia = parseInt(new URLSearchParams(location.search).get('dia'), 10) || 1;
  const O = { vel: 0.6, loop: false, cont: true, met: false, can: false, mao: false, fonte: 0 };
  try { Object.assign(O, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) {} };
  const aviso = (t) => { $('aviso').textContent = t; $('aviso').hidden = !t; };
  const NN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

  let J;
  try { J = await Desafio.carregaDia(dia); } catch (e) {
    $('exEyebrow').textContent = `Dia ${dia}`; $('exTitulo').textContent = 'Exercício ainda não disponível';
    aviso('Este exercício ainda não foi adicionado ao app. Volte ao desafio e escolha outro dia.'); ['play', 'reinicia', 'loop', 'concluir'].forEach((id) => { $(id).disabled = true; }); return;
  }
  $('exEyebrow').textContent = `Dia ${J.dia} de 365 · nível ${J.nivel}`; $('exTitulo').textContent = J.titulo; document.title = `Dia ${J.dia} · ${J.titulo}`;
  $('baixarPdf').addEventListener('click', () => TabPDF.baixar(J));
  $('exDica').textContent = J.dica || '';
  $('exPassos').innerHTML = ['Na tablatura, P é pull-off (puxe o dedo sem palhetar) e S é slide (deslize até a casa seguinte sem soltar a corda).', 'Comece em 40% e só suba a velocidade quando conseguir tocar três vezes seguidas sem errar.', 'Cada pessoa encontra a digitação que funciona melhor para a sua mão: teste caminhos diferentes e escolha o mais confortável.', 'Mantenha os dedos curvados e perto das cordas. Use o metrônomo para fixar o ritmo.'].map((t) => `<li>${t}</li>`).join('');
  $('exCred').textContent = 'Laranja: toque agora. Azul: a próxima nota. A mão é opcional e mostra apenas uma forma possível de tocar.';

  /* ---------- dados ---------- */
  const base = Dedilhado.dedilhar(J.notas), bpb = J.compassos[0] ? J.compassos[0].tempos : 4;
  let rel, notas, clicks, total, contSeg, palco = null;
  function prepara() {
    rel = Dedilhado.criaRelogio(J.tempos, O.vel);
    notas = base.map((n) => Object.assign({}, n, { ts: rel.paraSeg(n.t), te: rel.paraSeg(n.t + n.d) }));
    const spb0 = 60 / (J.tempos[0].bpm * O.vel); contSeg = bpb * spb0; total = rel.paraSeg(J.duracaoBeats) + 0.5;
    clicks = []; for (let k = -bpb; k < J.duracaoBeats; k++) clicks.push({ t: k < 0 ? k * spb0 : rel.paraSeg(k), forte: ((k % bpb) + bpb) % bpb === 0, contagem: k < 0 });
    if (palco) palco.definirNotas(notas);
  }

  /* ---------- palco 3D ---------- */
  function criaPalco() {
    if (palco) palco.destruir(); palco = null; $('cena').innerHTML = '';
    try { if (typeof THREE === 'undefined') throw new Error('sem three'); palco = Palco3D.criar($('cena'), { canhoto: O.can, mao: O.mao }); palco.definirNotas(notas); aviso(''); }
    catch (e) { aviso('Não consegui carregar a visualização 3D. Conecte-se à internet uma vez para baixar os recursos, ou tente outro navegador.'); }
  }
  prepara(); criaPalco();
  new ResizeObserver(() => { if (palco) palco.redimensiona(); }).observe($('cena'));

  /* ---------- áudio ---------- */
  let guit = null, clk = null;
  async function audio() { if (guit) return; await Tone.start(); guit = Violao.create(); clk = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.01 }, volume: -16 }).toDestination(); }
  const nomeMidi = (m) => Tone.Frequency(m, 'midi').toNote();

  /* ---------- relógio ---------- */
  let tocando = false, tPos = 0, t0 = 0, iN = 0, iC = 0, pump = 0;
  const agora = () => (tocando ? Tone.now() - t0 : tPos);
  const zera = (t) => { iN = 0; iC = 0; while (iN < notas.length && notas[iN].ts < t - 0.01) iN++; while (iC < clicks.length && clicks[iC].t < t - 0.01) iC++; };
  async function toca() {
    await audio(); if (tPos >= total - 0.05 || tPos === 0) tPos = O.cont ? -contSeg : 0;
    t0 = Tone.now() - tPos; zera(tPos); tocando = true; if (window.Diario) Diario.ativo(true); botao();
    clearInterval(pump); pump = setInterval(agenda, 30);
  }
  function para(fim) { if (tocando) tPos = agora(); tocando = false; clearInterval(pump); if (window.Diario) Diario.ativo(false); if (fim) tPos = 0; botao(); }
  function agenda() {
    if (!tocando) return; const t = agora(), nowA = Tone.now();
    while (iN < notas.length && notas[iN].ts <= t + 0.25) { const n = notas[iN++]; const at = nowA + (n.ts - t); const solta = J.afinacao[6 - n.c], ant = notas[iN - 2];
      if (at >= nowA - 0.02) {
        if (n.lig === 's' && ant) { const passos = Math.abs(n.f - ant.f), dir = Math.sign(n.f - ant.f), dur = (ant.te - ant.ts) * 0.7; for (let k = 1; k <= passos; k++) guit.suave(nomeMidi(solta + ant.f + dir * k), Math.max(at - dur + dur * k / passos, nowA)); }
        else guit[n.lig || n.tap ? 'suave' : 'triggerAttackRelease'](nomeMidi(solta + n.f), n.lig || n.tap ? Math.max(at, nowA) : '8n', Math.max(at, nowA));
      } }
    while (iC < clicks.length && clicks[iC].t <= t + 0.25) { const c = clicks[iC++]; if ((c.contagem && O.cont) || (!c.contagem && O.met)) { const at = nowA + (c.t - t); if (at >= nowA - 0.02) clk.triggerAttackRelease(c.forte ? 1400 : 1000, 0.03, Math.max(at, nowA)); } }
  }
  function botao() { $('play').classList.toggle('on', tocando); $('play').setAttribute('aria-label', tocando ? 'Pausar' : 'Tocar'); $('icoPlay').innerHTML = tocando ? '<rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>' : '<path d="M8 5l11 7-11 7z"/>'; }
  $('play').addEventListener('click', () => (tocando ? para() : toca()));
  $('reinicia').addEventListener('click', () => { const era = tocando; para(true); if (era) toca(); });
  $('loop').addEventListener('click', () => { O.loop = !O.loop; $('loop').setAttribute('aria-pressed', O.loop); salva(); });

  /* ---------- tira de tablatura ---------- */
  const cv = $('tira'), g = cv.getContext('2d');
  const letras = J.afinacao.slice().reverse().map((m) => NN[m % 12]);
  const FONTES = ['Outfit', 'Jost', 'Barlow Semi Condensed'];
  if (!FONTES[O.fonte]) O.fonte = 0;
  let FONTE;
  function usaFonte() {
    const f = FONTES[O.fonte]; FONTE = `"${f}", system-ui, sans-serif`; $('optFonte').textContent = `Números: ${f.replace(' Semi Condensed', '')}`;
    if (document.fonts) [500, 700].forEach((p) => document.fonts.load(`${p} 16px "${f}"`));
  }
  usaFonte();
  $('optFonte').addEventListener('click', () => { O.fonte = (O.fonte + 1) % FONTES.length; salva(); usaFonte(); });
  function tira(t) {
    const dpr = Math.min((window.devicePixelRatio || 1) * ((window.visualViewport && window.visualViewport.scale) || 1), 6), W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const px = Math.round(W * 0.24), pps = 280, top = 26, gap = (H - 40) / 5, yS = (c) => top + (c - 1) * gap, x0 = 32;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '500 11px ' + FONTE; g.lineWidth = 1;
    for (let c = 1; c <= 6; c++) {
      g.strokeStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x0, yS(c) + 0.5); g.lineTo(W - 10, yS(c) + 0.5); g.stroke();
      g.fillStyle = 'rgba(214,218,214,.55)'; g.fillText(c === 1 ? letras[0].toLowerCase() : letras[c - 1], 16, yS(c) + 0.5);
    }
    g.strokeStyle = 'rgba(255,255,255,.09)';
    J.compassos.forEach((m) => { const x = px + (rel.paraSeg(m.inicio) - t) * pps - 10; if (x > x0 && x < W - 10) { g.beginPath(); g.moveTo(x, yS(1)); g.lineTo(x, yS(6)); g.stroke(); } });
    // cursor fino
    g.strokeStyle = 'rgba(190,255,222,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, 6); g.lineTo(px, H - 6); g.stroke();
    // números direto sobre a corda (a linha "abre" para eles)
    const ini = t - px / pps, fim = t + (W - px) / pps;
    for (const n of notas) {
      if (n.te < ini - 0.2) continue; if (n.ts > fim) break;
      const x = px + (n.ts - t) * pps; if (x < x0 + 8 || x > W - 8) continue;
      const seguinte = n.ts > t && !notas.some((o) => o.ts > t && o.ts < n.ts - 1e-3);
      const y = yS(n.c) + 0.5, ativa = n.ts <= t && t < n.te, passou = n.te <= t, txt = String(n.f);
      const borda = Math.max(0, Math.min(1, (x - x0) / 28, (W - 8 - x) / 48));       // some suavemente nas bordas
      g.font = (ativa ? '700 19px ' : '500 16px ') + FONTE;
      const lw = g.measureText(txt).width;
      g.clearRect(x - lw / 2 - 2.5, y - 9, lw + 5, 18);
      g.globalAlpha = borda * (passou ? 0.32 : 1);
      g.fillStyle = ativa ? '#ffb020' : seguinte ? '#38d6ff' : '#f1f0ea';
      if (ativa) { g.shadowColor = 'rgba(255,176,32,.9)'; g.shadowBlur = 12; }
      g.fillText(txt, x, y + 0.5);
      g.shadowBlur = 0; g.globalAlpha = 1;
    }
    notas.forEach((n) => { const x = px + (n.ts - t) * pps; if (!n.vib || x < x0 + 8 || x > W - 40) return; g.strokeStyle = '#b9b4a6'; g.beginPath(); for (let k = 0; k <= 28; k += 2) g.lineTo(x + k - 4, yS(n.c) - 13 + (k % 4 ? -3 : 0)); g.stroke(); });
    g.textAlign = 'center'; notas.forEach((n) => { const x = px + (n.ts - t) * pps; if (!n.tap || x < x0 + 8 || x > W - 8) return; g.font = '700 10px ' + FONTE; g.fillStyle = '#c77dff'; g.fillText('T', x, yS(n.c) - 13); });
    // ligados: arco com P (pull-off), H (hammer-on) ou S (slide, com traço)
    g.font = '700 9px ' + FONTE; g.lineWidth = 1.3;
    for (let i = 1; i < notas.length; i++) {
      const n = notas[i], a = notas[i - 1]; if (!n.lig || a.c !== n.c) continue;
      const x1 = px + (a.ts - t) * pps, x2 = px + (n.ts - t) * pps; if (x1 < x0 + 8 || x2 > W - 8) continue;
      const y = yS(n.c) - 10, m = (x1 + x2) / 2;
      g.globalAlpha = n.te <= t ? 0.35 : 1; g.strokeStyle = g.fillStyle = '#b9b4a6';
      g.beginPath(); g.moveTo(x1, y); g.quadraticCurveTo(m, y - 9, x2, y); g.stroke(); g.fillText(n.lig.toUpperCase(), m, y - 10);
      if (n.lig === 's') { const d = n.f < a.f ? 4 : -4; g.beginPath(); g.moveTo(m - 4, y + 10 - d); g.lineTo(m + 3, y + 10 + d); g.stroke(); }
      g.globalAlpha = 1;
    }
  }

  /* ---------- laço de desenho ---------- */
  let ant = performance.now();
  function quadro(agoraMs) {
    requestAnimationFrame(quadro); const dt = (agoraMs - ant) / 1000; ant = agoraMs;
    let t = agora();
    if (tocando && t >= total) { if (O.loop) { t0 += total + (O.cont ? 0 : 0.0); t = agora(); zera(t); } else { para(true); t = 0; } }
    if (palco) palco.quadro(Math.max(t, -0.5), dt);
    tira(t);
    const beat = rel.paraBeat(Math.max(0, t)), seg = J.tempos.filter((x) => x.beat <= beat).pop() || J.tempos[0];
    $('hudBpm').textContent = `${Math.round(seg.bpm * O.vel)} BPM · ${Math.round(O.vel * 100)}%`;
    const comp = Math.min(J.compassos.length, Math.max(1, J.compassos.filter((m) => m.inicio <= beat + 1e-6).length));
    $('hudPos').textContent = t < 0 ? 'Contagem' : `Compasso ${comp}/${J.compassos.length}`;
    if (tocando && t < 0 && O.cont) { const n = Math.floor((t + contSeg) / (contSeg / bpb)) + 1; $('contagem').hidden = false; $('contagem').textContent = Math.min(bpb, Math.max(1, n)); } else $('contagem').hidden = true;
  }
  requestAnimationFrame(quadro);

  /* ---------- opções ---------- */
  const marca = () => {
    document.querySelectorAll('#vel button').forEach((b) => b.classList.toggle('on', +b.dataset.v === O.vel));
    $('loop').setAttribute('aria-pressed', O.loop); $('optCont').setAttribute('aria-pressed', O.cont); $('optMet').setAttribute('aria-pressed', O.met); $('optCan').setAttribute('aria-pressed', O.can); $('optMao').setAttribute('aria-pressed', O.mao);
  };
  document.querySelectorAll('#vel button').forEach((b) => b.addEventListener('click', () => {
    const t = agora(), beat = t > 0 ? rel.paraBeat(t) : 0, era = tocando; if (era) para();
    O.vel = +b.dataset.v; salva(); prepara(); tPos = beat > 0 ? rel.paraSeg(beat) : 0; marca(); if (era) toca();
  }));
  $('optCont').addEventListener('click', () => { O.cont = !O.cont; salva(); marca(); });
  $('optMet').addEventListener('click', () => { O.met = !O.met; salva(); marca(); });
  $('optMao').addEventListener('click', () => { O.mao = !O.mao; salva(); marca(); if (palco) palco.mostrarMao(O.mao); });
  $('optCan').addEventListener('click', () => { O.can = !O.can; salva(); marca(); criaPalco(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && tocando) para(); });
  marca();

  /* ---------- concluir ---------- */
  function estadoConcluir() {
    const f = Desafio.feito(dia); $('concluir').textContent = f ? 'Desafio concluído (toque para desfazer)' : 'Concluir o desafio de hoje';
    $('exFim').hidden = !f; if (f) $('exFim').textContent = dia < 365 ? `Muito bem! Volte amanhã para o dia ${dia + 1}.` : 'Você terminou os 365 dias!';
  }
  $('concluir').addEventListener('click', () => { if (Desafio.feito(dia)) Desafio.marca(dia, false); else { if (!Desafio.iniciado()) Desafio.comecar(); Desafio.marca(dia); } estadoConcluir(); });
  estadoConcluir();
  window.__ex = { J, get notas() { return notas; }, toca, para, O };
})();
