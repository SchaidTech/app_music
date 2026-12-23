/* Diário de prática: conta o tempo ativo por módulo, por dia (localStorage). Incluído em todas as telas.
   Tempo conta quando a aba está visível e (há interação nos últimos 45 s OU o módulo marcou "ativo", como metrônomo tocando). */
(function () {
  'use strict';
  const KEY = 'appMusica.diario.v1';
  const MODS = {
    'modulo-cursos.html': 'cursos', 'modulo-acordes-escalas.html': 'acordes', 'modulo-tab.html': 'tab', 'modulo-intervalos.html': 'ouvido',
    'modulo-afinador.html': 'afinador', 'modulo-metronomo.html': 'bpm', 'modulo-harmonia.html': 'harmonia', 'modulo-improviso.html': 'improviso', 'modulo-exercicio.html': 'desafio', 'modulo-desafio.html': 'desafio',
  };
  const NOMES = { cursos: 'Cursos', acordes: 'Acordes', tab: 'Treino de tab', ouvido: 'Ouvido', afinador: 'Afinador', bpm: 'Metrônomo', harmonia: 'Harmonia', improviso: 'Improviso', desafio: 'Desafio 365' };
  const CORES = { cursos: '#ff9437', acordes: '#35e0ff', tab: '#ffd84d', ouvido: '#b88cff', afinador: '#4ee08a', bpm: '#ff6bd6', harmonia: '#6fa8ff', improviso: '#ff6a4d', desafio: '#c6ff3d' };
  const MIN_DIA = 5 * 60;

  const dstr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoje = () => dstr(new Date());
  const addDias = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); };

  let D = { d: {}, meta: { dia: 20 } };
  function carrega() { try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.d) { D = r; D.meta = Object.assign({ dia: 20 }, D.meta); } } catch (e) {} }
  function salva() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  carrega();

  /* ---------- registro ---------- */
  const page = location.pathname.split('/').pop() || 'index.html', modulo = MODS[page] || null;
  let ultInter = Date.now(), flag = 0, pendentes = 0;
  ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'].forEach((e) => window.addEventListener(e, () => { ultInter = Date.now(); }, { passive: true, capture: true }));
  window.addEventListener('scroll', () => { ultInter = Date.now(); }, { passive: true, capture: true });
  const dia = (s) => (D.d[s] = D.d[s] || { s: {}, t: 0 });
  function conta(seg) {
    if (!modulo) return;
    const x = dia(hoje()); x.s[modulo] = (x.s[modulo] || 0) + seg; pendentes += seg;
  }
  if (modulo) {
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (flag > 0 || Date.now() - ultInter < 45000) { carregaSeNovo(); conta(1); if (pendentes >= 10) { salva(); pendentes = 0; } }
    }, 1000);
    ['visibilitychange', 'pagehide'].forEach((e) => window.addEventListener(e, () => { if (pendentes) { salva(); pendentes = 0; } }));
  }
  /* outra aba pode ter gravado: mescla pegando o maior de cada contador do dia atual */
  let ultCarga = 0;
  function carregaSeNovo() {
    if (Date.now() - ultCarga < 15000) return; ultCarga = Date.now();
    try {
      const r = JSON.parse(localStorage.getItem(KEY)); if (!r || !r.d) return;
      const h = hoje(), a = r.d[h], x = dia(h);
      if (a) { for (const m in a.s) if ((a.s[m] || 0) > (x.s[m] || 0) && m !== modulo) x.s[m] = a.s[m]; x.t = Math.max(x.t, a.t || 0); }
      D.meta = Object.assign(D.meta, r.meta || {});
    } catch (e) {}
  }

  /* ---------- consulta ---------- */
  const segDia = (s) => { const x = D.d[s]; return x ? Object.values(x.s).reduce((a, b) => a + b, 0) : 0; };
  function sequencia() {
    let s = hoje(), n = 0; if (segDia(s) < MIN_DIA) s = addDias(s, -1);
    while (segDia(s) >= MIN_DIA) { n++; s = addDias(s, -1); }
    return n;
  }
  function melhorSequencia() {
    const ks = Object.keys(D.d).filter((k) => segDia(k) >= MIN_DIA).sort(); let best = 0, cur = 0, ant = null;
    ks.forEach((k) => { cur = ant && addDias(ant, 1) === k ? cur + 1 : 1; ant = k; best = Math.max(best, cur); });
    return best;
  }
  function inicioSemana(s) { const d = new Date((s || hoje()) + 'T12:00:00'); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return dstr(d); }   // segunda
  function semana() { const i = inicioSemana(), r = []; for (let k = 0; k < 7; k++) { const s = addDias(i, k); r.push({ data: s, seg: segDia(s), s: (D.d[s] && D.d[s].s) || {} }); } return r; }
  function porModulo(dias) { const r = {}, h = hoje(); for (let k = 0; k < dias; k++) { const x = D.d[addDias(h, -k)]; if (x) for (const m in x.s) r[m] = (r[m] || 0) + x.s[m]; } return r; }
  const total = () => Object.keys(D.d).reduce((a, k) => a + segDia(k), 0);
  const topicosHoje = () => (D.d[hoje()] ? D.d[hoje()].t : 0);

  /* ---------- backup ---------- */
  function exporta() {
    const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('appMusica.')) o[k] = localStorage.getItem(k); }
    return JSON.stringify({ app: 'appMusica', versao: 1, quando: new Date().toISOString(), dados: o });
  }
  function importa(txt) {
    const j = JSON.parse(txt); if (!j || j.app !== 'appMusica' || !j.dados) throw new Error('Arquivo inválido');
    Object.entries(j.dados).forEach(([k, v]) => { if (k.startsWith('appMusica.')) localStorage.setItem(k, v); });
    carrega(); return Object.keys(j.dados).length;
  }

  window.Diario = {
    NOMES, CORES, MIN_DIA, hoje, addDias, dstr, segDia, sequencia, melhorSequencia, semana, porModulo, total, topicosHoje, inicioSemana, exporta, importa,
    dados: () => D, recarrega: carrega,
    meta: (v) => { if (v != null) { D.meta.dia = Math.max(5, Math.min(240, v)); salva(); } return D.meta.dia; },
    ativo: (on) => { flag = on ? 1 : 0; },
    topico: () => { dia(hoje()).t += 1; salva(); },
    salva,
  };
})();
