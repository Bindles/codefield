import { copyText } from './clipboard.js';
import { downloadText } from './download.js';
import { $, node } from './learning-lab-dom.js';
import { clamp, isoDate, localDate, daysUntil, scheduleOffsets } from './learning-lab-model.js';
import { state, saveState } from './learning-lab-state.js';

export function mountPlanner() {
  const form = $('#planner-form');
  const output = $('#planner-output');
  const copyButton = $('#planner-copy');
  const downloadButton = $('#planner-download');
  if (!form || !output) return;

  const topicInput = $('#planner-topic');
  const dateInput = $('#planner-date');
  const sessionsInput = $('#planner-sessions');
  const minutesInput = $('#planner-minutes');

  const saved = state.planner || {};
  if (saved.topic) topicInput.value = saved.topic;
  if (saved.date) dateInput.value = saved.date;
  if (saved.sessions) sessionsInput.value = String(saved.sessions);
  if (saved.minutes) minutesInput.value = String(saved.minutes);

  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 21);
  if (!dateInput.value) dateInput.value = isoDate(defaultDate);

  let plan = null;

  function build() {
    const topic = topicInput.value.trim() || 'this topic';
    const date = dateInput.value;
    const count = Number(sessionsInput.value);
    const minutes = clamp(minutesInput.value, 5, 60);
    if (!date) {
      output.replaceChildren(node('p', 'lab-empty', 'Pick a deadline first. A plan without a date is a wish.'));
      plan = null;
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadline = new Date(`${date}T12:00:00`);
    if (Number.isNaN(deadline.getTime())) {
      output.replaceChildren(node('p', 'lab-empty', 'That date could not be read. Try the date picker.'));
      plan = null;
      return;
    }
    const days = daysUntil(date);
    if (!Number.isFinite(days) || days < 1) {
      output.replaceChildren(node('p', 'lab-empty', 'Choose a deadline later than today. If the exam is today, sleep and a short retrieval pass beat a new plan.'));
      plan = null;
      return;
    }

    const offsets = scheduleOffsets(days, count);
    const rows = offsets.map(offset => {
      const when = new Date(today);
      when.setDate(when.getDate() + offset);
      return {
        date: isoDate(when),
        label: localDate(when),
        detail: `Retrieve ${topic} from memory, then check only the gaps.`,
        minutes
      };
    });

    plan = { topic, deadline: date, rows };
    output.replaceChildren();
    const intro = node('div', 'plan-intro');
    const allBeforeDeadline = rows.every(row => row.date < isoDate(deadline));
    const returnWord = rows.length === 1 ? 'return' : 'returns';
    const gapGuidance = rows.length > 1
      ? 'The first is early; later gaps are longer.'
      : 'With this little runway, make the single return count.';
    intro.append(
      node('p', 'plan-topic', topic),
      node('p', 'lab-caption', `${rows.length} ${returnWord} ${allBeforeDeadline ? 'before' : 'by'} ${localDate(deadline)}. ${gapGuidance}`)
    );
    output.append(intro);
    const list = node('ol', 'plan-list');
    for (const row of rows) {
      const item = node('li', 'plan-item');
      const day = node('div', 'plan-day');
      day.append(node('strong', '', row.label), node('span', '', row.date));
      const body = node('div', 'plan-body');
      body.append(node('p', '', row.detail), node('small', '', `${row.minutes} min · closed book first`));
      item.append(day, body);
      list.append(item);
    }
    output.append(list);
    const note = node('p', 'lab-caption', 'Before the first return, study the material once. After each return, write one gap and one next question.');
    output.append(note);

    state.planner = { topic: topicInput.value, date, sessions: count, minutes };
    saveState();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    build();
  });

  function planText() {
    if (!plan) return '';
    return [
      `# Spacing plan · ${plan.topic}`,
      '',
      `Deadline: ${localDate(plan.deadline)}`,
      '',
      ...plan.rows.map((row, index) => `${index + 1}. ${row.label} (${row.date}) — ${row.detail} (${row.minutes} min)`),
      '',
      'Before the first return: study the material once.',
      'After each return: write one gap and one next question.'
    ].join('\n');
  }

  copyButton?.addEventListener('click', async () => {
    const text = planText();
    if (!text) {
      output.replaceChildren(node('p', 'lab-empty', 'Generate a plan first.'));
      return;
    }
    copyButton.textContent = (await copyText(text)) ? 'Copied' : 'Select the plan';
    setTimeout(() => { copyButton.textContent = 'Copy'; }, 1600);
  });

  downloadButton?.addEventListener('click', () => {
    const text = planText();
    if (!text) {
      output.replaceChildren(node('p', 'lab-empty', 'Generate a plan first.'));
      return;
    }
    downloadText(text, 'codefield-spacing-plan.md', 'text/markdown;charset=utf-8');
  });

  build();
}
