# Method result previews

The playground explorer and shared editor show a before/after value when highlighting a supported pure method. For example, `word = "hello"` followed by `word.chars.ta` previews `tally` as character counts. This is a prediction from literals, not a claim that the code ran.

The implementation never evaluates user code. It handles small straight-line literal assignments and supported method chains. It rejects unknown statements, branching, other calls on the receiver, interpolation, oversized input, and unsupported operations. For supported one-argument methods, one complete literal argument is accepted. If no argument is typed yet, the preview uses the receiver's index-0 value as the example argument: the first character of a string or the first element of an array. No example is invented for an empty receiver. Non-ASCII case transformations are deferred because runtime encoding and locale semantics differ.

In the Playground, the transform preview is pinned above the signature while the method reader scrolls. The inline method list shows six rows; **Browse all methods** opens the complete list in a dialog. The dialog uses the full description from the documentation source, not the short inline summary. It never truncates the description with an ellipsis or a line clamp.

Current zero-argument operations include chars, tally, reverse, uniq, length, size, upcase and downcase in Ruby; upper, lower and copy in Python; toUpperCase, toLowerCase and slice in JavaScript; to_uppercase, to_lowercase, clone, len and is_empty in Rust; size, length and empty in C++ and Java; ToUpperInvariant, ToLowerInvariant and Length in C#; and chars, reverse, uniq, size, upcase and downcase in Crystal.

One-argument operations with an index-0 example argument (or one typed literal argument):

| Language | Supported methods |
|---|---|
| Ruby | String count, include?, index, rindex, start_with?, end_with?, delete_prefix, delete_suffix, partition, rpartition; Array count, include?, member?, index, rindex, find_index |
| Python | str and list count and index; str find, rfind, rindex, startswith, endswith, removeprefix, removesuffix, partition, rpartition |
| JavaScript | includes, indexOf, lastIndexOf; startsWith, endsWith on strings |
| Rust | contains; str find, rfind, starts_with, ends_with, strip_prefix, strip_suffix |
| C++ | string contains, find, rfind, find_first_of, find_last_of, starts_with, ends_with |
| Java | contains, indexOf, lastIndexOf; startsWith, endsWith on strings |
| C# | Contains, IndexOf, LastIndexOf; StartsWith, EndsWith on strings |
| Crystal | includes?, index, rindex; starts_with?, ends_with? on strings |

Ruby Array#count is the exception that proves the arity rule: with no argument it shows the array length, and with a typed literal argument it shows the matching count.

These names are checked against the known receiver value. The preview card label and editor title show which argument was used, and typed arguments must be complete literals; variables and expressions stay unavailable. A method that changes the receiver, requires a block, needs more than one argument, or cannot be predicted confidently shows an explanatory fallback. Language-specific runtime and parser integration, more literal forms, and observations inside functions remain future work.
