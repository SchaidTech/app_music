/* Escolhe a forma de acorde (CAGED do app) mais confortável para tocar/mostrar. Requer fretboard.js e teoria.js. */
const Voicing = (() => {
  const QK = { M: 'maior', m: 'menor', 7: '7', m7: 'm7', dim: 'm7b5', aug: 'aum', maj7: '7M', m7b5: 'm7b5', dim7: 'dim', mMaj7: 'menor', aug7M: 'aum' };
  const cache = {};
  function frets(rootPc, q) {
    const key = rootPc + '|' + q; if (cache[key]) return cache[key];
    const qk = QK[q] || 'maior', formas = CHORD_SHAPES[qk]; let melhor = null, bs = 1e9;
    if (!formas) return null;
    Object.keys(formas).forEach((L) => {
      const f = getChordFrets(rootPc, qk, L), usados = f.filter((x) => x !== null);
      if (!usados.length || usados.some((x) => x < 0)) return;
      const sc = Math.max(...usados) + f.filter((x) => x === null).length * 0.3;
      if (sc < bs) { bs = sc; melhor = f; }
    });
    return (cache[key] = melhor);
  }
  const aproximado = (q) => q === 'dim' || q === 'mMaj7' || q === 'aug7M';
  return { frets, aproximado, QK };
})();
