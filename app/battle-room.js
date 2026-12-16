import { copyText } from './clipboard.js';
export function battleRoom(context) {
  const root = document.querySelector('#battle');
  if (!root) return { report() {} };
  const q = selector => root.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const id = params.get('room');
  let auth = null;
  try {
    auth = id && JSON.parse(sessionStorage.getItem('room.' + id) || 'null');
  } catch {}
  let room;
  let lastEditor;
  let score;
  let busy = false;
  let entering = false;
  let pendingAction = '';
  let statusHoldUntil = 0;

  const status = q('[role=status]');
  const controls = q('[data-controls]');
  const match = q('[data-match]');
  const start = q('[data-start]');
  const pen = q('[data-pen]');
  const summaryState = q('[data-battle-summary]');
  const roomCode = q('[data-room-code]');
  const roomMode = q('[data-room-mode]');
  const roomClock = q('[data-room-clock]');
  const standing = q('[data-standing]');
  const nameInput = q('[aria-label="Player name"]');
  const codeInput = q('[aria-label="Room code"]');
  const modeSelect = q('[aria-label="Match mode"]');
  const minutesSelect = q('[aria-label="Minutes"]');
  const createButton = q('[data-create]');
  const joinButton = q('[data-join]');
  const copyButton = q('[data-copy]');
  const leaveButton = q('[data-leave]');

  const modeNames = { ffa: 'Free for all', duel: 'Duel', teams: 'Pair programming', coop: 'Co-op' };
  const requiredPlayers = mode => (mode === 'teams' ? 4 : 2);

  function setStatus(message, tone = '') {
    if (!status) return;
    status.textContent = message;
    status.dataset.tone = tone;
  }

  function setSyncStatus(message, tone = '') {
    if (Date.now() < statusHoldUntil) return;
    setStatus(message, tone);
  }

  function setEntering(value) {
    entering = value;
    if (createButton) {
      createButton.disabled = value;
      createButton.textContent = value ? 'Creating…' : 'Create room';
    }
    if (joinButton) {
      joinButton.disabled = value;
      joinButton.textContent = value ? 'Joining…' : 'Join';
    }
  }

  async function request(action, extra = {}) {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...auth, ...extra, action })
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || 'Room unavailable');
    return data;
  }

  async function enter(action) {
    if (entering) return;
    const name = nameInput?.value.trim() || '';
    if (!name) {
      setStatus('Enter your name to create or join a room.', 'warn');
      nameInput?.focus();
      return;
    }
    const code = codeInput?.value.trim().toUpperCase() || '';
    if (action === 'join' && !code) {
      setStatus('Enter the room code to join.', 'warn');
      codeInput?.focus();
      return;
    }
    setEntering(true);
    setStatus(action === 'create' ? 'Creating your room…' : 'Joining the room…');
    try {
      const ctx = context();
      const data = await request(action, {
        name,
        mode: modeSelect?.value || 'ffa',
        minutes: Number(minutesSelect?.value || 15),
        room: code,
        problem: ctx.problem,
        source: ctx.source,
        language: ctx.language
      });
      try {
        sessionStorage.setItem('room.' + data.room, JSON.stringify({ room: data.room, key: data.key }));
      } catch {
        setStatus('Your browser blocked room storage. Allow site storage and try again.', 'error');
        setEntering(false);
        return;
      }
      const next = new URLSearchParams({ room: data.room, p: data.problem, language: data.language, mode: 'problem' });
      location.search = next.toString();
    } catch (error) {
      setStatus(error.message, 'error');
      setEntering(false);
    }
  }

  function renderStanding(ranked) {
    if (!standing) return;
    standing.replaceChildren();
    ranked.forEach((entry, index) => {
      const item = document.createElement('li');
      item.className = 'battle-player';
      item.dataset.rank = String(index + 1);
      item.dataset.host = String(entry.team === room?.players?.[0]?.team);
      item.dataset.solved = String(Boolean(entry.solved));
      const rank = document.createElement('span');
      rank.className = 'battle-player-rank';
      rank.textContent = String(index + 1).padStart(2, '0');
      const name = document.createElement('strong');
      name.className = 'battle-player-name';
      name.textContent = entry.names || 'Player';
      const points = document.createElement('span');
      points.className = 'battle-player-score';
      points.textContent = entry.solved ? 'Solved' : entry.total ? `${entry.best}/${entry.total} examples` : 'Waiting';
      item.append(rank, name, points);
      standing.append(item);
    });
  }

  async function sync(action) {
    if (!auth || busy) {
      if (action) pendingAction = action;
      return;
    }
    busy = true;
    try {
      const ctx = context();
      const ed = ctx.editor;
      let next;
      const same = ed && lastEditor === ed && ctx.problem === room?.problem && ctx.language === room?.language;
      if (same && room.end > Date.now() && room.board.writer === room.index && (!room.board.solved || room.mode === 'coop')) {
        const text = ed.getValue();
        if (text !== room.board.text) {
          next = await request('edit', { revision: room.board.revision, text });
          room = next;
        }
        if (score && score.code === room.board.text) {
          next = await request('score', { ...score, revision: room.board.revision });
          score = null;
          room = next;
        }
      }
      next = await request(action || 'state');
      const old = room;
      room = next;
      if (controls) controls.hidden = true;
      if (match) match.hidden = false;

      const remaining = Math.max(0, Math.ceil((room.end - Date.now()) / 1000));
      const state = !room.end ? 'Lobby' : remaining ? 'Live' : 'Finished';
      if (summaryState) {
        summaryState.textContent = state;
        summaryState.dataset.state = state.toLowerCase();
      }
      if (roomCode) roomCode.textContent = room.room || '—';
      if (roomMode) roomMode.textContent = modeNames[room.mode] || room.mode || 'Room';
      if (roomClock) {
        roomClock.textContent = !room.end
          ? `${room.minutes || 0} min lobby`
          : remaining
            ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} left`
            : 'Time up';
      }

      const players = Array.isArray(room.players) ? room.players : [];
      const scores = Array.isArray(room.scores) ? room.scores : [];
      const ranked = scores
        .map((entry, team) => ({
          ...entry,
          team,
          names: players.filter(player => player.team === team).map(player => player.name).join(' + ')
        }))
        .sort((a, b) => (b.best - a.best) || ((a.solved || Infinity) - (b.solved || Infinity)));
      renderStanding(ranked);

      const host = room.index === 0;
      const needed = requiredPlayers(room.mode);
      const canStart = host && !room.end && players.length >= needed;
      if (start) {
        start.hidden = !host || Boolean(room.end);
        start.disabled = !canStart;
        start.title = !host
          ? 'Only the host can start the match.'
          : room.end
            ? 'The match has already started.'
            : canStart
              ? 'Start the match.'
              : `Waiting for ${needed} players (${players.length}/${needed}).`;
      }
      if (copyButton) copyButton.disabled = !room.room;

      const writable = remaining > 0 && room.board.writer === room.index && (!room.board.solved || room.mode === 'coop');
      if (pen) pen.hidden = !writable || !['teams', 'coop'].includes(room.mode);

      if (ed && ctx.problem === room.problem && ctx.language === room.language) {
        if (lastEditor !== ed || old?.board.writer !== room.index || !old || old.board.writer !== room.board.writer) {
          if (ed.getValue() !== room.board.text) ed.setValue(room.board.text);
        }
        lastEditor = ed;
        const input = document.querySelector('#practice-editor .code-input');
        if (input) input.readOnly = !writable;
        if (room.board.solved && room.mode !== 'coop') {
          setSyncStatus('All published examples passed.', 'ok');
        } else if (!room.end) {
          setSyncStatus(
            host
              ? players.length >= needed
                ? `Ready. Share the room code ${room.room} and start when everyone is in.`
                : `Start unlocks when ${needed} players join. Copy the invite and share the room code ${room.room}.`
              : 'Waiting for the host to start the match.',
            host && players.length >= needed ? 'ok' : ''
          );
        } else if (remaining) {
          setSyncStatus(
            writable ? 'Your keyboard · run examples to score' : `Watching ${players[room.board.writer]?.name || 'a teammate'} type`,
            writable ? 'ok' : ''
          );
        } else {
          setSyncStatus('Match finished', 'warn');
        }
      } else {
        setSyncStatus('Open the room problem and language to play.', 'warn');
      }
    } catch (error) {
      setStatus(error.message, 'error');
    } finally {
      busy = false;
      if (pendingAction) {
        const action = pendingAction;
        pendingAction = '';
        sync(action);
      }
    }
  }

  createButton?.addEventListener('click', () => enter('create'));
  joinButton?.addEventListener('click', () => enter('join'));
  leaveButton?.addEventListener('click', () => {
    const next = new URLSearchParams(location.search);
    next.delete('room');
    next.delete('mode');
    location.search = next.toString();
  });
  copyButton?.addEventListener('click', async () => {
    if (!room?.room) return;
    statusHoldUntil = Date.now() + 1800;
    if (await copyText(room.room)) {
      setStatus(`Room code ${room.room} copied.`, 'ok');
      copyButton.textContent = 'Copied';
      setTimeout(() => { copyButton.textContent = 'Copy invite'; }, 1600);
    } else {
      setStatus(`Room code: ${room.room}`, 'warn');
    }
  });
  start?.addEventListener('click', () => sync('start'));
  pen?.addEventListener('click', () => sync('pen'));

  if (location.hash === '#battle') root.open = true;
  if (id) {
    root.open = true;
    if (codeInput) codeInput.value = id;
  }
  if (auth) {
    sync();
    let pollTimer = setInterval(() => { if (!document.hidden) sync(); }, 900);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInterval(pollTimer); pollTimer = 0; } else { sync(); if (!pollTimer) pollTimer = setInterval(() => { if (!document.hidden) sync(); }, 900); } });
  }

  return {
    report(results, code) {
      if (room && context().problem === room.problem && context().language === room.language && results.length) {
        score = { code, total: results.length, pass: results.filter(result => result.passed === true).length };
      }
    }
  };
}
