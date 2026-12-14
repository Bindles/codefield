import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browsers = [process.env.LAB_BROWSER_PATH,'/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = browsers.find(p => p && existsSync(p));
if (!browser) { console.error('No browser found'); process.exit(2); }

export async function checkWorkspace(run){
const profile = await mkdtemp(join(tmpdir(), 'cf-audit-'));
const WIDTH = Number(process.env.AUDIT_WIDTH || 1440), HEIGHT = Number(process.env.AUDIT_HEIGHT || 900);
const port = 9400 + Math.floor(Math.random() * 300);
const child = spawn(browser, ['--headless=new','--disable-gpu','--no-first-run','--mute-audio',`--user-data-dir=${profile}`,`--remote-debugging-port=${port}`,'about:blank'], { stdio: 'ignore' });
let version; for (let i=0;i<60;i++){ try{ version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; }catch{ await sleep(200); } }
const ws = new WebSocket(version.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } else if (m.method) events.push(m); };
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (m, p = {}) => send(m, p, sessionId);
await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable'); await page('Log.enable');
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
const ev = async expression => { const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }; return r.result?.value; };
const goto = async url => {
  events.length = 0;
  await page('Page.navigate', { url });
  for (let i=0;i<150;i++){ if (await ev('document.readyState === "complete"')) break; await sleep(100); }
  await sleep(1200);
};


async function until(expr) {
  for(let i=0;i<80;i++){
    if(await ev(expr)===true)return;
    await sleep(100);
  }
  throw Error('Timed out waiting for '+expr);
}
function clean(){
  const errors=events.filter(e=>e.method==='Runtime.exceptionThrown');
  assert.deepEqual(errors.map(e=>e.params.exceptionDetails.exception?.description),[]);
}

try{
  await run({assert,base,goto,ev,page,until,clean,sleep});
}finally{
  ws.close();child.kill();await sleep(300);
  await rm(profile,{recursive:true,force:true,maxRetries:5});
}

}
