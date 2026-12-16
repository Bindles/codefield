// Mounts the shared run stage on Algorithm Studio only. Keeping this module
// separate keeps algorithm execution and pseudocode out of the Playground
// boot graph.

import {createRunStage} from './run-stage.js';
import {algorithmSignature, sampleArgs, parseRunArgs, runAlgorithm, returnedValue} from './algorithm-run.js';

const ARGS_KEY = 'codefield.algorithm.args.v1';

function chip(text) {
  const element = document.createElement('span');
  element.className = 'run-stage-chip';
  element.textContent = text;
  return element;
}

export function mountAlgorithmStage(getAst) {
  const section = document.querySelector('main > section');
  const slot = document.querySelector('#algorithm-run');
  const outputs = document.querySelector('#outputs');
  if ((!section && !slot) || !outputs || document.querySelector('.run-stage')) return null;

  const stage = createRunStage({
    title: 'Algorithm',
    hint: 'Generated JavaScript · this browser',
    onRun: () => run(),
    clearLabel: 'Clear',
    onClear: () => {
      const ast = getAst();
      input.value = sampleArgs(ast);
      dirty = false;
      output.textContent = 'Press Run to call the algorithm with your arguments.';
      stage.reset('Ready');
    }
  });
  if (slot) slot.append(stage.element);
  else section.after(stage.element);

  let signature = algorithmSignature(getAst());
  stage.setTitle(signature ? signature.name + '(' + signature.params.join(', ') + ')' : 'Algorithm');
  stage.inputs.append(chip('JavaScript · browser'));

  const wrap = document.createElement('label');
  wrap.className = 'run-stage-input';
  wrap.append(document.createTextNode('Args'));
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'run-stage-args';
  input.spellcheck = false;
  input.setAttribute('aria-label', 'Algorithm arguments as a JSON array');
  input.title = 'A JSON array of arguments, for example [[1, 2, 3]]';
  let dirty = false;

  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(ARGS_KEY) || 'null'); } catch {}
  input.value = stored && signature && stored.name === signature.name ? stored.args : sampleArgs(getAst());
  input.addEventListener('input', () => { dirty = true; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      run();
    }
  });

  wrap.append(input);
  stage.inputs.append(wrap);

  const output = document.createElement('pre');
  output.className = 'run-stage-output';
  output.setAttribute('aria-live', 'polite');
  output.textContent = 'Press Run to call the algorithm with your arguments.';
  stage.view.append(output);

  function saveArgs(name, value) {
    try { localStorage.setItem(ARGS_KEY, JSON.stringify({name, args: value})); } catch {}
  }

  async function run() {
    if (stage.isRunning()) return;
    const ast = getAst();
    const current = algorithmSignature(ast);
    const errors = ast?.errors || [];
    if (!current || errors.length) {
      output.textContent = errors.join('\n') || 'Add a FUNCTION line before running.';
      stage.fail('Correct the pseudocode first');
      return;
    }
    if (!dirty && signature?.name !== current.name) input.value = sampleArgs(ast);
    signature = current;

    let args;
    try {
      args = parseRunArgs(input.value);
    } catch (error) {
      output.textContent = error.message;
      stage.fail(error.message);
      return;
    }

    stage.setTitle(current.name + '(' + current.params.join(', ') + ')');
    stage.begin();
    output.textContent = 'Calling ' + current.name + '(' + args.map(value => JSON.stringify(value)).join(', ') + ')…';

    const result = await runAlgorithm(ast, args, {timeout: 4000});
    output.textContent = result.text || '(no output)';
    const returned = returnedValue(result.text || '');
    if (!result.ok) {
      stage.fail(returned === null ? 'Did not finish' : 'Returned ' + returned);
      return;
    }
    stage.settle(returned === null ? 'done' : 'pass', returned === null ? 'Program finished' : 'Returned ' + returned);
    saveArgs(current.name, input.value);
  }

  stage.setArgs = args => {
    input.value = JSON.stringify(args);
    dirty = false;
    signature = algorithmSignature(getAst());
    if (signature) saveArgs(signature.name, input.value);
  };

  return stage;
}
