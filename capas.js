// Capas experimentais 2:1, em SVG
function capaSVG(c){
  const v=c.cover||{}, a=v.accent||'#ff9437', k=v.art||'metodo', id='k'+Math.random().toString(36).slice(2,7);
  const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const P=(u,s)=>[105+u*320, 168-u*112+(s/5-.5)*(92-u*42)];
  const L=(p,q,col,w,o=1)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
  const G=d=>`<g filter="url(#${id}g)">${d}</g>${d}`;
  const dot=(p,r=6,t='')=>G(`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${a}"/>`)+`<circle cx="${p[0]-r*.25}" cy="${p[1]-r*.3}" r="${r*.45}" fill="#fff" opacity=".65"/>`+(t?tx(p[0],p[1]+r*.45,t,r*1.25,'#111'):'');
  const tx=(x,y,t,s=11,f='#f3efe6')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="${s}" fill="${f}">${t}</text>`;
  const path=(d,w=2.5,o=1)=>G(`<path d="${d}" fill="none" stroke="${a}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`);
  const pick=(x,y,s,r)=>G(`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 34C-14 18-30-4-28-18C-26-32 26-32 28-18C30-4 14 18 0 34Z" fill="${a}"/>`);
  // braço em perspectiva
  let h=`<polygon points="${[P(0,-.6),P(1,-.6),P(1,5.6),P(0,5.6)].join(' ')}" fill="url(#${id}n)"/>`;
  let u=.04; for(let i=0;i<11;i++){ h+=L(P(u,-.6),P(u,5.6),'#c9c4b8',1.8,.45); if([2,4,6,8].includes(i)){const m=P(u+.035,2.5); h+=`<circle cx="${m[0]}" cy="${m[1]}" r="3" fill="#ddd6c6" opacity=".4"/>`;} u+=.115-i*.0046; }
  for(let s=0;s<6;s++) h+=L(P(0,s),P(1,s),'#e6e2d8',.5+s*.22,.55);
  h=`<g mask="url(#${id}m)">${h}</g>`;
  const D=(l,r,t)=>l.map(([u,s],i)=>dot(P(u,s),r,t?t[i]:'')).join('');
  if(k==='metodo'){ h+=D([[.22,4],[.34,3],[.44,2],[.52,1],[.6,3],[.68,2]],5); }
  if(k==='acorde'){ const q=[[.3,4.6],[.43,3],[.52,1.5],[.55,.2]]; h+=D(q,8,['2','4','3','5']); const p=P(.66,2.5); h+=path(`M${p[0]-25} ${p[1]+45}q18-6 14-22t14-22t14-22t16-20`,2,.8); }
  if(k==='escala'){ const q=[[.2,5],[.28,3],[.38,4],[.45,1],[.55,3],[.62,0],[.7,2],[.78,1],[.84,4]]; h+=path('M'+q.map(x=>P(...x)).join('L'),1.2,.8)+D(q,5); }
  if(k==='palheta'){ for(let i=0;i<7;i++) h+=path(`M${130+i*14} ${160-i*8}l${90+i*6} ${-42-i*3}`,1.5,.5); h+=pick(310,82,1.35,-28)+tx(340,178,'⊓ V ⊓ V',15,a); }
  if(k==='ligadura'){ const q=[P(.36,3),P(.52,1),P(.64,5),P(.84,1)]; const arc=(x,y,l)=>path(`M${x}Q${(x[0]+y[0])/2} ${Math.min(x[1],y[1])-48} ${y}`)+tx((x[0]+y[0])/2,Math.min(x[1],y[1])-30,l,15); h+=arc(q[0],q[1],'H')+arc(q[1],q[3],'P')+arc(q[2],q[1],'')+q.map(p=>dot(p,7)).join(''); }
  if(k==='maior'){ const q=[0,1,2,3,4,5,6,7].map(i=>[.18+i*.1,5-i*.71]); h+=D(q,6.5); q.slice(1).forEach((x,i)=>{const p=P(...x); h+=tx(p[0]+3,p[1]+19,i===2||i===6?'ST':'T',10,a)}); h+=path('M175 118Q260 66 366 24m-12 0l12 0l-5 11',1.8); }
  if(k==='pentatonica'){ h+=D([[.3,0],[.46,0],[.3,1],[.55,1],[.3,2],[.55,2],[.3,3],[.55,3],[.34,4],[.55,4],[.3,5],[.46,5]],5.5); h+=path('M300 50q30-24 62-12m-10-9l10 9l-12 5',2); }
  if(k==='modos'){ const n=['Jônio','Dório','Frígio','Lídio','Mixolídio','Eólio','Lócrio']; const q=n.map((_,i)=>[306+56*Math.sin(i*6.283/7),112-58*Math.cos(i*6.283/7)]); h+=`<circle cx="306" cy="112" r="70" fill="#14121a" opacity=".8"/>`+path('M'+q.join('L')+'Z',1.5)+path('M'+[0,2,4,6,1,3,5].map(i=>q[i]).join('L')+'Z',.6,.6)+q.map((p,i)=>dot(p,5)+tx(306+(p[0]-306)*1.3,p[1]+(p[1]-112)*.24+3,n[i],9)).join(''); }
  if(k==='sweep'){ const q=[0,1,2,3,4,5].map(i=>[.62-i*.075,i]); h+=path('M395 40C330 70 300 150 190 178',14,.18)+path('M392 52C320 82 290 150 205 172',3,.7)+D(q,6)+pick(352,62,.6,35); }
  if(k==='tapping'){ const q=[P(.28,2),P(.45,2),P(.72,2)]; [13,22,31].forEach((r,i)=>h+=`<circle cx="${q[2][0]}" cy="${q[2][1]}" r="${r}" fill="none" stroke="${a}" stroke-width="1.5" opacity="${.7-i*.2}"/>`); h+=path(`M${q[0]}Q${q[1][0]-10} ${q[1][1]-42} ${q[1]}`)+path(`M${q[1]}Q${q[1][0]+35} ${q[2][1]-52} ${q[2]}`)+q.map((p,i)=>dot(p,i<2?7:10,i<2?'':'T')).join(''); }
  for(let i=0;i<16;i++){ const x=150+(i*97)%245, y=30+(i*61)%160; h+=`<circle cx="${x}" cy="${y}" r="${.6+i%3*.5}" fill="${a}" opacity=".7"/>`; }
  const big=String(v.l2||'').length>11?24:32;
  const T=(y,t,s,f,w=700)=>`<text x="18" y="${y}" font-family="Oswald,sans-serif" font-weight="${w}" font-size="${s}" fill="${f}">${esc(t)}</text>`;
  return `<svg viewBox="0 0 400 200" class="cover" role="img" aria-label="${esc(c.title)}"><defs>
  <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16161c"/><stop offset="1" stop-color="${a}" stop-opacity=".16"/></linearGradient>
  <linearGradient id="${id}n" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#121216" stop-opacity="0"/><stop offset=".5" stop-color="#2b2420"/><stop offset="1" stop-color="#3a2f27"/></linearGradient>
  <linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="100" y1="0" x2="210" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <radialGradient id="${id}r"><stop offset="0" stop-color="${a}" stop-opacity=".26"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
  <filter id="${id}g" filterUnits="userSpaceOnUse" x="0" y="0" width="400" height="200"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="${id}c"><rect width="400" height="200" rx="14"/></clipPath></defs>
  <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="200"><rect width="400" height="200" fill="url(#${id}f)"/></mask><g clip-path="url(#${id}c)"><rect width="400" height="200" fill="#121217"/><rect width="400" height="200" fill="url(#${id}b)"/><ellipse cx="300" cy="105" rx="170" ry="110" fill="url(#${id}r)"/>${h}
  ${T(34,v.l1,19,'#f6f3ec')}${T(36+big,v.l2,big,a)}${T(54+big,String(v.tag||'').toUpperCase(),10,'#b6b2aa',400)}</g>
  <rect x="1" y="1" width="398" height="198" rx="13" fill="none" stroke="${a}" stroke-opacity=".55" stroke-width="1.5"/></svg>`;
}
