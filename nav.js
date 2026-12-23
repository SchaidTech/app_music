/* Barra de navegação inferior (todas as telas) */
(function(){
  const page = location.pathname.split('/').pop() || 'index.html';
  const FERR = ['modulo-acordes-escalas.html', 'modulo-harmonia.html', 'modulo-improviso.html', 'modulo-tab.html', 'modulo-intervalos.html', 'modulo-diario.html', 'modulo-praticar.html', 'modulo-desafio.html', 'modulo-exercicio.html'];
  const atual = FERR.includes(page) ? 'modulo-praticar.html' : page;
  const items = [['index.html', 'Início', 'M4 11l8-7 8 7v9H4z'], ['modulo-cursos.html', 'Cursos', 'M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v13h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z'],
    ['modulo-praticar.html', 'Praticar', 'M12 3c4 0 7 2.5 7 7 0 5-4 10-7 11-3-1-7-6-7-11 0-4.500 3-7 7-7z'], ['modulo-metronomo.html', 'BPM', 'M9 3h6l3.5 18h-13z M12 17l4-9'], ['modulo-afinador.html', 'Afinador', 'M8 3v6a4 4 0 0 0 8 0V3 M12 13v8']];
  const nav = document.createElement('nav'); nav.className = 'bnav'; nav.setAttribute('aria-label', 'Navegação principal');
  nav.innerHTML = items.map(([h, n, d]) => `<a href="${h}"${h === atual ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${n}</span></a>`).join('');
  document.body.appendChild(nav); document.body.classList.add('has-bnav');
})();
