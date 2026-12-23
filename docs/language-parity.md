# Language parity status

Status: updated 18 December 2026. This page reports what the content and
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
