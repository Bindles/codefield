// Usage: node tools/ai-run-demo-check.mjs http://127.0.0.1:8765
// Browser check for the AW03 scripted fixture and player modules:
// - loads the modules from a same-origin page with no bundler;
// - walks all 8 steps and checks the projected run, file map and summary;
// - exercises play/pause and reduced motion with the real browser clock;
// - fails on console errors, exceptions, failed requests or external requests.
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const session = await openBrowser({url: base + '/app/ai-run-demo.js', settleMs: 150});

try {
  const pageResult = await session.evaluate(`(async () => {
    const errors = [];
    const originalError = console.error;
    const originalWarn = console.warn;
    console.error = (...args) => errors.push('error: ' + args.join(' '));
    console.warn = (...args) => errors.push('warn: ' + args.join(' '));
    try {
      const {createDemoPlayer} = await import('/app/ai-run-demo.js');
      const {createDemoFixture, DEMO_LABEL, DEMO_SPEEDS} = await import('/app/ai-run-fixture.js');
      const fixture = createDemoFixture();
      if (fixture.steps.length !== 8 || fixture.events.length !== 28) throw Error('fixture shape changed');
      const player = createDemoPlayer();
      const seen = [];
      player.subscribe(state => seen.push(state.index));
      for (let index = 0; index < 8; index++) player.stepForward();
      const done = player.getState();
      const snapshot = done.snapshot;
      if (done.index !== 8 || !done.finished || seen.length !== 8) throw Error('step walk failed');
      if (snapshot.steps.length !== 8 || snapshot.currentStep?.id !== 's8') throw Error('projected steps mismatch');
      if (snapshot.run?.status !== 'done' || snapshot.fileMap.files.length !== 4) throw Error('run or file map mismatch');
      if (snapshot.summary.added !== 20 || snapshot.summary.removed !== 3) throw Error('summary totals mismatch');
      if (snapshot.summary.tests.length !== 1 || snapshot.summary.tests[0].passed !== 6) throw Error('test summary mismatch');

      const clocked = createDemoPlayer({intervalMs: 25});
      clocked.play();
      await new Promise(resolve => setTimeout(resolve, 70));
      clocked.pause();
      const played = clocked.getState();
      if (played.playing || played.index < 1) throw Error('play/pause failed at index ' + played.index);
      const pausedIndex = played.index;
      await new Promise(resolve => setTimeout(resolve, 60));
      if (clocked.getState().index !== pausedIndex) throw Error('pause did not stop the clock');

      const reduced = createDemoPlayer({reducedMotion: true, autoPlay: true, intervalMs: 25});
      await new Promise(resolve => setTimeout(resolve, 70));
      const reducedState = reduced.getState();
      if (reducedState.playing || reducedState.index !== 0 || reducedState.motion !== 'none') throw Error('reduced motion failed');

      player.destroy();
      clocked.destroy();
      reduced.destroy();
      return {
        ok: true,
        errors,
        label: DEMO_LABEL,
        speeds: DEMO_SPEEDS,
        steps: snapshot.steps.length,
        files: snapshot.fileMap.files.length,
        currentStep: snapshot.currentStep.id,
        runStatus: snapshot.run.status,
        added: snapshot.summary.added,
        removed: snapshot.summary.removed,
        pausedIndex,
        reducedMotion: reducedState.motion
      };
    } catch (error) {
      return {ok: false, error: String(error?.message || error), errors};
    } finally {
      console.error = originalError;
      console.warn = originalWarn;
    }
  })()`);

  if (!pageResult || !pageResult.ok) throw new Error(pageResult?.error || 'page probe failed');
  const consoleErrors = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  const exceptions = session.consoleErrors();
  const requests = session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url);
  const externalRequests = requests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  const failedRequests = session.failedRequests();
  const problems = [...pageResult.errors, ...consoleErrors, ...exceptions];
  if (problems.length) throw new Error('Console errors: ' + problems.join(' | '));
  if (externalRequests.length) throw new Error('External requests: ' + externalRequests.join(', '));
  if (failedRequests.length) throw new Error('Failed requests: ' + JSON.stringify(failedRequests));
  console.log(JSON.stringify({
    ok: true,
    base,
    requests: requests.length,
    externalRequests: externalRequests.length,
    consoleErrors: problems.length,
    failedRequests: failedRequests.length,
    ...pageResult
  }, null, 2));
} finally {
  await session.close();
}
