/**
 * Deterministic book extraction.
 *
 * PDF and EPUB produce different shapes, but both are reduced to the same
 * document blocks here: headings, prose, captions and code. This module has no
 * DOM or PDF dependency, which keeps the hard boundaries testable on Node and
 * lets the browser only own file access.
 */

const ARTIFACT_PATTERNS = [
  /^click here to view code image$/i,
  /^learn enough ruby to be dangerous$/i,
  /^learn enough to be dangerous$/i,
  /^copyright ©/i,
  /^all rights reserved/i
];

const LANGUAGE_NAMES = {
  ruby: 'ruby',
  rails: 'ruby',
  python: 'python',
  javascript: 'javascript',
  js: 'javascript',
  typescript: 'javascript',
  rust: 'rust',
  golang: 'go',
  go: 'go',
  'c++': 'cpp',
  cpp: 'cpp',
  c: 'c',
  'c#': 'csharp',
  csharp: 'csharp',
  java: 'java',
  crystal: 'crystal',
  elixir: 'elixir'
};

const SUPPORTED_LANGUAGES = new Set(Object.values(LANGUAGE_NAMES));

function text(value) {
  return typeof value === 'string' ? value : '';
}

export function cleanBookLine(value) {
  return text(value)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+$/g, '')
    .trim();
}

function isArtifact(line) {
  const value = cleanBookLine(line);
  if (!value) return true;
  if (/^\d{1,4}$/.test(value)) return true;
  return ARTIFACT_PATTERNS.some(pattern => pattern.test(value));
}

function isCodeCaption(value) {
  return /^(?:Listing|Code listing|Program)\s+\d+(?:\.\d+)*\s*[:.]/i.test(cleanBookLine(value));
}

function isExerciseHeading(value) {
  return /(?:^|\s)Exercises?$/i.test(cleanBookLine(value));
}

function isContentsHeading(value) {
  return /^Contents$/i.test(cleanBookLine(value));
}

function isMajorHeading(value, fontSize, bodySize) {
  const line = cleanBookLine(value);
  if (!line || isCodeCaption(line)) return false;
  // A contents page repeats words such as "Preface" in the same small heading
  // font as the chapter list. Size is the strongest signal that separates the
  // real front-matter heading from its table-of-contents entry.
  if (Number.isFinite(fontSize) && Number.isFinite(bodySize) && fontSize >= bodySize * 1.45) return true;
  if (!Number.isFinite(fontSize) || fontSize <= 0) return /^(?:Chapter|Part|Appendix)\b/i.test(line);
  return false;
}

function isHeadingLine(value, { fontSize, bodySize, fontKey, bodyFontKey, isCodeFont }) {
  const line = cleanBookLine(value);
  if (!line || isCodeCaption(line) || isCodeFont) return false;
  if (isExerciseHeading(line)) return true;
  // A chapter word in a sentence ("...see Chapter 2.)") is not a chapter
  // heading. Real chapter openers use a display face or a clearly larger size.
  if (/^(?:Chapter|Part|Appendix|Preface|Contents|Index|About the Author)\b/i.test(line)) {
    return !Number.isFinite(fontSize) || !Number.isFinite(bodySize) || fontSize >= bodySize * 1.2;
  }
  if (/^\d+(?:\.\d+)*\s+\S/.test(line) && line.length < 130) return true;
  if (Number.isFinite(fontSize) && Number.isFinite(bodySize) && fontSize >= bodySize * 1.45) return true;
  // Font roles are more reliable than raw size in PDFs whose body and heading
  // fonts are the same size. Keep this narrow so an emphasized sentence does
  // not become a section title.
  if (fontKey && fontKey !== bodyFontKey && fontSize >= bodySize * 1.05 && line.length <= 90 && /^[A-Z0-9“‘]/.test(line) && !/[.!?]$/.test(line)) {
    return true;
  }
  return false;
}

function normalizeFontName(value) {
  return text(value).toLowerCase().replace(/^[a-z0-9]+[+-]/, '');
}

function isMonospaceName(value) {
  return /mono|courier|consol|menlo|iosevka|jetbrains|inconsolata|source\s*code|fira\s*code|lucida\s*console/.test(normalizeFontName(value));
}

function codeSignal(value) {
  const line = cleanBookLine(value);
  if (!line) return false;
  if (/^(?:\$|>>|=>|#!)\s*/.test(line)) return true;
  if (/\b(?:puts|p\s+|print|def|class|module|require|attr_(?:accessor|reader|writer)|end\b|do\b|irb|gem|bundle|rails|sinatra|erb|rake|yield|lambda|proc)\b/.test(line)) return true;
  if (/[{}[\];=<>]|::|->|#=>/.test(line)) return true;
  return false;
}

const TRANSCRIPT_PROMPT = /^\s*(?:\$\s+|>>\s*|\?>\s*)(.*)$/;
const TRANSCRIPT_OUTPUT = /^\s*(?:=>|#=>)\s*/;

/**
 * Printed transcripts mix the command, the code, and what the program printed.
 * Keep the code in the snippet and return observed output separately so the
 * editor never asks a reader to run an output line. Pure code is unchanged.
 */
export function splitTranscript(source) {
  const value = text(source).replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '');
  if (!value.trim()) return { code: '', output: '' };
  const lines = value.split('\n');
  const hasPrompt = lines.some(line => TRANSCRIPT_PROMPT.test(line));
  const hasOutput = lines.some(line => TRANSCRIPT_OUTPUT.test(line));
  if (!hasPrompt && !hasOutput) return { code: value.trim(), output: '' };

  const code = [];
  const output = [];
  for (const line of lines) {
    const prompt = line.match(TRANSCRIPT_PROMPT);
    if (prompt) {
      code.push(prompt[1].replace(/\s+$/, ''));
      continue;
    }
    if (TRANSCRIPT_OUTPUT.test(line)) {
      output.push(line.trim());
      continue;
    }
    if (!line.trim()) {
      code.push('');
      continue;
    }
    // With a prompt present, a few un-prompted lines can still be the body of
    // a multi-line Ruby block. Everything else is what the REPL printed.
    const trimmed = line.trim();
    const continuation = /^(?:end|else|elsif|when|rescue|ensure|do)\b|^[.}\]\)]|^#/.test(trimmed)
      || (/^\s+/.test(line) && codeSignal(trimmed));
    if (!hasPrompt || continuation) code.push(line.replace(/\s+$/, ''));
    else output.push(trimmed);
  }
  return {
    code: code.join('\n').replace(/^\n+|\n+$/g, '').trimEnd(),
    output: output.join('\n').replace(/^\n+|\n+$/g, '').trimEnd()
  };
}

function splitCodeBlocks(blocks) {
  const split = [];
  for (const block of blocks) {
    if (block.type !== 'code') {
      split.push(block);
      continue;
    }
    const { code, output } = splitTranscript(block.text);
    if (code) split.push({ ...block, text: code });
    if (output) split.push({ type: 'text', text: output, page: block.page, output: true });
  }
  return split;
}

function computeFontMetrics(lines) {
  const byKey = new Map();
  for (const line of lines) {
    if (!line.text) continue;
    const fontKey = `${normalizeFontName(line.fontName)}|${Number(line.fontSize || 0).toFixed(2)}`;
    const entry = byKey.get(fontKey) || { key: fontKey, fontName: normalizeFontName(line.fontName), size: Number(line.fontSize || 0), count: 0, chars: 0, codeSignals: 0, bodySignals: 0 };
    entry.count += 1;
    entry.chars += line.text.length;
    if (codeSignal(line.text)) entry.codeSignals += 1;
    if (line.text.length >= 25 && /[a-z]/.test(line.text)) entry.bodySignals += 1;
    byKey.set(fontKey, entry);
  }
  const metrics = [...byKey.values()];
  const body = metrics
    .filter(entry => entry.count > 0)
    .sort((left, right) => (right.bodySignals - left.bodySignals) || (right.chars - left.chars))[0] || { key: '', size: 15 };
  const codeFontKeys = new Set(metrics.filter(entry => {
    if (isMonospaceName(entry.fontName)) return true;
    const ratio = entry.codeSignals / Math.max(1, entry.count);
    // Code faces in print books are usually a little smaller than body text.
    // Do not let a body face that happens to contain a few comparisons become
    // a code face for every paragraph on the page.
    return ratio >= 0.32 && entry.size > 0 && entry.size <= body.size * 0.92 && entry.codeSignals >= 3;
  }).map(entry => entry.key));
  return { bodyKey: body.key, bodySize: body.size || 15, codeFontKeys, metrics };
}

function lineKey(line) {
  return `${normalizeFontName(line.fontName)}|${Number(line.fontSize || 0).toFixed(2)}`;
}

function lineToBlock(line, metrics) {
  const value = cleanBookLine(line.text);
  if (!value || isArtifact(value)) return null;
  const fontKey = lineKey(line);
  const isCodeFont = metrics.codeFontKeys.has(fontKey) || isMonospaceName(line.fontName);
  if (isCodeCaption(value)) return { type: 'caption', text: value, page: line.page };
  const heading = isHeadingLine(value, {
    fontSize: line.fontSize,
    bodySize: metrics.bodySize,
    fontKey,
    bodyFontKey: metrics.bodyKey,
    isCodeFont
  });
  if (heading) {
    return {
      type: 'heading',
      text: value,
      level: isMajorHeading(value, line.fontSize, metrics.bodySize) ? 1 : 2,
      fontSize: Number(line.fontSize) || 0,
      page: line.page
    };
  }
  const smallFont = Number(line.fontSize || 0) > 0 && Number(line.fontSize || 0) <= metrics.bodySize - 1.5;
  const bodyFace = fontKey === metrics.bodyKey;
  const explicitCode = /^(?:\$|>>|=>|#!)\s*/.test(value) || /^(?:def|class|module|require|puts|print)\b/.test(value);
  const code = isCodeFont || explicitCode || (!bodyFace && smallFont && codeSignal(value));
  if (code) return { type: 'code', text: value, page: line.page };
  return { type: 'text', text: value, page: line.page };
}

function flushText(blocks, buffer) {
  if (!buffer.length) return;
  blocks.push({ type: 'text', text: buffer.join('\n').replace(/\n{3,}/g, '\n\n'), page: buffer.page });
  buffer.length = 0;
}

function parseChapterLabel(value) {
  const match = cleanBookLine(value).match(/^(?:Chapter|Part)\s+(\d+|[IVXLC]+)\b(?:\s*[:.\-—–]\s*|\s+)?(.*)$/i);
  if (!match) return null;
  return {
    number: /^\d+$/.test(match[1]) ? Number(match[1]) : null,
    title: cleanBookLine(match[2] || '')
  };
}

/**
 * Group PDF text items into visual lines. PDF.js deliberately exposes text as
 * positioned fragments rather than lines, so this is where word spacing and
 * the reading order are reconstructed. It stays pure for a deterministic test.
 */
export function pdfItemsToLines(items, { page = 1, view = [0, 0, 612, 792] } = {}) {
  const rows = [];
  for (const item of Array.isArray(items) ? items : []) {
    const value = text(item?.str);
    if (!value.trim()) continue;
    const transform = Array.isArray(item.transform) ? item.transform : [];
    const x = Number(transform[4]) || 0;
    const y = Number(transform[5]) || 0;
    const fontSize = Number(item.height) || Math.hypot(Number(transform[2]) || 0, Number(transform[3]) || 0) || 0;
    let row = rows.find(entry => Math.abs(entry.y - y) <= 1.1);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({
      text: value,
      x,
      y,
      fontSize,
      fontName: text(item.fontName),
      // PDF.js reports width in text space. Approximate it from the transform
      // when a producer omits the field so word boundaries still survive.
      width: Number(item.width) || (fontSize * value.length * 0.52)
    });
  }
  rows.sort((left, right) => right.y - left.y);
  return rows.map(row => {
    row.items.sort((left, right) => left.x - right.x);
    const parts = [];
    let previous = null;
    for (const item of row.items) {
      const value = item.text.replace(/\s+/g, ' ');
      if (!value) continue;
      if (previous) {
        const gap = item.x - (previous.x + (previous.width || 0));
        const needsSpace = gap > Math.max(1.5, (item.fontSize || previous.fontSize || 10) * 0.18);
        if (needsSpace && !/\s$/.test(parts[parts.length - 1]) && !/^\s/.test(value)) parts.push(' ');
      }
      parts.push(value);
      previous = item;
    }
    const lineText = parts.join('').replace(/[ \t]+/g, ' ').trim();
    const first = row.items[0] || {};
    const fontSizes = row.items.map(item => item.fontSize).filter(size => size > 0).sort((a, b) => b - a);
    return {
      text: lineText,
      page,
      x: first.x || 0,
      y: row.y,
      width: Math.max(...row.items.map(item => (item.width || 0) + item.x), 0),
      fontName: first.fontName || '',
      fontSize: fontSizes[0] || 0
    };
  }).filter(line => line.text);
}

/**
 * Convert the line model produced by the browser PDF reader into document
 * blocks. The caller supplies page numbers and font data; no browser globals
 * are needed, so the classifier can be tested with a small synthetic page.
 */
export function buildDocumentFromPdfPages(pages, metadata = {}) {
  const normalizedPages = (Array.isArray(pages) ? pages : []).map((page, index) => ({
    number: Number.isInteger(page.number) ? page.number : index + 1,
    width: Number(page.width) || 0,
    height: Number(page.height) || 0,
    lines: (Array.isArray(page.lines) ? page.lines : [])
      .map(line => ({
        text: cleanBookLine(line.text),
        fontName: text(line.fontName),
        fontSize: Number(line.fontSize) || 0,
        x: Number(line.x) || 0,
        y: Number(line.y) || 0,
        page: Number.isInteger(page.number) ? page.number : index + 1
      }))
      .filter(line => line.text)
  }));
  const allLines = normalizedPages.flatMap(page => page.lines);
  const metrics = computeFontMetrics(allLines);
  const blocks = [];
  let inContents = false;
  let pendingCaption = '';
  let textBuffer = [];
  textBuffer.page = null;

  const flush = () => flushText(blocks, textBuffer);

  for (const page of normalizedPages) {
    for (let lineIndex = 0; lineIndex < page.lines.length; lineIndex += 1) {
      const line = page.lines[lineIndex];
      const value = cleanBookLine(line.text);
      if (!value || isArtifact(value)) continue;
      if (isContentsHeading(value) && isMajorHeading(value, line.fontSize, metrics.bodySize)) {
        flush();
        inContents = true;
        continue;
      }
      const major = isMajorHeading(value, line.fontSize, metrics.bodySize);
      if (inContents) {
        if (major && !isContentsHeading(value)) inContents = false;
        else continue;
      }
      let block = lineToBlock(line, metrics);
      if (!block) continue;

      // "Chapter 1" and its display title are one chapter heading in print,
      // but arrive as several positioned lines in a PDF. Some titles even wrap
      // across three lines ("Chapter 8 / Testing and Test-Driven /
      // Development"). Consume the whole large-type title run, not just the
      // first line, so the title does not become a second chapter.
      if (block.type === 'heading') {
        const chapter = parseChapterLabel(block.text);
        if (chapter && !chapter.title) {
          const titleParts = [];
          let look = lineIndex + 1;
          while (look < page.lines.length && titleParts.length < 8) {
            const next = page.lines[look];
            const nextValue = cleanBookLine(next.text);
            if (!nextValue || parseChapterLabel(nextValue)) break;
            const nextHeading = isHeadingLine(nextValue, {
              fontSize: next.fontSize,
              bodySize: metrics.bodySize,
              fontKey: lineKey(next),
              bodyFontKey: metrics.bodyKey,
              isCodeFont: metrics.codeFontKeys.has(lineKey(next))
            });
            if (!nextHeading || !isMajorHeading(nextValue, next.fontSize, metrics.bodySize)) break;
            titleParts.push(nextValue);
            look += 1;
          }
          if (titleParts.length) {
            const title = titleParts.join(' ');
            block = { ...block, text: `${block.text} — ${title}`, chapterNumber: chapter.number, chapterTitle: title };
            lineIndex = look - 1;
          } else {
            block = { ...block, chapterNumber: chapter.number };
          }
        } else if (chapter?.title) {
          block = { ...block, chapterNumber: chapter.number, chapterTitle: chapter.title };
        }
      }

      if (block.type === 'caption') {
        flush();
        pendingCaption = block.text;
        continue;
      }
      if (block.type === 'heading') {
        flush();
        blocks.push(block);
        pendingCaption = '';
        continue;
      }
      if (block.type === 'code') {
        flush();
        const last = blocks[blocks.length - 1];
        if (last?.type === 'code' && Number(last.page || 0) === Number(page.number)) {
          last.text += '\n' + block.text;
        } else if (last?.type === 'code' && Number(last.page || 0) + 1 === Number(page.number)) {
          last.text += '\n' + block.text;
          last.pageEnd = page.number;
          last.page = page.number;
        } else {
          blocks.push({
            type: 'code',
            text: block.text,
            page: page.number,
            ...(pendingCaption ? { caption: pendingCaption } : {})
          });
          pendingCaption = '';
        }
        continue;
      }
      if (pendingCaption) {
        blocks.push({ type: 'text', text: pendingCaption, page: page.number });
        pendingCaption = '';
      }
      if (!textBuffer.length) textBuffer.page = page.number;
      textBuffer.push(block.text);
    }
    // Pages are a natural paragraph boundary. A page break is not a new
    // chapter, but joining every page into one wall of text makes review hard.
    if (textBuffer.length) {
      textBuffer.push('');
      textBuffer.push('');
    }
  }
  flush();
  if (pendingCaption) blocks.push({ type: 'text', text: pendingCaption, page: null });

  return {
    format: metadata.format || 'pdf',
    title: text(metadata.title) || '',
    author: text(metadata.author) || '',
    language: text(metadata.language) || '',
    fileName: text(metadata.fileName) || '',
    pages: normalizedPages,
    blocks: splitCodeBlocks(blocks)
  };
}

/**
 * Build the shared document from EPUB spine sections. The browser parser is
 * responsible for HTML-to-block conversion; this function owns the stable
 * shape and page numbering used by the review screen and learning editor.
 */
export function buildDocumentFromEpubSections(sections, metadata = {}) {
  const blocks = [];
  const normalizedSections = Array.isArray(sections) ? sections : [];
  normalizedSections.forEach((section, index) => {
    const page = index + 1;
    const title = cleanBookLine(section.title || '');
    const sectionBlocks = Array.isArray(section.blocks) ? section.blocks : [];
    const first = sectionBlocks[0];
    const duplicateTitle = first?.type === 'heading' && cleanBookLine(first.text) === title;
    if (title && !duplicateTitle) blocks.push({ type: 'heading', text: title, level: 1, page });
    for (const block of sectionBlocks) {
      const value = cleanBookLine(block.text);
      if (!value) continue;
      if (block.type === 'heading') {
        blocks.push({ type: 'heading', text: value, level: block.level || 2, page });
      } else if (block.type === 'code') {
        const last = blocks[blocks.length - 1];
        if (!block.fenced && last?.type === 'code' && last.page === page) last.text += '\n' + text(block.text).trim();
        else blocks.push({ type: 'code', ...(block.language ? {language:block.language} : {}), text: text(block.text).replace(/^\n+|\n+$/g, ''), page, ...(text(block.caption) ? { caption: cleanBookLine(block.caption) } : {}) });
      } else {
        blocks.push({ type: 'text', text: text(block.text).trim(), page });
      }
    }
  });
  return {
    format: metadata.format || 'epub',
    title: text(metadata.title) || '',
    author: text(metadata.author) || '',
    language: text(metadata.language) || '',
    fileName: text(metadata.fileName) || '',
    pages: normalizedSections.map((section, index) => ({ number: index + 1, lines: [], title: cleanBookLine(section.title || '') })),
    blocks: splitCodeBlocks(blocks)
  };
}

export function inferBookLanguage(input = {}) {
  const title = text(input.title).toLowerCase();
  const author = text(input.author).toLowerCase();
  const sample = (text(input.sample) || '').slice(0, 20000).toLowerCase();
  const haystack = `${title} ${author} ${sample}`;
  if (/\bruby\b|\brails\b/.test(haystack)) return 'ruby';
  if (/\bpython\b/.test(haystack)) return 'python';
  if (/\brust\b/.test(haystack)) return 'rust';
  if (/\bjavascript\b|\bnode\.?js\b/.test(haystack)) return 'javascript';
  if (/\bgo(?:lang)?\b/.test(title)) return 'go';
  if (/\bc\+\+(?!\w)/.test(haystack)) return 'cpp';
  if (/\bc#(?!\w)|\.net\b/.test(haystack)) return 'csharp';
  if (/\bjava\b/.test(haystack)) return 'java';
  if (/\belixir\b/.test(haystack)) return 'elixir';
  return 'javascript';
}

export function inferCodeLanguage(code, fallback = 'javascript') {
  const source = text(code).trim();
  if (/^#!.*\bruby\b/m.test(source)) return 'ruby';
  if (/^#!.*\bpython/m.test(source)) return 'python';
  if (/^#!.*\bnode\b/m.test(source)) return 'javascript';
  if (/^#!\/(?:usr\/bin\/env\s+)?(?:bash|sh)\b/m.test(source)) return 'shell';
  if (/^\s*(?:\$|>)\s+\S/m.test(source)) return 'shell';
  if (/^\s*(?:cd|mkdir|touch|git|bundle|gem|rails|rvm|rbenv|npm|npx|node|python|python3|ruby\s+\S+\.rb|curl|wget|ls|cat|mv|cp|rm|brew|apt|sudo|vim|nano|irb|sinatra)\b/m.test(source)) return 'shell';
  if (/^\s*(?:def|class)\s+\w+.*:\s*$/m.test(source)) return 'python';
  if (/\b(?:puts|print)\b[\s(]/.test(source) && /\b(?:def|end|nil|true|false|require)\b|[A-Za-z_][\w!?]*\s*=\s*/.test(source)) return 'ruby';
  if (/\bconsole\.(?:log|error)\b|\b(?:const|let)\s+\w+\s*=/.test(source)) return 'javascript';
  if (/\bdef\s+\w+\(|\bprint\s*\(|\bNone\b|\bself\b|:\s*$/m.test(source)) return 'python';
  if (/\bfn\s+main\b|\blet\s+mut\b|println!|use\s+std::/.test(source)) return 'rust';
  if (/#include\s*<|\bstd::|cout\s*<</.test(source)) return 'cpp';
  if (/\bpackage\s+main\b|\bfmt\.(?:Print|Println)/.test(source)) return 'go';
  if (/\bSystem\.out\.|\bpublic\s+class\b/.test(source)) return 'java';
  if (/\busing\s+System\b|\bConsole\.WriteLine\b/.test(source)) return 'csharp';
  if (/\bdefmodule\b|\bIO\.puts\b/.test(source)) return 'elixir';
  return SUPPORTED_LANGUAGES.has(fallback) ? fallback : 'javascript';
}

export function isRunnableCode(code, language = '') {
  const source = text(code).trim();
  if (!source || source.length > 20000 || language === 'shell') return false;
  if (source.split('\n').some(line => /^\s*(?:\$|>>|=>)\s/.test(line))) return false;
  if (/^\s*(?:touch|mkdir|cd|pwd|chmod|git|bundle|gem|rails|rvm|rbenv|npm|npx|node|python|python3|curl|wget|ls|cat|mv|cp|rm|brew|apt|sudo|vim|nano)\b/m.test(source)) return false;
  if (/^\s*\S+:\s+(?:command not found|not found)\b/m.test(source)) return false;
  if (/^\s*(?:ruby|irb)\s+\S+\s*$/m.test(source) && !/^#!/.test(source)) return false;
  return Boolean(language);
}

function cleanChapterTitle(value) {
  const line = cleanBookLine(value);
  const chapter = parseChapterLabel(line);
  if (chapter) return chapter.title || (chapter.number ? `Chapter ${chapter.number}` : line);
  return line.replace(/^(?:Chapter|Part)\s+\d+\s*[:.\-—–]?\s*/i, '').trim() || line;
}

/**
 * Turn a shared document into an editable Book Pack draft. Only explicit
 * exercise headings create checkpoints; the extractor never guesses that a
 * paragraph is an exercise or invents an expected answer.
 */
export function buildBookDraft(document, options = {}) {
  const allBlocks = Array.isArray(document?.blocks) ? document.blocks : [];
  // A PDF cover, praise page and copyright page are not book chapters. Start
  // at the first meaningful front-matter or chapter heading, while still
  // keeping a real Preface. If a book has no such marker, keep everything.
  const meaningfulStart = allBlocks.findIndex(block => block.type === 'heading' && /^(?:Preface|Foreword|Introduction|Chapter|Part|Appendix)\b/i.test(cleanBookLine(block.text)));
  const blocks = meaningfulStart > 0 ? allBlocks.slice(meaningfulStart) : allBlocks;
  const fallbackLanguage = SUPPORTED_LANGUAGES.has(options.language)
    ? options.language
    : inferBookLanguage({ title: options.title || document?.title, author: document?.author, sample: blocks.map(block => block.text).join(' ') });
  const chapters = [];
  let currentChapter = null;
  let currentSection = null;
  let exerciseMode = false;
  let currentExercise = null;
  let pendingExerciseHints = [];
  let chapterCounter = 0;
  let inContents = false;
  let skipContents = false;

  const startChapter = (title, source = {}) => {
    chapterCounter += 1;
    currentChapter = {
      id: `chapter-${chapterCounter}`,
      number: source.number || chapterCounter,
      title: cleanChapterTitle(title) || `Chapter ${chapterCounter}`,
      source: {
        pageStart: source.page || null,
        pageEnd: source.page || null
      },
      sections: []
    };
    chapters.push(currentChapter);
    currentSection = null;
    exerciseMode = false;
    currentExercise = null;
    pendingExerciseHints = [];
    return currentChapter;
  };

  const ensureChapter = (page) => {
    if (!currentChapter) startChapter(document?.title || 'Book', { page });
    return currentChapter;
  };

  const addProse = (title, page) => {
    const chapter = ensureChapter(page);
    currentSection = {
      type: 'prose',
      ...(title ? { title: cleanBookLine(title) } : {}),
      text: '',
      source: { page }
    };
    chapter.sections.push(currentSection);
    return currentSection;
  };

  const addCode = (block, language) => {
    const chapter = ensureChapter(block.page);
    const codeLanguage = block.language || inferCodeLanguage(block.text, language || fallbackLanguage);
    currentSection = {
      type: 'code',
      ...(block.caption ? { caption: cleanBookLine(block.caption) } : {}),
      language: codeLanguage,
      runnable: isRunnableCode(block.text, codeLanguage),
      code: block.text,
      source: { page: block.page }
    };
    chapter.sections.push(currentSection);
    // A listing inside an exercise section does not end the exercise list.
    // Keep the mode so the next numbered prompt still becomes a checkpoint.
    currentExercise = null;
    return currentSection;
  };

  const addCheckpoint = (page) => {
    const chapter = ensureChapter(page);
    const checkpoint = {
      type: 'checkpoint',
      prompt: '',
      hints: [],
      language: fallbackLanguage,
      verification: 'manual',
      source: { page }
    };
    chapter.sections.push(checkpoint);
    currentExercise = checkpoint;
    pendingExerciseHints = [];
    return checkpoint;
  };

  const finishExercise = () => {
    if (!currentExercise) return;
    currentExercise.prompt = currentExercise.prompt.trim();
    if (!currentExercise.prompt) {
      const chapter = currentChapter;
      if (chapter) chapter.sections = chapter.sections.filter(section => section !== currentExercise);
    } else if (pendingExerciseHints.length) {
      currentExercise.hints = pendingExerciseHints.slice(0, 8);
    }
    currentExercise = null;
    pendingExerciseHints = [];
  };

  for (const block of blocks) {
    const value = cleanBookLine(block.text);
    if (!value) continue;
    if (block.type === 'heading') {
      if (isContentsHeading(value)) {
        inContents = true;
        skipContents = true;
        finishExercise();
        continue;
      }
      if (inContents) {
        if (block.level === 1) inContents = false;
        else continue;
      }
      finishExercise();
      exerciseMode = false;
      if (block.level === 1) {
        skipContents = false;
        const label = parseChapterLabel(value);
        startChapter(block.chapterTitle || label?.title || value, {
          number: block.chapterNumber ?? label?.number,
          page: block.page
        });
      } else if (isExerciseHeading(value)) {
        const chapter = ensureChapter(block.page);
        currentSection = {
          type: 'prose',
          title: cleanBookLine(value),
          text: '',
          source: { page: block.page }
        };
        chapter.sections.push(currentSection);
        exerciseMode = true;
      } else {
        addProse(value, block.page);
        exerciseMode = false;
      }
      continue;
    }
    if (skipContents) continue;
    if (block.type === 'caption') continue;
        if (block.type === 'code') {
      finishExercise();
      addCode(block, fallbackLanguage);
      continue;
    }
    if (block.output) {
      finishExercise();
      const chapter = ensureChapter(block.page);
      currentSection = {
        type: 'prose',
        text: text(block.text).trim(),
        output: true,
        source: { page: block.page }
      };
      chapter.sections.push(currentSection);
      continue;
    }

    // A numbered prompt only becomes a checkpoint inside an explicit exercise
    // heading. Numbered lists in ordinary prose stay prose. Text blocks can
    // contain several visual lines, so exercise parsing happens per line.
    const textLines = exerciseMode ? value.split(/\n+/).map(cleanBookLine).filter(Boolean) : [value];
    let handledExercise = false;
    for (const line of textLines) {
      if (exerciseMode && /^\d+\.\s+\S/.test(line)) {
        finishExercise();
        currentExercise = addCheckpoint(block.page);
        currentExercise.prompt = line.replace(/^\d+\.\s+/, '');
        handledExercise = true;
        continue;
      }
      if (exerciseMode && currentExercise) {
        if (/^Hint\s*:/i.test(line)) pendingExerciseHints.push(line.replace(/^Hint\s*:\s*/i, ''));
        else currentExercise.prompt += ' ' + line;
        handledExercise = true;
        continue;
      }
      ensureChapter(block.page);
      if (!currentSection || currentSection.type !== 'prose') addProse('', block.page);
      currentSection.text = [currentSection.text, line].filter(Boolean).join(currentSection.text ? ' ' : '');
    }
    // The per-line loop above has already appended ordinary prose. Do not
    // append the whole block a second time: PDF text blocks often contain
    // several lines and the duplicate is very visible in the reader.
    if (exerciseMode) continue;
  }
  finishExercise();

  const cleanedChapters = chapters
    .map(chapter => ({
      ...chapter,
      sections: chapter.sections.filter(section => {
        if (section.type === 'prose') return Boolean(section.title || section.text);
        if (section.type === 'code') return Boolean(section.code);
        return Boolean(section.prompt);
      })
    }))
    .filter(chapter => chapter.sections.length);
  if (!cleanedChapters.length) {
    cleanedChapters.push({
      id: 'chapter-1',
      number: 1,
      title: 'Chapter 1',
      source: { pageStart: null, pageEnd: null },
      sections: [{
        type: 'prose',
        title: 'Imported notes',
        text: blocks.map(block => block.text).join('\n\n').slice(0, 20000),
        source: { page: null }
      }]
    });
  }
  const title = text(options.title) || text(document?.title) || 'Untitled book';
  const author = text(options.author) || text(document?.author) || '';
  const language = fallbackLanguage;
  return {
    format: 'codefield-book',
    version: 1,
    id: title,
    title,
    authors: author ? [author] : [],
    language,
    source: {
      format: document?.format || 'manual',
      fileName: text(document?.fileName),
      title,
      author,
      pageCount: Array.isArray(document?.pages) ? document.pages.length : null,
      rights: 'private',
      importedAt: new Date().toISOString()
    },
    chapters: cleanedChapters,
    metadata: {
      description: `Imported from ${String(document?.format || 'text').toUpperCase()} with deterministic extraction.`,
      tags: [language]
    }
  };
}


