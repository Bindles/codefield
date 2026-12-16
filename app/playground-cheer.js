// Small, non-blocking celebration for successful Playground runs.
// The output status already announces the result, so this layer is decorative.
const MESSAGES = ['It runs! ✨', 'Clean exit. Nice.', 'Zero errors. Keep going.', 'That compiled. 🎉', 'Output delivered. ✨'];
let state = {lastOk: null, streak: 0};
let messageIndex = 0;

function removeCheer() {
  if (typeof document !== 'undefined') document.querySelectorAll('.run-cheer').forEach(node => node.remove());
}

export function nextCheerState(previous, ok) {
  if (!ok) return {lastOk: false, streak: 0};
  const recovered = previous?.lastOk === false;
  return {lastOk: true, streak: (previous?.streak || 0) + 1, recovered};
}

export function cheerCopy(current, index = 0) {
  if (current?.recovered) return 'Bug fixed! 🎉';
  if (current?.streak === 1) return 'First run! ✨';
  if ((current?.streak || 0) >= 3) return `${current.streak} clean runs in a row ✨`;
  return MESSAGES[Math.abs(index) % MESSAGES.length];
}

export function resetCheer() {
  state = {lastOk: null, streak: 0};
  messageIndex = 0;
  removeCheer();
}

export function cheerRun(anchor, {ok = true, reducedMotion = false} = {}) {
  if (typeof document === 'undefined') return null;
  state = nextCheerState(state, ok);
  if (!ok) { removeCheer(); return null; }
  if (!anchor) return null;
  const copy = cheerCopy(state, messageIndex);
  messageIndex += 1;
  const cheer = document.createElement('span');
  cheer.className = 'run-cheer';
  cheer.setAttribute('aria-hidden', 'true');
  cheer.dataset.tone = state.recovered ? 'recovered' : state.streak >= 3 ? 'streak' : 'pass';
  const label = document.createElement('span');
  label.className = 'run-cheer-text';
  label.textContent = copy;
  cheer.append(label);
  const motion = !reducedMotion && !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (motion) {
    for (let index = 0; index < 8; index += 1) {
      const spark = document.createElement('i');
      spark.className = 'run-cheer-spark';
      const angle = (Math.PI * 2 * index) / 8 + (index % 2 ? 0.25 : 0);
      const distance = 22 + (index % 3) * 8;
      spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      spark.style.setProperty('--delay', `${index * 18}ms`);
      cheer.append(spark);
    }
  }
  removeCheer();
  document.body.append(cheer);
  const rect = anchor.getBoundingClientRect?.();
  if (rect) {
    const width = cheer.offsetWidth || 140;
    const height = cheer.offsetHeight || 28;
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), Math.max(8, window.innerWidth - width - 8));
    const top = Math.max(8, rect.top - height - 8);
    cheer.style.left = `${left}px`;
    cheer.style.top = `${top}px`;
  }
  setTimeout(() => cheer.remove(), motion ? 1800 : 1400);
  return cheer;
}
