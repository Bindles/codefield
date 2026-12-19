import {debugSource} from '../src/debug-print.js';
import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {tokenizeRuby} from '../src/languages/ruby.js';
import {tokenizePython} from '../src/languages/python.js';
import {tokenizeRust} from '../src/languages/rust.js';
import {tokenizeCpp} from '../src/languages/cpp.js';
import {rustProgram} from './rust-snippet.js';
import {cppProgram} from './cpp-snippet.js';
import {tokenizeGo,tokenizeElixir} from '../src/languages/go-elixir.js';
import {runLocalProgram} from './local-execution.js';
import {mapResultWithOfficial} from '../src/official-error.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';
import {CODE_LANGUAGES} from './code-languages.js';
import {retryRuntimeLoad, classifyRuntimeFailure} from './runtime-loader.js';

export const languages = CODE_LANGUAGES;
export const tokenizers = {javascript:tokenizeJavaScript, ruby:tokenizeRuby, python:tokenizePython, rust:tokenizeRust, c:tokenizeCpp, cpp:tokenizeCpp, csharp:tokenizeCpp,java:tokenizeCpp,crystal:tokenizeRuby,go:tokenizeGo,elixir:tokenizeElixir};
export function languageOptions(select, selected = 'javascript') {
  for (const [id, name] of Object.entries(languages)) select.add(new Option(name, id));
  select.value = selected;
}

function runBrowserWorker(language, code, {signal, url}) {
  return new Promise((resolve, reject) => {
    let worker;
    try { worker = new Worker(url, {type:'module'}); }
    catch (error) { reject(error); return; }
    let settled = false;
    let timer = setTimeout(() => failStartup(new Error('Runtime did not start in time.')), 60000);
    const abort = () => finish({ok:false,error:'Cancelled.',output:''});
    function cleanup() { clearTimeout(timer); signal?.removeEventListener('abort', abort); try { worker.terminate(); } catch {} }
    function finish(result) { if (settled) return; settled = true; cleanup(); resolve(result && typeof result === 'object' ? {provider:'browser-worker', tool:language, phase:'run', ...result} : result); }
    function failStartup(error) { if (settled) return; settled = true; cleanup(); reject(error instanceof Error ? error : new Error(String(error))); }
    signal?.addEventListener('abort', abort, {once:true});
    if (signal?.aborted) { abort(); return; }
    worker.onerror = event => failStartup(new Error(languages[language]+' could not start. Retry the run, or rebuild local runtimes with npm run build. '+(event?.message || '')));
    worker.onmessage = ({data}) => {
      if (data.type === 'ready') {
        clearTimeout(timer);
        timer = setTimeout(() => finish({ok:false,error:'Execution timed out.',output:''}), 10000);
        worker.postMessage({type:'run',code});
      } else if (data.type === 'result') finish(data.result);
      else if (data.type === 'failure') failStartup(new Error(data.error || 'Runtime failed to start.'));
    };
    if (language === 'ruby') worker.postMessage({type:'init'});
  });
}

export async function runProgram(language, code, {signal} = {}) {
  code=debugSource(language,code);
  if (signal?.aborted) return {ok:false,error:'Cancelled.',output:''};
  if (['javascript','ruby','python'].includes(language)) {
    const baseUrl = './' + ({javascript:'javascript',ruby:'ruby',python:'python'}[language]) + '-worker.js?v=20261214-core08';
    try {
      return await retryRuntimeLoad({
        runtime: language,
        url: baseUrl,
        attempts: 2,
        load: url => runBrowserWorker(language, code, {signal, url})
      });
    } catch (error) {
      const failure = error?.runtimeFailure || classifyRuntimeFailure(error);
      return {provider:'browser-worker', tool:language, phase:'run', ok:false, error: failure.message, output:'', runtimeFailure: failure};
    }
  }
  if (language === 'elixir') return {ok:false, output:'', error:'Elixir execution is unavailable. Export your .exs file to run locally.'};
  if (!['rust','c','cpp','csharp','java','crystal','go'].includes(language)) return {ok:false,error:'Unsupported language.',output:''};
  const rust = language === 'rust' ? rustProgram(code) : null;
  const preparedCode = rust ? rust.code : language === 'cpp' ? cppProgram(code).code : code;
  // A snippet gets a generated `fn main`. rustc points at that file, so map
  // every coordinate back before any surface can print it.
  const lineOffset = rust?.lineOffset || 0;
  // Once a run fails, its `error` field is the compiler's own text. Consumers
  // that only know the old field still get rustc's diagnosis instead of a
  // generic sentence, while `stderr` and the official fields stay intact.
  const compilerFirst = result => {
    const baseline = language === 'rust' ? rustCompilerBaseline(result, language) : null;
    return baseline && baseline.text !== result.error ? {...result, error: baseline.text} : result;
  };
  if (['rust', 'c', 'cpp', 'go'].includes(language)) {
    const local = await runLocalProgram(language, preparedCode, {signal});
    if (local) return compilerFirst(lineOffset ? mapResultWithOfficial(local, lineOffset, language) : local);
    if (signal?.aborted) return {ok:false,error:'Cancelled.',output:''};
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, {once:true});
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    let response;
    if (language === 'rust') response = await fetch('https://play.rust-lang.org/execute', {
      method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
      body:JSON.stringify({channel:'stable',mode:'debug',edition:'2021',crateType:'bin',tests:false,code:preparedCode,backtrace:false})
    });
    else response = await fetch('https://godbolt.org/api/compiler/' + ({csharp:'dotnet100csharpcoreclr',c:'cg132',cpp:'g132',java:'java26021',crystal:'crystal192',go:'gl1260'}[language]) + '/compile', {
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},signal:controller.signal,
      body:JSON.stringify({source:language === 'cpp' ? preparedCode : code,options:{userArguments:language === 'cpp' ? '-std=c++20' : language==='c' ? '-std=c17' : '',compilerOptions:{executorRequest:true},filters:{execute:true},tools:[],libraries:[]},lang:language === 'cpp' ? 'c++' : language,allowStoreCodeDebug:false})
    });
    if (!response.ok) throw Error('Execution service returned HTTP ' + response.status);
    const result = await response.json();
    if (language === 'rust') {
      const rustResult = {ok:result.success === true,output:result.stdout || '',stderr:result.stderr || '',error:result.success ? '' : result.stderr || 'Execution failed.',provider:'play.rust-lang.org',tool:'rustc',phase:result.success === true ? 'run' : 'compile'};
      return compilerFirst(lineOffset ? mapResultWithOfficial(rustResult, lineOffset, language) : rustResult);
    }
    const lines = entries => (entries || []).map(item => item.text || '').join('\n').replace(/\x1b\[[0-9;]*[A-Za-z]/g,'');
    const output = lines(result.execResult?.stdout || result.stdout);
    // Several compilers (dotnet in particular) put diagnostics in the build
    // stdout stream and leave build stderr empty. Keep both streams so the
    // shared toast parser sees the same error text the full output does.
    const streams = [lines(result.buildResult?.stdout),lines(result.buildResult?.stderr),lines(result.execResult?.stderr),lines(result.stderr)].filter(Boolean);
    // Java repeats the same diagnostic on stdout and stderr. Keep the first
    // occurrence of each line so the toast and full output do not stutter.
    const seenLines = new Set();
    const errors = streams.flatMap(stream => stream.split('\n')).filter(line => {
      const key = line.trim();
      if (!key) return true;
      if (seenLines.has(key)) return false;
      seenLines.add(key);
      return true;
    }).join('\n');
    const exitCode = result.execResult?.code ?? (result.didExecute === true ? result.code : undefined);
    const provenance = {provider:'godbolt.org',tool:({c:'gcc',cpp:'g++',csharp:'dotnet',java:'javac',crystal:'crystal',go:'go'})[language] || language,stderr:errors,phase:typeof exitCode === 'number' ? 'run' : 'compile'};
    if(typeof exitCode !== 'number')return mapResultWithOfficial({ok:false,output,...provenance,error:errors || 'The compiler did not return an execution result.'},lineOffset,language);
    return mapResultWithOfficial({ok:exitCode === 0,output,...provenance,exitCode,error:exitCode === 0 ? '' : errors || 'Compilation or execution failed.'},lineOffset,language);
  } catch(error) {
    return {ok:false,output:'',error:error.name === 'AbortError' ? 'Execution timed out.' : error.message};
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
