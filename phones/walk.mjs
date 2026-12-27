// The walk a visitor takes, done on a phone: read down to the end, open a film and a poster, swipe, run the demo, type, turn the phone.
// The device `d` comes from iphone.mjs or android.mjs: go, run (a function inside the page), tap, swipe, shot, turn.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MEASURE = readFileSync(fileURLToPath(new URL('../medir.js', import.meta.url)), 'utf8').replace(/^\s*\/\/.*$/m, '').trim().replace(/;$/, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function walk(d, url) {
  const bad = [], good = [], notes = [], no = (step, what) => bad.push(`${step}: ${what}`), ok = what => good.push(what);
  const step = async (name, f) => { try { await f(); } catch (e) { no(name, `${String(e?.message ?? e).split('\n')[0].slice(0, 220)} | the last touches: ${(await d.run('() => (window.__touches ?? []).slice(-6)').catch(() => [])).join('; ') || 'none'}`); await d.run(`() => document.querySelectorAll('dialog[open]').forEach(x => x.close())`).catch(() => {}); } };
  const until = async (what, f, ms = 9000) => { const t = Date.now(); for (;;) { if (await d.run(f)) return true; if (Date.now() - t > ms) throw Error(`${what}: not in ${ms / 1000} s`); await sleep(200); } };
  const to = async (s, block = 'center') => { await d.run(`(s, block) => document.querySelector(s).scrollIntoView({ block, behavior: 'instant' })`, s, block); await sleep(450); };
  const measure = async (where, em) => {
    const m = await d.run(MEASURE, { touch: true, dpr: d.dpr, em }), n = bad.length;
    for (const [k, v] of Object.entries(m)) if (Array.isArray(v) && k !== 'janela') v.slice(0, 5).forEach(x => /^(sozinha|orfa|linhas)$/.test(k) ? notes.push(`${where}: a word alone on a line, or a long line: ${x}`) : no(where, `${k}: ${x}`)); // the names of the measures are explained in medir.js
    if (m.sai) no(where, `the page is ${m.sai} px wider than the screen`); if (bad.length === n) ok(`${where}: nothing cut, hidden, too small or out of place`); return m;
  };
  const ring = s => d.run(`s => { const t = document.querySelector(s + ' ul'), w = t.getBoundingClientRect(), c = w.left + w.width / 2, near = [...t.querySelectorAll('a')].map(a => { const r = a.getBoundingClientRect(); return [Math.abs(r.left + r.width / 2 - c), a]; }).sort((a, b) => a[0] - b[0])[0]; return { off: Math.round(near[0]), name: near[1].getAttribute('aria-label') || '', dot: [...document.querySelectorAll(s + ' .dots button')].findIndex(b => b.getAttribute('aria-current')) }; }`, s);

  await d.go(url); await d.run(`() => { window.__wrong = []; window.__touches = []; for (const t of ['touchstart', 'touchcancel', 'pointerdown', 'click']) addEventListener(t, e => { const p = e.touches?.[0] ?? e; __touches.push([t, e.pointerType, Math.round(p.clientX) + ',' + Math.round(p.clientY), e.target.tagName, e.target.className].join(' ')); }, { capture: true, passive: true }); addEventListener('error', e => __wrong.push(e.message)); addEventListener('unhandledrejection', e => __wrong.push(String(e.reason))); return document.fonts.ready.then(() => 1); }`); await sleep(1800); await d.shot('00-top');
  const about = await d.run(`() => { const i = document.createElement('i'); i.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(i); const p = getComputedStyle(i).padding; i.remove(); return { ua: navigator.userAgent, screen: [screen.width, screen.height], inner: [innerWidth, innerHeight], seen: visualViewport && [Math.round(visualViewport.width), Math.round(visualViewport.height)], scale: visualViewport?.scale, dpr: devicePixelRatio, safe: p, font: [...document.fonts].some(f => f.family.includes('Rethink Sans') && f.status === 'loaded') }; }`);
  if (about.scale !== 1) no('top', `opens zoomed at ${about.scale}`); if (!about.font) no('top', 'the page font did not load');

  await step('first screen', async () => { const b = await d.run(`() => { const r = document.querySelector('.act .btn').getBoundingClientRect(); return [Math.round(r.bottom), Math.round(visualViewport.height), document.querySelector('.say').getBoundingClientRect().height / innerHeight]; }`); if (b[2] > .8) no('first screen', `the sentence takes ${b[2].toFixed(1)} screens`); if (b[0] > b[1]) no('first screen', `the button ends at ${b[0]} and only ${b[1]} px are seen`); else ok(`first screen: the button ends at ${b[0]} of ${b[1]} px`); });
  await step('page', () => measure('page'));
  await step('reading down', async () => {
    const [h, all] = await d.run(`() => [innerHeight, document.documentElement.scrollHeight]`); let n = 0;
    for (let y = 0; y < all && n < 40; y += h * .82) { await d.run(`y => scrollTo({ top: y, behavior: 'instant' })`, y); await sleep(500); await d.shot(`page-${String(++n).padStart(2, '0')}`); }
    const end = await d.run(`() => { scrollTo({ top: 1e6, behavior: 'instant' }); return new Promise(r => setTimeout(() => { const l = [...document.querySelectorAll('.mail a,#m-cv,#m-gh')].map(e => e.getBoundingClientRect().bottom); r([Math.round(Math.max(...l)), Math.round(visualViewport.height)]); }, 600)); }`); await d.shot('page-end');
    if (end[0] > end[1]) no('end', `the last link ends at ${end[0]} and only ${end[1]} px are seen`); else ok(`end: every way to write is on the screen, ${end[1] - end[0]} px from the bottom`);
  });

  await step('film by itself', async () => { await to('#reel'); await until('the film in the middle moves by itself, without sound', `() => { const v = document.querySelector('#reel video.in'); return !!v && v.currentTime > .3 && v.muted && !v.webkitDisplayingFullscreen; }`, 12000); await d.shot('film-by-itself'); ok('the film in the middle moves by itself'); });
  const posters = await d.run(`() => !!document.querySelector('#fan')`);   // not every version of the page has them
  for (const [s, what] of [['#reel', 'film'], ...(posters ? [['#fan', 'poster']] : [])]) await step(what, async () => {
    await to(s); const y = await d.run('() => scrollY'); await d.tap(`${s} li:not([aria-hidden]) a[tabindex="0"]`); await until(`${what} opens`, `() => !!document.querySelector('dialog[open]')`);
    if (what === 'film') await until('the film plays', `() => { const v = document.querySelector('dialog video'); return !!v && !v.paused && v.currentTime > .5; }`, 15000).catch(e => no('film', e.message)); else await until('the poster is there', `() => { const i = document.querySelector('dialog img'); return !!i && i.complete && i.naturalWidth > 0; }`);
    await sleep(500); await d.shot(`${what}-open`); await measure(`${what} open`); await d.tap('dialog[open] .tools .btn'); await until(`${what} closes`, `() => !document.querySelector('dialog[open]')`); await sleep(500);
    const back = await d.run('() => scrollY'); if (Math.abs(back - y) > 3) no(what, `closed at ${back} px and it had opened at ${y}`); else ok(`${what}: opens, shows, closes and the page stays where it was`);
  });
  if (d.swipe) for (const [s, what] of [['#reel', 'films'], ...(posters ? [['#fan', 'posters']] : [])]) await step(`swipe ${what}`, async () => {
    await to(s); const a = await ring(s), y = await d.run('() => scrollY'); await d.swipe(s, -.45); await sleep(1500); const b = await ring(s); await d.shot(`swipe-${what}`);
    if (b.off > 2) no(`swipe ${what}`, `stopped ${b.off} px from the middle`); if (b.dot === a.dot) no(`swipe ${what}`, 'nothing moved'); if (Math.abs(await d.run('() => scrollY') - y) > 3) no(`swipe ${what}`, 'the page moved too'); if (b.off <= 2 && b.dot !== a.dot) ok(`swipe ${what}: from ${a.dot + 1} to ${b.dot + 1}, in the middle`);
  });
  await step('sizes', async () => { await to('#gap .field'); await d.tap('.sizes button', 2); await sleep(2500); const n = await d.run(`() => [...document.querySelectorAll('#sum dd')].map(e => +e.textContent.replace(/\\D/g, ''))`); if (n.length !== 3 || n[0] - n[1] !== n[2]) no('sizes', `the sums do not add up: ${n}`); else ok(`sizes: ${n.join(', ')}`); await d.shot('sizes'); });
  await step('path', async () => { await to('#flow'); await d.tap('.cut', 1); await sleep(700); await d.shot('path'); });
  await step('jobs', async () => { await to('#phone'); await until('the jobs load', `() => !!document.querySelector('.cards button')`, 12000); await d.tap('.cards button'); await until('a job opens', `() => !!document.querySelector('.job')`); await sleep(400); await d.shot('job'); ok('jobs: the list loads and one opens'); });

  for (const [i, who] of [[0, 'first'], [1, 'second'], [2, 'third']]) await step(`demo ${who}`, async () => {
    await to('#desk', 'start'); await d.tap('.inbox button', i); await sleep(300); await measure(`demo ${who}, before`, '#desk'); await d.shot(`demo-${who}-1`); await d.tap('#desk .btn.go'); await sleep(700); await measure(`demo ${who}, working`, '#desk'); await d.shot(`demo-${who}-2`);
    await until('the agent finishes', `() => !!document.querySelector('.desk.made')`, 20000); await sleep(600); await d.shot(`demo-${who}-3`); await measure(`demo ${who}, done`, '#desk');
  });
  await step('typing', async () => {
    await d.tap('.inbox button', 0); await sleep(400); await d.tap('.rep textarea'); await sleep(1500); await until('the box is seen above the keyboard', `() => { const r = document.querySelector('.rep textarea').getBoundingClientRect(), v = visualViewport; return r.top - v.offsetTop < v.height - 40 && r.bottom - v.offsetTop > 40; }`, 6000).catch(() => {}); await sleep(600); await d.shot('typing');
    const t = await d.run(`() => { const r = document.querySelector('.rep textarea').getBoundingClientRect(), v = visualViewport; return { on: document.activeElement?.tagName, scale: v.scale, top: Math.round(r.top - v.offsetTop), bottom: Math.round(r.bottom - v.offsetTop), seen: Math.round(v.height) }; }`);
    if (t.on !== 'TEXTAREA') no('typing', 'the answer cannot be edited'); if (Math.abs(t.scale - 1) > .02) no('typing', `the page zoomed to ${t.scale}`); if (t.top >= t.seen || t.bottom <= 0) no('typing', `the box is outside what is seen: ${JSON.stringify(t)}`); else ok(`typing: no zoom, box from ${t.top} to ${t.bottom} of ${t.seen} px`);
    await d.run(`() => document.activeElement?.blur()`); await sleep(900);
  });
  await step('approve', async () => { await d.run(`() => document.querySelectorAll('#desk .check input').forEach(x => x.checked || x.click())`); await sleep(300); await d.tap('#desk .ok .btn'); await until('the reply is approved', `() => !!document.querySelector('#desk .done')`); await sleep(500); await d.shot('approved'); await measure('approved', '#desk'); });
  await step('all open', async () => { await d.run(`() => document.querySelectorAll('details').forEach(x => { x.open = true; })`); await sleep(400); await measure('all open'); await to('#m-qs', 'start'); await d.shot('questions'); });

  if (d.turn) await step('turned', async () => {
    await to('#reel'); const a = await ring('#reel'); if (!await d.turn(true)) { ok('the phone could not be turned here'); return; } await sleep(1500);
    const b = await ring('#reel'); await d.shot('turned-films'); if (b.off > 2 || b.dot !== a.dot) no('turned', `the film in the middle was ${a.dot + 1} and is ${b.dot + 1}, ${b.off} px off`); else ok('turned: the same film stays in the middle');
    await d.run(`() => scrollTo({ top: 0, behavior: 'instant' })`); await sleep(500); await d.shot('turned-top'); await measure('turned'); await to('#desk', 'start'); await d.shot('turned-demo'); await to('#gap', 'start'); await d.shot('turned-gap');
    await d.turn(false); await sleep(1500); await to('#reel'); const c = await ring('#reel'); await d.shot('turned-back'); if (c.off > 2 || c.dot !== a.dot) no('turned back', `the film in the middle is ${c.dot + 1}, ${c.off} px off`); await measure('turned back');
  });
  (await d.run('() => window.__wrong ?? []')).forEach(e => no('script', e));
  return { about, bad: [...new Set(bad)], good, notes: [...new Set(notes)] };
}

export function report(name, folder, { about, bad, good, notes }) {
  mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, 'report.json'), JSON.stringify({ name, about, bad, good, notes }, null, 1));
  console.log(`\n${bad.length ? 'BAD ' : 'good'} ${name}: ${good.length} good, ${bad.length} bad\n  ${JSON.stringify(about)}`); good.forEach(x => console.log('  good  ' + x)); notes.forEach(x => console.log('  note  ' + x)); bad.forEach(x => console.log('  BAD   ' + x)); return bad.length ? 1 : 0;
}
export const option = (k, or) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? or;
