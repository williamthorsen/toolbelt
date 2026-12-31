<!-- readme-type: library -->

# @williamthorsen/toolbelt.json

Utilities for working with JSON.

<!-- section:release-notes --><!-- /section:release-notes -->

## Installation

```sh
pnpm add @williamthorsen/toolbelt.json
```

Requires Node.js 24 or later.

## Usage

```ts
import { canonicalizeJson, parseJson } from '@williamthorsen/toolbelt.json/proposed';

const value = parseJson('{"name":"toolbelt"}'); // unknown

canonicalizeJson({ b: 1, a: { d: 2, c: undefined } }); // '{"a":{"d":2},"b":1}'
```

`parseJson` parses JSON text and returns the value as `unknown` rather than `any`, so that the caller narrows it with a type guard or a schema. On invalid input it throws the `SyntaxError` from `JSON.parse` unchanged, so that the caller can report its message; a parser that returns `undefined` on invalid input discards it.

`canonicalizeJson` writes compact JSON text with the keys of every object sorted in UTF-16 code-unit order, so that two values that differ only in key order give the same text, byte for byte, in any runtime. That makes its output fit to hash, as a fingerprint of a value; the hashing itself is left to the caller, because each runtime has its own digest API. Array order is kept, and every other rule is that of `JSON.stringify`. For a value that has no JSON text, such as a bare `undefined`, it throws a `TypeError` rather than return text that is not JSON. Its doc description states the full rules.

These exports are in the `/proposed` tier, and their shape may change in any release.
