import{a as D,b as O,c as A,d as P,f as H,h as I,i as M,j as S,k as z}from"./route-chunk-2ZBOU5L3.js";import{a as T,b as j,c as $,d as q,e as v,f as w,i as U,j as k,l as W}from"./route-chunk-ZWRAONIQ.js";import"./route-chunk-UGI44BVU.js";var u={right:{label:"Right",hint:"Second monitor to the right"},left:{label:"Left",hint:"Second monitor to the left"},above:{label:"Above",hint:"Second monitor above"},below:{label:"Below",hint:"Second monitor below"}},y={compact:{label:"Compact",hint:"Up to 720 \xD7 540"},roomy:{label:"Roomy",hint:"Up to 1040 \xD7 760"},full:{label:"Fill screen",hint:"Fill the work area"}},C={code:{label:"Code",hint:"A focused editor. Nothing else competes for attention.",glyph:"code"},split:{label:"Code + result",hint:"Edit and watch the live result together.",glyph:"split"},result:{label:"Live result",hint:"A large, calm output canvas for tracing a run.",glyph:"result"}},n=null,e=null,o=v(),l=null,x=!1,R=null,F=null,c=null,N=!1,r=null,p=!1,E="";function V(){let t=navigator.userAgentData?.platform||navigator.platform||navigator.userAgent||"";return/win/i.test(t)}function K(){if(c)return c;if(document.querySelector("link[data-display-setup]"))return c=Promise.resolve(),c;let i=document.createElement("link");i.rel="stylesheet",i.dataset.displaySetup="on";try{i.href=new URL("./display-setup.css",import.meta.url).href}catch{i.href="./display-setup.css"}return c=new Promise(a=>{let s=()=>a();i.addEventListener("load",s,{once:!0}),i.addEventListener("error",s,{once:!0}),setTimeout(s,220)}),document.head.append(i),c}function re(){return K()}function G(t){return t==="code"?'<span class="display-glyph display-glyph--code" aria-hidden="true"><i></i><i></i><i></i></span>':t==="result"?'<span class="display-glyph display-glyph--result" aria-hidden="true"><i></i><i></i></span>':'<span class="display-glyph display-glyph--split" aria-hidden="true"><i></i><i></i><i></i></span>'}function Z(){if(N)return;N=!0,n=document.createElement("dialog"),n.className="display-dialog",n.setAttribute("aria-labelledby","display-dialog-title"),n.setAttribute("aria-describedby","display-dialog-summary"),n.innerHTML=`
    <div class="display-sheet">
      <header class="display-head">
        <div class="display-head-copy">
          <p class="display-eyebrow">
            <span>Displays</span>
            <span class="display-pill" id="display-detected-pill" data-tone="quiet"><i aria-hidden="true"></i><span id="display-detected-label">Checking displays\u2026</span></span>
          </p>
          <h2 id="display-dialog-title">Two monitors, one workspace.</h2>
          <p class="display-lede" id="display-dialog-summary">Put code on one screen and the live result on the other \u2014 or pair a phone as the second screen. Edits follow you both ways, and the window remembers your screen and size.</p>
        </div>
        <button type="button" class="display-close" aria-label="Close display settings">
          <span aria-hidden="true">\u2715</span>
        </button>
      </header>

      <div class="display-body">
        <section class="display-remote" id="display-remote" aria-labelledby="display-remote-title">
          <div class="display-remote-head">
            <span class="display-remote-kicker">ANOTHER DEVICE</span>
            <span class="display-remote-state" id="display-remote-state" role="status" aria-live="polite">Pair a phone or computer</span>
          </div>
          <div class="display-remote-intro" id="display-remote-intro">
            <div>
              <h3 id="display-remote-title">Use your phone as the second screen.</h3>
              <p>Scan once and keep the editor in your hand. Edits sync both ways; the phone can also be the workspace and your computer the companion.</p>
            </div>
            <button type="button" class="display-remote-start" id="display-remote-start">Pair a device</button>
          </div>
          <div class="display-pair" id="display-pair" hidden>
            <div class="display-pair-qr"><img id="display-pair-qr" alt="QR code for the second display"></div>
            <div class="display-pair-copy">
              <p class="display-pair-label">Scan with your phone camera</p>
              <strong class="display-pair-code" id="display-pair-code" tabindex="-1">\xB7\xB7\xB7\xB7\xB7\xB7</strong>
              <a class="display-pair-link" id="display-pair-link" href="#" target="_blank" rel="noreferrer">Open the companion link</a>
              <div class="display-pair-actions">
                <button type="button" class="display-pair-copy" id="display-pair-copy">Copy link</button>
                <button type="button" class="display-pair-stop" id="display-pair-stop">Stop pairing</button>
              </div>
              <p class="display-pair-hint" id="display-pair-hint"></p>
            </div>
          </div>
          <form class="display-join" id="display-join" novalidate>
            <label for="display-join-code">Joining another workspace?</label>
            <div class="display-join-row">
              <input id="display-join-code" name="code" type="text" inputmode="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" aria-label="Six-character pairing code">
              <button type="submit">Join display</button>
            </div>
            <p>Open the companion on this device with the code shown on the workspace that is hosting.</p>
          </form>
        </section>

        <section class="display-stage-panel" aria-label="Monitor arrangement preview">
          <div class="display-stage-title"><span>Arrangement preview</span><span id="display-layout-name">Second monitor right \xB7 Roomy</span></div>
          <div class="display-stage" id="display-stage" data-layout="right" data-surface="split" data-fit="roomy">
            <div class="display-device display-device--primary">
              <div class="display-bezel">
                <div class="display-screen">
                  <div class="display-mock-bar"><i></i><i></i><i></i><span>PLAYGROUND</span></div>
                  <div class="display-mock-body">
                    <div class="display-mock-rail"><i></i><i></i><i></i><i></i></div>
                    <div class="display-mock-code">
                      <i style="--line:86%"></i><i style="--line:62%"></i><i style="--line:74%"></i><i style="--line:48%"></i><i style="--line:80%"></i><i style="--line:56%"></i>
                    </div>
                  </div>
                </div>
              </div>
              <span class="display-device-label"><b>Main</b><span>workspace</span></span>
            </div>

            <div class="display-link" aria-hidden="true"><i></i><i></i><i></i></div>

            <div class="display-device display-device--secondary">
              <div class="display-bezel">
                <div class="display-screen">
                  <div class="display-mock-bar"><i></i><i></i><i></i><span class="display-mock-live">LIVE</span></div>
                  <div class="display-mock-body">
                    <div class="display-mock-code">
                      <i style="--line:72%"></i><i style="--line:54%"></i><i style="--line:82%"></i>
                    </div>
                    <div class="display-mock-result"><i style="--line:64%"></i><i style="--line:42%"></i><i style="--line:78%"></i></div>
                  </div>
                </div>
              </div>
              <span class="display-device-label"><b>Second</b><span id="display-second-label">code + result</span></span>
            </div>
          </div>

          <div class="display-stage-foot">
            <p id="display-stage-summary">Choose where the second monitor sits.</p>
            <button type="button" class="display-detect" id="display-detect">Detect monitors</button>
          </div>
          <ul class="display-facts" aria-label="How the second display works">
            <li><i aria-hidden="true">\u21C4</i><span>Edits sync both ways</span></li>
            <li><i aria-hidden="true">\u25B6</i><span>Result runs in the window</span></li>
            <li><i aria-hidden="true">\u25CE</i><span>Screen and size are remembered</span></li>
          </ul>
        </section>

        <section class="display-controls" aria-label="Display configuration">
          <fieldset class="display-group">
            <legend>Placement</legend>
            <div class="display-seg display-seg--layout" id="display-layout" role="group" aria-label="Second monitor position"></div>
          </fieldset>

          <fieldset class="display-group">
            <legend>Second screen shows</legend>
            <div class="display-cards" id="display-surface" role="radiogroup" aria-label="Second screen contents"></div>
          </fieldset>

          <div class="display-split">
            <fieldset class="display-group">
              <legend>Window size</legend>
              <div class="display-seg" id="display-fit" role="group" aria-label="Second display window size"></div>
              <p class="display-help" id="display-fit-hint">${y.roomy.hint}</p>
            </fieldset>

            <fieldset class="display-group display-group--windows">
              <legend>Window polish</legend>
              <label class="display-switch" for="display-borderless">
                <span><b>Borderless</b><small>Drop the title bar and chrome.</small></span>
                <span class="display-switch-track"><input type="checkbox" id="display-borderless"><i aria-hidden="true"></i></span>
              </label>
              <label class="display-switch" for="display-topmost">
                <span><b>Keep above</b><small>Float over other windows.</small></span>
                <span class="display-switch-track"><input type="checkbox" id="display-topmost"><i aria-hidden="true"></i></span>
              </label>
              <p class="display-help display-help--windows" id="display-windows-hint">Borderless placement uses the local Windows helper.</p>
            </fieldset>
          </div>

          <p class="display-save" id="display-save" role="status">Saved on this device</p>
        </section>
      </div>

      <footer class="display-foot">
        <div class="display-foot-copy">
          <p class="display-shortcut"><kbd>Alt</kbd><span>+</span><kbd>Shift</kbd><span>+</span><kbd>M</kbd> opens this panel \xB7 <kbd>Esc</kbd> closes it</p>
          <p class="display-empty" id="display-empty" hidden>Open a workspace editor (Playground, Practice, Studio or Algorithm) to link code to the second display.</p>
          <p class="display-error" id="display-error" role="alert" hidden></p>
        </div>
        <div class="display-actions">
          <button type="button" class="display-button display-button--quiet" id="display-reset">Reset</button>
          <button type="button" class="display-button display-button--preview" id="display-preview">Preview</button>
          <button type="button" class="display-button display-button--close" id="display-close-window" hidden>Close display</button>
          <button type="button" class="display-button display-button--primary" id="display-open">Open second display <span aria-hidden="true">\u2197</span></button>
        </div>
      </footer>
    </div>`,document.body.append(n);let t=a=>n.querySelector("#"+a);e={close:n.querySelector(".display-close"),stage:t("display-stage"),stageSummary:t("display-stage-summary"),detectedPill:t("display-detected-pill"),detectedLabel:t("display-detected-label"),layoutName:t("display-layout-name"),secondLabel:t("display-second-label"),detect:t("display-detect"),layout:t("display-layout"),surface:t("display-surface"),fit:t("display-fit"),fitHint:t("display-fit-hint"),borderless:t("display-borderless"),topmost:t("display-topmost"),windowsHint:t("display-windows-hint"),save:t("display-save"),empty:t("display-empty"),error:t("display-error"),reset:t("display-reset"),preview:t("display-preview"),closeWindow:t("display-close-window"),open:t("display-open"),remote:t("display-remote"),remoteState:t("display-remote-state"),remoteStart:t("display-remote-start"),remoteIntro:t("display-remote-intro"),pair:t("display-pair"),pairQr:t("display-pair-qr"),pairCode:t("display-pair-code"),pairLink:t("display-pair-link"),pairCopy:t("display-pair-copy"),pairStop:t("display-pair-stop"),pairHint:t("display-pair-hint"),join:t("display-join"),joinCode:t("display-join-code")};for(let a of T){let s=document.createElement("button");s.type="button",s.dataset.layout=a,s.title=u[a].hint,s.innerHTML=`<span class="display-layout-glyph" aria-hidden="true"><i></i><i></i></span><span>${u[a].label}</span>`,s.onclick=()=>f({layout:a},`${u[a].label} monitor selected.`),e.layout.append(s)}for(let a of j){let s=document.createElement("label");s.className="display-card",s.dataset.surface=a,s.innerHTML=`<input type="radio" name="display-surface" value="${a}">
      ${G(C[a].glyph)}
      <span class="display-card-copy"><b>${C[a].label}</b><small>${C[a].hint}</small></span>`,s.querySelector("input").onchange=()=>f({surface:a},`${C[a].label} on the second display.`),e.surface.append(s)}for(let a of $){let s=document.createElement("button");s.type="button",s.dataset.fit=a,s.textContent=y[a].label,s.title=y[a].hint,s.onclick=()=>f({fit:a},`${y[a].label} window.`),e.fit.append(s)}e.borderless.onchange=()=>f({borderless:e.borderless.checked},e.borderless.checked?"Borderless window on.":"Window chrome kept."),e.topmost.onchange=()=>f({topmost:e.topmost.checked},e.topmost.checked?"Second display stays above other windows.":"Second display behaves like a normal window."),e.close.onclick=()=>n.close(),e.reset.onclick=()=>{o=q(null),w(o),L(),d("Reset to the default setup.")},e.preview.onclick=se,e.detect.onclick=()=>Y(!1),e.open.onclick=ae,e.closeWindow.onclick=()=>{if(r){S(),r=null,h(),m(),e.remoteStart.focus({preventScroll:!0}),d("Pairing stopped.");return}S(),m(),d("Second display closed.")},e.remoteStart.onclick=ee,e.pairStop.onclick=()=>{S(),r=null,h(),m(),e.remoteStart.focus({preventScroll:!0}),d("Pairing stopped.")},e.pairCopy.onclick=ie,e.join.onsubmit=te,n.addEventListener("click",a=>{a.target===n&&n.close()}),n.addEventListener("close",()=>{clearTimeout(R),e.stage.classList.remove("is-testing")});let i=V();for(let a of[e.borderless,e.topmost])a.disabled=!i,i||(a.closest(".display-switch").title="Window treatments are available on Windows with the local Codefield server.");i||(e.windowsHint.textContent="Window treatments are available on Windows with the local Codefield server. Your arrangement still works everywhere."),O(b)}function d(t){e&&(e.save.textContent=t,clearTimeout(F),F=setTimeout(()=>{e&&(e.save.textContent="Saved on this device")},2600))}function f(t,i){o=w({...o,...t}),L(),d(i||"Saved on this device")}function L(){if(e){e.stage.dataset.layout=o.layout,e.stage.dataset.surface=o.surface,e.stage.dataset.fit=o.fit,e.secondLabel.textContent=k(o.surface).toLowerCase(),e.layoutName.textContent=`Second monitor ${u[o.layout].label.toLowerCase()} \xB7 ${y[o.fit].label}`,e.fitHint.textContent=y[o.fit].hint,e.borderless.checked=o.borderless,e.topmost.checked=o.topmost;for(let t of e.layout.querySelectorAll("button")){let i=t.dataset.layout===o.layout;t.setAttribute("aria-pressed",String(i)),t.classList.toggle("is-selected",i)}for(let t of e.fit.querySelectorAll("button")){let i=t.dataset.fit===o.fit;t.setAttribute("aria-pressed",String(i)),t.classList.toggle("is-selected",i)}for(let t of e.surface.querySelectorAll(".display-card")){let i=t.dataset.surface===o.surface;t.classList.toggle("is-selected",i),t.querySelector("input").checked=i}e.stage.setAttribute("aria-label",`Preview: main workspace, with ${k(o.surface).toLowerCase()} on the ${u[o.layout].label.toLowerCase()} display.`)}}function X(t){return t.guestOnline?"Device connected. Keep Codefield open on both screens; edits sync both ways.":t.reconnecting?"Reconnecting to the pairing stream\u2026":t.lanReady?"Scan on the same Wi-Fi. The code expires after six hours.":t.hint||"This server is bound to this computer only. Restart it with npm run start:lan from a normal terminal on a trusted Wi-Fi network, then pair again."}function h(){if(!e)return;let t=r;if(e.remoteIntro.hidden=!!t,e.pair.hidden=!t,e.join.hidden=!!t,!t){e.remoteState.textContent=p?"Starting pairing\u2026":"Pair a phone or computer",e.remoteStart.disabled=p||!P(),e.remoteStart.textContent=p?"Starting\u2026":"Pair a device",E="";return}e.remoteState.textContent=p?"Starting pairing\u2026":t.guestOnline?"Device connected":t.reconnecting?"Reconnecting\u2026":t.lanReady?"Waiting for device":"LAN mode needed",e.remoteState.dataset.tone=t.guestOnline?"live":t.reconnecting||!t.lanReady?"warn":"waiting",e.pairCode.textContent=t.code;let i=t.qr||"";i!==E&&(E=i,i?e.pairQr.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(i):e.pairQr.removeAttribute("src")),e.pairQr.parentElement.hidden=!i,e.pairQr.alt=t.joinUrl?"QR code for the phone companion":"QR code unavailable without LAN mode",t.joinUrl?(e.pairLink.href=t.joinUrl,e.pairLink.hidden=!1,e.pairLink.title=t.joinUrl,e.pairLink.textContent=t.joinUrl.replace(/^https?:\/\//,"")):(e.pairLink.removeAttribute("href"),e.pairLink.hidden=!0),e.pairHint.textContent=X(t),e.pairCopy.disabled=!t.joinUrl,e.pairStop.disabled=p}async function ee(){if(!e||p)return;p=!0,e.error.hidden=!0,h();let t;try{t=await H()}catch{t={ok:!1,error:"The paired display could not start."}}finally{p=!1}if(!t.ok){e.error.textContent=t.error||"The paired display could not start.",e.error.hidden=!1,h(),m();return}r=t.remote||null,h(),m(),e.pairCode.focus({preventScroll:!0}),d(t.remote?.lanReady?"Pairing ready. Scan the code.":"Pairing created, but this server is not on the LAN yet.")}function te(t){if(t.preventDefault(),!e)return;let i=e.joinCode.value.toUpperCase().replace(/[^0-9A-Z]/g,"");if(i.length!==6){e.error.textContent="Enter the six-character code shown on the hosting workspace.",e.error.hidden=!1,e.joinCode.focus();return}e.error.hidden=!0;let a;try{a=new URL("./floating.html",location.href),a.searchParams.set("pair",i)}catch{return}if(!window.open(a.href,"codefield-floating-remote","popup=yes,width=560,height=780,resizable=yes,scrollbars=no")){e.error.textContent="Allow pop-ups for Codefield to open the paired display.",e.error.hidden=!1;return}n.close()}async function ie(){if(!e||!r?.joinUrl)return;let t=r.joinUrl,i=!1;try{await navigator.clipboard.writeText(t),i=!0}catch{}if(!i)try{let a=document.createElement("textarea");a.value=t,a.setAttribute("readonly",""),a.style.position="fixed",a.style.opacity="0",document.body.append(a),a.select(),i=document.execCommand("copy"),a.remove()}catch{}i?d("Companion link copied."):(e.pairLink.focus(),d("Clipboard is blocked here. The full link is shown - select it to copy."))}function b(){if(!e)return;let t=v();W(t,o)||(o=t,L());let i=D();i.detected?.length&&(l=i.detected);let a=U({screens:l,extended:i.extended}),s=x&&!l;if(e.detectedPill.dataset.tone=a.extended?"extended":"quiet",e.detectedLabel.textContent=s?"Monitor access needed":!l&&!i.canDetect&&!i.extended?"Monitor detection unavailable":a.label,e.detect.hidden=!i.canDetect,e.detect.textContent=l?"Refresh monitors":"Detect monitors",r=i.remote||null,h(),l?.length>1){let _=l.map((g,J)=>`${g.label?g.label:`Display ${J+1}`} ${g.width} \xD7 ${g.height}`);e.stageSummary.textContent=_.join(" \xB7 ")}else s?e.stageSummary.textContent="Monitor access was not granted. Choose the arrangement and Codefield will place the companion on that side.":!l&&!i.canDetect?e.stageSummary.textContent="This browser cannot list monitors. Choose the arrangement and Codefield will place the companion on that side.":a.extended?e.stageSummary.textContent="Second display detected. Choose its edge so Codefield can place the window.":e.stageSummary.textContent="One display detected. The companion opens as a floating window and can be dragged over.";m()}function m(){if(!e)return;let t=P();if(r){e.open.hidden=!0,e.open.disabled=!0,e.closeWindow.hidden=!1,e.closeWindow.textContent="Stop pairing",e.empty.hidden=!0;return}let i=A();e.open.hidden=!1,e.open.disabled=!i&&!t,e.open.innerHTML=i?'Focus second display <span aria-hidden="true">\u2197</span>':'Open second display <span aria-hidden="true">\u2197</span>',e.closeWindow.textContent="Close display",e.closeWindow.hidden=!i,e.empty.hidden=t||i}function ae(){if(e.error.hidden=!0,A()){M(),n.close();return}let t=I();if(!t.ok){e.error.textContent=t.error||"The second display could not open.",e.error.hidden=!1;return}n.close()}function se(){clearTimeout(R),e.stage.classList.remove("is-testing"),e.stage.offsetWidth,e.stage.classList.add("is-testing"),d(`Preview \xB7 ${k(o.surface)} on the ${u[o.layout].label.toLowerCase()} display.`),R=setTimeout(()=>e?.stage.classList.remove("is-testing"),1800)}async function Y(t){if(!e||e.detect.disabled)return;let i=e.detect.textContent;e.detect.disabled=!0,e.detect.textContent="Detecting\u2026";let a=await z();e.detect.disabled=!1,a.ok?(x=!1,l=a.screens,b(),t||d(`${a.screens.length} monitor${a.screens.length===1?"":"s"} found.`)):(x=!0,b(),t||(e.detect.textContent=i))}async function oe(){if(navigator.permissions?.query)try{let t=await navigator.permissions.query({name:"window-management"});t.state==="granted"?await Y(!0):t.state==="denied"&&(x=!0,b())}catch{}}async function Q(){if(await K(),Z(),n.open){e.close.focus();return}o=w(v()),l=D().detected,L(),b(),e.error.hidden=!0,n.showModal(),oe()}function B(){document.addEventListener("keydown",t=>{t.defaultPrevented||t.ctrlKey||t.metaKey||!t.altKey||!t.shiftKey||String(t.key).toLowerCase()==="m"&&(t.preventDefault(),Q())}),window.addEventListener("codefield:open-displays",Q)}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",B,{once:!0}):B();export{B as initDisplaySettings,Q as openDisplaySettings,re as preloadDisplayStyles};
