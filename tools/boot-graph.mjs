// One-off esbuild metafile for the Playground boot graph.
import {build} from 'esbuild';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {routes} from './route-catalog.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const app = join(root, 'app');
const temp = await mkdtemp(join(root, 'tools', '.perf-meta-'));
const out = join(temp, 'out');
await mkdir(out, {recursive: true});
try {
  await Promise.all(Object.entries(routes).map(([route, modules]) =>
    writeFile(join(temp, route + '.js'), modules.map(module => `import ${JSON.stringify('../../app/' + module)};`).join('\n') + '\n')
  ));
  const result = await build({
    absWorkingDir: root,
    entryPoints: Object.fromEntries(Object.keys(routes).map(route => [route, join(temp, route + '.js')])),
    outdir: out,
    entryNames: 'route-[name].bundle',
    chunkNames: 'route-chunk-[hash]',
    assetNames: 'route-asset-[hash]',
    bundle: true,
    splitting: true,
    external: ['./workspace-palette.js'],
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
    sourcemap: false,
    legalComments: 'none',
    write: false,
    logLevel: 'silent',
    metafile: true
  });
  const meta = result.metafile;
  const outputs = meta.outputs;
  const byName = new Map();
  for (const [path, info] of Object.entries(outputs)) byName.set(basename(path), {path, ...info});
  const entry = [...byName.values()].find(item => /^route-index\.bundle\.js$/.test(basename(item.path)));
  if (!entry) throw new Error('route-index entry missing');

  const staticGraph = new Set();
  const dynamic = new Set();
  const visit = name => {
    if (staticGraph.has(name)) return;
    const info = byName.get(name);
    if (!info) return;
    staticGraph.add(name);
    for (const imp of info.imports || []) {
      if (imp.kind === 'import-statement') visit(basename(imp.path));
      else if (imp.kind === 'dynamic-import') dynamic.add(basename(imp.path));
    }
  };
  visit(basename(entry.path));

  const totals = new Map();
  for (const name of staticGraph) {
    const info = byName.get(name);
    for (const [input, data] of Object.entries(info.inputs || {})) {
      totals.set(input, (totals.get(input) || 0) + (data.bytesInOutput || 0));
    }
  }
  const sum = names => [...names].reduce((total, name) => total + (byName.get(name)?.bytes || 0), 0);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const graphRows = [...staticGraph].map(name => ({
    name,
    bytes: byName.get(name)?.bytes || 0,
    inputs: Object.entries(byName.get(name)?.inputs || {}).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 8)
      .map(([input, value]) => [input.replaceAll('\\', '/'), value.bytesInOutput])
  })).sort((a, b) => b.bytes - a.bytes);
  const dynamicRows = [...dynamic].map(name => ({
    name,
    bytes: byName.get(name)?.bytes || 0,
    inputs: Object.keys(byName.get(name)?.inputs || {}).slice(0, 6)
  })).sort((a, b) => b.bytes - a.bytes);

  console.log(`Boot graph: ${staticGraph.size} files, ${(sum(staticGraph) / 1024).toFixed(1)} KiB minified`);
  console.log(`Entry bundle: ${(entry.bytes / 1024).toFixed(1)} KiB`);
  console.log(`Dynamic imports: ${dynamic.size} chunks, ${(sum(dynamic) / 1024).toFixed(1)} KiB`);
  console.log('\nTop modules in the boot graph:');
  for (const [input, bytes] of top.slice(0, 35)) console.log(`  ${(bytes / 1024).toFixed(1).padStart(7)} KiB  ${input.replaceAll('\\', '/')}`);
  console.log('\nBoot chunks:');
  for (const row of graphRows.slice(0, 20)) {
    console.log(`  ${(row.bytes / 1024).toFixed(1).padStart(7)} KiB  ${row.name}`);
    for (const [input, bytes] of row.inputs) console.log(`             ${(bytes / 1024).toFixed(1).padStart(6)} KiB  ${input}`);
  }
  console.log('\nLargest dynamic chunks:');
  for (const row of dynamicRows.slice(0, 15)) console.log(`  ${(row.bytes / 1024).toFixed(1).padStart(7)} KiB  ${row.name}  ${row.inputs.join(', ')}`);

  await mkdir(join(root, '.cache', 'perf'), {recursive: true});
  await writeFile(join(root, '.cache', 'perf', 'metafile.json'), JSON.stringify({
    bootGraph: [...staticGraph],
    bootBytes: sum(staticGraph),
    entryBundle: entry.bytes,
    dynamic: dynamicRows,
    topModules: top,
    chunks: graphRows
  }, null, 2) + '\n');
  console.log('\nWrote .cache/perf/metafile.json');
} finally {
  await rm(temp, {recursive: true, force: true}).catch(() => {});
}
