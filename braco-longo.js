/* Braço horizontal comprido (até 15 casas) com escala + notas do acorde. Cordas: 1ª em cima. */
const BracoLongo = (() => {
  const NN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const OPEN_PC = [4, 9, 2, 7, 11, 4];        // 6ª → 1ª
  const X0 = 34, DX = 22.4, Y0 = 16, DY = 22, N = 15;
  const cx = (f) => (f === 0 ? X0 - 15 : X0 + DX * (f - 0.5));
  /* o: {escala:Set, acorde:Set, raizEscala, raizAcorde, nomes:{pc:nome}, rotulo:'nome'|'nenhum', janela:[a,b]|null} */
  function render(el, o) {
    const w = X0 + DX * N + 10, h = Y0 * 2 + DY * 5 + 22, jan = o.janela;
    let s = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block" role="img" aria-label="Braço com a escala e as notas do acorde">`;
    for (let f = 0; f <= N; f++) {
      const x = X0 + DX * f, nut = f === 0;
      s += `<line x1="${x}" y1="${Y0 - 4}" x2="${x}" y2="${Y0 + DY * 5 + 4}" stroke="${nut ? '#d9d3c3' : '#55555e'}" stroke-width="${nut ? 5 : 2}"/>`;
    }
    [3, 5, 7, 9, 12, 15].forEach((f) => {
      const x = cx(f), my = Y0 + DY * 2.5;
      if (f === 12) s += `<circle cx="${x}" cy="${Y0 + DY * 1.5}" r="3.2" fill="#2b2b33"/><circle cx="${x}" cy="${Y0 + DY * 3.5}" r="3.2" fill="#2b2b33"/>`; else s += `<circle cx="${x}" cy="${my}" r="3.2" fill="#2b2b33"/>`;
    });
    for (let r = 0; r < 6; r++) { const y = Y0 + DY * r, wd = [.9, 1.2, 1.5, 2, 2.5, 3.1][r]; s += `<line x1="${X0 - 24}" y1="${y}" x2="${X0 + DX * N}" y2="${y}" stroke="${r < 3 ? '#d6d6dc' : '#a8a8b2'}" stroke-width="${wd}"/>`; }
    for (let f = 0; f <= N; f++) if ([0, 3, 5, 7, 9, 12, 15].includes(f)) s += `<text x="${cx(f)}" y="${h - 4}" text-anchor="middle" font-size="9" fill="#8d8a82" font-family="Inter,sans-serif">${f}</text>`;
    let notas = '';
    for (let r = 0; r < 6; r++) for (let f = 0; f <= N; f++) {
      const si = 5 - r, pc = (OPEN_PC[si] + f) % 12, x = cx(f), y = Y0 + DY * r;
      if (jan && (f < jan[0] || f > jan[1])) continue;
      const noAc = o.acorde && o.acorde.has(pc), noEs = o.escala && o.escala.has(pc);
      if (!noAc && !noEs) continue;
      const nome = (o.nomes && o.nomes[pc]) || NN[pc], raizAc = noAc && pc === o.raizAcorde, raizEs = pc === o.raizEscala;
      if (noAc) notas += `<g><circle cx="${x}" cy="${y}" r="9.5" fill="#ff9437" opacity=".35"/><circle cx="${x}" cy="${y}" r="8" fill="#ff9437"${raizAc ? ' stroke="#fff4e0" stroke-width="2.2"' : ''}/>${o.rotulo !== 'nenhum' ? `<text x="${x}" y="${y + 3}" text-anchor="middle" font-size="8" font-weight="700" fill="#1a0f00" font-family="Inter,sans-serif">${nome}</text>` : ''}</g>`;
      else notas += `<g><circle cx="${x}" cy="${y}" r="6.6" fill="#241a10" stroke="${raizEs ? '#ffd9a8' : '#a8641f'}" stroke-width="${raizEs ? 1.8 : 1.2}"/>${o.rotulo !== 'nenhum' ? `<text x="${x}" y="${y + 2.8}" text-anchor="middle" font-size="7" font-weight="600" fill="#c9a77a" font-family="Inter,sans-serif">${nome}</text>` : ''}</g>`;
    }
    el.innerHTML = s + notas + '</svg>';
  }
  return { render };
})();
