/* Harmonia: campo harmônico, progressões tocáveis, capotraste e transposição. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const T = Teoria, KEY = 'appMusica.harmonia.v1';
  const S = { pc: 0, modo: 'maior', tet: false, sel: 0, prog: 'pop', bpm: 90 };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const q = new URLSearchParams(location.search);
  if (q.get('m') && T.MODOS[q.get('m')]) S.modo = q.get('m');
  if (q.get('t')) { try { S.pc = T.parseNome(q.get('t')).pc; } catch (e) {} }
  if (q.get('p')) S.prog = q.get('p');
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const familia = () => (S.modo === 'maior' ? 'maior' : 'menor');
  const listaNomes = () => (S.modo === 'maior' ? T.TONICAS_MAIOR : T.TONICAS_MENOR);
  const nomeTonica = () => listaNomes().find((n) => T.parseNome(n).pc === S.pc) || listaNomes()[0];
  const tomAtual = () => T.tom(nomeTonica(), S.modo);
  const progs = () => T.PROGRESSOES.filter((p) => p.modo === familia());
  const progAtual = () => progs().find((p) => p.id === S.prog) || progs()[0];
  const tetForcado = () => (S.tet ? true : undefined);
  const DESC = {
    T: 'Tônica: dá a sensação de repouso, de "casa".',
    SD: 'Subdominante: afasta da tônica e prepara a tensão.',
    D: 'Dominante: cria tensão e pede para voltar à tônica.',
  };

  function tons() {
    $('tons').innerHTML = listaNomes().map((n) => `<button type="button" data-pc="${T.parseNome(n).pc}" class="${T.parseNome(n).pc === S.pc ? 'on' : ''}">${n}${S.modo === 'maior' ? '' : 'm'}</button>`).join('');
    $('tons').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.pc = +b.dataset.pc; salva(); render(); }));
    document.querySelectorAll('#modos button').forEach((b) => b.classList.toggle('active', b.dataset.m === S.modo));
    document.querySelectorAll('#tets button').forEach((b) => b.classList.toggle('active', (b.dataset.t === '1') === S.tet));
  }

  /* ---------- campo harmônico ---------- */
  let campoAtual = [];
  function campo() {
    const k = tomAtual(); campoAtual = T.campo(k, S.tet);
    if (S.sel >= campoAtual.length) S.sel = 0;
    $('campoTit').textContent = `Campo harmônico de ${k.nome} ${T.MODOS[S.modo].nome.toLowerCase()}`;
    $('campo').innerHTML = campoAtual.map((a, i) => `<button type="button" class="es-ac${i === S.sel ? ' on' : ''}" data-i="${i}" data-f="${a.funcao}" aria-label="${a.sym}, ${T.FUNCAO_NOME[a.funcao]}"><small>${a.romano}</small><b>${a.sym}</b><i>${a.funcao}</i></button>`).join('');
    $('campo').querySelectorAll('.es-ac').forEach((b) => b.addEventListener('click', () => { S.sel = +b.dataset.i; salva(); selecionado(); marca(b); toca(campoAtual[S.sel]); }));
    selecionado();
  }
  function marca(b) { document.querySelectorAll('.es-ac').forEach((x) => x.classList.toggle('on', x === b)); b.classList.add('toca'); setTimeout(() => b.classList.remove('toca'), 350); }
  function selecionado() {
    const a = campoAtual[S.sel], f = Voicing.frets(a.rootPc, a.q);
    $('sel').innerHTML = `<div id="diag"></div><div class="t"><h3>${a.sym}</h3><div class="fn"><b>${a.romano}</b> · ${DESC[a.funcao]}${Voicing.aproximado(a.q) ? ' <br>Forma mostrada aproximada.' : ''}</div><div class="es-notas">${a.notas.map((n, i) => `<span class="${i === 0 ? 'r' : ''}">${n}</span>`).join('')}</div><button type="button" class="btn-ghost" id="ouve" style="margin-top:12px;min-height:42px">Ouvir acorde</button></div>`;
    if (f) renderChordDiagram($('diag'), f, a.rootPc);
    $('ouve').addEventListener('click', () => toca(a));
  }
  function toca(a, opc) { const f = Voicing.frets(a.rootPc, a.q); if (f) Acorde.play(f, opc); }

  /* ---------- progressões ---------- */
  let acs = [];
  function progressoes() {
    const p = progAtual(); S.prog = p.id;
    $('progs').innerHTML = progs().map((x) => `<button type="button" data-id="${x.id}" class="${x.id === p.id ? 'on' : ''}">${x.nome.split(':')[0]}</button>`).join('');
    $('progs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { parar(); S.prog = b.dataset.id; salva(); progressoes(); capo(); tabelaTons(); }));
    const k = tomAtual(); acs = T.resolve(p, k, tetForcado());
    $('prog').innerHTML = acs.map((a, i) => `<div class="es-pc" data-i="${i}"><small>${a.romano}</small><b>${a.sym}</b></div>`).join('');
    $('linkImp').href = `modulo-improviso.html?t=${encodeURIComponent(k.nome)}&m=${S.modo}&p=${p.id}`;
    $('bpmOut').textContent = S.bpm;
  }

  /* reprodução com agendamento pelo relógio do áudio */
  let tocando = false, timer = 0, tNext = 0, iAc = 0, beat = 0;
  async function inicia() {
    await Acorde.init(); parar();
    tocando = true; tNext = Tone.now() + 0.12; iAc = 0; beat = 0;
    if (window.Diario) Diario.ativo(true);
    $('tocaProg').textContent = 'Parar'; timer = setInterval(agenda, 40); agenda();
  }
  function agenda() {
    while (tNext < Tone.now() + 0.3) {
      const a = acs[iAc], spb = 60 / S.bpm, i = iAc, b = beat, quando = Math.max(0, (tNext - Tone.now()) * 1000);
      if (b === 0 || b === 2) toca(a, { at: tNext - Tone.now(), strum: b === 0 ? 0.035 : 0.022 });
      if (b === 0) setTimeout(() => { if (tocando) document.querySelectorAll('.es-pc').forEach((el) => el.classList.toggle('ativo', +el.dataset.i === i)); }, quando);
      tNext += spb; beat++; if (beat >= 4 * (a.bars || 1)) { beat = 0; iAc = (iAc + 1) % acs.length; }
    }
  }
  function parar() {
    tocando = false; clearInterval(timer); if (window.Diario) Diario.ativo(false);
    document.querySelectorAll('.es-pc.ativo').forEach((el) => el.classList.remove('ativo'));
    $('tocaProg').textContent = 'Tocar';
  }
  $('tocaProg').addEventListener('click', () => (tocando ? parar() : inicia()));
  const bpm = (d) => { S.bpm = Math.max(50, Math.min(180, S.bpm + d)); $('bpmOut').textContent = S.bpm; salva(); };
  [['bm', -5], ['bp', 5]].forEach(([id, d]) => $(id).addEventListener('click', () => bpm(d)));

  /* ---------- capotraste ---------- */
  function capo() {
    const k = tomAtual(), p = progAtual(), r = T.sugereCapo(p, k, 7, tetForcado()), melhor = r[0];
    $('capoTxt').textContent = `O tom continua ${k.nome}${S.modo === 'maior' ? '' : 'm'}. Com o capotraste você toca formas diferentes e mais fáceis. As formas em verde são acordes com cordas soltas.`;
    $('capo').innerHTML = r.slice(0, 5).map((x, i) => `<div class="es-cp${i === 0 ? ' best' : ''}"><div><b>${x.capo === 0 ? '—' : x.capo + 'ª'}</b><small>${x.capo === 0 ? 'sem capo' : 'casa'}</small></div><div><div class="f">${x.acordes.map((a) => `<span class="${T.ABERTOS.has(a.sym) ? 'ab' : ''}">${a.sym}</span>`).join('')}</div><em>Formas de ${x.tom.nome}${S.modo === 'maior' ? '' : 'm'} · ${x.abertos} de ${x.total} abertos${i === 0 ? ' · mais fácil' : ''}</em></div></div>`).join('');
  }
  /* ---------- todos os tons ---------- */
  function tabelaTons() {
    const p = progAtual(), nomes = listaNomes();
    $('tabTons').innerHTML = '<tr><th>Tom</th><th>Acordes</th></tr>' + nomes.map((n) => { const k = T.tom(n, S.modo), cur = k.pc === S.pc; return `<tr class="${cur ? 'on' : ''}"><td>${n}${S.modo === 'maior' ? '' : 'm'}</td><td>${T.resolve(p, k, tetForcado()).map((a) => a.sym).join('  ')}</td></tr>`; }).join('');
  }

  function render() { parar(); tons(); campo(); progressoes(); capo(); tabelaTons(); }
  document.querySelectorAll('#modos button').forEach((b) => b.addEventListener('click', () => { S.modo = b.dataset.m; if (!progs().some((x) => x.id === S.prog)) S.prog = progs()[0].id; salva(); render(); }));
  document.querySelectorAll('#tets button').forEach((b) => b.addEventListener('click', () => { S.tet = b.dataset.t === '1'; salva(); render(); }));
  render();
  window.__harmonia = { S, T };
})();
