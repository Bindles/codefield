export const coachPanel = `
  <div class="coach-head">
    <div class="coach-heading"><span class="coach-spark" aria-hidden="true">✦</span><div>
      <strong>Codefield tutor</strong><small id="coach-status" role="status">Checking connection…</small>
    </div></div>
    <div class="coach-head-actions">
      <button type="button" class="coach-icon coach-peek" id="coach-peek" aria-label="See the code behind" aria-pressed="false" title="See the code behind">◍</button>
      <button type="button" class="coach-icon coach-dock" id="coach-dock" aria-label="Move the tutor to the left" aria-pressed="false" title="Move the tutor to the left">⇤</button>
      <button type="button" class="coach-icon" id="coach-close" aria-label="Close tutor">×</button>
    </div>
  </div>
  <div class="coach-view-switch" role="group" aria-label="Tutor views">
    <button type="button" data-view="chat">Conversation</button>
    <button type="button" data-view="setup">Connection</button>
  </div>
  <div class="coach-config" id="coach-connection">
    <h2>Connect your tutor</h2>
    <label class="coach-field">Provider<select id="coach-provider"></select></label>
    <p class="coach-note" id="coach-offline-note" hidden>Free local analysis. No API key and no model call. Code stays in this browser.</p>
    <div id="coach-free-note" hidden>
      <label class="coach-field">Free model<select id="coach-free-model"></select></label>
      <p class="coach-note" id="coach-free-info"></p>
    </div>
    <p class="coach-note" id="coach-hosted-note" hidden><span></span> <a target="_blank" rel="noopener noreferrer">Get an API key ↗</a></p>
    <div id="gemini-setup">
      <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">↗ Sign in or sign up</a>
      <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">⚿ Get an API key</a>
    </div>
    <label class="coach-field" id="coach-address">Server address<input id="coach-base" placeholder="Provider default" autocomplete="off"></label>
    <label class="coach-field" id="coach-key-field">API key<input id="coach-key" type="password" placeholder="Paste your key" autocomplete="off" spellcheck="false"></label>
    <button type="button" class="coach-primary" id="gemini-connect">Connect and verify</button>
    <button type="button" class="pill-button" id="coach-detect">Find a local model</button>
    <details class="coach-details" id="coach-settings"><summary>Model preferences</summary>
      <label class="coach-field">Model<input id="coach-model" list="coach-models" placeholder="Choose or enter a model"><datalist id="coach-models"></datalist></label>
      <label class="coach-field">Teaching style<select id="coach-level"><option value="guided">Guided</option><option value="balanced">Balanced</option><option value="expert">Expert</option></select></label>
      <label class="coach-check"><input type="checkbox" id="coach-think"> Deep reasoning</label>
    </details>
  </div>
  <div id="coach-conversation">
    <div class="coach-thread-tools"><span>Conversation</span><button type="button" class="text-button" id="coach-new">＋ New chat</button></div>
    <div class="coach-log" id="coach-log" role="log" aria-live="polite"></div>
    <details class="coach-prompts"><summary>Prompt library</summary><div class="coach-quick" id="coach-quick"></div></details>
    <form class="coach-form" id="coach-form">
      <label class="sr-only" for="coach-input">Ask your tutor</label>
      <textarea id="coach-input" rows="2" placeholder="Ask about your code…"></textarea>
      <div class="coach-send-row">
        <button type="button" class="pill-button" id="coach-mic" aria-pressed="false">Voice</button>
        <label class="coach-check"><input type="checkbox" id="coach-include"> Share code with provider</label>
        <button type="button" class="coach-stop" id="coach-stop" hidden>Stop</button>
        <button type="submit" class="coach-send" id="coach-send">Send</button>
      </div>
    </form>
  </div>`;
