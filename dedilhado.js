/* Digitação automática (qual dedo toca cada nota) e tempos do exercício. Funciona no navegador e no Node. */
(function (root) {
  const MAX_SPAN = 4;   // até 5 casas (esticando o dedo 4)

  /* grupos de posição por programação dinâmica: menos trocas de posição, esticada só quando compensa */
  function dedilhar(notas) {
    const out = notas.map((n) => Object.assign({}, n, { dedo: 0, pos: 0 }));
    const idx = []; out.forEach((n, i) => { if (n.f > 0 && !n.tap) idx.push(i); });
    const N = idx.length, maxSpan = notas.some((n) => n.tap) ? 5 : MAX_SPAN; if (!N) return out;
    const custo = new Array(N + 1).fill(Infinity), ant = new Array(N + 1).fill(-1), posJ = new Array(N + 1).fill(0);
    custo[0] = 0;
    for (let j = 1; j <= N; j++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = j; i >= 1; i--) {                          // janela = notas fretadas i-1 .. j-1
        const f = out[idx[i - 1]].f; lo = Math.min(lo, f); hi = Math.max(hi, f);
        if (hi - lo > maxSpan) break;
        const prev = ant[i - 1] >= 0 || i === 1 ? posJ[i - 1] : 0;
        const c = custo[i - 1] + 1 + (hi - lo === 4 ? 1.5 : 0) + (i > 1 ? 0.08 * Math.abs(lo - prev) : 0) + (i > 1 && out[idx[i - 1]].t % 4 > 1e-6 ? 0.4 : 0);
        if (c < custo[j]) { custo[j] = c; ant[j] = i - 1; posJ[j] = lo; }
      }
    }
    for (let j = N; j > 0; j = ant[j]) {
      const i = ant[j]; let lo = Infinity, hi = -Infinity;
      for (let k = i; k < j; k++) { const f = out[idx[k]].f; lo = Math.min(lo, f); hi = Math.max(hi, f); }
      const span = hi - lo;
      for (let k = i; k < j; k++) { const n = out[idx[k]], o = n.f - lo; n.pos = lo; n.dedo = span <= 3 ? o + 1 : ([1, 2, 3, 3, 4][o] || 4); }
    }
    // notas soltas herdam a posição da nota fretada mais próxima
    for (let i = 0; i < out.length; i++) if (out[i].f <= 0 || out[i].tap) { let k = i + 1; while (k < out.length && (out[k].f <= 0 || out[k].tap)) k++; let m = i - 1; while (m >= 0 && (out[m].f <= 0 || out[m].tap)) m--; out[i].pos = k < out.length ? out[k].pos : (m >= 0 ? out[m].pos : 0); }
    return out;
  }

  /* tempo em segundos a partir do tempo em semínimas, com mudanças de andamento */
  function criaRelogio(tempos, velocidade) {
    const v = velocidade || 1, seg = [];       // segmentos {b0, s0, bpm}
    let s = 0;
    tempos.forEach((t, i) => { seg.push({ b0: t.beat, s0: s, bpm: t.bpm * v }); const prox = tempos[i + 1]; if (prox) s += (prox.beat - t.beat) * 60 / (t.bpm * v); });
    const segDe = (b) => { let k = 0; for (let i = 0; i < seg.length; i++) if (b >= seg[i].b0 - 1e-9) k = i; return seg[k]; };
    const segDeS = (x) => { let k = 0; for (let i = 0; i < seg.length; i++) if (x >= seg[i].s0 - 1e-9) k = i; return seg[k]; };
    return { paraSeg: (b) => { const g = segDe(b); return g.s0 + (b - g.b0) * 60 / g.bpm; }, paraBeat: (x) => { const g = segDeS(x); return g.b0 + (x - g.s0) * g.bpm / 60; } };
  }

  const api = { dedilhar, criaRelogio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dedilhado = api;
})(typeof self !== 'undefined' ? self : this);
