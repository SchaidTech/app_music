/* Estado do Desafio 365 dias: data de início, dias concluídos e índice dos exercícios disponíveis. */
const Desafio = (() => {
  const KEY = 'appMusica.desafio.v1', TOTAL = 365;
  let E = { inicio: null, feitos: {} };
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r) E = Object.assign(E, r); } catch (e) {}
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (x) {} };
  const dstr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoje = () => dstr(new Date());
  const dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  const addDias = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
  let indice = null;
  async function carregaIndice() { if (indice) return indice; try { indice = await (await fetch('desafio/index.json', { cache: 'no-cache' })).json(); } catch (e) { indice = { total: TOTAL, dias: [] }; } return indice; }
  async function carregaDia(n) { const r = await fetch(`desafio/dia-${String(n).padStart(3, '0')}.json`); if (!r.ok) throw new Error('Exercício indisponível'); return r.json(); }
  return {
    TOTAL, carregaIndice, carregaDia, hoje, addDias,
    iniciado: () => !!E.inicio, inicio: () => E.inicio,
    comecar: (data) => { E.inicio = data || hoje(); salva(); },
    reiniciar: () => { E = { inicio: null, feitos: {} }; salva(); },
    diaAtual: () => (E.inicio ? Math.max(1, Math.min(TOTAL, dias(E.inicio, hoje()) + 1)) : 0),
    feito: (n) => !!E.feitos[n], marca: (n, on) => { if (on === false) delete E.feitos[n]; else E.feitos[n] = hoje(); salva(); },
    totalFeitos: () => Object.keys(E.feitos).length,
    sequencia: () => { const dsFeitos = new Set(Object.values(E.feitos)); let s = hoje(), n = 0; if (!dsFeitos.has(s)) s = addDias(s, -1); while (dsFeitos.has(s)) { n++; s = addDias(s, -1); } return n; },
    dataDoDia: (n) => (E.inicio ? addDias(E.inicio, n - 1) : null),
  };
})();
