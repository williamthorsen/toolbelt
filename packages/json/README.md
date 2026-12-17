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
import { parseJson } from '@williamthorsen/toolbelt.json/proposed';

const value = parseJson('{"name":"toolbelt"}'); // unknown
```

`parseJson` parses JSON text and returns the value as `unknown` rather than `any`, so that the caller narrows it with a type guard or a schema. On invalid input it throws the `SyntaxError` from `JSON.parse` unchanged, so that the caller can report its message; a parser that returns `undefined` on invalid input discards it.

These exports are in the `/proposed` tier, and their shape may change in any release.
