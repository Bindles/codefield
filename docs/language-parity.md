# Language parity status

Status: updated 23 December 2026. This page reports what the content and
harness modules actually provide. The generated table below is checked by
`node tools/language-content-check.mjs`.

## Summary

- The 17 core Learn topics have JavaScript examples, JavaScript checkpoint
  solutions, and translated checkpoint solutions for eight languages: Ruby,
  Python, C, C++, C#, Go, Java, and Rust. Crystal and Elixir have no translated
  lesson examples. U02 marks them `unavailable` for Lesson solutions.
- The JavaScript core path is executed by the check: all 17 checkpoint
  solutions match their expected output, and all 33 JavaScript worked examples
  run without error.
- The 10-problem JavaScript bank passes all 50 example cases. All 324 bundled
  problems and all 10 JavaScript bank problems generate a starter in their own
  language. All 11 offered languages generate a starter for the four common
  plan shapes: integer, string, integer array, and boolean.
- C lesson solutions all include `int main(void)` (17 of 17). The C practice
  starter keeps the function signature used by the C harness.
- Bundled tutorials exist for Ruby, Rust, Go, and JavaScript. Of 707 tutorial
  code sections, 504 are runnable and 203 are marked read-only. Learn shows
  the "Read only" label for those sections. Other languages have no bundled
  tutorial path.
- Elixir stays export-only for Run and Practice and unavailable for Lesson
  solutions. Crystal runs but has no translated lesson examples or trace; its
  Lesson solutions status is unavailable.
- Remote fallback through the app's `runProgram` in `app/languages.js` was
  checked against live Rust Playground and Compiler Explorer on 23 December
  2026 for Rust, C++, and C#: good code, a compile error and a timeout. See
  "Remote fallback evidence" below for results and the open Rust timeout note.

## Limits

This check executes only JavaScript in Node. For Ruby, Python, C, C++, C#,
Go, Java, Crystal, and Elixir it checks solution presence, starter generation,
C entry points, and agreement with U02; it does not compile or run those
solutions. Language-specific tests cover some compiled paths separately.

The shared Language path page (`app/language-path.js`) now filters its picker
with `capabilityWorks(language, 'lessonExamples')` from U02, so Crystal and
Elixir are not offered there. Their lack of translated lesson examples stays
recorded in the table below and in U02.

References: [Go documentation](https://go.dev/doc/), [Go standard library](https://pkg.go.dev/std), [Elixir documentation](https://hexdocs.pm/elixir/), [Enum](https://hexdocs.pm/elixir/Enum.html), [Java documentation](https://docs.oracle.com/en/java/javase/).

## Remote fallback evidence (23 December 2026)

Checked the missing-local-toolchain fallback in `app/languages.js`
(`runProgram`) against the live remote services. The local route was not
reachable from Node (the relative `/api/execution/run` fetch fails), so
`runLocalProgram` returned null and every case below took the remote path.
On a local server with the toolchain installed, the local path runs first;
`tests/execution-fallback.test.js` covers the cases that defer to the remote
path (no route, 403, 405, 501, 5xx, bad JSON, missing toolchain, network
error).

Commands used:

```
node --input-type=module -e "import {runProgram} from './app/languages.js'; const r = await runProgram('rust', 'fn main() { missing }'); console.log(JSON.stringify(r));"
curl -sS -m 30 -w "\nHTTP=%{http_code}\n" -X POST https://play.rust-lang.org/execute -H "Content-Type: application/json" -d '{"channel":"stable","mode":"debug","edition":"2021","crateType":"bin","tests":false,"code":"fn main() { loop {} }","backtrace":false}'
node --test tests/language-content.test.js tests/languages.test.js tests/execution-fallback.test.js tests/execution-local.test.js
```

The same `runProgram(language, code, {})` call was used for each case:

| Case | Code | Result |
| --- | --- | --- |
| Rust good | `fn main() { println!("ok"); }` | ok, provider `play.rust-lang.org`, tool `rustc`, phase run, output `ok`, about 1.6 s |
| Rust compile error | `fn main() { missing }` | failed, provider `play.rust-lang.org`, phase compile, error has "error[E0425]: cannot find value `missing` in this scope" at `src/main.rs:1:13`, about 1.3 s |
| Rust timeout | `fn main() { loop {} }` | failed after about 10.3 s with `Execution service returned HTTP 500` and no provider; direct curl shows the service returns HTTP 500 with body `{"error":"The operation timed out: deadline has elapsed"}` |
| C++ good | `int main() { return 0; }` | ok, provider `godbolt.org`, tool `g++`, phase run, exit code 0, about 0.7 s |
| C++ compile error | `int main() { missing }` | failed, provider `godbolt.org`, phase compile, error `'missing' was not declared in this scope` and `Build failed`, about 0.3 s |
| C++ timeout | `int main() { for(;;) {} }` | failed after about 21 s, provider `godbolt.org`, phase run, exit code 143, error `Killed - execution timed out after 20s` and `SIGKILL` |
| C# good | `using System; class Program { static void Main() { Console.WriteLine("ok"); } }` | ok, provider `godbolt.org`, tool `dotnet`, phase run, exit code 0, output `ok`, about 4.9 s |
| C# compile error | `using System; class Program { static void Main() { Console.WriteLine(missing); } }` | failed, provider `godbolt.org`, phase compile, error `CS0103: The name 'missing' does not exist in the current context`, about 3.5 s |
| C# timeout | `while (true) {}` | failed after about 23 s, provider `godbolt.org`, phase run, exit code 143, error `Killed - execution timed out after 20s` and `SIGKILL` |

Notes for Nick's review (card B5):

- Rust timeout mapping: Rust Playground reports a timeout as HTTP 500 with a
  JSON `error` field, and `app/languages.js` currently throws
  `Execution service returned HTTP 500` for any non-ok response. The timeout
  text and provider are lost. Decide whether to read the response body and map
  timeout text to `Execution timed out.`.
- C# code on Compiler Explorer needs `using System;` because the dotnet
  compile does not add implicit usings; a top-level `Console.WriteLine("ok");`
  fails with `CS0103: The name 'Console' does not exist`.
- C++ and C# timeouts rely on Compiler Explorer killing the program after
  20 s and returning exit code 143 with the killed message; the app shows that
  compiler text as the error, not a generic timeout message.

Test result on 23 December 2026: `node --test tests/language-content.test.js
tests/languages.test.js tests/execution-fallback.test.js
tests/execution-local.test.js` = 21 passed, 0 failed, 0 skipped.

<!-- language-content:start -->
## Coverage table (generated)

Generated from `app/capability-registry.js`, `app/curriculum.js`, the lesson solution modules, `app/content/index.js`, `app/problems.js`, and `app/problem-starter.js`. Do not edit this section by hand.

| Language | Run (U02) | Practice (U02) | Lesson solutions (U02) | Core checkpoint solutions | Starter plans | Tutorial code runnable/read-only | Tutorial checkpoints | Problems (bundled + JS bank) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ruby | ready | limited | limited | 17/17 | 4/4 | 82/41 | 60 | 56 |
| Python | ready | limited | limited | 17/17 | 4/4 | 59/1 | 72 | 70 |
| JavaScript | ready | limited | ready | 17/17 | 4/4 | 0/0 | 15 | 15 |
| Rust | ready | limited | limited | 17/17 | 4/4 | 218/108 | 113 | 109 |
| C | ready | limited | limited | 17/17 | 4/4 | 0/0 | 0 | 0 |
| C++ | ready | limited | limited | 17/17 | 4/4 | 0/0 | 0 | 0 |
| Go | ready | limited | limited | 17/17 | 4/4 | 120/41 | 48 | 84 |
| C# | ready | limited | limited | 17/17 | 4/4 | 0/0 | 0 | 0 |
| Java | ready | limited | limited | 17/17 | 4/4 | 0/0 | 0 | 0 |
| Crystal | ready | limited | unavailable | 0/17 | 4/4 | 0/0 | 0 | 0 |
| Elixir | unavailable | unavailable | unavailable | 0/17 | 4/4 | 0/0 | 0 | 0 |

### What is verified

- Core Learn curriculum: 17/17 JavaScript checkpoint solutions pass their own expected output in Node. 33/33 JavaScript worked examples run without error.
- JavaScript problem bank: 10 solutions pass 50/50 example cases through the shared comparison rule.
- Translated lesson solutions: 8 languages have all 17 topics; Crystal and Elixir have no translated lesson examples, matching U02.
- C lesson solutions: 17/17 include the `int main(void)` entry point.
- Tutorials: 313 tutorials, 707 code sections (504 runnable, 203 read-only) and 308 checkpoints. Learn labels read-only sections "Read only".
- Problem starters: all 324 bundled problems and 10 JavaScript bank problems generate a starter in their own language. All offered languages cover the four common starter plans.

### What this check does not prove

- It does not compile or run Ruby, Python, C, C++, C#, Go, Java, Crystal, or Elixir lesson examples and solutions. Existing language-specific tests cover some of those paths; this check proves presence, starter generation, C entry points, and U02 agreement for them.
- It does not execute the 324 bundled tutorial problems outside the JavaScript bank.
- It does not prove that every page hides an unavailable language option. Source-offer warnings recorded in this run: 0.
<!-- language-content:end -->
