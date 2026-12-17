// fretboard.js — motor de diagramas de acorde e escala, com as 5 formas do sistema CAGED
// Dados de acordes extraídos e conferidos contra o Guia de Acordes —
// cada forma abaixo é o "template" na posição R=0 (a forma aberta correspondente à sua letra).

const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

// Cordas 6ª (E grave) → 1ª (e agudo)
const OPEN_STRING_PC   = [4, 9, 2, 7, 11, 4];
const OPEN_STRING_MIDI = [40, 45, 50, 55, 59, 64];

// pc da "nota-nome" de cada forma (usada para calcular R = casa da pestana)
const SHAPE_ANCHOR_PC = { C:0, A:9, G:7, E:4, D:2 };
const SHAPE_ORDER = ['C','A','G','E','D'];

// null = corda a não tocar (abafada); número = traste relativo a R
const CHORD_SHAPES = {
  maior: {
    C: [null, 3, 2, 0, 1, 0],
    A: [null, 0, 2, 2, 2, 0],
    G: [3, 2, 0, 0, 0, 3],
    E: [0, 2, 2, 1, 0, 0],
    D: [null, null, 0, 2, 3, 2],
  },
  menor: {
    C: [null, 3, 1, 0, 1, null],
    A: [null, 0, 2, 2, 1, 0],
    G: [3, 1, 0, 0, 3, null],
    E: [0, 2, 2, 0, 0, 0],
    D: [null, null, 0, 2, 3, 1],
  },
  '7': {
    C: [null, 3, 2, 3, 1, 0],
    A: [null, 0, 2, 0, 2, 0],
    G: [null, null, 0, 0, 0, 1],
    E: [0, 2, 0, 1, 0, 0],
    D: [null, null, 0, 2, 1, 2],
  },
  m7: {
    C: [null, 3, 1, 3, 1, null],
    A: [null, 0, 2, 0, 1, 0],
    G: [null, null, 0, 0, -1, 1],
    E: [0, 2, 0, 0, 0, 0],
    D: [null, null, 0, 2, 1, 1],
  },
};

const CHORD_QUALITY_LABELS = { maior:'Maior', menor:'Menor', '7':'7 (dominante)', m7:'m7 (menor com 7ª menor)' };

const SCALE_TYPES = {
  'pentatonica-maior': { label:'Pentatônica maior', intervals:[0,2,4,7,9] },
  'pentatonica-menor': { label:'Pentatônica menor', intervals:[0,3,5,7,10] },
  'maior':             { label:'Maior (Jônio)',      intervals:[0,2,4,5,7,9,11] },
  'menor-natural':     { label:'Menor natural (Eólio)', intervals:[0,2,3,5,7,8,10] },
};

function noteNameFromPc(pc){
  return NOTE_NAMES[((pc % 12) + 12) % 12];
}

// shapeLetter: 'C'|'A'|'G'|'E'|'D'
function getChordFrets(rootPc, quality, shapeLetter){
  const anchorPc = SHAPE_ANCHOR_PC[shapeLetter];
  const R = (rootPc - anchorPc + 12) % 12;
  let frets = CHORD_SHAPES[quality][shapeLetter].map(t => t === null ? null : t + R);
  // se a forma não couber nessa posição (traste negativo), sobe uma oitava
  if (frets.some(f => f !== null && f < 0)){
    frets = frets.map(f => f === null ? null : f + 12);
  }
  return frets;
}

// ---------- Diagrama vertical de acorde (estilo "cartão", cordas 6→1 esquerda→direita) ----------
const CHORD_COL_GAP = 22;   // espaço horizontal entre cordas
const CHORD_ROW_GAP = 24;   // espaço vertical entre trastes
const CHORD_PAD = 14;       // margem interna do diagrama

function renderChordDiagram(container, frets, rootPc){
  container.innerHTML = '';

  const numeric = frets.filter(f => f !== null);
  const minFret = Math.min(...numeric);
  const maxFret = Math.max(...numeric);
  const openPosition = minFret <= 0;
  const windowStart = openPosition ? 0 : minFret;
  const windowSize = Math.max(4, maxFret - windowStart + 1);

  const gridW = CHORD_COL_GAP * 5;
  const gridH = CHORD_ROW_GAP * windowSize;

  const wrap = document.createElement('div');
  wrap.className = 'chord-diagram';
  wrap.style.width = (gridW + CHORD_PAD * 2) + 'px';

  if (!openPosition){
    const label = document.createElement('div');
    label.className = 'chord-fret-label';
    label.textContent = windowStart + 'ª casa';
    wrap.appendChild(label);
  }

  // marcadores X/O acima do diagrama, alinhados a cada corda
  const markerRow = document.createElement('div');
  markerRow.className = 'chord-string-markers';
  markerRow.style.width = (gridW + CHORD_PAD * 2) + 'px';
  frets.forEach((f, stringIdx) => {
    if (f === null || (openPosition && f === 0)){
      const m = document.createElement('span');
      m.className = 'chord-marker';
      m.textContent = f === null ? '×' : 'O';
      m.style.left = (CHORD_PAD + stringIdx * CHORD_COL_GAP) + 'px';
      markerRow.appendChild(m);
    }
  });
  wrap.appendChild(markerRow);

  // área do grid: posicionamento absoluto por coordenadas
  const grid = document.createElement('div');
  grid.className = 'chord-grid';
  grid.style.width = (gridW + CHORD_PAD * 2) + 'px';
  grid.style.height = (gridH + CHORD_PAD) + 'px';

  // 6 linhas verticais = 6 cordas
  for (let s = 0; s < 6; s++){
    const line = document.createElement('div');
    line.className = 'chord-string-line';
    line.style.left = (CHORD_PAD + s * CHORD_COL_GAP) + 'px';
    line.style.height = gridH + 'px';
    grid.appendChild(line);
  }
  // linhas horizontais = trastes (a primeira mais grossa se for posição aberta)
  for (let r = 0; r <= windowSize; r++){
    const line = document.createElement('div');
    line.className = 'chord-fret-line' + (r === 0 && openPosition ? ' nut' : '');
    line.style.top = r * CHORD_ROW_GAP + 'px';
    line.style.width = gridW + 'px';
    line.style.left = CHORD_PAD + 'px';
    grid.appendChild(line);
  }
  // bolinhas, centradas exatamente sobre a corda
  frets.forEach((f, stringIdx) => {
    if (f === null || (openPosition && f === 0)) return;
    const row = f - windowStart - (openPosition ? 1 : 0);
    const dot = document.createElement('span');
    const notePc = (OPEN_STRING_PC[stringIdx] + f) % 12;
    dot.className = 'chord-dot' + (notePc === rootPc ? ' root' : '');
    dot.style.left = (CHORD_PAD + stringIdx * CHORD_COL_GAP) + 'px';
    dot.style.top = (row * CHORD_ROW_GAP + CHORD_ROW_GAP / 2) + 'px';
    grid.appendChild(dot);
  });

  wrap.appendChild(grid);
  container.appendChild(wrap);
}

// ---------- Diagrama horizontal de escala (braço inteiro, estilo "cartão") ----------
function renderScalePattern(container, rootPc, intervals, numFrets = 12){
  container.innerHTML = '';
  const scalePcs = new Set(intervals.map(iv => (rootPc + iv) % 12));

  const wrap = document.createElement('div');
  wrap.className = 'scale-fretboard-wrap';

  const grid = document.createElement('div');
  grid.className = 'scale-grid';
  grid.style.gridTemplateColumns = `repeat(${numFrets + 1}, 32px)`;

  for (let displayRow = 0; displayRow < 6; displayRow++){
    const stringIdx = 5 - displayRow;
    for (let fret = 0; fret <= numFrets; fret++){
      const cell = document.createElement('div');
      cell.className = 'scale-cell' + (fret === 0 ? ' nut' : '');
      const pc = (OPEN_STRING_PC[stringIdx] + fret) % 12;
      if (scalePcs.has(pc)){
        const dot = document.createElement('span');
        const isRoot = pc === rootPc;
        dot.className = 'scale-dot' + (isRoot ? ' root' : '');
        dot.textContent = noteNameFromPc(pc);
        cell.appendChild(dot);
      }
      grid.appendChild(cell);
    }
  }

  wrap.appendChild(grid);

  const markers = document.createElement('div');
  markers.className = 'fret-markers';
  markers.style.gridTemplateColumns = `repeat(${numFrets + 1}, 32px)`;
  for (let fret = 0; fret <= numFrets; fret++){
    const m = document.createElement('span');
    if ([3,5,7,9].includes(fret)) m.textContent = '•';
    if (fret === 12) m.textContent = '••';
    markers.appendChild(m);
  }
  wrap.appendChild(markers);

  container.appendChild(wrap);
}

// ---------- Acordes e escalas dos cursos ----------
const _ = null;
const EXTRA_ACORDES = {   // chave: [nome, grupo, semitons, forma E (6ª), forma A (5ª), forma D (4ª)]
  '5':['5 (power chord)','Tríades',[0,7],[0,2,2,_,_,_],[_,0,2,2,_,_],[_,_,0,2,3,_]],
  'aum':['Aumentado','Tríades',[0,4,8],[0,3,2,1,1,0],[_,0,3,2,2,1],[_,_,0,3,3,2]],
  'sus2':['sus2','Suspensos',[0,2,7],_,[_,0,2,2,0,0],[_,_,0,2,3,0]],
  'sus4':['sus4','Suspensos',[0,5,7],[0,2,2,2,0,0],[_,0,2,2,3,0],[_,_,0,2,3,3]],
  '7M':['7M (sétima maior)','Tétrades',[0,4,7,11],[0,2,1,1,0,0],[_,0,2,1,2,0],[_,_,0,2,2,2]],
  'm7b5':['m7(♭5) meio diminuto','Tétrades',[0,3,6,10],[0,1,0,0,_,_],[_,0,1,0,1,_],[_,_,0,1,1,1]],
  'dim':['° (diminuto)','Tétrades',[0,3,6,9],[0,1,2,0,2,0],[_,0,1,2,1,2],[_,_,0,1,0,1]],
  '6':['6','Com extensão',[0,4,7,9],[0,2,2,1,2,0],[_,0,2,2,2,2],[_,_,0,2,0,2]],
  'm6':['m6','Com extensão',[0,3,7,9],[0,2,2,0,2,0],[_,0,2,2,1,2],[_,_,0,2,0,1]],
  'add9':['add9','Com extensão',[0,2,4,7],[0,2,4,1,0,0],[_,0,2,4,2,0],_],
  '9':['9 (nona)','Com extensão',[0,2,4,7,10],[0,2,0,1,0,2],[_,0,-1,0,0,0],_],
};
const CHORD_INTERVALS = { maior:[0,4,7], menor:[0,3,7], '7':[0,4,7,10], m7:[0,3,7,10] };
for (const [k, [nome, , iv, E, A, D]] of Object.entries(EXTRA_ACORDES)){
  CHORD_SHAPES[k] = {}; if (E) CHORD_SHAPES[k].E = E; if (A) CHORD_SHAPES[k].A = A; if (D) CHORD_SHAPES[k].D = D;
  CHORD_QUALITY_LABELS[k] = nome; CHORD_INTERVALS[k] = iv;
}
const ESCALAS_EXTRA = {
  'Modos gregos':{ dorico:['Dórico',[0,2,3,5,7,9,10]], frigio:['Frígio',[0,1,3,5,7,8,10]], lidio:['Lídio',[0,2,4,6,7,9,11]], mixolidio:['Mixolídio',[0,2,4,5,7,9,10]], locrio:['Lócrio',[0,1,3,5,6,8,10]] },
  'Variações menores':{ harmonica:['Menor harmônica',[0,2,3,5,7,8,11]], melodica:['Menor melódica',[0,2,3,5,7,9,11]], harmoeolio:['Harmoeólio',[0,2,3,5,7,8,10,11]], melodorico:['Melodórico',[0,2,3,5,7,9,10,11]], cigana:['Menor cigana',[0,2,3,6,7,8,11]] },
  'Blues e bebop':{ blues:['Pentatônica blues (maior)',[0,2,3,4,7,9]], bluesm:['Blues menor',[0,3,5,6,7,10]], voodoo:['Blues voodoo',[0,3,5,6,7,9]], bebop:['Bebop dominante',[0,2,4,5,7,9,10,11]] },
  'Outras pentatônicas':{ p7:['Pentatônica M7',[0,4,5,7,10]], p7s4:['Pentatônica M7(#4)',[0,4,6,7,10]], pm6:['Pentatônica m6',[0,3,5,7,9]], pmeio:['Pentatônica meio diminuta',[0,3,5,6,10]], pdim:['Pentatônica diminuta',[0,3,5,6,9]], hirajoshi:['Hirajoshi',[0,2,3,7,8]] },
  'Simétricas':{ diminuta:['Diminuta',[0,2,3,5,6,8,9,11]], domdim:['Dominante diminuta',[0,1,3,4,6,7,9,10]], tons:['Tons inteiros',[0,2,4,6,8,10]] },
};
for (const g of Object.values(ESCALAS_EXTRA)) for (const [k, [label, intervals]] of Object.entries(g)) SCALE_TYPES[k] = { label, intervals };
