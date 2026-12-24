// Run against the built app with node tools/first-session-check.mjs
import assert from 'node:assert/strict';
import {openBrowser, sleep} from './lib/browser-session.mjs';
const base = new URL('/app/', process.env.CODEFIELD_URL || 'http://127.0.0.1:8766');
const browser = await openBrowser();
const check = async (expression, message) => assert.equal(await browser.evaluate(expression), true, message);
try {
  for (const route of ['index.html','learn.html?lesson=backend-queue-ownership&language=python','problems-v2.html?mode=problem&p=running-sum-of-1d-array']) {
    await browser.goto(new URL(route,base).href);
    if (route==='index.html') {
      await check('getComputedStyle(document.querySelector(".code-input")).webkitTextFillColor !== "rgba(0, 0, 0, 0)"','Readable initial textarea');
      await browser.evaluate('window.__cfHydrate?.(); true');
    }
    await browser.waitFor('!!document.querySelector(".code-highlight-row")');
    for (const width of [1440,1024,768,600,430,390,360,320,844,1280]) {
      await browser.page('Emulation.setDeviceMetricsOverride',{width,height:width===844?390:820,mobile:width<=600,deviceScaleFactor:1});
      await sleep(240);
      await check('document.documentElement.scrollWidth<=innerWidth+1',route+' overflow at '+width);
      await check(`[...document.querySelectorAll('.code-editor--highlighted')].every(el=>{
        const field=el.querySelector('.code-input'),paint=el.querySelector('.code-highlight');
        return !field.value || (paint.textContent.trimEnd()===field.value.trimEnd() && getComputedStyle(paint).visibility==='visible' && getComputedStyle(paint).display!=='none');
      })`,route+' lost code at '+width);
      if (route==='index.html' && width<=430) {
        await check(`(()=>{const rect=q=>document.querySelector(q).getBoundingClientRect();
          return rect('.editor-panel').right<=rect('.execution-rail').left+1 &&
            rect('#run').bottom<=rect('.editor-tools').top+1 && rect('.code-input').width>125;
        })()`,'Phone split or toolbar overlap at '+width);
      }
      if (route.startsWith('problems')) {
        await check(`[...document.querySelectorAll('.practice-result-links button')].every(el=>
          !el.clientWidth || (el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1))`,'Result tabs clipped at '+width);
      }
    }
    if (route==='index.html') {
      await browser.evaluate(`(()=>{const field=document.querySelector('.code-input');field.focus();field.value='n = 42';field.dispatchEvent(new Event('input',{bubbles:true}));field.blur()})()`);
      await browser.waitFor('document.querySelector(".code-highlight").textContent.trim()==="n = 42"');
      await browser.evaluate('document.querySelector("#coach-toggle").click()');
      await browser.waitFor('document.querySelector("#coach-provider")?.value==="free"');
      await check('document.querySelector("#coach-free-model").options.length===10 && document.querySelector("#coach-key-field").hidden && !document.querySelector("#coach-include").checked','Keyless defaults');
    }
    console.log('Passed',route);
  }
} finally { await browser.close(); }
