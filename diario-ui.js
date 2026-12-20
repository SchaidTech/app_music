/* Tela do Diário de prática */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DR = window.Diario;
  const R = 54, C = 2 * Math.PI * R;
  const min = (s) => Math.floor(s / 60);
  const fmt = (s) => { const m = Math.round(s / 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; };
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

  function anelHtml(seg, meta) {
    const p = Math.min(1, seg / 60 / meta);
    return `<div class="dr-anel${p >= 1 ? ' ok' : ''}"><svg viewBox="0 0 132 132"><circle class="f" cx="66" cy="66" r="${R}"/><circle class="p" cx="66" cy="66" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - p)).toFixed(1)}"/></svg><div><b>${min(seg)}</b><small>min hoje</small></div></div>`;
  }

  function hoje() {
    const seg = DR.segDia(DR.hoje()), meta = DR.meta(), seq = DR.sequencia(), melhor = DR.melhorSequencia();
    $('hojeCard').innerHTML = `<div class="dr-hoje">${anelHtml(seg, meta)}<div class="dr-lado">
      <div class="l">Sequência<b class="o">${seq} ${seq === 1 ? 'dia' : 'dias'}</b></div>
      <div class="l">Melhor<b>${melhor} ${melhor === 1 ? 'dia' : 'dias'}</b></div>
      <div class="dr-meta"><span>Meta</span><div><button type="button" data-d="-5" aria-label="Diminuir meta">−</button><output>${meta} min</output><button type="button" data-d="5" aria-label="Aumentar meta">+</button></div></div>
    </div></div>
    <p class="mt-dica" style="text-align:left;margin:12px 0 0">Um dia entra na sequência com pelo menos 5 minutos de prática.</p>`;
    $('hojeCard').querySelectorAll('.dr-meta button').forEach((b) => b.addEventListener('click', () => { DR.meta(DR.meta() + +b.dataset.d); render(); }));
  }

  function stats() {
    const sem = DR.semana(), ss = sem.reduce((a, d) => a + d.seg, 0), dias = sem.filter((d) => d.seg >= DR.MIN_DIA).length;
    $('stats').innerHTML = `<div class="dr-stat"><b>${fmt(ss)}</b><span>Esta semana</span></div><div class="dr-stat"><b>${dias}/7</b><span>Dias na semana</span></div><div class="dr-stat"><b>${fmt(DR.total())}</b><span>Total</span></div>`;
  }

  function semana() {
    const sem = DR.semana(), meta = DR.meta() * 60, maxSeg = Math.max(meta, ...sem.map((d) => d.seg), 60), H = 118, h0 = DR.hoje();
    const mods = new Set();
    $('semana').innerHTML = sem.map((d, i) => {
      const parts = Object.entries(d.s).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
      parts.forEach(([m]) => mods.add(m));
      const alt = d.seg ? Math.max(4, d.seg / maxSeg * H) : 4;
      const inner = parts.map(([m, v]) => `<i style="height:${(v / d.seg * 100).toFixed(1)}%;background:${DR.CORES[m] || '#888'}"></i>`).join('');
      return `<div class="dr-col${d.data === h0 ? ' hoje' : ''}">${d.seg ? `<em>${min(d.seg)}</em>` : ''}<div class="dr-barra" style="height:${alt}px">${inner}</div><span>${DIAS[i]}</span></div>`;
    }).join('') + `<div class="dr-linha" style="bottom:${(meta / maxSeg * H + 26).toFixed(0)}px"></div>`;
    $('legenda').innerHTML = [...mods].map((m) => `<span><i style="background:${DR.CORES[m]}"></i>${DR.NOMES[m] || m}</span>`).join('') || 'Nada registrado ainda nesta semana.';
  }

  let selecionado = null;
  function mapa() {
    const h0 = DR.hoje(), ini = DR.addDias(DR.inicioSemana(), -7 * 11), cel = [];
    for (let k = 0; k < 84; k++) {
      const s = DR.addDias(ini, k), m = min(DR.segDia(s)), fut = s > h0;
      const n = fut ? 0 : m >= 40 ? 4 : m >= 20 ? 3 : m >= 5 ? 2 : m >= 1 ? 1 : 0;
      cel.push(`<button type="button" class="dr-d${fut ? ' fut' : ''}${s === h0 ? ' hoje' : ''}${s === selecionado ? ' sel' : ''}" data-n="${n}" data-s="${s}" role="gridcell" aria-label="${s}, ${m} minutos"></button>`);
    }
    $('mapa').innerHTML = cel.join('');
    $('mapa').querySelectorAll('.dr-d').forEach((b) => b.addEventListener('click', () => { selecionado = b.dataset.s; detalhe(selecionado); mapa(); }));
  }
  function detalhe(s) {
    const x = DR.dados().d[s], [a, m, d] = s.split('-'), seg = DR.segDia(s);
    if (!seg) { $('detalhe').innerHTML = `<b>${d}/${m}/${a}</b>: sem prática registrada.`; return; }
    const partes = Object.entries(x.s).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${DR.NOMES[k] || k} ${fmt(v)}`).join(' · ');
    $('detalhe').innerHTML = `<b>${d}/${m}/${a}</b>: ${fmt(seg)} no total<br>${partes}${x.t ? `<br>${x.t} ${x.t === 1 ? 'tópico concluído' : 'tópicos concluídos'}` : ''}`;
  }

  function modulos() {
    const r = DR.porModulo(30), es = Object.entries(r).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), mx = es.length ? es[0][1] : 1;
    $('modulos').innerHTML = es.length ? es.map(([m, v]) => `<div class="dr-mod"><span>${DR.NOMES[m] || m}</span><div class="b"><i style="width:${(v / mx * 100).toFixed(0)}%;background:${DR.CORES[m] || '#888'}"></i></div><output>${fmt(v)}</output></div>`).join('') : '<div class="dr-vazio">Quando você estudar, o tempo de cada parte aparece aqui.</div>';
  }

  function render() { DR.recarrega(); hoje(); stats(); semana(); mapa(); modulos(); if (selecionado) detalhe(selecionado); }

  /* backup */
  const aviso = (t, erro) => { const a = $('aviso'); a.textContent = t; a.hidden = false; a.classList.toggle('erro', !!erro); };
  $('exp').addEventListener('click', () => {
    const blob = new Blob([DR.exporta()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'app-musica-backup-' + DR.hoje() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); aviso('Backup exportado. Guarde o arquivo em um lugar seguro.');
  });
  $('imp').addEventListener('click', () => $('arq').click());
  $('arq').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    if (!confirm('Importar este backup vai substituir o progresso salvo neste aparelho. Continuar?')) return;
    try { const n = DR.importa(await f.text()); aviso(`Backup importado (${n} itens). Recarregue as outras telas para ver tudo atualizado.`); render(); }
    catch (err) { aviso('Não consegui importar: ' + err.message, true); }
  });

  render();
  setInterval(() => { if (!document.hidden) render(); }, 30000);
})();
