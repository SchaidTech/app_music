/* Teoria compartilhada (Harmonia e Improviso): tons, campo harmônico, progressões, escalas sugeridas e capotraste.
   Funciona no navegador (global Teoria) e no Node (testes). */
(function (root) {
  const LETRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], NAT = [0, 2, 4, 5, 7, 9, 11];
  const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const mod = (n, m) => ((n % m) + m) % m;

  /* tônicas oferecidas (grafia de armadura usual) */
  const TONICAS_MAIOR = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const TONICAS_MENOR = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const MODOS = {
    maior: { nome: 'Maior', iv: [0, 2, 4, 5, 7, 9, 11] },
    menor: { nome: 'Menor natural', iv: [0, 2, 3, 5, 7, 8, 10] },
    harmonica: { nome: 'Menor harmônica', iv: [0, 2, 3, 5, 7, 8, 11] },
  };
  const NOMES_MODO = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio'];

  function parseNome(n) {            // "E♭" -> {letra: 2, pc: 3}
    const l = LETRAS.indexOf(n[0]); let pc = NAT[l];
    for (const ch of n.slice(1)) pc += ch === '♯' ? 1 : ch === '♭' ? -1 : 0;
    return { letra: l, pc: mod(pc, 12) };
  }
  function grafia(pc, letra, preferFlat) {       // nome do pc usando a letra pedida; se precisar de dobrado, cai na tabela
    const d = mod(pc - NAT[letra] + 6, 12) - 6;
    if (d >= -1 && d <= 1) return LETRAS[letra] + (d === 1 ? '♯' : d === -1 ? '♭' : '');
    return (preferFlat ? FLATS : SHARPS)[mod(pc, 12)];
  }

  /* um tom: {pc, nome, modo, escala:[{pc,nome,letra}]} */
  function tom(nomeTonica, modo) {
    const t = parseNome(nomeTonica), iv = MODOS[modo].iv, flat = nomeTonica.includes('♭') || (modo === 'maior' ? ['F'].includes(nomeTonica) : ['D', 'G', 'C', 'F'].includes(nomeTonica));
    const escala = iv.map((i, g) => { const pc = mod(t.pc + i, 12), letra = (t.letra + g) % 7; return { pc, letra, nome: grafia(pc, letra, flat) }; });
    return { pc: t.pc, nome: nomeTonica, modo, escala, flat };
  }

  /* qualidades: intervalos, sufixo, rótulo romano */
  const Q = {
    M: { iv: [0, 4, 7], suf: '', rom: '', menor: false },
    m: { iv: [0, 3, 7], suf: 'm', rom: '', menor: true },
    dim: { iv: [0, 3, 6], suf: 'dim', rom: '°', menor: true },
    aug: { iv: [0, 4, 8], suf: '+', rom: '+', menor: false },
    maj7: { iv: [0, 4, 7, 11], suf: '7M', rom: '7M', menor: false },
    7: { iv: [0, 4, 7, 10], suf: '7', rom: '7', menor: false },
    m7: { iv: [0, 3, 7, 10], suf: 'm7', rom: '7', menor: true },
    m7b5: { iv: [0, 3, 6, 10], suf: 'm7♭5', rom: 'ø', menor: true },
    dim7: { iv: [0, 3, 6, 9], suf: 'dim7', rom: '°7', menor: true },
    mMaj7: { iv: [0, 3, 7, 11], suf: 'm(7M)', rom: '7M', menor: true },
    aug7M: { iv: [0, 4, 8, 11], suf: '+7M', rom: '+7M', menor: false },
  };
  const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const classifica = (iv) => { const k = Object.keys(Q).find((q) => Q[q].iv.join() === iv.join()); return k || 'M'; };

  /* acorde sobre o grau g do tom (tríade ou tétrade), com opção de trocar a qualidade */
  function acordeDoGrau(k, g, tetrade, qOverride) {
    const e = k.escala, n = (o) => e[(g + o) % 7].pc;
    let q = qOverride;
    if (!q) {
      const iv = [0, mod(n(2) - n(0), 12), mod(n(4) - n(0), 12)]; if (tetrade) iv.push(mod(n(6) - n(0), 12));
      q = classifica(iv);
    }
    return montaAcorde(k, e[g].pc, e[g].letra, q, g);
  }
  function montaAcorde(k, rootPc, letra, q, grau) {
    const def = Q[q], pcs = def.iv.map((i) => mod(rootPc + i, 12));
    const passos = def.iv.length === 4 ? [0, 2, 4, 6] : [0, 2, 4];
    const notas = pcs.map((pc, i) => grafia(pc, (letra + passos[i]) % 7, k.flat));
    const raiz = notas[0];
    let rom = ROMANOS[grau == null ? 0 : grau]; if (Q[q].menor) rom = rom.toLowerCase();
    return { rootPc, q, raiz, sym: raiz + def.suf, notas, pcs, grau, romano: grau == null ? '' : rom + def.rom };
  }

  const FUNCOES = {
    maior: ['T', 'SD', 'T', 'SD', 'D', 'T', 'D'],
    menor: ['T', 'SD', 'T', 'SD', 'D', 'SD', 'D'],
    harmonica: ['T', 'SD', 'T', 'SD', 'D', 'SD', 'D'],
  };
  const FUNCAO_NOME = { T: 'Tônica', SD: 'Subdominante', D: 'Dominante' };
  function campo(k, tetrade) {
    return k.escala.map((_, g) => Object.assign(acordeDoGrau(k, g, tetrade), { funcao: FUNCOES[k.modo][g] }));
  }

  /* progressões: itens [grau, qualidade opcional]; t = usa tétrades */
  const PROGRESSOES = [
    { id: 'pop', modo: 'maior', nome: 'Pop: I – V – vi – IV', it: [[0], [4], [5], [3]], bars: 1, esc: 'pent', estilo: 'rock' },
    { id: 'rock3', modo: 'maior', nome: 'Três acordes: I – IV – V', it: [[0], [3], [4], [4]], bars: 1, esc: 'pent', estilo: 'rock' },
    { id: '50s', modo: 'maior', nome: 'Anos 50: I – vi – IV – V', it: [[0], [5], [3], [4]], bars: 1, esc: 'pent', estilo: 'balada' },
    { id: 'vi', modo: 'maior', nome: 'Emocional: vi – IV – I – V', it: [[5], [3], [0], [4]], bars: 1, esc: 'pent', estilo: 'balada' },
    { id: 'canon', modo: 'maior', nome: 'Cânone: I – V – vi – iii – IV – I – IV – V', it: [[0], [4], [5], [2], [3], [0], [3], [4]], bars: 1, esc: 'pent', estilo: 'balada' },
    { id: 'iiVI', modo: 'maior', nome: 'Jazz: ii – V – I', it: [[1], [4, '7'], [0], [0]], t: true, bars: 1, esc: 'modo', estilo: 'bossa' },
    { id: 'bossa', modo: 'maior', nome: 'Bossa: I7M – vi7 – ii7 – V7', it: [[0], [5], [1], [4, '7']], t: true, bars: 1, esc: 'modo', estilo: 'bossa' },
    { id: 'blues', modo: 'maior', nome: 'Blues de 12 compassos', it: [[0, '7'], [0, '7'], [0, '7'], [0, '7'], [3, '7'], [3, '7'], [0, '7'], [0, '7'], [4, '7'], [3, '7'], [0, '7'], [4, '7']], bars: 1, esc: 'blues', estilo: 'blues' },
    { id: 'reggae', modo: 'maior', nome: 'Reggae: I – IV – I – V', it: [[0], [3], [0], [4]], bars: 1, esc: 'pent', estilo: 'reggae' },
    { id: 'andaluza', modo: 'menor', nome: 'Andaluza: i – VII – VI – V', it: [[0], [6], [5], [4, 'M']], bars: 1, esc: 'pent', estilo: 'rock' },
    { id: 'menorPop', modo: 'menor', nome: 'Menor pop: i – VI – III – VII', it: [[0], [5], [2], [6]], bars: 1, esc: 'pent', estilo: 'balada' },
    { id: 'iViV', modo: 'menor', nome: 'Menor clássico: i – iv – V', it: [[0], [3], [4, 'M'], [0]], bars: 1, esc: 'pent', estilo: 'rock' },
    { id: 'iiVi', modo: 'menor', nome: 'Jazz menor: iiø – V7 – i', it: [[1], [4, '7'], [0], [0]], t: true, bars: 1, esc: 'modo', estilo: 'bossa' },
    { id: 'bluesm', modo: 'menor', nome: 'Blues menor de 12 compassos', it: [[0, 'm7'], [0, 'm7'], [0, 'm7'], [0, 'm7'], [3, 'm7'], [3, 'm7'], [0, 'm7'], [0, 'm7'], [4, '7'], [3, 'm7'], [0, 'm7'], [4, '7']], bars: 1, esc: 'blues', estilo: 'blues' },
  ];
  function resolve(prog, k, tetradeForcado) {
    const t = tetradeForcado != null ? tetradeForcado : !!prog.t;
    return prog.it.map(([g, q]) => Object.assign(acordeDoGrau(k, g, t, q), { bars: prog.bars }));
  }

  /* escalas sugeridas */
  const ESC = {
    pentM: [0, 2, 4, 7, 9], pentm: [0, 3, 5, 7, 10], bluesm: [0, 3, 5, 6, 7, 10],
    mixo: [0, 2, 4, 5, 7, 9, 10], dorico: [0, 2, 3, 5, 7, 9, 10], jonio: [0, 2, 4, 5, 7, 9, 11], eolio: [0, 2, 3, 5, 7, 8, 10], lidio: [0, 2, 4, 6, 7, 9, 11], locrio: [0, 1, 3, 5, 6, 8, 10], frigio: [0, 1, 3, 5, 7, 8, 10], frigDom: [0, 1, 4, 5, 7, 8, 10], dimWH: [0, 2, 3, 5, 6, 8, 9, 11],
  };
  const NOME_ESC = { pentM: 'Pentatônica maior', pentm: 'Pentatônica menor', bluesm: 'Blues', mixo: 'Mixolídio', dorico: 'Dórico', jonio: 'Jônio (maior)', eolio: 'Eólio (menor natural)', lidio: 'Lídio', locrio: 'Lócrio', frigio: 'Frígio', frigDom: 'Frígio dominante', dimWH: 'Diminuta (tom–semitom)' };
  /* escala para um acorde: 'pent' (única do tom), 'blues' ou 'modo' (modo de cada acorde) */
  function escalaPara(prog, k, ac) {
    const maior = k.modo === 'maior', tonica = k.escala[0];
    const mk = (id, raiz) => ({ id, raiz, nome: `${raiz.nome} ${NOME_ESC[id].toLowerCase()}`, pcs: ESC[id].map((i) => mod(raiz.pc + i, 12)) });
    if (prog.esc === 'blues') return mk('bluesm', tonica);
    if (prog.esc === 'pent') return mk(maior ? 'pentM' : 'pentm', tonica);
    const raiz = { pc: ac.rootPc, nome: ac.raiz };
    const diat = ac.grau != null && k.modo !== 'harmonica' && ac.pcs.every((p) => k.escala.some((e) => e.pc === p));
    if (diat) return mk(['jonio', 'dorico', 'frigio', 'lidio', 'mixo', 'eolio', 'locrio'][(ac.grau + (maior ? 0 : 5)) % 7], raiz);
    if (ac.q === '7' && !maior) return mk('frigDom', raiz);
    return mk({ 7: 'mixo', m7: 'dorico', maj7: 'lidio', m7b5: 'locrio', dim7: 'dimWH', m: 'dorico', M: 'jonio', dim: 'locrio' }[ac.q] || 'jonio', raiz);
  }

  /* ---------- capotraste ---------- */
  const ABERTOS = new Set(['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'C7', 'G7', 'D7', 'A7', 'E7', 'B7', 'Am7', 'Em7', 'Dm7', 'C7M', 'G7M', 'D7M', 'A7M', 'F7M', 'E7M', 'Asus2', 'Dsus2']);
  /* "formas" = acordes tocados com capo na casa c (a música soa em k; as formas estão c semitons abaixo) */
  function formas(prog, k, c, tetradeForcado) {
    const nova = mod(k.pc - c, 12), lista = k.modo === 'maior' ? TONICAS_MAIOR : TONICAS_MENOR;
    const nome = lista.find((n) => parseNome(n).pc === nova) || SHARPS[nova];
    const k2 = tom(nome, k.modo);
    const acs = resolve(prog, k2, tetradeForcado);
    return { tom: k2, acordes: acs, abertos: acs.filter((a) => ABERTOS.has(a.sym)).length };
  }
  function sugereCapo(prog, k, max, tetradeForcado) {
    const r = []; for (let c = 0; c <= (max == null ? 7 : max); c++) { const f = formas(prog, k, c, tetradeForcado); r.push({ capo: c, abertos: f.abertos, total: f.acordes.length, tom: f.tom, acordes: f.acordes }); }
    return r.sort((a, b) => (b.abertos / b.total) - (a.abertos / a.total) || a.capo - b.capo);
  }
  const transpor = (prog, k, semis, tetradeForcado) => { const lista = k.modo === 'maior' ? TONICAS_MAIOR : TONICAS_MENOR; const pc = mod(k.pc + semis, 12); return tom(lista.find((n) => parseNome(n).pc === pc), k.modo); };

  const api = { LETRAS, SHARPS, FLATS, TONICAS_MAIOR, TONICAS_MENOR, MODOS, NOMES_MODO, parseNome, tom, Q, campo, acordeDoGrau, montaAcorde, PROGRESSOES, resolve, ESC, NOME_ESC, escalaPara, formas, sugereCapo, transpor, FUNCAO_NOME, ABERTOS, mod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Teoria = api;
})(typeof self !== 'undefined' ? self : this);
