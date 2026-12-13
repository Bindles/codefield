# Codefield — learning workspace

**Current development** · [Full workspace source](https://github.com/Bindles/codefield/tree/codex/iron-core) · [Scene Lab guide](https://github.com/Bindles/codefield/tree/codex/iron-core#scene-lab-and-project-map) · [Public demo and Kanban](https://bindles.github.io/iron-core/)

Check out the `codex/iron-core` branch to work on the current editor, Scene Lab and local project impact map. The ZIP and instructions below document the original archive.

## Archived release

Run `node server.js` and open http://127.0.0.1:8765/. Run checks with `node --test tests/*.test.js`. No npm installation or build is required. Ruby loads its WebAssembly runtime from jsDelivr on first use, so an internet connection is needed.

The workspace includes a dependency-free embeddable editor, experimental highlighting, interactive Ruby and JavaScript, Rust and C++ program execution, result inspection, method references, exercises, notes and local browser saves. Ruby values persist until the session is reset, times out, or the page reloads. History and notes survive in local storage, but live runtime objects are not restored. JavaScript runs in a persistent worker; use `var` or `globalThis` for bindings reused across submissions. Each visit starts with starter code. Prior drafts are kept as local versions when possible; users can also save named versions and restore or delete them. Up to 50 versions are stored on this browser, subject to local storage limits and clearing.

Only run code you trust. Browser workers are not security sandboxes; code can use browser APIs available to workers. The 10-second timeout stops runaway execution, but is not a security boundary. Rust uses the public Rust Playground, and C++ uses Compiler Explorer: code is sent to the respective service only when Run is pressed, and each run starts a fresh program. Accounts, social features, Python, C# and our own hosted execution service are not implemented. Ruby highlighting is incomplete (including interpolation and heredocs). Auto-indent undo behavior, mobile input and screen-reader support require further testing.

Select a method to open its official documentation and browse adjacent methods. Ruby and Rust reference pages can be opened inside the workspace; other links open the provider's site. Links are best-effort, especially for inherited or dynamically defined methods. The official sources supply the documentation and may change or be unavailable.

The practice lab saves locally created problems in browser storage and compares the last run's printed output with an expected output. It is a basic output check, not an isolated test suite or full online judge. The optional tutor uses an existing local Ollama service and an installed model: enter the model name, ask a question, and the page sends the current code and question to that local service. Browser origin restrictions may require Ollama configuration; no model is downloaded automatically.

## Embed the editor

```html
<link rel="stylesheet" href="./src/editor.css">
<div id="editor"></div>
<script type="module">
  import { createEditor } from './src/editor.js';
  import { tokenizeRuby } from './src/languages/ruby.js';
  const editor = createEditor('#editor', {
    value: 'word = "hello"', tokenize: tokenizeRuby,
    onChange: value => console.log(value)
  });
</script>
```

See [the product specification](docs/product-spec.md) and [technology evaluation](docs/technology-evaluation.md). Ruby runtime: [ruby.wasm](https://github.com/ruby/ruby.wasm), loaded separately from the editor.

Method completion is available for simple Ruby local variables and string/array literals after the runtime starts. Use arrow keys, Enter or Tab to accept, and Escape to dismiss. JavaScript supports string/array literals and globals such as `var` bindings. Completion does not execute typed expressions. Common Ruby chains such as `word.chars.tally` and `word.split(" ").last` are inferred. Existing top-level constants are supported; simple unexecuted local assignments are inferred, but arbitrary chains, control flow, scopes and richer semantic analysis are not fully supported. Only the small built-in reference library currently provides method descriptions.

The editor includes line numbers, Ruby and JavaScript highlighting, bracket pairing, indentation preservation, find (Ctrl/Cmd+F while editing), copy, download, resizing, and method suggestions. Browser editing and accessibility support varies; automated cross-browser and assistive-technology verification is still needed.


Select a variable or supported expression to see its methods in the learning panel. Select a method name to explore the methods of its receiver and view the method guide when available.


Rust support includes syntax coloring, selected standard-library method suggestions, guides and real compile-and-run through the public Rust Playground. The Rust method list is curated, not exhaustive. Type inference never executes code, is heuristic, and marks guesses after unknown chain steps as tentative. Auto-detected Ruby String, Array and Hash methods come from the Ruby runtime. The editor should not be used to execute untrusted code.


Ruby's lightweight inference also follows string arrays produced by `split`, numeric indexing, and `for item in array` loops when element types are known. Indexed results are tentative because an index can return `nil`. Mixed arrays, mutations, dynamic values and other Ruby syntax can make inference uncertain or unavailable.
