// Round-trip translation for the Algorithm Studio.
//
// A language implementation is first read back into the canonical structured
// plan, then regenerated in another language. The canonical plan is the only
// intermediate: no model call and no guessed translation. This module is
// deliberately free of DOM code so the workflow can be tested directly.

import {
  convertCodeToBase,
  translatableLanguages,
  translatableLanguageNames
} from './code-to-base.js';
import {generateAlgorithm} from './pseudocode.js';

export const supportedLanguages = translatableLanguages;
export const languageNames = translatableLanguageNames;

export function languageName(language) {
  return translatableLanguageNames[language] || language || '';
}

export function algorithmStats(ast, generated = null) {
  const rows = ast?.rows || [];
  const mapped = generated?.mapping || [];
  return {
    instructions: rows.length,
    loops: rows.filter(row => row.kind === 'each' || row.kind === 'indexed' || row.kind === 'while').length,
    conditions: rows.filter(row => row.kind === 'if' || row.kind === 'elseif').length,
    lines: generated?.lines?.length || 0,
    mappedLines: mapped.length
  };
}

export function translateCode(source, from = 'javascript', to = 'javascript') {
  const fromLanguage = from, toLanguage = to;
  if(!supportedLanguages.includes(from)||!supportedLanguages.includes(to)){
    const errors=['Select a supported source and target language.'];
    return {ok:false,from,to,errors,warnings:[],source:'',base:'',code:'',ast:{rows:[],errors},stats:algorithmStats(null)};
  }
  if (!String(source ?? '').trim()) {
    return {
      ok: false,
      errors: ['Paste an implementation first.'],
      warnings: [],
      from: fromLanguage,
      to: toLanguage,
      source: '',
      base: '',
      code: '',
      ast: {rows: [], errors: ['Paste an implementation first.']},
      stats: {instructions: 0, loops: 0, conditions: 0, lines: 0, mappedLines: 0}
    };
  }

  const converted = convertCodeToBase(source, fromLanguage);
  if (converted.errors.length) {
    return {
      ok: false,
      errors: converted.errors,
      warnings: converted.warnings || [],
      from: fromLanguage,
      to: toLanguage,
      source: converted.source || '',
      base: converted.source || '',
      code: '',
      ast: converted.ast,
      stats: algorithmStats(converted.ast)
    };
  }

  const generated = generateAlgorithm(converted.ast, toLanguage);
  const code = generated.lines.join('\n');
  if (!code) {
    const errors = ['The canonical plan is valid, but no target code was generated.'];
    return {
      ok: false,
      errors,
      warnings: converted.warnings || [],
      from: fromLanguage,
      to: toLanguage,
      source: converted.source,
      base: converted.source,
      code: '',
      ast: converted.ast,
      stats: algorithmStats(converted.ast)
    };
  }

  return {
    ok: true,
    errors: [],
    warnings: converted.warnings || [],
    from: fromLanguage,
    to: toLanguage,
    source: converted.source,
    base: converted.source,
    code,
    ast: converted.ast,
    mapping: generated.mapping,
    stats: algorithmStats(converted.ast, generated)
  };
}

export function roundTrip(source, language = 'javascript') {
  const result = translateCode(source, language, language);
  return {
    ...result,
    sameLanguage: true,
    label: languageName(language) + ' → plan → ' + languageName(language)
  };
}

export function translationSummary(result) {
  if (!result?.ok) return 'No translation';
  return languageName(result.from) + ' → plan → ' + languageName(result.to) +
    ' · ' + result.stats.instructions + ' instructions · ' + result.stats.mappedLines + ' mapped lines';
}
