/* Tela do Desafio 365 dias: progresso, exercício de hoje e calendário */
(async () => {
  'use strict';
  const $ = (id) => document.getElementById(id), D = Desafio, R = 54, C = 2 * Math.PI * R;
  const ind = await D.carregaIndice(), pronto = new Map(ind.dias.map((d) => [d.dia, d]));
  const fmtData = (s) => { const [a, m, d] = s.split('-'); return `${d}/${m}`; };
  let selecionado = null;

  function topo() {
    const atual = D.diaAtual(), feitos = D.totalFeitos(), p = Math.min(1, feitos / D.TOTAL);
    if (!D.iniciado()) {
      $('topo').innerHTML = `<div class="selector-label">Pronto para começar?</div><p class="ex-txt" style="margin-bottom:14px">Ao começar, o dia 1 é hoje e cada dia seguinte libera um novo exercício.</p><button type="button" class="btn-main" id="comecar" style="width:100%">Começar o desafio hoje</button>`;
      $('comecar').addEventListener('click', () => { D.comecar(); render(); }); return;
    }
    $('topo').innerHTML = `<div class="dc-topo"><div class="dr-anel${p >= 1 ? ' ok' : ''}" style="width:104px;height:104px"><svg viewBox="0 0 132 132"><circle class="f" cx="66" cy="66" r="${R}"/><circle class="p" cx="66" cy="66" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - p)).toFixed(1)}"/></svg><div><b style="font-size:1.8rem">${feitos}</b><small>de 365</small></div></div>
      <div class="dr-lado"><div class="l">Hoje é o dia<b class="o">${atual}</b></div><div class="l">Sequência<b>${D.sequencia()} ${D.sequencia() === 1 ? 'dia' : 'dias'}</b></div><div class="l">Começou em<b>${fmtData(D.inicio())}</b></div></div></div>`;
  }

  function sugestao() {          // primeiro exercício disponível e ainda não feito, até o dia de hoje
    const atual = D.diaAtual() || 1;
    for (let n = 1; n <= atual; n++) if (pronto.has(n) && !D.feito(n)) return n;
    return pronto.has(atual) ? atual : null;
  }
  function hoje() {
    const a = $('hoje'), atual = D.diaAtual() || 1, n = sugestao(), e = n ? pronto.get(n) : null;
    if (e) { a.href = `modulo-exercicio.html?dia=${n}`; a.innerHTML = `<div class="eyebrow">${n === atual ? 'Exercício de hoje' : 'Exercício pendente'} · dia ${n}</div><h2>${e.titulo}</h2><div class="ex-tags" style="margin:6px 0 14px">${e.tags.map((t) => `<span>${t}</span>`).join('')}<span class="n">nível ${e.nivel}</span></div><span class="btn-main" style="width:100%">${D.feito(n) ? 'Praticar de novo' : 'Praticar agora'}</span>`; }
    else { a.removeAttribute('href'); a.innerHTML = `<div class="eyebrow">Dia ${atual}</div><h2>Exercício ainda não disponível</h2><p class="ex-txt" style="color:var(--ink-dim)">O exercício deste dia ainda não foi adicionado ao app. Enquanto isso, você pode refazer os anteriores.</p>`; }
  }

  function calendario() {
    const atual = D.diaAtual(), cel = [];
    for (let n = 1; n <= D.TOTAL; n++) {
      const liberado = D.iniciado() && n <= atual, tem = pronto.has(n), feito = D.feito(n);
      const cls = ['dc-d']; if (feito) cls.push('feito'); else if (tem && liberado) cls.push('pronto'); else if (!liberado) cls.push('fut'); if (n === atual && D.iniciado()) cls.push('hoje');
      cel.push(`<button type="button" class="${cls.join(' ')}" data-n="${n}" aria-label="Dia ${n}"></button>`);
    }
    $('cal').innerHTML = cel.join('');
    $('cal').querySelectorAll('.dc-d').forEach((b) => b.addEventListener('click', () => { selecionado = +b.dataset.n; detalhe(selecionado); }));
  }
  function detalhe(n) {
    const atual = D.diaAtual(), e = pronto.get(n), box = $('det'), liberado = D.iniciado() && n <= atual;
    if (!e) { box.innerHTML = `<b>Dia ${n}</b>: exercício ainda não adicionado.`; return; }
    if (!liberado) { box.innerHTML = `<b>Dia ${n}</b>: ${e.titulo}.<br>${D.iniciado() ? 'Libera em ' + fmtData(D.dataDoDia(n)) + '.' : 'Comece o desafio para liberar.'}`; return; }
    box.innerHTML = `<b>Dia ${n}</b>: ${e.titulo}${D.feito(n) ? ' (concluído)' : ''}<br><a href="modulo-exercicio.html?dia=${n}" style="color:var(--orange);font-weight:600">Abrir exercício ›</a>`;
  }

  $('reinicia').addEventListener('click', () => { if (confirm('Reiniciar o desafio apaga os dias concluídos e volta para o dia 1. Continuar?')) { D.reiniciar(); render(); } });
  function render() { topo(); hoje(); calendario(); if (selecionado) detalhe(selecionado); }
  render();
})();
