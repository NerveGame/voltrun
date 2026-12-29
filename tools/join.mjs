import { spawn } from 'node:child_process'; import puppeteer from 'puppeteer-core';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), code = process.env.CODE; if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error('bad code');
const c = spawn(process.env.LOCALAPPDATA + '\\Programs\\voltrun\\Voltrun.exe', ['--remote-debugging-port=9333', '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], { stdio: 'ignore' });
const T0 = Date.now(), log = (s) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s] ${s}`); let b, p;
for (let i = 0; i < 240 && !p; i++) { try { b ||= await puppeteer.connect({ browserURL: 'http://127.0.0.1:9333', defaultViewport: null, protocolTimeout: 600000 }); p = (await b.pages()).find((x) => x.url().startsWith('http')); } catch { /* starting */ } await wait(500); }
if (!p) throw new Error('app did not start');
await p.evaluate(() => { localStorage.setItem('voltrun.name', 'GitHub'); for (const [k, v] of [['res', '0.5'], ['aa', '0'], ['glow', '0']]) localStorage.setItem('voltrun.' + k, v); location.reload(); }).catch(() => {}); await wait(3000);
await p.waitForFunction('window.game', { polling: 1000, timeout: 400000 }); log('game loaded');
await p.evaluate((v) => { document.querySelector('#goJoin').click(); document.querySelector('#joinLink').value = v; document.querySelector('#joinGo').click(); }, code);
let said = '', view = ''; const start = Date.now();
while (Date.now() - start < 14 * 60000) {
  const s = await p.evaluate(() => [document.querySelector('#menu').dataset.view, document.querySelector('#joinNote').textContent, document.querySelector('#joinGo').disabled]); view = s[0];
  if (view === 'modes') break; if (s[1] !== said) { said = s[1]; log('note: ' + said); } if (!s[2]) break; await wait(1000);
}
if (view !== 'modes') { log('RESULT: could not join'); c.kill(); process.exit(1); }
const route = await p.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('trycloudflare.com')) ? 'backup' : 'direct'); log('joined, route: ' + route);
await p.evaluate(() => { game.start(); }); await p.waitForFunction('game.st.alive', { polling: 500, timeout: 120000 }); log('alive in the match');
for (let i = 0; i < 6; i++) { await wait(5000); log('ping text: ' + await p.evaluate(() => document.querySelector('#ping').textContent) + ', connected: ' + await p.evaluate(() => game.st.joined)); }
const ok = await p.evaluate(() => game.st.joined); log('RESULT: ' + (ok ? 'played for 30 seconds, route ' + route : 'connection was lost')); c.kill(); process.exit(ok ? 0 : 1);
