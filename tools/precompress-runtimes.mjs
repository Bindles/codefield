import {mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompress, constants} from 'node:zlib';
import {promisify} from 'node:util';

const compress = promisify(brotliCompress);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sourceDirectory = join(root, 'app', 'vendor', 'runtimes');
const outputDirectory = join(root, '.cache', 'precompressed', 'app', 'vendor', 'runtimes');
const options = {
  params: {
    [constants.BROTLI_PARAM_QUALITY]: 9,
    [constants.BROTLI_PARAM_LGWIN]: 22
  }
};

await mkdir(outputDirectory, {recursive: true});
const files = (await readdir(sourceDirectory)).filter(file => file.endsWith('.wasm'));
let saved = 0;
for (const file of files) {
  const source = join(sourceDirectory, file);
  const output = join(outputDirectory, file + '.br');
  const info = await stat(source);
  if (info.size < 2 * 1024 * 1024) continue;
  try {
    const cached = await stat(output);
    if (cached.mtimeMs >= info.mtimeMs) continue;
  } catch {}
  const raw = await readFile(source);
  const compressed = await compress(raw, options);
  await mkdir(dirname(output), {recursive: true});
  await writeFile(output, compressed);
  saved += raw.length - compressed.length;
  console.log(`Precompressed ${file}: ${(raw.length / 1048576).toFixed(1)} MiB -> ${(compressed.length / 1048576).toFixed(1)} MiB`);
}
const expected = new Set(files.map(file => file + '.br'));
for (const file of await readdir(outputDirectory)) {
  if (file.endsWith('.br') && !expected.has(file)) {
    await rm(join(outputDirectory, file), {force: true});
    console.log(`Removed stale runtime sidecar ${file}.`);
  }
}
if (saved) console.log(`Runtime precompression saved ${(saved / 1048576).toFixed(1)} MiB on the wire.`);
