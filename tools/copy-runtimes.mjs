import {copyFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
const dir='app/vendor/runtimes';
await mkdir(dir,{recursive:true});
for(const file of ['pyodide.mjs','pyodide.asm.js','pyodide.asm.wasm','pyodide-lock.json','python_stdlib.zip']){
  await copyFile('node_modules/pyodide/'+file,dir+'/'+file);
}
for(const file of ['ruby+stdlib.wasm','LICENSE','NOTICE']){
  await copyFile('node_modules/@ruby/4.0-wasm-wasi/dist/'+file,dir+'/'+file);
}
await build({entryPoints:['node_modules/@ruby/wasm-wasi/dist/esm/browser.js'],bundle:true,format:'esm',outfile:dir+'/ruby.mjs',platform:'browser',minify:true});
const sqlDir='app/vendor/sql';
await mkdir(sqlDir,{recursive:true});
for(const file of ['sql-wasm.js','sql-wasm.wasm']){
  await copyFile('node_modules/sql.js/dist/'+file,sqlDir+'/'+file);
}

