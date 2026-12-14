// Runtime registry — one checked record per language in the editor picker.
//
// Data only: no DOM, no network, no imports. tools/runtime-registry-check.mjs
// compares this list with the offered options and with the real run routes in
// app/languages.js and server/execution.js. The picker does not read this file
// yet; wiring it in is the follow-up named in docs/runtime-registry.md.
//
// Every record answers four questions a learner can ask before pressing Run:
// which provider runs the code, why that provider is available, where the
// documentation is, and what to do when it fails.

export const REGISTRY_VERSION = 1;

export const PROVIDERS = Object.freeze([
  'browser-worker',
  'browser-wasm',
  'local-then-hosted',
  'hosted',
  'export-only'
]);

export const AVAILABILITY = Object.freeze([
  'browser',
  'when-toolchain-installed',
  'when-online',
  'export-only'
]);

export const LEAVES_MACHINE = Object.freeze(['never', 'on-fallback', 'always']);

const BROWSER = {
  provider: 'browser-wasm',
  providerDetail: 'Bundled WASM worker',
  availability: 'browser',
  timeoutMs: 60_000,
  executionTimeoutMs: 10_000,
  leavesMachine: 'never',
  source: ['app/languages.js:25-46']
};

export const RUNTIMES = Object.freeze([
  {
    ...BROWSER,
    id: 'ruby',
    label: 'Ruby',
    providerDetail: 'ruby.wasm module worker',
    availabilityReason: 'The runtime ships with the build; no server or network.',
    docsUrl: 'https://docs.ruby-lang.org/en/4.0/',
    recovery: 'Retry the run. If the worker cannot start, rebuild the runtimes with npm run build.'
  },
  {
    ...BROWSER,
    id: 'python',
    label: 'Python',
    providerDetail: 'Pyodide module worker',
    availabilityReason: 'The runtime ships with the build; the first run loads local files.',
    docsUrl: 'https://docs.python.org/3/',
    recovery: 'Retry the run. If the worker cannot start, rebuild the runtimes with npm run build.'
  },
  {
    ...BROWSER,
    id: 'javascript',
    label: 'JavaScript',
    provider: 'browser-worker',
    providerDetail: 'Native module worker',
    availabilityReason: 'The browser runs JavaScript directly; no runtime download.',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    recovery: 'Retry the run. A syntax error points at its line; fix it and run again.'
  },
  {
    id: 'rust',
    label: 'Rust',
    provider: 'local-then-hosted',
    providerDetail: 'rustc locally, then Rust Playground (play.rust-lang.org)',
    availability: 'when-toolchain-installed',
    availabilityReason: 'Local rustc runs through /api/execution/run when installed; the hosted playground is the fallback.',
    docsUrl: 'https://doc.rust-lang.org/book/',
    recovery: 'Install rustc to keep code local. If the fallback is blocked, use Download and run the file locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 10_000,
    leavesMachine: 'on-fallback',
    source: ['app/languages.js:62-76', 'server/execution.js:45']
  },
  {
    id: 'c',
    label: 'C',
    provider: 'local-then-hosted',
    providerDetail: 'gcc locally, then Compiler Explorer (godbolt.org)',
    availability: 'when-toolchain-installed',
    availabilityReason: 'Local gcc runs through /api/execution/run when installed; Compiler Explorer is the fallback.',
    docsUrl: 'https://en.cppreference.com/w/c',
    recovery: 'Install gcc to keep code local. If the fallback is blocked, use Download and run the file locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 10_000,
    leavesMachine: 'on-fallback',
    source: ['app/languages.js:62-79', 'server/execution.js:45']
  },
  {
    id: 'cpp',
    label: 'C++',
    provider: 'local-then-hosted',
    providerDetail: 'g++ locally, then Compiler Explorer (godbolt.org)',
    availability: 'when-toolchain-installed',
    availabilityReason: 'Local g++ runs through /api/execution/run when installed; Compiler Explorer is the fallback.',
    docsUrl: 'https://en.cppreference.com/w/cpp',
    recovery: 'Install g++ to keep code local. If the fallback is blocked, use Download and run the file locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 10_000,
    leavesMachine: 'on-fallback',
    source: ['app/languages.js:62-79', 'server/execution.js:45']
  },
  {
    id: 'go',
    label: 'Go',
    provider: 'local-then-hosted',
    providerDetail: 'go locally, then Compiler Explorer (godbolt.org)',
    availability: 'when-toolchain-installed',
    availabilityReason: 'Local go runs through /api/execution/run when installed; Compiler Explorer is the fallback.',
    docsUrl: 'https://go.dev/doc/',
    recovery: 'Install Go to keep code local. If the fallback is blocked, use Download and run the file locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 10_000,
    leavesMachine: 'on-fallback',
    source: ['app/languages.js:62-79', 'server/execution.js:45']
  },
  {
    id: 'csharp',
    label: 'C#',
    provider: 'hosted',
    providerDetail: 'Compiler Explorer (godbolt.org), dotnet',
    availability: 'when-online',
    availabilityReason: 'No local route. Every run sends the source to Compiler Explorer.',
    docsUrl: 'https://learn.microsoft.com/dotnet/csharp/',
    recovery: 'Retry when online. If the provider is blocked, use Download and run the file with dotnet locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 45_000,
    leavesMachine: 'always',
    source: ['app/languages.js:78-105']
  },
  {
    id: 'java',
    label: 'Java',
    provider: 'hosted',
    providerDetail: 'Compiler Explorer (godbolt.org), javac',
    availability: 'when-online',
    availabilityReason: 'No local route. Every run sends the source to Compiler Explorer.',
    docsUrl: 'https://docs.oracle.com/en/java/',
    recovery: 'Retry when online. If the provider is blocked, use Download and run the file with java locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 45_000,
    leavesMachine: 'always',
    source: ['app/languages.js:78-105']
  },
  {
    id: 'crystal',
    label: 'Crystal',
    provider: 'hosted',
    providerDetail: 'Compiler Explorer (godbolt.org), crystal',
    availability: 'when-online',
    availabilityReason: 'No local route. Every run sends the source to Compiler Explorer.',
    docsUrl: 'https://crystal-lang.org/reference/',
    recovery: 'Retry when online. If the provider is blocked, use Download and run the file with crystal locally.',
    timeoutMs: 45_000,
    executionTimeoutMs: 45_000,
    leavesMachine: 'always',
    source: ['app/languages.js:78-105']
  },
  {
    id: 'elixir',
    label: 'Elixir',
    provider: 'export-only',
    providerDetail: 'No runner',
    availability: 'export-only',
    availabilityReason: 'The editor offers export only. No browser, local or hosted route is wired.',
    docsUrl: 'https://hexdocs.pm/elixir/',
    recovery: 'Use Download to save the .exs file and run it with elixir on your computer.',
    timeoutMs: 0,
    executionTimeoutMs: 0,
    leavesMachine: 'never',
    source: ['app/languages.js:48']
  }
]);
