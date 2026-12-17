import {CODE_LANGUAGES} from './code-languages.js';
import {
  buildDocumentFromEpubSections,
  buildDocumentFromPdfPages,
  inferBookLanguage,
  pdfItemsToLines
} from './book-document.js';

const PDF_MIME = 'application/pdf';
const EPUB_MIME = 'application/epub+zip';

function extensionOf(file) {
  return String(file?.name || '').toLowerCase().split('.').pop() || '';
}

function cleanMetadata(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function fileBookTitle(name, extension) {
  return cleanMetadata(String(name || '').replace(new RegExp(`\\.${extension}$`, 'i'), '').replace(/^[.\s]+/, '')) || 'Untitled book';
}

function xmlElements(root, localName) {
  return [...(root?.getElementsByTagNameNS?.('*', localName) || [])];
}

function resolveZipPath(basePath, href) {
  const cleanHref = String(href || '').split('#')[0].split('?')[0];
  if (!cleanHref) return '';
  let decoded = cleanHref;
  try { decoded = decodeURIComponent(cleanHref); } catch {}
  const base = String(basePath || '').split('/').slice(0, -1);
  const parts = decoded.startsWith('/') ? [] : base;
  for (const part of decoded.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

function parseXml(text, label) {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error(`The EPUB ${label} is not valid XML.`);
  return document;
}

function elementText(node) {
  return cleanMetadata(node?.textContent || '');
}

function blocksFromHtml(body) {
  const blocks = [];
  let paragraph = '';
  const flush = () => {
    const value = cleanMetadata(paragraph);
    if (value) blocks.push({ type: 'text', text: value });
    paragraph = '';
  };
  const visit = node => {
    if (!node || node.nodeType !== 1) return;
    const tag = String(node.localName || node.nodeName || '').toLowerCase();
    if (['script', 'style', 'nav', 'header', 'footer', 'noscript', 'svg', 'math'].includes(tag)) return;
    if (/^h[1-6]$/.test(tag)) {
      flush();
      const value = elementText(node);
      if (value) blocks.push({ type: 'heading', text: value, level: Number(tag[1]) });
      return;
    }
    if (tag === 'pre') {
      flush();
      const code = String(node.textContent || '').replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '');
      if (code.trim()) blocks.push({ type: 'code', text: code });
      return;
    }
    // EPUB exercises are commonly ordered lists. Preserve the rendered number
    // so the explicit exercise parser can turn each item into a checkpoint.
    if (tag === 'ol') {
      flush();
      let itemNumber = 0;
      for (const child of node.children) {
        const childTag = String(child.localName || child.nodeName || '').toLowerCase();
        if (childTag !== 'li') continue;
        itemNumber += 1;
        const value = elementText(child);
        if (value) blocks.push({ type: 'text', text: `${itemNumber}. ${value}` });
      }
      return;
    }
    if (['p', 'li', 'blockquote', 'figcaption', 'dd', 'dt', 'td', 'th'].includes(tag)) {
      flush();
      const value = elementText(node);
      if (value) blocks.push({ type: 'text', text: value });
      return;
    }
    if (tag === 'br') {
      paragraph += '\n';
      return;
    }
    for (const child of node.childNodes) {
      if (child.nodeType === 3) paragraph += child.nodeValue || '';
      else visit(child);
    }
  };
  for (const child of body?.childNodes || []) visit(child);
  flush();
  return blocks;
}

function sectionTitleFromBlocks(blocks, fallback) {
  const heading = blocks.find(block => block.type === 'heading');
  return heading?.text || fallback;
}

async function parseEpub(file, { onProgress } = {}) {
  const buffer = await file.arrayBuffer();
  onProgress?.({ stage: 'unpacking', fileName: file.name, loaded: 0, total: buffer.byteLength });
  // An EPUB needs a ZIP reader; a PDF and the Studio library do not. Keep the
  // 95 KiB JSZip graph in a chunk that only an EPUB import requests.
  const {default: JSZip} = await import('jszip');
  const zip = await JSZip.loadAsync(buffer);
  const containerFile = zip.file('META-INF/container.xml');
  if (!containerFile) throw new Error('This EPUB is missing META-INF/container.xml.');
  const container = parseXml(await containerFile.async('text'), 'container');
  const rootfile = xmlElements(container, 'rootfile')[0]?.getAttribute('full-path');
  if (!rootfile) throw new Error('This EPUB does not declare a package document.');
  const opfFile = zip.file(rootfile);
  if (!opfFile) throw new Error(`The EPUB package document is missing: ${rootfile}`);
  const opf = parseXml(await opfFile.async('text'), 'package document');
  const title = cleanMetadata(xmlElements(opf, 'title')[0]?.textContent || '');
  const author = cleanMetadata(xmlElements(opf, 'creator')[0]?.textContent || '');
  const language = cleanMetadata(xmlElements(opf, 'language')[0]?.textContent || '').toLowerCase().split('-')[0];
  const manifest = new Map();
  for (const item of xmlElements(opf, 'item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) manifest.set(id, {
      href: resolveZipPath(rootfile, href),
      mediaType: item.getAttribute('media-type') || ''
    });
  }
  const spine = xmlElements(opf, 'itemref').map(item => item.getAttribute('idref')).filter(Boolean);
  const sections = [];
  const total = spine.length;
  for (const [index, id] of spine.entries()) {
    const item = manifest.get(id);
    if (!item || !/html|xhtml/i.test(item.mediaType || item.href)) continue;
    const pageFile = zip.file(item.href);
    if (!pageFile) continue;
    const html = await pageFile.async('text');
    const pageDocument = new DOMParser().parseFromString(html, 'text/html');
    const body = pageDocument.body;
    if (!body) continue;
    const blocks = blocksFromHtml(body);
    if (!blocks.length) continue;
    sections.push({
      title: sectionTitleFromBlocks(blocks, `Section ${sections.length + 1}`),
      blocks
    });
    onProgress?.({ stage: 'reading', fileName: file.name, loaded: index + 1, total });
  }
  if (!sections.length) {
    throw new Error('This EPUB did not expose readable text. It may use DRM or an unsupported layout.');
  }
  const document = buildDocumentFromEpubSections(sections, {
    format: 'epub',
    title: title || fileBookTitle(file.name, 'epub'),
    author,
    language,
    fileName: file.name
  });
  document.language = document.language || inferBookLanguage({ title: document.title, author: document.author });
  return document;
}

async function parsePdf(file, { onProgress } = {}) {
  // Load PDF.js only when a PDF is chosen. The Studio's library and EPUB path
  // stay lean, and the worker never loads until there is a document to read.
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.mjs', import.meta.url).href;
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false
  });
  loadingTask.onProgress = ({ loaded, total }) => onProgress?.({ stage: 'loading', fileName: file.name, loaded, total });
  const pdf = await loadingTask.promise;
  try {
    const metadata = await pdf.getMetadata().catch(() => null);
    const info = metadata?.info || {};
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent({ includeMarkedContent: false });
      pages.push({
        number: pageNumber,
        width: page.view?.[2] ? page.view[2] - page.view[0] : 0,
        height: page.view?.[3] ? page.view[3] - page.view[1] : 0,
        lines: pdfItemsToLines(content.items, { page: pageNumber, view: page.view })
      });
      page.cleanup();
      if (pageNumber === 1 || pageNumber % 10 === 0 || pageNumber === pdf.numPages) {
        onProgress?.({ stage: 'reading', fileName: file.name, loaded: pageNumber, total: pdf.numPages });
      }
    }
    const document = buildDocumentFromPdfPages(pages, {
      format: 'pdf',
      title: cleanMetadata(info.Title) || fileBookTitle(file.name, 'pdf'),
      author: cleanMetadata(info.Author),
      fileName: file.name
    });
    document.language = inferBookLanguage({ title: document.title, author: document.author, sample: document.blocks.map(block => block.text).join(' ').slice(0, 20000) });
    return document;
  } finally {
    await loadingTask.destroy?.();
  }
}

// Retain headings, fenced code and indentation in the same block model as EPUB.
export function parseLessonText(source,title='Imported lessons'){
  const sections=[];
  let section={title,blocks:[]},fence='',language='',lines=[];
  function flush(){
    const text=lines.join('\n').trimEnd();
    if(text.trim())section.blocks.push({type:fence?'code':'text',text,...(fence?{fenced:true,language}:{})});
    lines=[];
  }
  for(const line of source.replace(/\r\n?/g,'\n').split('\n')){
    const marker=line.match(/^\s*(\x60{3,}|~{3,})/);
    if(marker&&(!fence||(marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!line.slice(marker[0].length).trim()))){
      flush();
      fence=fence?'':marker[1];
      const tag=line.slice(marker[0].length).trim().split(/\s/)[0].toLowerCase();
      const aliases={rb:'ruby',py:'python',js:'javascript',rs:'rust','c++':'cpp','c#':'csharp',cs:'csharp',golang:'go',sh:'shell',bash:'shell'};
      language=Object.hasOwn(CODE_LANGUAGES,tag)?tag:Object.hasOwn(aliases,tag)?aliases[tag]:'';
      continue;
    }
    if(fence){lines.push(line);continue}
    const heading=line.match(/^(#{1,6})\s+(.+)/);
    if(heading||/^chapter\s+\d+\b/i.test(line)){
      flush();
      const level=heading?.[1].length||1;
      const label=heading?.[2]||line;
      if(level<=2){
        if(section.blocks.length)sections.push(section);
        section={title:label,blocks:[]};
      }
      section.blocks.push({type:'heading',level,text:label});
    }else if(!line.trim())flush();
    else lines.push(line);
  }
  flush();if(section.blocks.length)sections.push(section);
  return sections;
}

export async function parseBookFile(file, options = {}) {
  if (!(file instanceof Blob)) throw new Error('Choose a PDF or EPUB file first.');
  const extension = extensionOf(file);
  if (extension === 'pdf' || file.type === PDF_MIME) return parsePdf(file, options);
  if (extension === 'epub' || file.type === EPUB_MIME) return parseEpub(file, options);
  if(['md','markdown','txt','html','htm'].includes(extension)){
    if(file.size>12*1024*1024)throw Error('Split text imports larger than 12 MB into smaller books.');
    const title=fileBookTitle(file.name,extension);
    const source=await file.text();
    let sections;
    if(['htm','html'].includes(extension)){
      // DOMParser documents have no browsing context: scripts, event handlers
      // and remote resources in imported HTML stay inert. Appending template
      // content into a div would adopt and run its scripts.
      const parsed=new DOMParser().parseFromString(source,'text/html');
      sections=[{title,blocks:parsed.body?blocksFromHtml(parsed.body):[]}];
    }else sections=parseLessonText(source,title);
    const doc=buildDocumentFromEpubSections(sections,{title,fileName:file.name,format:extension});
    if(!doc.blocks.length)throw Error('No readable lessons found. Add headings and text or fenced code.');
    doc.language=inferBookLanguage({title,sample:source.slice(0,20000)});
    return doc;
  }
  throw new Error('Choose a PDF, EPUB, Markdown, HTML or text file.');
}

export { blocksFromHtml, resolveZipPath };
