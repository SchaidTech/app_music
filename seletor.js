// Painel de escolha no estilo do app (substitui a lista nativa do <select>, que continua guardando o valor)
function seletorBonito(sel, titulo, graus){
  const CORES = ['#ff9437','#35e0ff','#b88cff','#5be38a','#ff5fa2'];
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sl-btn'; btn.setAttribute('aria-haspopup', 'dialog');
  sel.hidden = true; sel.after(btn);
  const rotulo = () => {
    const o = sel.value ? sel.selectedOptions[0] : null;
    btn.classList.toggle('on', !!o);
    btn.innerHTML = `<span><small>${o ? o.parentElement.label : 'Explorar'}</small>${o ? o.textContent : titulo}</span><i>▾</i>`;
  };
  function abrir(){
    const fundo = document.createElement('div'); fundo.className = 'sl-fundo';
    fundo.innerHTML = `<div class="sl-painel" role="dialog" aria-modal="true" aria-label="${titulo}"><div class="sl-topo"><b>${titulo}</b><button type="button" class="sl-x" aria-label="Fechar">✕</button></div><div class="sl-corpo">`
      + [...sel.querySelectorAll('optgroup')].map((g, i) => `<section style="--c:${CORES[i % CORES.length]}"><h4>${g.label}</h4><div class="sl-grade">`
        + [...g.children].map(o => `<button type="button" class="sl-item${o.value === sel.value ? ' on' : ''}" data-v="${o.value}">${o.textContent}<small>${graus(o.value)}</small></button>`).join('') + '</div></section>').join('') + '</div></div>';
    const fechar = () => { fundo.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', tecla); btn.focus(); };
    const tecla = e => { if (e.key === 'Escape') fechar(); };
    fundo.addEventListener('click', e => {
      const it = e.target.closest('.sl-item');
      if (it){ sel.value = it.dataset.v; sel.dispatchEvent(new Event('change')); rotulo(); fechar(); }
      else if (e.target === fundo || e.target.closest('.sl-x')) fechar();
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(fundo); document.body.style.overflow = 'hidden';
    (fundo.querySelector('.sl-item.on') || fundo.querySelector('.sl-x')).focus();
  }
  btn.addEventListener('click', abrir);
  // os botões fixos (Maior, Menor…) limpam o select: atualiza o rótulo depois do clique
  document.addEventListener('click', () => setTimeout(rotulo));
  rotulo();
}
