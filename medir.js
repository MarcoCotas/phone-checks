// Corre dentro da página, em cada tamanho de ecrã (medir.py). Devolve só o que parece mal; quem decide é quem olha para as fotografias. Com `em` (um seletor) mede só o texto desse pedaço, num instante: serve para o que está a meio de uma animação.
async ({ touch, dpr, em }) => {
  const W = document.documentElement.clientWidth, H = innerHeight, sleep = ms => new Promise(r => setTimeout(r, ms));
  const cls = e => (typeof e.className === 'string' ? e.className : e.className?.baseVal ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
  const name = e => { const s = e.closest('dialog,section,header,footer'); return `${s ? s.id || cls(s) || s.tagName.toLowerCase() : 'página'}: ${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${cls(e) ? '.' + cls(e) : ''}`; };
  const shown = e => (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true }) : e.getClientRects().length > 0) && !e.closest('.sr,.skip,noscript,script,style,option') && getComputedStyle(e).clipPath !== 'inset(50%)';
  const top = document.querySelector('dialog[open]'), root = top ?? (em ? document.querySelector(em) : document.body);
  // a caixa pintada (fundo ou contorno) onde um texto está: ele não pode passar-lhe da borda
  const box = e => { for (let a = e; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.display !== 'inline' && (!/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(s.backgroundColor) || s.borderLeftStyle !== 'none' && parseFloat(s.borderLeftWidth) > 0 && s.borderRightStyle !== 'none' && parseFloat(s.borderRightWidth) > 0)) return a; } };
  // o que os antepassados deixam ver de um rectângulo
  const seen = (e, r) => {
    let [l, t, rr, b] = [r.left, r.top, r.right, r.bottom], by = null;
    for (let a = e; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a), svg = a.tagName === 'svg'; if (!svg && s.overflowX === 'visible' && s.overflowY === 'visible') { if (s.position === 'fixed') break; continue; }
      if (svg && s.overflow === 'visible') continue;
      const q = a.getBoundingClientRect(), n = [Math.max(l, q.left), Math.max(t, q.top), Math.min(rr, q.right), Math.min(b, q.bottom)]; if (n[0] > l + 1.5 || n[2] < rr - 1.5 || n[1] > t + r.height * .25 || n[3] < b - r.height * .25) if (!(s.webkitLineClamp > 0)) by ??= a; [l, t, rr, b] = n; if (s.position === 'fixed') break;
    }
    return { l, t, r: rr, b, by, w: Math.max(0, rr - l), h: Math.max(0, b - t) };
  };
  const out = { W, H, altura: document.documentElement.scrollHeight, sai: Math.max(0, document.documentElement.scrollWidth - W), fora: [], cortado: [], sobreposto: [], tapado: [], letra: [], dedo: [], imagem: [], linhas: [], orfa: [], pontuacao: [], sozinha: [], caixa: [], contorno: [], margens: [], barra: null, topo: null };
  const words = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, e = n.parentElement, t = n.data.replace(/\s+/g, ' ').trim(); if (!t || !e || !shown(e)) continue;
    const range = document.createRange(); range.selectNodeContents(n); const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1); if (!rects.length) continue;
    const side = e.closest('.reel .off'), deco = !!e.closest('[aria-hidden=true]'), svg = !!e.closest('svg'), bar = !!e.closest('.bar'), fs = svg && e.getScreenCTM ? parseFloat(getComputedStyle(e).fontSize) * Math.hypot(e.getScreenCTM().a, e.getScreenCTM().b) : parseFloat(getComputedStyle(e).fontSize);
    for (const r of rects) {
      const v = seen(e, r); if (v.w < 1 || v.h < 1) continue;
      if (!side) {
        if (v.r > W + 1 || v.l < -1) out.fora.push(`${name(e)} "${t.slice(0, 40)}" ${Math.round(v.l)} a ${Math.round(v.r)} em ${W}`);
        else if (v.by && !(v.by.matches('.help,.leaf') )) out.cortado.push(`${name(e)} "${t.slice(0, 40)}" vê-se ${Math.round(v.w / r.width * 100)}% x ${Math.round(v.h / r.height * 100)}% (corta ${name(v.by)})`);
        words.push({ e, t, v, deco, svg, bar });
        const c = !svg && !e.closest('.reel') && box(e), q = c && c.getBoundingClientRect(); if (q && (r.left < q.left - .5 || r.right > q.right + .5 || r.top + r.height * .25 < q.top || r.bottom - r.height * .25 > q.bottom)) out.caixa.push(`${name(e)} "${t.slice(0, 40)}" passa a borda de ${name(c)}: esquerda ${Math.round(r.left - q.left)}, direita ${Math.round(q.right - r.right)}, cima ${Math.round(r.top - q.top)}, baixo ${Math.round(q.bottom - r.bottom)}`);
      }
      if (!side && fs < (svg ? 9 : 12)) out.letra.push(`${name(e)} "${t.slice(0, 30)}" ${fs.toFixed(1)} px${svg ? ' (desenho)' : ''}`);
    }
  }
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const a = words[i], b = words[j]; if (a.e === b.e || a.bar !== b.bar || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.v.r, b.v.r) - Math.max(a.v.l, b.v.l), ha = a.v.h * .2, hb = b.v.h * .2, h = Math.min(a.v.b - ha, b.v.b - hb) - Math.max(a.v.t + ha, b.v.t + hb); if (w > 3 && h > 2) out.sobreposto.push(`${name(a.e)} "${a.t.slice(0, 26)}" com ${name(b.e)} "${b.t.slice(0, 26)}" (${Math.round(w)}x${Math.round(h)})`);
  }
  if (em) return out;
  // tapado: levar cada texto ao meio do ecrã e ver se é mesmo ele que lá está
  const done = new Set(), y0 = scrollY;
  for (const { e, t, deco, svg, bar } of words) {
    if (deco || svg || bar || done.has(e)) continue; done.add(e);
    let r = e.getBoundingClientRect(); if (!top) { scrollTo({ top: r.top + scrollY - H / 2, behavior: 'instant' }); r = e.getBoundingClientRect(); }
    const range = document.createRange(); range.selectNodeContents(e); const q = [...range.getClientRects()].find(k => k.width > 2 && k.height > 2) ?? r, x = Math.min(W - 2, Math.max(1, q.left + Math.min(q.width / 2, 40))), y = q.top + q.height / 2; if (y < 0 || y > H) continue;
    const hit = document.elementFromPoint(x, y); if (hit && !(hit.matches('#m-country') && hit.parentElement.contains(e) || hit.closest('.four') && e.closest('.four')) && !e.contains(hit) && !hit.contains(e) && !(hit.closest('a,button,summary,label') && hit.closest('a,button,summary,label') === e.closest('a,button,summary,label'))) out.tapado.push(`${name(e)} "${t.slice(0, 40)}" por ${name(hit)}`);
  }
  if (!top) scrollTo({ top: y0, behavior: 'instant' });
  if (touch) for (const e of root.querySelectorAll('a,button,summary,select,textarea,input,[role=button]')) {
    if (!shown(e) || e.closest('.reel .off') || e.disabled || e.matches('label input')) continue; const r = e.getBoundingClientRect(), after = getComputedStyle(e, ':after'), grow = after.position === 'absolute' && after.content !== 'none' ? [after.left, after.right, after.top, after.bottom].map(k => Math.max(0, -parseFloat(k) || 0)) : [0, 0, 0, 0], w = r.width + grow[0] + grow[1], h = r.height + grow[2] + grow[3];
    const inline = getComputedStyle(e).display === 'inline' && e.closest('p,li,dd'); if (r.width && !inline && (w < 24 || h < 24)) out.dedo.push(`${name(e)} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${Math.round(w)}x${Math.round(h)}`);
  }
  const real = async u => { const i = new Image(); i.src = u; await i.decode().catch(() => {}); return [i.naturalWidth, i.naturalHeight]; };
  for (const i of root.querySelectorAll('img')) {
    if (!shown(i) || i.closest('.reel .off')) continue; const r = i.getBoundingClientRect(); if (r.width < 8) continue; const src = i.currentSrc || i.src; if (!src || src.startsWith('data:') || /\.svg/.test(src)) continue;
    const [w, h] = await real(src); if (!w) { out.imagem.push(`${name(i)} não abre: ${src.split('/').pop()}`); continue; }
    const fit = getComputedStyle(i).objectFit, scale = (fit === 'cover' ? Math.max(r.width / w, r.height / h) : Math.min(r.width / w, r.height / h)) * dpr; if (scale > 1.35) out.imagem.push(`${name(i)} ${src.split('/').pop()} esticada ${scale.toFixed(2)} vezes (${Math.round(r.width)}x${Math.round(r.height)} a ${dpr}x, tem ${w})`);
    if (fit === 'fill' && Math.abs(r.width / r.height / (w / h) - 1) > .02) out.imagem.push(`${name(i)} ${src.split('/').pop()} deformada`);
  }
  for (const e of root.querySelectorAll('p,dd,h1,h2,h3,summary,li')) {
    if (!shown(e) || e.closest('.reel .off,svg') || e.querySelector('p,dd,h3,li,div')) continue; const t = (e.innerText ?? '').replace(/\(opens in a new tab\)/g, '').replace(/\s+/g, ' ').trim(); if (t.length < 24) continue;
    const range = document.createRange(); range.selectNodeContents(e); const rows = new Map(); for (const r of range.getClientRects()) if (r.width > 1 && r.height > 6) { const k = [...rows.keys()].find(y => Math.abs(y - (r.top + r.height / 2)) < r.height * .5) ?? r.top + r.height / 2; const o = rows.get(k) ?? { l: r.left, r: r.right }; rows.set(k, { l: Math.min(o.l, r.left), r: Math.max(o.r, r.right) }); }
    const w = [...rows.values()].map(o => o.r - o.l); if (!w.length) continue; if (t.length / w.length > 95) out.linhas.push(`${name(e)} "${t.slice(0, 30)}" ${Math.round(t.length / w.length)} letras por linha`);
    if (w.length > 1 && /^H\d$/.test(e.tagName) && w.at(-1) < Math.max(...w) * .16) out.orfa.push(`${name(e)} "${t.slice(-34)}" última linha com ${Math.round(w.at(-1))} px`);
  }
  // letra a letra: uma linha que começa por pontuação, e um parágrafo que acaba numa palavra sozinha e curta
  for (const e of root.querySelectorAll('p,dd,li,label,summary,h2,h3,q')) {
    if (!shown(e) || e.closest('.reel .off,svg,.phone') || e.querySelector('p,dd,li,div,h3')) continue; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), l = [];
    while (w.nextNode()) { const n = w.currentNode; if (n.parentElement.closest('.sr,.n')) continue; for (let i = 0; i < n.data.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const b = [...g.getClientRects()].at(-1); l.push({ n, c: n.data[i], y: b && b.top + b.height / 2, l: b?.left, r: b?.right, h: b?.height || 0 }); } }
    const palavra = i => { let a = i, b = i; while (a && l[a - 1].n === l[i].n && !/\s/.test(l[a - 1].c)) a--; while (b < l.length - 1 && l[b + 1].n === l[i].n && !/\s/.test(l[b + 1].c)) b++; return l.slice(a, b + 1).map(x => x.c).join(''); }, endereco = i => /@|\w\.(com|org|net|io|dev|pt)\b/.test(palavra(i));   // um email ou um endereço comprido pode mudar de linha a meio
    for (let i = 1; i < l.length; i++) if (!endereco(i) && /[!?.,;:)”’%]/.test(l[i].c) && !/\s/.test(l[i - 1].c) && l[i].y - l[i - 1].y > l[i].h * .5) out.pontuacao.push(`${name(e)} "${l.slice(Math.max(0, i - 14), i + 8).map(x => x.c).join('')}"`);
    for (let i = 1; i < l.length; i++) if (l[i].n === l[i - 1].n && !endereco(i) && /[\p{L}\p{N}:]/u.test(l[i].c) && /[\p{L}\p{N}:]/u.test(l[i - 1].c) && l[i].y - l[i - 1].y > l[i].h * .5) out.pontuacao.push(`${name(e)} palavra partida em duas linhas: "${l.slice(Math.max(0, i - 12), i + 8).map(x => x.c).join('')}"`);
    const v = l.filter(x => x.h > 6 && !/\s/.test(x.c)); if (v.length < 18) continue; const u = v.at(-1), fim = v.filter(x => Math.abs(x.y - u.y) < u.h * .5); if (fim.length === v.length) continue;
    const i0 = l.indexOf(fim[0]), largo = Math.max(...v.map(x => x.r)) - Math.min(...v.map(x => x.l)), ultima = fim.at(-1).r - fim[0].l; if (!/\s/.test(l.slice(i0).map(x => x.c).join('').trim()) && ultima < largo * .3) out.sozinha.push(`${name(e)} "${l.slice(Math.max(0, i0 - 18)).map(x => x.c).join('')}" ${Math.round(ultima)} de ${Math.round(largo)} px`);
  }
  for (const e of root.querySelectorAll('*')) { const s = getComputedStyle(e); if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && parseFloat(s.borderTopLeftRadius) > 0 && !e.matches(':focus') && shown(e)) out.contorno.push(`${name(e)} redondo com outline: até ao Safari 16.3 sai quadrado`); }
  if (!top) {
    for (const s of document.querySelectorAll('main > section')) { const w = s.matches('.wrap') ? s : s.querySelector('.wrap'); if (!w) continue; const r = w.getBoundingClientRect(), d = Math.abs(r.left - (W - r.right)); if (d > 2) out.margens.push(`${s.id || cls(s)}: esquerda ${Math.round(r.left)}, direita ${Math.round(W - r.right)}`); }
    scrollTo({ top: 0, behavior: 'instant' }); await sleep(30); const b = document.querySelector('.act .btn')?.getBoundingClientRect(), f = document.querySelector('#films')?.getBoundingClientRect(); out.topo = { botao: b && Math.round(b.bottom), ecra: H, vesse: !!b && b.bottom <= H, filmes: f && Math.round(f.top) };
    scrollTo({ top: Math.min(1600, document.documentElement.scrollHeight / 3), behavior: 'instant' }); await sleep(60); scrollBy({ top: -120, behavior: 'instant' }); await sleep(320); const k = document.querySelector('.bar')?.getBoundingClientRect() ?? { bottom: 0 }; out.barra = k.bottom > 0 ? Math.round(Math.min(k.bottom, H)) : 0; scrollTo({ top: 0, behavior: 'instant' });
  } else { const r = top.getBoundingClientRect(); out.janela = [r.left, r.top, r.right, r.bottom].map(Math.round); }
  for (const k of ['fora', 'cortado', 'sobreposto', 'tapado', 'letra', 'dedo', 'linhas', 'orfa', 'pontuacao', 'sozinha', 'caixa', 'contorno']) out[k] = [...new Set(out[k])].slice(0, 14);
  return out;
}
