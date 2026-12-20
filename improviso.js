/* Improviso: banda (bateria, baixo, violão) em cima da progressão + braço com a escala sugerida.
   Motor (Banda) separado da interface para poder ser testado com Tone.Offline. */
const Banda = (() => {
  const OPEN = [40, 45, 50, 55, 59, 64];
  const nm = (m) => Tone.Frequency(m, 'midi').toNote();
  const h8 = (a, b) => { const o = {}; for (let s = 0; s < 16; s += 2) o[s] = s % 4 === 0 ? a : b; return o; };
  /* padrões por passo da grade (16 = semicolcheias, 12 = tercinas de colcheia) */
  const ESTILOS = {
    rock: { nome: 'Rock', bpm: 100, grid: 16, kick: { 0: 1, 8: 1, 10: .6 }, snare: { 4: 1, 12: 1 }, hat: h8(.7, .4), bass: { 0: 'r', 2: 'r', 4: 'r', 6: 'r', 8: 'r', 10: 'r', 12: 'r', 14: '5' }, bassPassos: 2, comp: { 0: 'D', 4: 'D', 6: 'U', 8: 'D', 12: 'D', 14: 'U' } },
    balada: { nome: 'Balada', bpm: 72, grid: 16, kick: { 0: .9, 10: .6 }, snare: { 8: .7 }, hat: { 0: .35, 4: .3, 8: .35, 12: .3 }, bass: { 0: 'r', 8: '5', 12: 'r' }, bassPassos: 6, comp: { 0: 'B', 2: 3, 4: 4, 6: 5, 8: 4, 10: 3, 12: 4, 14: 5 } },
    blues: { nome: 'Blues', bpm: 84, grid: 12, kick: { 0: 1, 6: .8 }, snare: { 3: 1, 9: 1 }, hat: { 0: .6, 2: .35, 3: .6, 5: .35, 6: .6, 8: .35, 9: .6, 11: .35 }, bass: { 0: 'r', 2: '3', 3: '5', 5: '6', 6: '7', 8: '6', 9: '5', 11: '3' }, bassPassos: 2, comp: { 0: 'D', 3: 'S', 6: 'D', 9: 'S' } },
    bossa: { nome: 'Bossa nova', bpm: 96, grid: 16, kick: { 0: .8, 8: .8 }, rim: { 0: .7, 3: .7, 6: .7, 10: .7, 13: .7 }, hat: h8(.3, .2), bass: { 0: 'r', 6: '5', 8: 'r', 14: '5' }, bassPassos: 3, comp: { 3: 'S', 6: 'S', 10: 'S', 13: 'S' } },
    reggae: { nome: 'Reggae', bpm: 80, grid: 16, kick: { 8: 1 }, rim: { 8: .8 }, hat: h8(.5, .4), bass: { 0: 'r', 6: 'r', 8: '5', 10: 'r' }, bassPassos: 3, comp: { 2: 'S', 6: 'S', 10: 'S', 14: 'S' } },
  };

  let I = null, evento = 0, n = 0, slots = [], cfg = { estilo: 'rock', bpm: 100, cnt: true, vol: { d: 70, b: 80, g: 85 } }, ui = null, rodando = false;
  const db = (v) => (v <= 0 ? -Infinity : -36 * (1 - v / 100));

  function monta() {
    if (I) return I;
    const vD = new Tone.Volume(db(cfg.vol.d)).toDestination(), vB = new Tone.Volume(db(cfg.vol.b)).toDestination(), vG = new Tone.Volume(db(cfg.vol.g)).toDestination();
    const kick = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 5, envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.1 } }).connect(vD);
    const snN = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 } }), snF = new Tone.Filter(1800, 'highpass'); snN.chain(snF, vD);
    const snT = new Tone.MembraneSynth({ pitchDecay: 0.012, octaves: 2, envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 } }).connect(vD);
    const hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.01 } }), hF = new Tone.Filter(7000, 'highpass'); hat.chain(hF, vD);
    const rim = new Tone.MembraneSynth({ pitchDecay: 0.004, octaves: 1, envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.02 } }).connect(vD);
    const bass = new Tone.MonoSynth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.006, decay: 0.3, sustain: 0.4, release: 0.2 }, filter: { Q: 1, type: 'lowpass', rolloff: -12 }, filterEnvelope: { attack: 0.005, decay: 0.2, sustain: 0.4, baseFrequency: 220, octaves: 2.2 } }).connect(vB);
    const guit = Violao.create(20, vG);
    return (I = { vD, vB, vG, kick, snN, snT, hat, rim, bass, guit });
  }
  const descarta = () => { I = null; };

  function nota(ac, tipo) {
    const base = 33 + ((ac.rootPc - 9 + 12) % 12), iv = Teoria.Q[ac.q].iv;
    return base + ({ r: 0, 3: iv[1], 5: iv[2], 6: 9, 7: 10, 8: 12 }[tipo] || 0);
  }
  function toque(tipo, ac, t) {
    const f = Voicing.frets(ac.rootPc, ac.q); if (!f) return;
    const ms = f.map((x, i) => (x == null ? null : OPEN[i] + x)).filter((x) => x !== null), todas = f.map((x, i) => (x == null ? null : OPEN[i] + x));
    let lista = [], gap = 0.022;
    if (tipo === 'D') lista = ms;
    else if (tipo === 'U') { lista = ms.slice(-4).reverse(); gap = 0.014; }
    else if (tipo === 'S') { lista = ms.slice(-3); gap = 0.008; }
    else if (tipo === 'B') lista = [ms[0]];
    else if (typeof tipo === 'number') lista = todas[tipo] != null ? [todas[tipo]] : [];
    lista.forEach((m, k) => I.guit.triggerAttackRelease(nm(m), '2n', t + k * gap));
  }

  function passo(time) {
    const est = ESTILOS[cfg.estilo], G = est.grid, per = G / 4, i = n++, comp = Math.floor(i / G), s = ((i % G) + G) % G;
    const seg = 60 / Tone.Transport.bpm.value / per;
    if (comp < 0) {                                   // contagem inicial: só o chimbal
      if (s % per === 0) I.hat.triggerAttackRelease(0.05, time, s === 0 ? 1 : 0.7);
      if (ui && s % per === 0) Tone.Draw.schedule(() => ui.contagem(s / per), time);
      return;
    }
    const slot = slots[comp % slots.length], ac = slot.ac;
    const v = (o) => (o && o[s]) || 0;
    if (v(est.kick)) I.kick.triggerAttackRelease('C1', 0.2, time, v(est.kick));
    if (v(est.snare)) { I.snN.triggerAttackRelease(0.14, time, v(est.snare)); I.snT.triggerAttackRelease('E3', 0.1, time, v(est.snare) * .5); }
    if (v(est.rim)) I.rim.triggerAttackRelease('A5', 0.04, time, v(est.rim));
    if (v(est.hat)) I.hat.triggerAttackRelease(0.04, time, v(est.hat));
    const b = est.bass[s]; if (b) I.bass.triggerAttackRelease(nm(nota(ac, b)), seg * est.bassPassos * 0.9, time, 0.9);
    const c = est.comp[s]; if (c !== undefined) toque(c, ac, time);
    if (ui && s % per === 0) { const beat = s / per, idx = slot.i, k = slot.k; Tone.Draw.schedule(() => ui.beat(comp, idx, beat, slot), time); }
  }

  function configura(o) {
    Object.assign(cfg, o); if (o.vol) cfg.vol = Object.assign({}, cfg.vol, o.vol);
    if (I) { I.vD.volume.value = db(cfg.vol.d); I.vB.volume.value = db(cfg.vol.b); I.vG.volume.value = db(cfg.vol.g); }
    if (rodando && o.bpm) Tone.Transport.bpm.rampTo(cfg.bpm, 0.15);
  }
  function defineAcordes(acs, mult) {
    slots = []; acs.forEach((a, i) => { for (let k = 0; k < (a.bars || 1) * mult; k++) slots.push({ ac: a, i, k, ultimo: k === (a.bars || 1) * mult - 1 }); });
  }
  async function inicia(callbacks) {
    await Tone.start(); monta(); ui = callbacks || null; parar(true);
    const G = ESTILOS[cfg.estilo].grid; n = cfg.cnt ? -G : 0;
    Tone.Transport.bpm.value = cfg.bpm; Tone.Transport.swing = 0;
    evento = Tone.Transport.scheduleRepeat(passo, G === 12 ? '8t' : '16n', 0);
    Tone.Transport.start('+0.1'); rodando = true;
  }
  function parar(silencio) {
    if (evento) { Tone.Transport.clear(evento); evento = 0; }
    Tone.Transport.stop(); Tone.Transport.cancel(0); rodando = false;
    if (I) { try { I.bass.triggerRelease(); } catch (e) {} }
  }
  return { ESTILOS, inicia, parar, configura, defineAcordes, monta, descarta, estaRodando: () => rodando };
})();

/* ---------- interface ---------- */
(() => {
  if (typeof document === 'undefined' || !document.getElementById('palco')) return;
  const $ = (id) => document.getElementById(id), T = Teoria, KEY = 'appMusica.improviso.v1';
  const S = { pc: 9, modo: 'menor', prog: 'menorPop', estilo: 'balada', bpm: 72, mult: 1, esc: 'tom', jan: null, rot: true, cnt: true, vol: { d: 70, b: 80, g: 85 } };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const q = new URLSearchParams(location.search);
  if (q.get('m') && ['maior', 'menor'].includes(q.get('m').replace('harmonica', 'menor'))) S.modo = q.get('m') === 'maior' ? 'maior' : 'menor';
  if (q.get('t')) { try { S.pc = T.parseNome(q.get('t')).pc; } catch (e) {} }
  if (q.get('p') && T.PROGRESSOES.some((p) => p.id === q.get('p'))) { S.prog = q.get('p'); const p = T.PROGRESSOES.find((x) => x.id === S.prog); S.estilo = p.estilo; S.bpm = Banda.ESTILOS[p.estilo].bpm; S.modo = p.modo; }
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const lista = () => (S.modo === 'maior' ? T.TONICAS_MAIOR : T.TONICAS_MENOR);
  const tomAtual = () => T.tom(lista().find((n) => T.parseNome(n).pc === S.pc) || lista()[0], S.modo);
  const progs = () => T.PROGRESSOES.filter((p) => p.modo === S.modo);
  const progAtual = () => progs().find((p) => p.id === S.prog) || progs()[0];
  const JANS = [['Braço todo', null], ['Casas 0–4', [0, 4]], ['3–7', [3, 7]], ['5–9', [5, 9]], ['7–11', [7, 11]], ['9–13', [9, 13]], ['12–15', [12, 15]]];
  let acs = [], vista = 0, tocando = false;

  function escalaDe(ac) {
    const p = progAtual(), k = tomAtual();
    const fake = { esc: S.esc === 'acorde' ? 'modo' : (p.esc === 'modo' ? 'pent' : p.esc) };
    return T.escalaPara(fake, k, ac);
  }
  function braco() {
    const ac = acs[vista], k = tomAtual(), es = escalaDe(ac), nomes = {};
    k.escala.forEach((e) => { nomes[e.pc] = e.nome; }); ac.pcs.forEach((p, i) => { nomes[p] = ac.notas[i]; });
    BracoLongo.render($('braco'), { escala: new Set(es.pcs), acorde: new Set(ac.pcs), raizEscala: es.raiz.pc, raizAcorde: ac.rootPc, nomes, rotulo: S.rot ? 'nome' : 'nenhum', janela: S.jan });
    $('escNome').textContent = es.nome.charAt(0).toUpperCase() + es.nome.slice(1);
    const terca = ac.notas[1], lead = S.esc === 'acorde' ? 'A escala muda com o acorde: ' : 'A mesma escala serve para a progressão toda. ';
    $('imDica').textContent = `${lead}Sobre ${ac.sym}, as notas do acorde são ${ac.notas.join(', ')}. Termine as frases numa delas${terca ? `, principalmente na ${S.modo === 'maior' || ac.q.startsWith('M') || ac.q === '7' || ac.q === 'maj7' ? 'terça' : 'terça'} (${terca})` : ''} para soar bem.`;
  }
  function palco(i) {
    const ac = acs[i]; vista = i;
    $('imSym').textContent = ac.sym; $('imRom').textContent = ac.romano; $('imNotas').innerHTML = ac.notas.map((n) => `<em style="font-style:normal">${n}</em>`).join(' · ');
    const prox = acs[(i + 1) % acs.length]; $('imProx').innerHTML = `Próximo: <b>${prox.sym}</b>${S.esc === 'acorde' ? ' · ' + escalaDe(prox).nome : ''}`;
    document.querySelectorAll('#imProg .es-pc').forEach((el) => el.classList.toggle('ativo', +el.dataset.i === i));
    braco();
  }
  function montaAcordes() {
    const p = progAtual(), k = tomAtual(); acs = T.resolve(p, k); if (vista >= acs.length) vista = 0;
    $('imProg').innerHTML = acs.map((a, i) => `<div class="es-pc" data-i="${i}" role="button" tabindex="0"><small>${a.romano}</small><b>${a.sym}</b></div>`).join('');
    $('imProg').querySelectorAll('.es-pc').forEach((el) => el.addEventListener('click', () => { if (!tocando) palco(+el.dataset.i); }));
    Banda.defineAcordes(acs, S.mult);
    palco(vista);
  }

  function controles() {
    $('tons').innerHTML = lista().map((n) => { const pc = T.parseNome(n).pc; return `<button type="button" data-pc="${pc}" class="${pc === S.pc ? 'on' : ''}">${n}${S.modo === 'maior' ? '' : 'm'}</button>`; }).join('');
    $('tons').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.pc = +b.dataset.pc; salva(); controles(); montaAcordes(); }));
    document.querySelectorAll('#modos button').forEach((b) => b.classList.toggle('active', b.dataset.m === S.modo));
    const p = progAtual(); S.prog = p.id;
    $('progs').innerHTML = progs().map((x) => `<button type="button" data-id="${x.id}" class="${x.id === p.id ? 'on' : ''}">${x.nome.split(':')[0]}</button>`).join('');
    $('progs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.prog = b.dataset.id; const pp = progAtual(); S.estilo = pp.estilo; S.bpm = Banda.ESTILOS[pp.estilo].bpm; salva(); vista = 0; mudou(); }));
    $('estilos').innerHTML = Object.entries(Banda.ESTILOS).map(([id, e]) => `<button type="button" data-id="${id}" class="${id === S.estilo ? 'on' : ''}">${e.nome}</button>`).join('');
    $('estilos').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.estilo = b.dataset.id; S.bpm = Banda.ESTILOS[S.estilo].bpm; salva(); mudou(); }));
    document.querySelectorAll('#segEsc button').forEach((b) => b.classList.toggle('active', b.dataset.v === S.esc));
    document.querySelectorAll('#mult button').forEach((b) => b.classList.toggle('active', +b.dataset.v === S.mult));
    $('jan').innerHTML = JANS.map(([t, j], i) => `<button type="button" data-i="${i}" class="${JSON.stringify(j) === JSON.stringify(S.jan) ? 'on' : ''}">${t}</button>`).join('');
    $('jan').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.jan = JANS[+b.dataset.i][1]; salva(); controles(); braco(); }));
    $('rot').setAttribute('aria-pressed', S.rot); $('cnt').setAttribute('aria-pressed', S.cnt);
    $('bpmOut').textContent = S.bpm; $('bpmR').value = S.bpm; $('vD').value = S.vol.d; $('vB').value = S.vol.b; $('vG').value = S.vol.g;
  }
  async function mudou() {
    const rod = tocando; if (rod) parar();
    controles(); montaAcordes(); Banda.configura({ estilo: S.estilo, bpm: S.bpm, cnt: S.cnt, vol: S.vol });
    if (rod) inicia();
  }

  /* execução */
  const beats = [...document.querySelectorAll('#beats i')];
  const callbacks = {
    contagem: (b) => { beats.forEach((e, k) => e.classList.toggle('on', k === b)); $('imEstado').textContent = `Contagem… ${b + 1}`; },
    beat: (comp, idx, b, slot) => { beats.forEach((e, k) => e.classList.toggle('on', k === b)); if (b === 0) { palco(idx); $('imEstado').textContent = `Compasso ${(comp % acsTotal()) + 1} de ${acsTotal()}`; } },
  };
  const acsTotal = () => acs.reduce((a, c) => a + (c.bars || 1) * S.mult, 0);
  async function inicia() {
    Banda.configura({ estilo: S.estilo, bpm: S.bpm, cnt: S.cnt, vol: S.vol }); Banda.defineAcordes(acs, S.mult);
    await Banda.inicia(callbacks); tocando = true; if (window.Diario) Diario.ativo(true); ui();
  }
  function parar() { Banda.parar(); tocando = false; if (window.Diario) Diario.ativo(false); beats.forEach((e) => e.classList.remove('on')); $('imEstado').textContent = 'Toque para iniciar a banda.'; ui(); }
  function ui() { $('play').classList.toggle('on', tocando); $('play').setAttribute('aria-label', tocando ? 'Parar' : 'Iniciar'); $('icoPlay').innerHTML = tocando ? '<rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>' : '<path d="M8 5l11 7-11 7z"/>'; }
  $('play').addEventListener('click', () => (tocando ? parar() : inicia()));

  document.querySelectorAll('#modos button').forEach((b) => b.addEventListener('click', () => { S.modo = b.dataset.m; if (!progs().some((x) => x.id === S.prog)) { S.prog = progs()[0].id; S.estilo = progs()[0].estilo; S.bpm = Banda.ESTILOS[S.estilo].bpm; } salva(); vista = 0; mudou(); }));
  document.querySelectorAll('#segEsc button').forEach((b) => b.addEventListener('click', () => { S.esc = b.dataset.v; salva(); controles(); palco(vista); }));
  document.querySelectorAll('#mult button').forEach((b) => b.addEventListener('click', () => { S.mult = +b.dataset.v; salva(); controles(); Banda.defineAcordes(acs, S.mult); }));
  $('rot').addEventListener('click', () => { S.rot = !S.rot; salva(); controles(); braco(); });
  $('cnt').addEventListener('click', () => { S.cnt = !S.cnt; salva(); controles(); Banda.configura({ cnt: S.cnt }); });
  const setBpm = (v) => { S.bpm = Math.max(50, Math.min(200, Math.round(v))); $('bpmOut').textContent = S.bpm; $('bpmR').value = S.bpm; Banda.configura({ bpm: S.bpm }); salva(); };
  $('bm').addEventListener('click', () => setBpm(S.bpm - 2)); $('bp').addEventListener('click', () => setBpm(S.bpm + 2));
  $('bpmR').addEventListener('input', (e) => setBpm(+e.target.value));
  [['vD', 'd'], ['vB', 'b'], ['vG', 'g']].forEach(([id, k]) => $(id).addEventListener('input', (e) => { S.vol[k] = +e.target.value; Banda.configura({ vol: S.vol }); salva(); }));
  document.addEventListener('visibilitychange', () => { /* a banda segue tocando em segundo plano; o relógio de áudio cuida do ritmo */ });

  controles(); montaAcordes(); Banda.configura({ estilo: S.estilo, bpm: S.bpm, cnt: S.cnt, vol: S.vol }); ui();
  window.__imp = { S, Banda, acs: () => acs };
})();
