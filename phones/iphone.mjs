// Safari in a simulated iPhone or iPad, on a Mac with Xcode: Apple's own Safari, with its bars, its keyboard and its fonts.
// Use: node iphone.mjs "iPhone 17e" <folder for the pictures> [--ios=26.5] [--url=https://marcocotas.com/]
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { option, report, walk } from './walk.mjs';

const [type, folder] = process.argv.slice(2), IOS = option('ios', ''), URL_ = option('url', 'https://marcocotas.com/'), PORT = 4723; mkdirSync(folder, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), sh = (c, ...a) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1e9, timeout: 420000 }), sim = (...a) => sh('xcrun', 'simctl', ...a);

const all = JSON.parse(sim('list', '-j')), kind = all.devicetypes.find(t => t.name === type), system = all.runtimes.filter(r => r.isAvailable && /iOS/.test(r.name) && r.version.startsWith(IOS)).sort((a, b) => a.version.localeCompare(b.version, 'en', { numeric: true })).at(-1);
if (!kind || !system) { console.error(`not on this Mac: ${type}, iOS ${IOS}\n${all.runtimes.map(r => r.name).join(', ')}\n${all.devicetypes.map(t => t.name).filter(n => /iPhone|iPad/.test(n)).join(', ')}`); process.exit(2); }
const id = sim('create', 'check', kind.identifier, system.identifier).trim(); sim('boot', id); sim('bootstatus', id, '-b'); try { sh('open', '-a', 'Simulator', '--args', '-CurrentDeviceUDID', id); } catch { /* only needed to turn it */ }
sim('launch', id, 'com.apple.mobilesafari'); await sleep(12000); sim('terminate', id, 'com.apple.mobilesafari'); // the first start is slow and would run out the driver's time
const driver = spawn('safaridriver', ['--port', String(PORT)], { stdio: 'inherit' }); await sleep(1500);

const call = async (method, path, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(150000) }), j = await r.json(); if (!r.ok) throw Error(`${path.split('/').slice(3).join('/')}: ${j.value?.error} ${j.value?.message}`); return j.value; };
let s; for (let n = 1; !s; n++) try { s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': id } } }); } catch (e) { console.log(`session, try ${n}: ${e.message}`); if (n === 5) { driver.kill(); process.exit(3); } await sleep(8000); }
const at = `/session/${s.sessionId}`; await call('POST', `${at}/timeouts`, { script: 90000, pageLoad: 90000 });

const run = async (f, ...args) => { const v = await call('POST', `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1], args = [...arguments].slice(0, -1); Promise.resolve().then(() => (${f})(...args)).then(v => done({ v: v ?? null }), e => done({ e: String(e?.stack ?? e) }));`, args }); if (v?.e) throw Error(v.e); return v?.v; };
const mark = (q, n) => run(`(q, n) => { document.querySelectorAll('[data-tap]').forEach(e => e.removeAttribute('data-tap')); const e = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length)[n]; if (!e) throw Error('not on the page: ' + q); e.setAttribute('data-tap', ''); const r = e.getBoundingClientRect(), y = r.top + r.height / 2; if (y < innerHeight * .2 || y > innerHeight * .75) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }`, q, n); // away from the bars
const d = {
  dpr: await run('() => devicePixelRatio'), run, go: url => call('POST', `${at}/url`, { url }), shot: async n => { sim('io', id, 'screenshot', join(folder, `${n}.png`)); },
  // safaridriver's own touches land in the wrong place in the simulator, so buttons are pressed by script. Pressing with a finger and swiping are checked on Android only
  tap: async (q, n = 0) => { await mark(q, n); await sleep(300); await run(`() => { const e = document.querySelector('[data-tap]'); if (e.matches('textarea,input:not([type=checkbox])')) e.focus(); else e.click(); }`); await sleep(300); },
  turn: async on => { try { sh('osascript', '-e', 'tell application "Simulator" to activate', '-e', 'delay 0.6', '-e', `tell application "System Events" to key code ${on ? 123 : 124} using {command down}`); } catch (e) { console.log(`turn: ${e.message.split('\n')[0]}`); return false; } for (let n = 0; n < 20; n++) { if (await run('() => innerWidth > innerHeight') === on) return true; await sleep(400); } return false; },
};
let bad = 1; try { bad = report(`${type}, iOS ${system.version}`, folder, await walk(d, URL_)); } catch (e) { console.log(e); } finally { await call('DELETE', at).catch(() => {}); driver.kill(); }
process.exit(bad);
