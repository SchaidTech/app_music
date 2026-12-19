// Plano de estudos: os 10 cursos reorganizados por assunto
(function(){
  const C = {M:'metodo-guitarra-nivel-1',A:'guia-de-acordes',E:'guia-de-escalas',P:'palhetada-alternada',L:'dominando-ligaduras',S:'domine-escala-maior',N:'domine-pentatonica',G:'domine-modos-gregos',W:'arpejos-sweep-picking',T:'tapping'};
  // [nível, título, módulos (índices a partir de 0)]
  const U = [
    [1,'Primeiros passos e leitura','M0,1 E1 S0 N0'],[1,'Técnica básica','M2 P0,1 L0'],[1,'Teoria básica','M3 A0 E0,2'],
    [1,'Acordes e ritmo','M4,6 A1'],[1,'Acordes no sistema CAGED','A2,3'],[1,'Pentatônica: fundamentos','E3 N1,2'],
    [1,'Escala maior: fundamentos','E5 S1,2'],[1,'Primeiros solos','M5 P2,3'],
    [2,'Intervalos e tríades','A5,6,7,8 W1'],[2,'Pentatônica pelo braço','N3,4,9,10,13,15'],[2,'Técnica na pentatônica','P6 L1 N7,8,12'],
    [2,'Blues e licks','E4 N5,6,14 P9 L6'],[2,'Escala maior pelo braço','S3,4,5,6,7,8,20'],[2,'Técnica e padrões na escala','P4,5,7,8 L2,3,4 S9,10,11,17'],
    [2,'Expressão e fraseado','S12,13,14,15'],[2,'Tétrades e campo harmônico','A4,9,10,11 S18'],[2,'Tapping','T0,1,2,3,4,5 S16 N11'],
    [3,'Acordes avançados','A12,13,14'],[3,'Modos gregos: conceitos','S19 G0,1,3,4,18'],[3,'Riffs e harmonia modal','G2,5,6,7'],
    [3,'Improvisação modal','G8,9,10,11,12,13,14,15,16,17'],[3,'Arpejos com sweep picking','W0,2,3,4,5,6,7 L5'],[3,'Arpejos com tapping','T6,7'],
    [3,'Outras escalas','E6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22']];
  const NIV = ['Iniciante','Intermediário','Avançado'], KEY = 'appMusica.plano.v1';
  let nivel = 0; try{ nivel = Number(localStorage.getItem(KEY)) || 0; }catch(e){}
  let dados = null, ordem = [];
  async function carregar(ctx){
    if (!dados){
      dados = {}; for (const id of Object.values(C)) dados[id] = await ctx.getCourse(id);
    }
  }
  function montar(){
    const dias = [];
    U.forEach(([n, titulo, mods]) => {
      const revisao = n - 1 < nivel, meta = revisao ? 12 : 5;   // conteúdo abaixo do seu nível anda mais rápido
      let dia = null;
      mods.split(' ').forEach(g => g.slice(1).split(',').forEach(i => {
        const curso = dados[C[g[0]]];
        curso.modules[+i].topics.forEach(t => {
          const peso = 1 + Math.min(8, (t.blocks || []).filter(b => b.type === 'exercise').length) * .5;
          if (!dia || dia.peso + peso > meta){ dia = {titulo, revisao, itens:[], peso:0}; dias.push(dia); }
          dia.itens.push({curso, t}); dia.peso += peso;
        });
      }));
    });
    ordem = dias.flatMap((d, i) => d.itens.map(x => ({...x, dia:i + 1})));
    return dias;
  }
  window.Plano = {
    unidades: U, cursos: C,
    async render(ctx){
      const {app, back, esc, isDone} = ctx;
      back.href = '#/'; back.textContent = '‹ Cursos';
      app.innerHTML = '<div class="sub">Montando o plano…</div>';
      await carregar(ctx);
      if (!location.hash.startsWith('#/plano')) return;
      const dias = montar(), feito = x => isDone(x.curso.id, x.t.id);
      const atual = dias.findIndex(d => !d.itens.every(feito)), total = ordem.length, n = ordem.filter(feito).length;
      const lista = d => d.itens.map(x => `<a class="pl-item${feito(x) ? ' ok' : ''}" href="#/c/${esc(x.curso.id)}/t/${esc(x.t.id)}" data-plano><i>${feito(x) ? '✓' : ''}</i><span><b>${esc(x.t.title)}</b><small>${esc(x.curso.title)}</small></span></a>`).join('');
      let html = `<div class="eyebrow">Plano de estudos</div><h1 class="h-title">Meu nível: ${NIV[nivel]}</h1>
        <div class="bib-chips">${NIV.map((v, i) => `<button type="button" class="bib-chip" data-i="${i}" aria-pressed="${i === nivel}">${v}</button>`).join('')}</div>
        <div class="sub pl-res">${dias.length} dias · ${n} de ${total} tópicos concluídos</div>
        <p class="pl-rot"><b>Rotina de cada dia:</b> 5 min de aquecimento, depois as aulas do dia e, no final, 5 min repetindo o exercício mais difícil da véspera. Marque cada tópico como concluído para o plano avançar.</p>`;
      if (atual >= 0) html += `<div class="pl-hoje"><div class="eyebrow">Hoje · Dia ${atual + 1}${dias[atual].revisao ? ' · revisão' : ''}</div><h2>${esc(dias[atual].titulo)}</h2>${lista(dias[atual])}</div>`;
      else html += '<div class="pl-hoje"><h2>Plano concluído. Parabéns!</h2></div>';
      let ult = '';
      dias.forEach((d, i) => {
        if (d.titulo !== ult){ ult = d.titulo; html += `<h3 class="pl-un">${esc(ult)}${d.revisao ? ' <em>revisão</em>' : ''}</h3>`; }
        html += `<details class="pl-dia" data-d="${i}"><summary>Dia ${i + 1}<small>${d.itens.every(feito) ? '✓ concluído' : d.itens.length + (d.itens.length > 1 ? ' tópicos' : ' tópico')}</small></summary></details>`;
      });
      app.innerHTML = html;
      app.querySelectorAll('.pl-dia').forEach(el => el.addEventListener('toggle', () => { if (el.open && !el.querySelector('.pl-item')) el.insertAdjacentHTML('beforeend', lista(dias[el.dataset.d])); }));
      app.querySelectorAll('.bib-chip').forEach(b => b.onclick = () => { nivel = +b.dataset.i; try{ localStorage.setItem(KEY, nivel); }catch(e){} this.render(ctx); });
    },
    // dentro de uma aula aberta pelo plano: voltar e "próximo" seguem o plano
    ajustar(app, back, cid, tid){
      const i = ordem.findIndex(x => x.curso.id === cid && x.t.id === tid);
      if (i < 0) return;
      back.href = '#/plano'; back.textContent = '‹ Plano';
      const aj = (a, x, rot) => { if (!a || !x) return; a.href = `#/c/${x.curso.id}/t/${x.t.id}`; a.classList.remove('vazio'); a.textContent = ''; const sm = document.createElement('small'); sm.textContent = rot; a.append(sm, x.t.title); };
      aj(app.querySelector('.tp-nav .prox'), ordem[i + 1], `Próximo no plano · dia ${ordem[i + 1] ? ordem[i + 1].dia : ''} ›`);
      aj(app.querySelector('.tp-nav .ant'), ordem[i - 1], '‹ Anterior no plano');
    }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-plano]')) window.Plano.ativo = true;
    else if (e.target.closest('.cv-card, .bottom-nav a, nav a')) window.Plano.ativo = false;
  });
})();
