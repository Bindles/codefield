// Reading modes for a method (DOC08).
//
// One pure view builder gives the Playground method dock and the Language
// Reference the same summary, examples and full reference text. Switching
// modes is in place: the topic object is kept unchanged and external sources
// are marked explicitly so a local summary is never mistaken for an official
// page.

export const READING_MODES = Object.freeze(['summary', 'examples', 'reference']);
export const READING_MODE_LABELS = Object.freeze({
  summary: 'Summary',
  examples: 'Examples',
  reference: 'Reference'
});

function cleanText(value, max = 400) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim();
  return text.length <= max ? text : text.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function isExternalHref(href) {
  return /^https?:\/\//i.test(String(href ?? '').trim());
}

function normalizeTopic(topic) {
  if (!topic) return null;
  if (typeof topic === 'string') {
    const title = cleanText(topic, 160);
    return title ? {title, url: '', external: false} : null;
  }
  if (typeof topic !== 'object' || Array.isArray(topic)) return null;
  const title = cleanText(topic.title, 160);
  const url = cleanText(topic.url, 500);
  if (!title && !url) return null;
  return {...topic, title, url};
}

function normalizeMethod(method) {
  const source = method && typeof method === 'object' && !Array.isArray(method) ? method : {};
  const provenance = source.provenance && typeof source.provenance === 'object' ? source.provenance : {};
  const validation = source.validation && typeof source.validation === 'object' ? source.validation : null;
  const url = cleanText(source.url || provenance.url || validation?.primaryUrl || '', 500);
  const sourceLabel = cleanText(source.source || provenance.source || validation?.primaryUrl || '', 200);
  return {
    name: cleanText(source.name || source.method || '', 120),
    receiver: cleanText(source.receiver || source.type || '', 120),
    signature: cleanText(source.signature || '', 300),
    description: cleanText(source.description || '', 2000),
    returns: cleanText(source.returns || '', 200),
    arguments: Array.isArray(source.arguments) ? source.arguments : [],
    mutation: cleanText(source.mutation || '', 40),
    errors: Array.isArray(source.errors) ? source.errors.filter(Boolean).map(item => cleanText(item, 240)) : [],
    example: cleanText(source.example || '', 4000),
    examples: Array.isArray(source.examples) ? source.examples : [],
    related: Array.isArray(source.related) ? source.related.filter(Boolean).map(item => cleanText(item, 120)) : [],
    url,
    source: sourceLabel,
    checkedAt: cleanText(source.checkedAt || '', 80),
    validation
  };
}

function externalLink(label, href) {
  const url = cleanText(href, 500);
  const text = cleanText(label, 200);
  if (!text && !url) return null;
  return {label: text || url, url, external: isExternalHref(url)};
}

function examplesFor(method) {
  const items = [];
  if (method.example) {
    items.push({title: 'Example', code: method.example, source: method.source || '', url: method.url || '', external: isExternalHref(method.url)});
  }
  for (const entry of method.examples) {
    if (!entry || typeof entry !== 'object') continue;
    const code = cleanText(entry.code || entry.example || '', 4000);
    if (!code) continue;
    const url = cleanText(entry.url || '', 500);
    items.push({title: cleanText(entry.title || 'Example', 120), code, source: cleanText(entry.source || '', 200), url, external: isExternalHref(url)});
  }
  return items;
}

function argumentText(argument) {
  if (!argument || typeof argument !== 'object') return cleanText(argument, 120);
  const name = cleanText(argument.name || 'value', 80);
  const type = cleanText(argument.type || '', 80);
  const optional = argument.optional ? '?' : '';
  return `${name}${optional}${type ? `: ${type}` : ''}`;
}

/**
 * Build the summary, examples and reference views for one method. The topic is
 * retained in every result and never mutated.
 */
export function readingView({method = {}, mode = 'summary', topic = null} = {}) {
  const normalizedMode = READING_MODES.includes(mode) ? mode : 'summary';
  const info = normalizeMethod(method);
  const retainedTopic = normalizeTopic(topic);
  const title = [info.receiver, info.name].filter(Boolean).join('.') || info.signature || 'Method';
  const summaryText = info.description
    || [info.signature, info.returns ? `Returns ${info.returns}.` : ''].filter(Boolean).join(' ')
    || 'No summary recorded.';
  const examples = examplesFor(info);
  const exampleText = examples.length
    ? examples.map(item => `${item.title}\n${item.code}`).join('\n\n')
    : 'No example is recorded for this method.';
  const referenceLines = [];
  if (info.signature) referenceLines.push(`Signature: ${info.signature}`);
  if (info.receiver) referenceLines.push(`Receiver: ${info.receiver}`);
  if (info.arguments.length) referenceLines.push(`Arguments: ${info.arguments.map(argumentText).join(', ')}`);
  if (info.returns) referenceLines.push(`Returns: ${info.returns}`);
  if (info.mutation) referenceLines.push(`Mutation: ${info.mutation}`);
  if (info.errors.length) referenceLines.push(`Errors: ${info.errors.join('; ')}`);
  if (info.related.length) referenceLines.push(`Related: ${info.related.join(', ')}`);
  if (info.source) referenceLines.push(`Source: ${info.source}`);
  if (info.url && info.url !== info.source) referenceLines.push(`Reference: ${info.url}`);
  if (info.validation?.referenceVersion) {
    referenceLines.push(`Version: ${info.validation.referenceVersion}`);
  }
  if (info.checkedAt) referenceLines.push(`Checked: ${info.checkedAt}`);
  if (retainedTopic?.title) referenceLines.push(`Topic: ${retainedTopic.title}`);
  const referenceText = referenceLines.join('\n') || 'No reference record is available.';

  const externalLinks = [];
  for (const entry of [externalLink(info.source, info.url), externalLink(retainedTopic?.title, retainedTopic?.url)]) {
    if (entry?.url && entry.external) externalLinks.push(entry);
  }
  for (const item of examples) {
    for (const entry of [externalLink(item.source, item.url)]) {
      if (entry?.url && entry.external) externalLinks.push(entry);
    }
  }
  const uniqueExternal = [...new Map(externalLinks.map(item => [item.url, item])).values()];

  const summary = {
    mode: 'summary',
    text: summaryText,
    description: info.description || summaryText,
    source: info.source,
    url: info.url,
    external: isExternalHref(info.url)
  };
  const exampleView = {
    mode: 'examples',
    items: examples,
    text: exampleText,
    external: examples.some(item => item.external)
  };
  const reference = {
    mode: 'reference',
    signature: info.signature,
    returns: info.returns,
    arguments: info.arguments,
    mutation: info.mutation,
    errors: info.errors,
    related: info.related,
    provenance: {source: info.source, url: info.url},
    checkedAt: info.checkedAt,
    validation: info.validation,
    text: referenceText,
    source: info.source,
    url: info.url,
    external: isExternalHref(info.url)
  };
  const selected = normalizedMode === 'examples' ? exampleView : normalizedMode === 'reference' ? reference : summary;
  return {
    mode: normalizedMode,
    modeLabel: READING_MODE_LABELS[normalizedMode],
    modes: READING_MODES.map(id => ({id, label: READING_MODE_LABELS[id], active: id === normalizedMode})),
    title,
    topic: retainedTopic,
    retainedTopic: Boolean(retainedTopic),
    summary,
    examples: exampleView,
    reference,
    text: selected.text,
    summaryText,
    exampleText,
    referenceText,
    externalLinks: uniqueExternal,
    external: uniqueExternal.length > 0,
    markExternalSources: true
  };
}

export function readingModeLabel(mode) {
  return READING_MODE_LABELS[mode] || READING_MODE_LABELS.summary;
}

export function isExternalSource(url) {
  return isExternalHref(url);
}
