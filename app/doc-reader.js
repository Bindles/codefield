if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
import {REFERENCE_LANGUAGES} from './reference-docs.js';
/**
 * Readable official-documentation reader.
 *
 * Method docs used to be loaded into a small iframe inside the method rail.
 * That rail is only wide enough for a method list, so the actual article was
 * clipped to a few unreadable lines. This dialog gives the article the whole
 * viewport while keeping the quick method summary beside it.
 */

let stylesheet;
let nextId = 0;
let readerProbe;

const readerEndpoint = new URL('../api/docs', import.meta.url);

function canReadDocs() {
  if (readerProbe) return readerProbe;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  const probe = new URL(readerEndpoint);
  // HEAD does not fetch the remote article, so this only tells us whether the
  // local Codefield server is present. Static hosting uses the original link.
  probe.searchParams.set('url', 'https://docs.ruby-lang.org/en/4.0/');
  readerProbe = fetch(probe, {method: 'HEAD', signal: controller.signal, cache: 'no-store'})
    .then(response => response.ok && String(response.headers.get('content-type') || '').includes('text/html'))
    .catch(() => false)
    .finally(() => clearTimeout(timer));
  return readerProbe;
}

function ensureStyles() {
  if (stylesheet) return;
  stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./doc-reader.css', import.meta.url);
  stylesheet.dataset.docReaderStyles = '';
  document.head.append(stylesheet);
}

ensureStyles();

const text = value => String(value ?? '').trim();

export function openDocReader({
  title = 'Official documentation',
  subtitle = '',
  url = '',
  signature = '',
  summary = '',
  example = '',
  source = ''
} = {}) {
  // A reader is a modal surface: keep one at a time so Escape and focus always
  // belong to the document the learner is currently reading.
  for (const stale of document.querySelectorAll('dialog.doc-reader')) {
    stale.close();
    stale.remove();
  }

  const id = `doc-reader-title-${++nextId}`;
  const dialog = document.createElement('dialog');
  dialog.className = 'doc-reader';
  dialog.setAttribute('aria-labelledby', id);

  const shell = document.createElement('div');
  shell.className = 'doc-reader-shell';

  const head = document.createElement('header');
  head.className = 'doc-reader-head';
  const headingWrap = document.createElement('div');
  headingWrap.className = 'doc-reader-heading';
  const kicker = document.createElement('p');
  kicker.className = 'doc-reader-kicker';
  kicker.textContent = 'METHOD DOCUMENTATION';
  const heading = document.createElement('h2');
  heading.className = 'doc-reader-title';
  heading.id = id;
  heading.tabIndex = -1;
  heading.textContent = text(title);
  const sub = document.createElement('p');
  sub.className = 'doc-reader-subtitle';
  sub.textContent = text(subtitle);
  sub.hidden = !text(subtitle);
  headingWrap.append(kicker, heading, sub);

  const headActions = document.createElement('div');
  headActions.className = 'doc-reader-head-actions';
  if (text(url)) {
    const original = document.createElement('a');
    original.className = 'doc-reader-original';
    original.href = url;
    original.target = '_blank';
    original.rel = 'noopener noreferrer';
    original.textContent = 'Open original ↗';
    headActions.append(original);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'doc-reader-close';
  close.setAttribute('aria-label', 'Close documentation');
  close.textContent = '×';
  headActions.append(close);
  head.append(headingWrap, headActions);

  const body = document.createElement('div');
  body.className = 'doc-reader-body';

  const context = document.createElement('aside');
  context.className = 'doc-reader-context';
  context.setAttribute('aria-label', 'Quick method summary');
  const contextLabel = document.createElement('p');
  contextLabel.className = 'doc-reader-label';
  contextLabel.textContent = 'QUICK REFERENCE';
  const signatureElement = document.createElement('code');
  signatureElement.className = 'doc-reader-signature';
  signatureElement.textContent = text(signature);
  signatureElement.hidden = !text(signature);
  const summaryElement = document.createElement('p');
  summaryElement.className = 'doc-reader-summary';
  summaryElement.textContent = text(summary);
  summaryElement.hidden = !text(summary);
  const exampleWrap = document.createElement('div');
  exampleWrap.className = 'doc-reader-example-wrap';
  const exampleLabel = document.createElement('p');
  exampleLabel.className = 'doc-reader-label';
  exampleLabel.textContent = 'EXAMPLE';
  const exampleElement = document.createElement('pre');
  exampleElement.className = 'doc-reader-example';
  exampleElement.textContent = text(example);
  exampleWrap.append(exampleLabel, exampleElement);
  exampleWrap.hidden = !text(example);
  const sourceElement = document.createElement('p');
  sourceElement.className = 'doc-reader-source';
  sourceElement.textContent = text(source);
  sourceElement.hidden = !text(source);
  const contextNote = document.createElement('p');
  contextNote.className = 'doc-reader-note';
  contextNote.textContent = 'The official page opens beside this summary. Links inside it stay in the reader.';
  context.append(contextLabel, signatureElement, summaryElement, exampleWrap, sourceElement, contextNote);
  context.hidden = !(text(signature) || text(summary) || text(example) || text(source));

  const frameWrap = document.createElement('div');
  frameWrap.className = 'doc-reader-frame-wrap';
  let frame = null;
  if (text(url)) {
    frame = document.createElement('iframe');
    frame.className = 'doc-reader-frame';
    frame.title = `Official documentation for ${text(title)}`;
    // Keep the method anchor outside the encoded url parameter: the browser
    // needs it as a real fragment so it can scroll to the clicked method.
    // The server cannot see fragments, but the reader keeps the official ids.
    let target = url;
    let hash = '';
    try {
      const parsed = new URL(url);
      hash = parsed.hash;
      parsed.hash = '';
      target = parsed.href;
    } catch {}
    frame.loading = 'eager';
    frame.referrerPolicy = 'no-referrer';
    const loading = document.createElement('div');
    loading.className = 'doc-reader-loading';
    loading.innerHTML = '<span class="doc-reader-spinner" aria-hidden="true"></span><p>Loading official documentation…</p>';
    frameWrap.append(frame, loading);
    frame.addEventListener('load', () => loading.remove(), {once: true});
    canReadDocs().then(available => {
      if (!dialog.isConnected || !frame.isConnected) return;
      if (available) {
        const source = new URL(readerEndpoint);
        source.searchParams.set('url', target);
        frame.src = source.href + hash;
        return;
      }
      frame.remove();
      loading.remove();
      const fallback = document.createElement('div');
      fallback.className = 'doc-reader-empty';
      const message = document.createElement('p');
      message.textContent = 'The in-page reader needs the local Codefield server. Open the official page to read this method.';
      const original = document.createElement('a');
      original.href = url;
      original.target = '_blank';
      original.rel = 'noopener noreferrer';
      original.textContent = 'Open official documentation ↗';
      fallback.append(message, original);
      frameWrap.append(fallback);
    });
  } else {
    const missing = document.createElement('p');
    missing.className = 'doc-reader-empty';
    missing.textContent = 'No direct documentation page is available for this method.';
    frameWrap.append(missing);
  }

  body.append(context, frameWrap);
  const tools=document.createElement('nav');
  tools.className='doc-wayfinding';
  tools.setAttribute('aria-label','Documentation navigation');
  const languages=document.createElement('select');
  languages.setAttribute('aria-label','Reference language');
  for(const [key,ref] of Object.entries(REFERENCE_LANGUAGES))languages.add(new Option(ref.name,key));
  const current=subtitle.split(' · ')[0].toLowerCase();
  languages.value=Object.hasOwn(REFERENCE_LANGUAGES,current)?current:document.querySelector('#language,#practice-language')?.value||'ruby';
  if(!languages.value)languages.selectedIndex=0;
  const manual=document.createElement('a'),index=document.createElement('a');
  for(const a of [manual,index]){a.target='_blank';a.rel='noopener'}
  function linkReferences(){
    const base='./language-reference.html?language='+languages.value;
    manual.href=base+'&doc=codefield%3A%2F%2Fmanual';
    index.href=base+'&doc=codefield%3A%2F%2Fmethods';
    manual.textContent=languages.selectedOptions[0].text+' guide ↗';
    index.textContent='All methods ↗';
  }
  languages.onchange=linkReferences;linkReferences();
  const outline=document.createElement('select');
  outline.setAttribute('aria-label','Jump to section');
  const home=document.createElement('button');
  home.type='button';home.textContent='This method';

  tools.append(languages,manual,index);
  if(frame){
    const start=document.createElement('button');start.type='button';start.textContent='Page top';
    start.onclick=()=>frame.contentWindow?.scrollTo(0,0);
    tools.append(start,home,outline);
    outline.hidden=true;
    let initial='';
    const goHome=()=>{if(!initial)return;if(frame.src!==initial)frame.src=initial;
      else try{const id=decodeURIComponent(new URL(initial).hash.slice(1));const entry=frame.contentDocument?.getElementById(id);if(entry)entry.scrollIntoView();else frame.src=initial;}catch{frame.src=initial}};
    home.onclick=goHome;
    frame.addEventListener('load',()=>{
      if(!frame.src)return;
      if(!initial)initial=frame.src;
      const doc=frame.contentDocument;
      const headings=[...(doc?.querySelectorAll('h1,h2,h3,h4,dt[id],.method-heading')||[])].filter(el=>el.textContent.trim());
      outline.replaceChildren(new Option('On this page…',''));
      headings.forEach((el,i)=>outline.add(new Option(el.textContent.trim().replace(/\s+/g,' ').slice(0,110),i)));
      outline.onchange=()=>{if(outline.value!=='')headings[Number(outline.value)]?.scrollIntoView()};
      outline.hidden=!headings.length;
    });
    new MutationObserver(()=>{if(!frame.isConnected){start.remove();home.remove();outline.remove()}}).observe(frameWrap,{childList:true});
  }
  shell.append(head,tools,body);
  dialog.append(shell);
  document.body.append(dialog);
  dialog.showModal();
  heading.focus({preventScroll: true});

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), {once: true});

  return {
    element: dialog,
    update(next = {}) {
      if (!dialog.isConnected) return;
      if (next.signature !== undefined) {
        signatureElement.textContent = text(next.signature);
        signatureElement.hidden = !text(next.signature);
      }
      if (next.summary !== undefined) {
        summaryElement.textContent = text(next.summary);
        summaryElement.hidden = !text(next.summary);
      }
      if (next.example !== undefined) {
        exampleElement.textContent = text(next.example);
        exampleWrap.hidden = !text(next.example);
      }
      if (next.source !== undefined) {
        sourceElement.textContent = text(next.source);
        sourceElement.hidden = !text(next.source);
      }
      context.hidden = !(signatureElement.textContent || summaryElement.textContent || exampleElement.textContent || sourceElement.textContent);
    },
    close: () => dialog.close()
  };
}
