/* Palco 3D do Desafio 365: braço realista em perspectiva; notas aparecem como pontos de luz (sem indicar dedo).
   A mão é opcional e neutra. Unidades em cm. z cresce do capotraste (longe) para o corpo (perto da câmera).
   Destro: cabeçote para cima, corda 6ª à esquerda e 1ª à direita; a mão entra pela direita. Requer three.js r128. */
const Palco3D = (() => {
  const S = 64.8, NF = 22;                                   // escala (cm) e número de casas
  const fretZ = (n) => S * (1 - Math.pow(2, -n / 12));
  const largura = (z) => 2.15 + 0.0095 * z;                  // meia largura da escala
  const xCorda = (i, z) => (i - 2.5) * 0.328 * largura(z);    // i: 0 = 6ª ... 5 = 1ª
  const zToque = (f) => (f <= 0 ? -0.5 : fretZ(f) - 0.38 * (fretZ(f) - fretZ(f - 1)));
  const MENTA = 0xb8ffdc, ALTURA_CORDA = 0.2;
  const COMP = { prox: [4.3, 4.8, 4.5, 3.6], meio: [2.5, 2.9, 2.7, 2.0], dist: [2.1, 2.2, 2.1, 1.8] };
  const RAIO = [0.6, 0.62, 0.58, 0.5];

  /* ---------- texturas procedurais ---------- */
  function texMadeira() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 4096; const g = c.getContext('2d'); g.scale(4, 4);
    g.fillStyle = '#2a170f'; g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 520; i++) { const x = Math.random() * 256, w = 0.4 + Math.random() * 1.8, a = 0.04 + Math.random() * 0.14; g.fillStyle = Math.random() < 0.55 ? `rgba(20,9,6,${a * 1.2})` : `rgba(150,98,66,${a * 0.6})`; g.fillRect(x, Math.random() * 1024, w, 70 + Math.random() * 520); }
    for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(8,4,3,0.28)'; g.fillRect(Math.random() * 256, Math.random() * 1024, 0.7 + Math.random() * 0.6, 2 + Math.random() * 9); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 16; return t;
  }
  function texEnrolada() {
    const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
    for (let y = 0; y < 64; y += 4) { g.fillStyle = '#b9b2a0'; g.fillRect(0, y, 8, 2); g.fillStyle = '#6d6858'; g.fillRect(0, y + 2, 8, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function texBrilho() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(4, 4); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(235,255,245,0.95)'); gr.addColorStop(0.45, 'rgba(160,255,205,0.35)'); gr.addColorStop(1, 'rgba(120,255,190,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  function criaAmbiente(renderer) {                          // "estúdio" para os reflexos de trastes e cordas
    try {
      const face = (caixas) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#2b313b'); gr.addColorStop(1, '#07090c'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); (caixas || []).forEach(([x, y, w, h, a]) => { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, y, w, h); }); return c; };
      const cube = new THREE.CubeTexture([face([[20, 30, 60, 70, 0.55]]), face([[70, 20, 40, 60, 0.35]]), face([[14, 14, 100, 100, 0.9]]), face(), face([[0, 50, 128, 22, 0.3]]), face([[30, 40, 70, 40, 0.5]])]);
      cube.needsUpdate = true; const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromCubemap(cube); pm.dispose(); return rt.texture;
    } catch (e) { return null; }
  }

  function criar(container, opc) {
    const o = Object.assign({ canhoto: false, mao: false }, opc || {});
    const w0 = container.clientWidth || 360, h0 = container.clientHeight || 520;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    // densidade = tela x zoom (mínimo 2 para suavizar), limitada a ~9 milhões de pixels
    const densidade = (w, h) => { const z = (window.visualViewport && window.visualViewport.scale) || 1; return Math.min(Math.max(2, (window.devicePixelRatio || 1) * z), 6, Math.sqrt(9e6 / (w * h))); };
    renderer.setPixelRatio(densidade(w0, h0)); renderer.setSize(w0, h0);
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement); renderer.domElement.style.display = 'block';
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0b0d10, 48, 130);
    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.5, 200);
    const env = criaAmbiente(renderer); if (env) scene.environment = env;

    scene.add(new THREE.HemisphereLight(0xaab4c6, 0x2a1d14, 0.7));
    const chave = new THREE.DirectionalLight(0xfff1e0, 1.35); chave.position.set(-8, 20, 10); scene.add(chave);
    const recorte = new THREE.DirectionalLight(0x8ab4ff, 0.45); recorte.position.set(10, 6, -12); scene.add(recorte);

    const raiz = new THREE.Group(); scene.add(raiz);
    const sx = o.canhoto ? 1 : -1, hs = -sx, xc = (i, z) => hs * xCorda(i, z);   // hs: lado de onde a mão entra

    /* ---- escala (rosewood) ---- */
    const zFim = fretZ(NF) + 1.4;
    const mad = texMadeira(), madMat = new THREE.MeshStandardMaterial({ map: mad, roughness: 0.5, metalness: 0, bumpMap: mad, bumpScale: 0.3, emissive: 0x050201 });
    const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], N = 70;
    for (let k = 0; k <= N; k++) { const z = zFim * k / N, w = largura(z); pos.push(-w, 0, z, w, 0, z); uv.push(0, z / 24, 1, z / 24); if (k) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    raiz.add(new THREE.Mesh(geo, madMat));
    // laterais do braço (madeira clara, levemente arredondada)
    const ladoMat = new THREE.MeshStandardMaterial({ color: 0x8d5a30, roughness: 0.55, side: THREE.DoubleSide });
    [1, -1].forEach((sg) => { const g = new THREE.BufferGeometry(), p = [], ix = []; for (let k = 0; k <= N; k++) { const z = zFim * k / N, w = largura(z) * sg; p.push(w, 0, z, w * 1.02, -0.5, z, w * 0.94, -2.2, z); if (k) { const a = (k - 1) * 3; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); raiz.add(new THREE.Mesh(g, ladoMat)); });
    // capotraste (osso)
    const nut = new THREE.Mesh(new THREE.BoxGeometry(largura(0) * 2 + 0.2, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.45 })); nut.position.set(0, 0.2, 0); raiz.add(nut);
    // trastes cromados arredondados, com sombra de contato
    const trasteMat = new THREE.MeshStandardMaterial({ color: 0xc3c9d2, metalness: 1, roughness: 0.24, envMapIntensity: 1.25 }), sombraMat = new THREE.MeshBasicMaterial({ color: 0x050302, transparent: true, opacity: 0.5, depthWrite: false });
    for (let n = 1; n <= NF; n++) {
      const z = fretZ(n), w = largura(z) * 2 + 0.12;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, w, 40), trasteMat); t.rotation.z = Math.PI / 2; t.position.set(0, 0.075, z); raiz.add(t);
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, 0.34), sombraMat); sb.rotation.x = -Math.PI / 2; sb.position.set(0, 0.012, z); raiz.add(sb);
    }
    // marcadores de madrepérola
    const perola = new THREE.MeshStandardMaterial({ color: 0xcfcdc6, roughness: 0.5, metalness: 0.05, emissive: 0x0c0c0b });
    [3, 5, 7, 9, 12, 15, 17, 19, 21].forEach((n) => { const z = (fretZ(n) + fretZ(n - 1)) / 2, w = largura(z); (n === 12 ? [-0.3, 0.3] : [0]).forEach((f) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.34, 96), perola); d.rotation.x = -Math.PI / 2; d.position.set(f * w, 0.02, z); raiz.add(d); }); });
    // números das casas, discretos, ao lado
    const spriteTxt = (txt, cor, tam) => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(4, 4); g.font = '600 70px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cor; g.fillText(txt, 64, 68); const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(tam, tam, 1); return s; };
    [3, 5, 7, 9, 12, 15, 17, 19, 21].forEach((n) => { const z = (fretZ(n) + fretZ(n - 1)) / 2, s = spriteTxt(String(n), 'rgba(222,228,234,.6)', 1.25); s.position.set(-hs * (largura(z) + 1.15), 0.1, z); raiz.add(s); });
    // corpo da guitarra: contorno vetorial (curvas de Bézier), sunburst, friso e escudo
    const TOPO = -0.9, curva = (pts) => { const f = new THREE.Shape(), P = (x, z) => [x * hs, -z]; f.moveTo(...P(...pts[0])); pts.slice(1).forEach((c) => f.bezierCurveTo(...P(c[0], c[1]), ...P(c[2], c[3]), ...P(c[4], c[5]))); return f; };
    const contorno = curva([[-2.6, 46], [-4, 49, -8, 38, -10.5, 38], [-13.5, 38, -14.5, 46, -14, 52], [-13.5, 57, -11, 57, -11, 61], [-11, 65, -16.5, 66, -16.5, 72], [-16.5, 80, -9, 83, 0, 83], [9, 83, 16.5, 80, 16.5, 72], [16.5, 66, 10.5, 65, 10.5, 61], [10.5, 57, 12.5, 57, 12.5, 52], [12.5, 47, 12, 42, 8.5, 42], [6, 42, 5, 50, 2.6, 49], [1, 47, -1, 46, -2.6, 46]]);
    const lados = new THREE.Mesh(new THREE.ExtrudeGeometry(contorno, { depth: 2.4, curveSegments: 64, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 5 }), new THREE.MeshStandardMaterial({ color: 0x1c0b06, roughness: 0.4, envMapIntensity: 0.35 }));
    lados.rotation.x = -Math.PI / 2; lados.position.y = TOPO - 2.8; raiz.add(lados);
    const pts = contorno.getPoints(64), L = 36, Z0 = 36, Z = 50, ct = document.createElement('canvas'); ct.width = 1440; ct.height = 2000;
    const gc = ct.getContext('2d'), px = (p) => [(p.x + L / 2) * 40, (-p.y - Z0) * 40];
    const traca = () => { gc.beginPath(); pts.forEach((p, i) => gc[i ? 'lineTo' : 'moveTo'](...px(p))); gc.closePath(); };
    traca(); const sol = gc.createRadialGradient(720, 1180, 80, 720, 1080, 1020);
    [[0, '#c9781f'], [0.34, '#a4501a'], [0.62, '#5a1f0d'], [0.86, '#1d0a05'], [1, '#100503']].forEach((c) => sol.addColorStop(...c)); gc.fillStyle = sol; gc.fill();
    gc.save(); gc.clip(); for (let i = 0; i < 240; i++) { gc.strokeStyle = `rgba(40,12,3,${0.04 + Math.random() * 0.1})`; gc.lineWidth = 1 + Math.random() * 5; const x = Math.random() * 1440; gc.beginPath(); gc.moveTo(x, 0); gc.bezierCurveTo(x + 14, 700, x - 14, 1300, x, 2000); gc.stroke(); }
    traca(); gc.strokeStyle = '#e9dcbc'; gc.lineWidth = 30; gc.stroke(); gc.restore();
    const geoTopo = new THREE.ShapeGeometry(contorno, 64), p = geoTopo.attributes.position, uvs = geoTopo.attributes.uv;
    for (let i = 0; i < p.count; i++) uvs.setXY(i, (p.getX(i) + L / 2) / L, 1 - (-p.getY(i) - Z0) / Z);
    const tt = new THREE.CanvasTexture(ct); tt.encoding = THREE.sRGBEncoding; tt.anisotropy = 16;
    const topo = new THREE.Mesh(geoTopo, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.32, metalness: 0, envMapIntensity: 0.25 })); topo.rotation.x = -Math.PI / 2; topo.position.y = TOPO + 0.01; raiz.add(topo);
    const escudo = new THREE.Mesh(new THREE.ShapeGeometry(curva([[-5, 49.5], [-9, 47, -10, 44, -10.5, 47], [-11, 55, -6.5, 57, -7, 62], [-8, 70, -2, 68, 2, 66], [8, 64, 6.5, 57, 8, 53], [9.5, 49, 7, 47, 4.5, 50], [2, 49, -2, 49, -5, 49.5]]), 48), new THREE.MeshLambertMaterial({ color: 0x030303 }));
    escudo.rotation.x = -Math.PI / 2; escudo.position.y = TOPO + 0.08; raiz.add(escudo);
    // ponte com carrinhos, onde as cordas terminam
    const ponte = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.35, 3.4), trasteMat); ponte.position.set(0, TOPO + 0.25, S + 0.8); raiz.add(ponte);
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 1.5), trasteMat); c.position.set(xc(i, S), TOPO + 0.6, S + 0.5); raiz.add(c); }
    // headstock: 6 tarraxas em linha do lado da 6ª corda, mesmo sunburst e friso do corpo
    {
      const CY = -0.35, forma = curva([[2.15, 0], [2.2, -3, 3.1, -6, 2.9, -10], [2.7, -14, 4.3, -17.6, 2, -19], [0, -20.2, -2.7, -18.6, -3, -15.5], [-3.3, -11, -3.5, -6, -3.3, -3], [-3.1, -1.2, -2.3, -1, -2.15, 0]]);
      const corpoCab = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 1, curveSegments: 48, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.12, bevelSegments: 4 }), ladoMat); corpoCab.rotation.x = -Math.PI / 2; corpoCab.position.y = CY - 1.2; raiz.add(corpoCab);
      const W = 9, C = 21, cc = document.createElement('canvas'); cc.width = W * 100; cc.height = C * 100;
      const h = cc.getContext('2d'), borda = forma.getPoints(64), px = (p) => [(p.x + W / 2) * 100, (C - p.y) * 100];
      h.beginPath(); borda.forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](...px(p))); h.closePath();
      const gr = h.createRadialGradient(450, 1100, 40, 450, 1100, 1150); [[0, '#b8661b'], [0.3, '#8a3c14'], [0.62, '#3a1308'], [1, '#110603']].forEach((c) => gr.addColorStop(...c)); h.fillStyle = gr; h.fill();
      h.save(); h.clip(); h.strokeStyle = '#e9dcbc'; h.lineWidth = 36; h.stroke(); h.restore();
      const gt = new THREE.ShapeGeometry(forma, 48), pa = gt.attributes.position, uv2 = gt.attributes.uv;
      for (let i = 0; i < pa.count; i++) uv2.setXY(i, (pa.getX(i) + W / 2) / W, pa.getY(i) / C);
      const tx = new THREE.CanvasTexture(cc); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 16;
      const face = new THREE.Mesh(gt, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.32 })); face.rotation.x = -Math.PI / 2; face.position.y = CY + 0.01; raiz.add(face);
      const peca = (geo, x, y, z) => { const m = new THREE.Mesh(geo, trasteMat); m.position.set(x * hs, y, z); raiz.add(m); return m; };
      for (let i = 0; i < 6; i++) {
        const x = -1.9 + i * 0.1, z = -2.4 - i * 2.6;
        peca(new THREE.CylinderGeometry(0.52, 0.58, 0.22, 32), x, CY + 0.1, z);                 // bucha
        peca(new THREE.CylinderGeometry(0.22, 0.22, 1.15, 24), x, CY + 0.75, z);                // pino
        peca(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 24), x, CY + 1.35, z);
        peca(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 12), -3.8, CY - 0.7, z).rotation.z = Math.PI / 2;   // eixo lateral
        peca(new THREE.SphereGeometry(1, 32, 20), -4.65, CY - 0.7, z).scale.set(0.55, 0.3, 0.95);           // botão
        const a = new THREE.Vector3(xc(i, 0), 0.34, 0), b = new THREE.Vector3(x * hs, CY + 0.95, z), dir = b.clone().sub(a), r = [0.07, 0.058, 0.048, 0.042, 0.036, 0.03][i];
        const fio = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 12), new THREE.MeshStandardMaterial({ color: i <= 2 ? 0xc9c0a8 : 0xe6e9ee, metalness: 1, roughness: 0.3 }));
        fio.position.copy(a).addScaledVector(dir, 0.5); fio.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); raiz.add(fio);
      }
    }
    const capt = (z) => { const g = new THREE.Group(), cx = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.8, 2.2), new THREE.MeshLambertMaterial({ color: 0x010101 })); g.add(cx); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12), trasteMat); p.position.set((i - 2.5) * 1.05, 0.55, 0); g.add(p); } g.position.set(0, TOPO + 0.3, z); return g; };
    raiz.add(capt(S - 15.5)); raiz.add(capt(S - 7.2));

    /* ---- faixa da posição da mão (só quando a mão aparece) ---- */
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xb8ffdc, transparent: true, opacity: 0.07, depthWrite: false })); faixa.rotation.x = -Math.PI / 2; faixa.position.y = 0.05; raiz.add(faixa);

    /* ---- cordas de aço ---- */
    const cordas = [], RAIO_C = [0.07, 0.058, 0.048, 0.042, 0.036, 0.03], Yv = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 6; i++) {
      const encord = i <= 2, tex = encord ? texEnrolada() : null; if (tex) tex.repeat.set(1, 220);
      const mat = new THREE.MeshStandardMaterial({ color: encord ? 0xd8d0bc : 0xe6e9ee, map: tex, metalness: 1, roughness: encord ? 0.34 : 0.2, envMapIntensity: 1.3, emissive: 0x000000 });
      const a = new THREE.Vector3(xc(i, 0), ALTURA_CORDA, 0), b = new THREE.Vector3(xc(i, S), ALTURA_CORDA, S), dir = new THREE.Vector3().subVectors(b, a), L = dir.length(), dn = dir.clone().normalize();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(RAIO_C[i], RAIO_C[i], 1, 24), mat);
      mesh.position.copy(a).addScaledVector(dir, 0.5); mesh.scale.y = L; mesh.quaternion.setFromUnitVectors(Yv, dn); raiz.add(mesh);
      const aura = new THREE.Mesh(new THREE.CylinderGeometry(RAIO_C[i] * 2.6, RAIO_C[i] * 2.6, 1, 8), new THREE.MeshBasicMaterial({ color: MENTA, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      aura.position.copy(mesh.position); aura.scale.y = L; aura.quaternion.copy(mesh.quaternion); raiz.add(aura);
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(0.2, L), new THREE.MeshBasicMaterial({ color: 0x050302, transparent: true, opacity: 0.35, depthWrite: false }));   // sombra sob a corda
      sb.rotation.x = -Math.PI / 2; sb.rotation.z = Math.atan2(b.x - a.x, S); sb.position.set((a.x + b.x) / 2, 0.015, S / 2); raiz.add(sb);
      cordas.push({ mesh, aura, mat, brilho: 0 });
    }

    /* ---- notas: só a atual (âmbar, cheia) e a próxima (ciano, vazada), com o número da casa ---- */
    const cache = {};
    const marcaTex = (f, atual) => cache[f + '|' + atual] || (cache[f + '|' + atual] = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fillStyle = atual === 2 ? '#c77dff' : atual ? '#ffb020' : 'rgba(6,16,22,.86)'; g.fill();
      g.lineWidth = atual ? 14 : 20; g.strokeStyle = atual ? '#fff' : '#38d6ff'; g.stroke();
      g.fillStyle = atual ? '#1a0f00' : '#38d6ff'; g.font = '700 132px Outfit, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(f), 128, 138);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; })());
    const marcas = (ordem) => [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); m.renderOrder = ordem; m.visible = false; raiz.add(m); return m; });
    const atuais = marcas(7), proximas = marcas(6);

    /* ---- mão (opcional): malha articulada (mao/mao.glb, mão esquerda, licença MIT). Unidades em cm, lado hs = +x ---- */
    const mao = new THREE.Group(); raiz.add(mao); mao.visible = !!o.mao; mao.scale.set(hs * 100, 100, 100);
    const DEDOS = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], V = (x, y, z) => new THREE.Vector3(x, y, z);
    const base2 = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, V(0, 0, 0).crossVectors(x, y)); };
    const rot = (a, b, c, d) => new THREE.Quaternion().setFromRotationMatrix(base2(c, d).multiply(base2(a, b).transpose()));
    let M = null;
    function carregaMao(mao, pronto) { if (THREE.GLTFLoader) new THREE.GLTFLoader().load('mao/mao.glb', (g) => {
      const h = g.scene; h.updateMatrixWorld(true); let malha; h.traverse((x) => { if (x.isSkinnedMesh) malha = x; });
      const osso = {}; malha.skeleton.bones.forEach((b) => { osso[b.name] = { b, p: b.getWorldPosition(V(0, 0, 0)).multiplyScalar(100), q: b.getWorldQuaternion(new THREE.Quaternion()) }; });
      malha.skeleton.bones.forEach((b) => h.attach(b));                       // ossos soltos: cada um é posicionado direto
      const O = V(0, 0, 0); DEDOS.forEach((d) => O.addScaledVector(osso[d + '-phalanx-proximal'].p, 0.25));
      const v = O.clone().sub(osso.wrist.p).normalize(), u = osso['index-finger-phalanx-proximal'].p.clone().sub(osso['pinky-finger-phalanx-proximal'].p); u.addScaledVector(v, -u.dot(v)).normalize();
      const dorso = V(0, 0, 0).crossVectors(u, v).normalize();
      // realce do dedo que toca: peso de cada vértice em cada dedo
      const geo = malha.geometry, n = geo.attributes.position.count, pesos = DEDOS.map(() => new Float32Array(n)), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      for (let i = 0; i < n; i++) ['getX', 'getY', 'getZ', 'getW'].forEach((f) => { const nome = malha.skeleton.bones[si[f](i)].name, k = DEDOS.findIndex((d) => nome.startsWith(d) && !nome.endsWith('metacarpal')); if (k >= 0) pesos[k][i] += sw[f](i); });
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const mat = new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x04161a, specular: 0x1d3a3a, shininess: 18, transparent: true, opacity: 0.62, depthWrite: false, skinning: true });
      mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat fr = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); gl_FragColor.rgb += fr * vec3(0.18, 0.34, 0.32); gl_FragColor.a = min(1.0, gl_FragColor.a + fr * 0.3);'); };
      const prof = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, skinning: true }));   // só profundidade: evita ver o interior
      prof.bind(malha.skeleton, malha.bindMatrix); malha.parent.add(prof); malha.material = mat; prof.renderOrder = 1; malha.renderOrder = 2; prof.frustumCulled = malha.frustumCulled = false;
      mao.add(h); h.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(h.matrix).invert();
      pronto({ osso, O, v, u, dorso, geo, pesos, inv, cor: '' });
    }); }
    carregaMao(mao, (m) => { M = m; });
    // mão direita (tapping): a mesma malha espelhada, vindo do lado da 6ª corda
    const maoD = new THREE.Group(); raiz.add(maoD); maoD.visible = false; maoD.scale.set(-hs * 100, 100, 100);
    let MD = null, pediuD = false; const tq = { x: 0, y: 2.6, z: 30, ok: false };
    function poe(nome, p, q) { const a = M.osso[nome]; a.b.position.copy(p).multiplyScalar(0.01).applyMatrix4(M.inv); a.b.quaternion.copy(q).multiply(a.q); }
    function cadeia(nomes, raizP, alvo, polo, lado) {             // FABRIK: mantém o comprimento real de cada falange
      const O = nomes.map((n) => M.osso[n].p), L = [0, 1, 2].map((i) => O[i].distanceTo(O[i + 1]));
      const J = [raizP.clone(), raizP.clone().lerp(alvo, 0.33).addScaledVector(polo, L[0] * 0.8), raizP.clone().lerp(alvo, 0.7).addScaledVector(polo, L[1]), alvo.clone()];
      const passo = (de, para, l) => para.copy(de.clone().add(para.clone().sub(de).setLength(l)));
      for (let it = 0; it < 10; it++) { J[3].copy(alvo); for (let i = 2; i >= 0; i--) passo(J[i + 1], J[i], L[i]); J[0].copy(raizP); for (let i = 1; i <= 3; i++) passo(J[i - 1], J[i], L[i - 1]); }
      let q;
      for (let i = 0; i < 3; i++) { const dir = J[i + 1].clone().sub(J[i]), dirB = O[i + 1].clone().sub(O[i]); q = rot(dirB, M.dorso, dir, lado ? V(0, 0, 0).crossVectors(dir, lado) : polo); poe(nomes[i], J[i], q); }
      poe(nomes[3], J[3], q);
    }

    const dedos = [0, 1, 2, 3].map((k) => ({ atual: V(0, 0, 0), pressao: 0, k }));
    const Y = V(0, 1, 0);

    /* ---- estado e atualização ---- */
    const est = { palmaZ: 20, focoZ: 20, dist: 14, pronto: false, notas: [], porDedo: [[], [], [], [], []], lead: 0.09, solta: 0.07 };
    let posAtual = 8;
    const exp = (dt, tau) => 1 - Math.exp(-dt / tau), idxCorda = (c) => 6 - c;
    function definirNotas(notas) { if (!pediuD && notas.some((n) => n.tap)) { pediuD = true; carregaMao(maoD, (m) => { MD = m; }); } est.notas = notas; est.porDedo = [[], [], [], [], []]; notas.forEach((n) => { if (n.dedo > 0) est.porDedo[n.dedo].push(n); }); }
    const alvoNota = (n, y) => { const i = idxCorda(n.c), z = zToque(n.f); return new THREE.Vector3(xc(i, z), y, z); };

    /* a câmera acompanha as notas que estão soando e as próximas, para nenhuma ficar fora da tela */
    function enquadra(t, dt) {
      let zmin = Infinity, zmax = -Infinity;
      const junta = (n) => { if (n.f > 0) { const z = zToque(n.f); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); } };
      for (const n of est.notas) { if (n.te < t - 0.25) continue; if (n.ts > t + 1.5) break; junta(n); }
      if (zmin === Infinity) (t <= (est.notas[0] ? est.notas[0].ts : 0) ? est.notas.slice(0, 8) : est.notas.slice(-6)).forEach(junta);
      if (zmin === Infinity) { zmin = zmax = zToque(3); }
      const alvoZ = (zmin + zmax) / 2, alvoD = Math.max(mao.visible ? 15.5 : 13.6, (zmax - zmin) / 1.05 + 7);
      if (!est.pronto) { est.focoZ = alvoZ; est.dist = alvoD; est.pronto = true; }
      est.focoZ += (alvoZ - est.focoZ) * exp(dt, 0.3);
      est.dist += (alvoD - est.dist) * exp(dt, alvoD > est.dist ? 0.2 : 0.7);        // afasta rápido, aproxima devagar
      const d = est.dist;
      camera.position.set(-hs * 0.3, d, est.focoZ + d * 1.39); camera.lookAt(new THREE.Vector3(hs * (mao.visible ? 0.7 : 0), 0, est.focoZ));
    }

    function quadro(t, dt) {
      dt = Math.min(dt || 0.016, 0.1);
      let nPos = null; for (let i = 0; i < est.notas.length; i++) { const n = est.notas[i]; if (n.ts - est.lead <= t) nPos = n; else break; }
      if (nPos && nPos.pos > 0) posAtual = nPos.pos; else if (!nPos && est.notas.length) posAtual = est.notas[0].pos || posAtual;   // antes da 1ª nota
      est.palmaZ += ((zToque(posAtual) + zToque(posAtual + 3)) / 2 - est.palmaZ) * exp(dt, 0.16);

      // notas soando agora (uma por corda)
      const porCorda = new Array(6).fill(null);
      for (const n of est.notas) { if (n.ts - 0.02 > t) break; if (t <= n.te + 0.05) porCorda[idxCorda(n.c)] = n; }
      cordas.forEach((c, i) => { const k = porCorda[i] && t < porCorda[i].te ? 1 : 0; c.mat.emissive.setHex(0xffb020).multiplyScalar(k * 0.6); c.aura.material.color.setHex(0xffb020); c.aura.material.opacity = k * 0.3; });
      const prox = new Array(6).fill(null), seg = est.notas.find((n) => n.ts > t + 1e-3);
      if (seg) est.notas.forEach((n) => { if (Math.abs(n.ts - seg.ts) < 1e-3) prox[idxCorda(n.c)] = n; });
      const tam = Math.min(2.6, Math.max(1.3, est.dist * 0.098));
      for (let i = 0; i < 6; i++) {
        let n = porCorda[i] && t < porCorda[i].te ? porCorda[i] : null; const a = atuais[i], p = proximas[i];
        if (n) {
          let z = zToque(n.f), casa = n.f; const depois = est.notas[est.notas.indexOf(n) + 1];
          if (depois && depois.lig === 's' && depois.c === n.c) { const q = Math.max(0, Math.min(1, ((t - n.ts) / (n.te - n.ts) - 0.3) / 0.7)); z += (zToque(depois.f) - z) * q; casa = Math.round(n.f + (depois.f - n.f) * q); }
          a.material.map = marcaTex(casa, n.tap ? 2 : true); a.position.set(xc(i, z), ALTURA_CORDA + 0.2, z);
          a.scale.setScalar(tam * (1 + 0.3 * Math.max(0, 1 - (t - n.ts) / 0.07)));       // "pulso" curto: marca cada ataque, mesmo na mesma casa
        }
        a.visible = !!n; n = prox[i];
        if (n && n.ts - t < 1.6) { const z = zToque(n.f); p.material.map = marcaTex(n.f, false); p.position.set(xc(i, z), ALTURA_CORDA + 0.1, z); p.scale.setScalar(tam * 0.82); p.visible = true; } else p.visible = false;
      }

      // mão (opcional)
      if (mao.visible) {
        const z0 = fretZ(Math.max(0, posAtual - 1)), z1 = fretZ(posAtual + 3); faixa.visible = true; faixa.scale.set(largura((z0 + z1) / 2) * 2, z1 - z0, 1); faixa.position.z = (z0 + z1) / 2;
        dedos.forEach((d) => {
          const lista = est.porDedo[d.k + 1]; let cur = null, prox = null;
          for (let i = 0; i < lista.length; i++) { const n = lista[i]; if (n.ts - est.lead <= t) cur = n; else { prox = n; break; } }
          const apertado = cur && t <= cur.te + est.solta; let alvo;
          if (apertado) alvo = alvoNota(cur, 0.75);
          else { const ref = prox && prox.ts - t < 1.2 ? prox : cur, i = ref ? idxCorda(ref.c) : 3, z = zToque(posAtual + d.k); alvo = V(xc(i, z), 1.9, z); }
          d.pressao = lista.some((n) => n.ts <= t && t < n.te) ? 1 : 0;            // realce só no dedo que está soando
          if (!d.inicio) { d.atual.copy(alvo); d.inicio = true; } else d.atual.lerp(alvo, exp(dt, apertado ? 0.028 : 0.07));
        });
        if (M) {
          const w = largura(est.palmaZ), media = dedos.reduce((s, d) => s + hs * d.atual.x / 4, 0);
          const v2 = V(-0.72, 0.69, 0), u2 = V(0, 0, -1), dorso2 = V(0.69, 0.72, 0);
          const O2 = V(Math.max(w + 0.9, Math.min(w + 2.6, media + 3.8)), 2.4, est.palmaZ);
          const Q = rot(M.u, M.v, u2, v2), rig = (p) => p.clone().sub(M.O).applyQuaternion(Q).add(O2);
          ['wrist', 'thumb-metacarpal', ...DEDOS.map((d) => d + '-metacarpal')].forEach((n) => { if (M.osso[n]) poe(n, rig(M.osso[n].p), Q); });
          dedos.forEach((d) => {
            const nomes = ['-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip'].map((s) => DEDOS[d.k] + s), R = rig(M.osso[nomes[0]].p), T = V(hs * d.atual.x, d.atual.y, d.atual.z);
            const frente = V(T.x - R.x, 0, T.z - R.z).normalize(), lado = V(0, 0, 0).crossVectors(Y, frente);
            cadeia(nomes, R, T, Y, lado);
          });
          // polegar apoiado atrás do braço
          const P = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
          cadeia(P, rig(M.osso[P[0]].p), V(-0.3, -3.1, est.palmaZ - 1.6), V(0.25, -0.9, -0.2), null);
          const chave = dedos.map((d) => Math.round(d.pressao * 10)).join();
          if (chave !== M.cor) {
            M.cor = chave; const c = M.geo.attributes.color, a = [0.05, 0.36, 0.36], b = [1, 0.42, 0.02];
            for (let i = 0; i < c.count; i++) { let m = 0; for (let k = 0; k < 4; k++) m += M.pesos[k][i] * dedos[k].pressao; m = Math.min(1, m); c.setXYZ(i, a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m); }
            c.needsUpdate = true;
          }
        }
      } else faixa.visible = false;
      const alvoT = est.notas.find((n) => n.tap && n.te + 0.03 > t) || [...est.notas].reverse().find((n) => n.tap);
      maoD.visible = !!(mao.visible && MD && alvoT);
      if (maoD.visible) {
        const desce = t >= alvoT.ts - 0.025 && t < alvoT.te + 0.03, z = zToque(alvoT.f), x = xc(idxCorda(alvoT.c), z), k = tq.ok ? exp(dt, 0.05) : 1; tq.ok = true;
        tq.x += (x - tq.x) * k; tq.z += (z - tq.z) * k; tq.y += ((desce ? 0.7 : 2.6) - tq.y) * exp(dt, 0.02);
        const esq = M; M = MD;                                   // poe() e cadeia() passam a mover a mão direita
        const T = V(-hs * tq.x, tq.y, tq.z), O2 = V(Math.max(3.5, T.x + 4), 4.4, tq.z + 1), u2 = V(0, 0, -1), v2 = V(-0.93, -0.36, 0);
        const Q = rot(M.u, M.v, u2, v2), rig = (p) => p.clone().sub(M.O).applyQuaternion(Q).add(O2);
        Object.keys(M.osso).filter((n) => n === 'wrist' || n.endsWith('metacarpal') || n.startsWith('thumb')).forEach((n) => poe(n, rig(M.osso[n].p), Q));
        DEDOS.forEach((d, i) => { const nomes = ['-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip'].map((s) => d + s), R = rig(M.osso[nomes[0]].p), alvo = i === 1 ? T : R.clone().add(V(-2.4, -2.4, 0)); cadeia(nomes, R, alvo, Y, V(0, 0, 0).crossVectors(Y, V(-1, 0, 0))); });
        const chave = desce ? '1' : '0';
        if (chave !== M.cor) { M.cor = chave; const c = M.geo.attributes.color; for (let i = 0; i < c.count; i++) { const m = desce ? Math.min(1, M.pesos[1][i]) : 0; c.setXYZ(i, 0.22 + 0.6 * m, 0.14 + 0.22 * m, 0.4 + 0.6 * m); } c.needsUpdate = true; }
        M = esq;
      }

      enquadra(t, dt);
      renderer.render(scene, camera);
    }
    function redimensiona() { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setPixelRatio(densidade(w, h)); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 56 : 46; camera.updateProjectionMatrix(); }
    const vv = window.visualViewport; let espera = 0;
    const aoZoom = () => { clearTimeout(espera); espera = setTimeout(redimensiona, 150); };
    window.addEventListener('resize', aoZoom); if (vv) vv.addEventListener('resize', aoZoom);
    function destruir() { window.removeEventListener('resize', aoZoom); if (vv) vv.removeEventListener('resize', aoZoom); renderer.dispose(); renderer.domElement.remove(); }
    redimensiona();
    return { quadro, definirNotas, redimensiona, destruir, mostrarMao: (v) => { mao.visible = !!v; }, renderer, scene, camera, est: () => est };
  }
  return { criar, fretZ, zToque, xCorda };
})();
if (typeof module !== 'undefined') module.exports = Palco3D;
