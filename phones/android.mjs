// Chrome in a simulated Android phone or tablet. With --here=webkit or --here=chromium, the same walk in this computer's own browser, to try the walk itself.
// Use: node android.mjs "Pixel 7" <folder for the pictures> [--url=https://marcocotas.com/] [--letters=1.3] [--app] [--here=webkit --size=390x844]
// --letters: the size of the letters in the phone's own settings. --app: not Chrome, but the browser that lives inside other apps, which enlarges only the letters
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { option, report, walk } from './walk.mjs';

const [name, folder] = process.argv.slice(2), HERE = option('here'), URL_ = option('url', 'https://marcocotas.com/'), pw = createRequire(import.meta.url)(option('playwright', 'playwright-core')); mkdirSync(folder, { recursive: true });
let phone, context, browser, page; const sleep = ms => new Promise(r => setTimeout(r, ms)), [w, h] = option('size', '390x844').split('x').map(Number);
if (HERE) { browser = await pw[HERE].launch({ headless: true, ...(HERE === 'chromium' && { channel: 'chrome' }) }); context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); }
else { [phone] = await pw._android.devices(); if (!phone) { console.error('no phone is connected'); process.exit(2); } await phone.shell(`settings put system font_scale ${option('letters', '1.0')}`); await sleep(1500);
  await phone.shell('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS'); // or Chrome asks for it on top of the page
  if (process.argv.includes('--app')) { const pkg = 'org.chromium.webview_shell'; await phone.shell(`am force-stop ${pkg}`); await phone.shell(`am start ${pkg}/.WebViewBrowserActivity`); const view = await phone.webView({ pkg }).catch(async e => { console.log(String(await phone.shell('pm list packages | grep -i webview; dumpsys activity activities | grep -i resumed; cat /proc/net/unix | grep devtools'))); throw e; }); page = await view.page(); context = page.context(); }
  else { await phone.shell('am force-stop com.android.chrome'); context = await phone.launchBrowser(); } }
page ??= context.pages()[0] ?? await context.newPage(); const run = (f, ...args) => page.evaluate(`(${f})(...${JSON.stringify(args)})`), cdp = HERE === 'webkit' ? null : await context.newCDPSession(page);
const d = {
  dpr: await run('() => devicePixelRatio'), run, go: url => page.goto(url, { waitUntil: 'load', timeout: 90000 }), shot: n => (phone ?? page).screenshot({ path: join(folder, `${n}.png`) }),
  tap: async (q, n = 0) => { const e = page.locator(q).locator('visible=true').nth(n); if (HERE) return e.tap({ timeout: 8000 });
    await e.evaluate(e => { const r = e.getBoundingClientRect(), y = r.top + r.height / 2; if (y < innerHeight * .2 || y > innerHeight * .8) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, null, { timeout: 8000 }); await sleep(300); // away from the bars
    const b = await e.boundingBox(), at = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
  swipe: cdp && (async (q, part) => { const [x, y, wide] = await run(`q => { const r = document.querySelector(q + ' ul').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .45, r.width]; }`, q), go = wide * part, touch = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x - go / 2 + go * k, y }] });
    await touch('touchStart', 0); for (let k = 1; k <= 12; k++) { await sleep(16); await touch('touchMove', k / 12); } await touch('touchEnd'); }),
  turn: async on => { if (HERE) await page.setViewportSize(on ? { width: h, height: w } : { width: w, height: h }); else { await phone.shell('settings put system accelerometer_rotation 0'); await phone.shell(`settings put system user_rotation ${on ? 1 : 0}`); } for (let n = 0; n < 20; n++) { if (await run('() => innerWidth > innerHeight') === on) return true; await sleep(400); } return false; },
};
let bad = 1; try { bad = report(phone ? `${name}, Android, ${phone.model()}` : `${name}, ${HERE} here`, folder, await walk(d, URL_)); } catch (e) { console.log(e); } finally { await context.close().catch(() => {}); await browser?.close(); await phone?.close(); }
process.exit(bad);
