/* PDF da tablatura, gerado no aparelho a partir do JSON do exercício (funciona sem internet) */
(function () {
  let FT = null;                                  // fontes TrueType embutidas no PDF
  const carrega = () => FT ? Promise.resolve(FT) : fetch('fontes/pdf-fontes.json').then((r) => r.json()).then((f) => (FT = f));
  carrega().catch(() => {});
  function gerar(J) {
    const paginas = []; let c = '', y = 0;
    const n2 = (v) => +v.toFixed(2), esc = (s) => String(s).replace(/[^\x20-\xff]/g, '-').replace(/[\\()]/g, '\\$&');
    const larguraTxt = (t, tam, f) => [...esc(t).replace(/\\(.)/g, '$1')].reduce((a, ch) => a + FT[f].w[ch.charCodeAt(0) - 32], 0) * tam / 1000;
    const txt = (x, yy, t, tam = 9, neg) => { const f = neg ? 1 : 0; c += `BT /F${f + 1} ${tam} Tf ${n2(x)} ${n2(842 - yy)} Td (${esc(t)}) Tj ET\n`; };
    const centro = (yy, t, tam, f) => { c += `BT /F${f + 1} ${tam} Tf ${n2(297.5 - larguraTxt(t, tam, f) / 2)} ${n2(842 - yy)} Td (${esc(t)}) Tj ET\n`; };
    const cor = (r) => { c += `${r} rg ${r} RG\n`; }, TINTA = '0.11 0.11 0.13', CINZA = '0.62 0.62 0.66', AMBAR = '0.82 0.42 0.04';
    const linha = (x1, y1, x2, y2, w = 0.6) => { c += `${w} w ${n2(x1)} ${n2(842 - y1)} m ${n2(x2)} ${n2(842 - y2)} l S\n`; };
    const arco = (x1, x2, yy) => { const h = 842 - yy; c += `0.8 w ${n2(x1)} ${h} m ${n2(x1 + 3)} ${h + 6} ${n2(x2 - 3)} ${h + 6} ${n2(x2)} ${h} c S\n`; };
    const andamento = (x, yy, bpm) => { c += `${n2(x)} ${n2(842 - yy - 1)} 3.6 2.6 re f\n`; linha(x + 3.4, yy, x + 3.4, yy - 9, 0.8); txt(x + 7, yy + 1, `= ${bpm}`, 9, true); };
    const M = J.compassos.map((m) => { const ns = J.notas.filter((n) => n.t >= m.inicio - 1e-6 && n.t < m.inicio + m.tempos - 1e-6); const ts = [...new Set(ns.map((n) => n.t))].sort((a, b) => a - b); return { m, ns, ts, u: Math.max(5, ts.length) }; });
    const sistemas = []; let s = [], u = 0;
    M.forEach((x) => { if (s.length && u + x.u > 32) { sistemas.push(s); s = []; u = 0; } s.push(x); u += x.u; }); if (s.length) sistemas.push(s);
    // um compasso curto sozinho no fim sobe para a linha anterior
    if (sistemas.length > 1 && sistemas[sistemas.length - 1].reduce((t2, x) => t2 + x.u, 0) <= 5) { const ult = sistemas.pop(); sistemas[sistemas.length - 1].push(...ult); }
    cor(TINTA); let tam = 25; while (larguraTxt(J.titulo, tam, 2) > 510) tam--; centro(62, J.titulo, tam, 2);
    cor(AMBAR); centro(82, `DESAFIO 365  \xb7  DIA ${J.dia}`, 9.5, 1); linha(267, 93, 328, 93, 1.6);
    cor(CINZA); centro(108, (J.afinacao.join() === '40,45,50,55,59,64' ? 'Afinação padrão' : 'Afinação alterada') + '  \xb7  P pull-off  \xb7  H hammer-on  \xb7  S slide' + (J.notas.some((n) => n.tap) ? '  \xb7  T tapping (mão direita)' : ''), 9, 0); cor(TINTA);
    y = 152; let num = 1;
    sistemas.forEach((sis) => {
      if (y > 740) { paginas.push(c); c = ''; y = 70; }
      const total = sis.reduce((a, x) => a + x.u, 0), larg = 505 * (total >= 20 ? 1 : total / 26), yc = (n) => y + (n - 1) * 9;
      cor(CINZA); for (let i = 1; i <= 6; i++) linha(48, yc(i), 48 + larg, yc(i), 0.45); cor(TINTA);
      ['T', 'A', 'B'].forEach((l, i) => txt(34, y + 14 + i * 12, l, 11, true));
      let x0 = 48; const pos = [];
      sis.forEach((x) => {
        const w = larg * x.u / total, passo = (w - 12) / x.u, px = (t) => x0 + 10 + x.ts.indexOf(t) * passo;
        cor(CINZA); linha(x0, y, x0, y + 45); cor(AMBAR); txt(x0 + 2, y - 5, num++, 7.5, true); cor(TINTA);
        J.tempos.forEach((tp, i) => {
          if (tp.beat < x.m.inicio - 1e-6 || tp.beat >= x.m.inicio + x.m.tempos - 1e-6) return;
          const alvo = x.ts.find((t) => t >= tp.beat - 1e-6), tx = alvo === undefined ? x0 + 4 : px(alvo);
          if (!tp.rall) andamento(tx + 6, y - 18, tp.bpm); else if (!(J.tempos[i - 1] || {}).rall) txt(tx - 2, y - 17, 'rall. - - - - - - - -', 9);
        });
        x.ns.forEach((n) => {
          const X = px(n.t), t = String(n.f), meia = larguraTxt(t, 9.5, 0) / 2;
          c += `1 1 1 rg ${n2(X - meia - 0.6)} ${n2(842 - yc(n.c) - 4)} ${n2(meia * 2 + 1.2)} 8 re f\n`; cor(TINTA); txt(X - meia, yc(n.c) + 3.3, t, 9.5);
          const ant = pos.filter((p) => p.c === n.c).pop();
          if (n.lig && ant) { cor(AMBAR); arco(ant.x, X, yc(n.c) - 5); txt((ant.x + X) / 2 - 2, yc(n.c) - 11, n.lig.toUpperCase(), 6, true); if (n.lig === 's') linha(ant.x + 6, yc(n.c) + (n.f < ant.f ? -3 : 3), X - 5, yc(n.c) + (n.f < ant.f ? 3 : -3), 0.8); cor(TINTA); }
          if (n.vib) { for (let k = 0; k < 9; k++) linha(X - 5 + k * 4, yc(n.c) - 9 - (k % 2) * 3, X - 1 + k * 4, yc(n.c) - 9 - ((k + 1) % 2) * 3, 0.9); }
          if (n.tap) { cor('0.55 0.2 0.75'); txt(X - 2.5, yc(n.c) - 7, 'T', 7.5, true); cor(TINTA); }
          pos.push({ c: n.c, x: X, f: n.f });
        });
        x.ts.forEach((t, i) => {                                      // hastes e barras do ritmo
          const d = x.ns.find((n) => n.t === t).d, X = px(t), prox = x.ts[i + 1];
          if (d >= 4) return; linha(X, y + 51, X, y + 64);
          const junto = prox !== undefined && Math.floor(prox) === Math.floor(t) && d <= 0.5;
          if (junto) { linha(X, y + 64, px(prox), y + 64, 2); if (d <= 0.25) linha(X, y + 60.5, px(prox), y + 60.5, 2); }
        });
        x0 += w;
      });
      cor(CINZA); linha(x0, y, x0, y + 45); cor(TINTA); y += 122;
    });
    paginas.push(c);
    const obj = ['<< /Type /Catalog /Pages 2 0 R >>', ''], ids = [];
    FT.forEach((f) => {                                               // fonte, descritor e arquivo TrueType
      const id = obj.length + 1, bin = atob(f.ttf); ids.push(id);
      obj.push(`<< /Type /Font /Subtype /TrueType /BaseFont /${f.nome} /FirstChar 32 /LastChar 255 /Widths [${f.w.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${id + 1} 0 R >>`,
        `<< /Type /FontDescriptor /FontName /${f.nome} /Flags 32 /FontBBox [${f.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${f.asc} /Descent ${f.desc} /CapHeight 700 /StemV 90 /FontFile2 ${id + 2} 0 R >>`,
        `<< /Length ${bin.length} /Length1 ${bin.length} >>\nstream\n${bin}\nendstream`);
    });
    const filhos = paginas.map((p) => { const id = obj.length + 1; obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << ${ids.map((id, i) => `/F${i + 1} ${id} 0 R`).join(' ')} >> >> /Contents ${id + 1} 0 R >>`, `<< /Length ${p.length} >>\nstream\n${p}endstream`); return `${id} 0 R`; });
    obj[1] = `<< /Type /Pages /Kids [${filhos.join(' ')}] /Count ${filhos.length} >>`;
    let pdf = '%PDF-1.4\n'; const off = obj.map((o, i) => { const at = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
    const xref = pdf.length;
    pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([Uint8Array.from(pdf, (ch) => ch.charCodeAt(0) & 255)], { type: 'application/pdf' });
  }
  async function baixar(J) {
    try { await carrega(); } catch (e) { alert('Não consegui carregar as fontes do PDF. Tente de novo com internet.'); return; }
    const nome = `tablatura-dia-${String(J.dia).padStart(3, '0')}.pdf`, blob = gerar(J);
    const arq = window.File && new File([blob], nome, { type: 'application/pdf' });
    if (/iPad|iPhone/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [arq] })) { navigator.share({ files: [arq] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  window.TabPDF = { baixar };
})();
