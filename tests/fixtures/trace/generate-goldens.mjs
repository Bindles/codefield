// Regenerate the six core trace goldens from real runtimes.
// Usage: node tests/fixtures/trace/generate-goldens.mjs
// Runtime availability is recorded in goldens/manifest.json.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { GOLDEN_DIRECTORY, loadCoreCases, pythonBinary, runCase } from './runtime-runner.mjs';

const cases = await loadCoreCases();
await mkdir(GOLDEN_DIRECTORY, { recursive: true });
const manifest = {
  version: 1,
  generatedBy: 'tests/fixtures/trace/generate-goldens.mjs',
  languages: {
    javascript: { available: true, runtime: process.version },
    python: { available: Boolean(pythonBinary()), runtime: pythonBinary() || '' },
    ruby: { available: false, runtime: '' }
  }
};

for (const language of ['javascript', 'python', 'ruby']) {
  const golden = {};
  for (const item of cases) {
    const result = await runCase(language, item.source[language]);
    if (!result.available) {
      manifest.languages[language] = { available: false, runtime: '', reason: result.reason };
      break;
    }
    golden[item.id] = result.trace;
  }
  if (Object.keys(golden).length === cases.length) {
    await writeFile(join(GOLDEN_DIRECTORY, language + '.json'), JSON.stringify(golden, null, 2) + '\n');
    manifest.languages[language].available = true;
    manifest.languages[language].runtime = language === 'javascript' ? process.version : (language === 'python' ? 'python 3' : 'ruby.wasm 4.0');
    delete manifest.languages[language].reason;
    manifest.languages[language].cases = Object.keys(golden).length;
  }
}

await writeFile(join(GOLDEN_DIRECTORY, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest, null, 2));
