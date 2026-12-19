# Method records (DOC02)

A method record is the shared, plain-data description of one method or callable.
It is used by the method dock, the language reference method index, and the
local method catalogue. Records never contain HTML. Renderers write every value
with `textContent`.

## Schema

`app/method-record.js` exports `METHOD_RECORD_FIELDS` and these helpers:

- `createMethodRecord(input)` — normalize any input into a record.
- `normalizeMethodRecord(record)` — alias for `createMethodRecord`.
- `mergeMethodRecord(base, extra)` — keep base fields and apply non-empty
  overrides from `extra`.
- `methodRecordCompleteness(record)` — return `{complete, missing, filled, total}`.
- `methodRecordSummary(record)` — return labelled rows for display.

| Field | Type | Meaning |
| --- | --- | --- |
| `receiver` | string | Value or type that owns the method. |
| `arguments` | array | `{name, type, optional, description}` entries. |
| `returns` | string | Return value or type. |
| `mutation` | string | `none`, `mutates`, or `unknown`. |
| `errors` | array of strings | Documented errors or failure notes. |
| `example` | string | Short runnable or illustrative example. |
| `related` | array of strings | Related method names. |
| `provenance` | object | `{source, url, owner}` for the record. |
| `checkedAt` | string | ISO date or date-time when the record was checked. |

## Normalization rules

- Missing or invalid fields become empty strings, empty arrays, or
  `mutation: 'unknown'`.
- Strings are trimmed, control characters are removed, and lengths are bounded
  (`receiver` 120, `returns` 240, `example` 2000, and so on).
- `arguments` accepts strings or objects. Each entry is normalized to
  `{name, type, optional, description}`. At most 12 entries are kept.
- `errors` and `related` are de-duplicated and capped at 12 entries.
- `mutation` accepts `none`/`pure`/`read-only` and `mutates`/`mutating`; any
  other value becomes `unknown`.
- `checkedAt` must be an ISO date (`YYYY-MM-DD`) or date-time. Invalid dates
  become an empty string.
- `provenance` always has string `source`, `url`, and `owner` fields.

## Completeness

`methodRecordCompleteness(record)` checks all nine fields. A field is filled
when it has a useful value:

- `receiver`, `returns`, `example`, and `checkedAt` are non-empty.
- `arguments`, `errors`, and `related` have at least one entry.
- `mutation` is not `unknown`.
- `provenance` has at least one of `source`, `url`, or `owner`.

The result is `{complete, missing, filled, total}`. `total` is always 9.

## Example

```js
import {createMethodRecord, methodRecordCompleteness} from './app/method-record.js';

const record = createMethodRecord({
  receiver: 'String',
  arguments: [{name: 'length', type: 'number'}, {name: 'pad', type: 'string'}],
  returns: 'string',
  mutation: 'none',
  errors: ['Throws RangeError when the target length is too large.'],
  example: '"7".padStart(3, "0") // "007"',
  related: ['padEnd'],
  provenance: {source: 'JavaScript guide', url: '', owner: 'text'},
  checkedAt: '2026-12-17'
});

methodRecordCompleteness(record);
// {complete: true, missing: [], filled: 9, total: 9}
```

## Integration

- `app/method-info.js` builds a record for every `methodInfo` and
  `fallbackMethodInfo` result. It keeps the existing keys (`description`,
  `signature`, `example`, `returns`, `owner`, `url`, `source`) and adds the
  record fields. Arguments are parsed from the call signature when possible.
- `app/method-dock.js` accepts an optional `record` in `methodDockStatus` and
  `mountMethodDock`, and exports `renderMethodRecord` for the dock panel.
- `app/language-reference.js` adds an expandable **Record** block to each method
  row and includes record text in the method filter.
- `app/language-reference.html` explains the record fields beside the language
  picker.
