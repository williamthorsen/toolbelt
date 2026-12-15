<!-- readme-type: library -->

# @williamthorsen/toolbelt.errors

Utilities for working with errors: describing what was thrown, converting it to an `Error`, and adding context to it.

<!-- section:release-notes --><!-- /section:release-notes -->

## Installation

```sh
pnpm add @williamthorsen/toolbelt.errors
```

## Runtime requirements

No export depends on a `node:` builtin or any other host API, so every export runs under Node.js 24 or later, Bun, Deno, browsers, and edge runtimes alike.

`describeError` and `isError` are release tier, imported from the package root. `chainError`, `assertIsError`, `isMissingPathError`, and `toError` are candidate tier: imported from `@williamthorsen/toolbelt.errors/candidate` rather than the package root, and subject to change.

## `describeError`

```ts
describeError(error: unknown): string;
```

Returns an `Error`'s message, and the stringified value for anything else. A `catch` binding is `unknown` and need not be an `Error` at all, so reporting what was caught otherwise means rewriting the same extraction in every project.

```ts
import { describeError } from '@williamthorsen/toolbelt.errors';

try {
  readConfig();
} catch (error) {
  console.error(`Could not read the config: ${describeError(error)}`);
}
```

`describeError` describes an `Error` with no message by its stringification rather than as the empty string: A composed message never ends at a bare colon. That is `Error` for a plain one, and the class's own `name` when a subclass assigns one:

```ts
describeError(new Error()); // 'Error'
```

`describeError` never throws. When `String` cannot convert a value, as with a null-prototype object, a `toString` that throws, or a `message` accessor that throws, it describes the value by its object tag, such as `[object Object]`, as `String` describes any ordinary object. Only a value whose tag cannot be read either, such as a `Proxy` whose traps throw, is described as `[unstringifiable value]`. The `unknown` parameter is a promise to accept any value, and a describer that fails inside a `catch` block discards the very error that it was called to report.

An `Error` whose `message` is not a string is stringified rather than returned as-is, so the declared `string` return holds for every input.

## `chainError`

```ts
chainError(message: string, cause: unknown): Error;
```

Returns an `Error` prefixing `message` to a description of `cause`, and containing `cause` itself as its `cause` property.

```ts
import { chainError } from '@williamthorsen/toolbelt.errors/candidate';

try {
  readConfig();
} catch (error) {
  throw chainError('Could not read the config', error);
}
// Error: Could not read the config: ENOENT: no such file or directory
```

`chainError` attaches the cause whatever its type, which makes the chain inspectable rather than merely readable: A handler further up can examine what was actually thrown instead of parsing the text describing it.

When the runtime implements `Error.captureStackTrace` (Node.js, Deno, Bun, and Chromium), this function's own frame is dropped from the stack, leaving the throwing call site on top. Elsewhere the stack is unmodified.

## `toError`

```ts
toError(value: unknown): Error;
```

Returns an `Error` unchanged, and wraps any other value in an `Error` whose message is `describeError(value)`. A `catch` binding is `unknown`, while a rejected promise or an `error` field usually needs an `Error`.

```ts
import { toError } from '@williamthorsen/toolbelt.errors/candidate';

try {
  await readConfig();
} catch (error) {
  setState({ error: toError(error) });
}
```

`toError` differs from the hand-rolled `value instanceof Error ? value : new Error(String(value))` in three ways:

- It returns an `Error` from another realm (a worker, an iframe, or a `vm` context) unchanged, where `instanceof Error` reports false and the hand-rolled version wraps it.
- The wrapper's `cause` is the original value, so a handler further up can still inspect what was actually thrown.
- It never throws. A value that `String` cannot convert gets the message that `describeError` gives it.

When the runtime implements `Error.captureStackTrace` (Node.js, Deno, Bun, and Chromium), this function's own frame is dropped from the stack, leaving the throwing call site on top. Elsewhere the stack is unmodified.

## `isError` and `assertIsError`

```ts
isError(error: unknown): error is Error;
assertIsError(error: unknown): asserts error is Error;
```

The guard and the assertion for one narrowing. `isError` reports whether a value is an `Error`; `assertIsError` narrows a caught value in place, and throws when it cannot.

Both recognize an `Error` crossing a realm boundary -- from a worker, an iframe, or a `vm` context -- which `instanceof Error` reports as false because the realms have separate prototype chains. Both also recognize a `DOMException`, `AbortError` and `QuotaExceededError` among them, which an object-tag test alone would miss.

```ts
import { assertIsError } from '@williamthorsen/toolbelt.errors/candidate';

try {
  readConfig();
} catch (error) {
  assertIsError(error);
  console.error(error.message);
}
```

`assertIsError` rethrows the value itself rather than a diagnostic of its own, so an outer handler receives a thrown string as that string, still available to a handler that knows what to do with it.

## `isMissingPathError`

```ts
isMissingPathError(error: unknown): error is { readonly code: 'ENOENT' | 'ENOTDIR' };
```

Reports whether a caught value means that a path is not there, so that a probe can treat absence as a result and still surface every other failure. It accepts `ENOTDIR` as well as `ENOENT`, which a probe below a regular file raises; a caller that tests `ENOENT` alone today treats that case as absent once it adopts the predicate.

```ts
import { isMissingPathError } from '@williamthorsen/toolbelt.errors/candidate';

try {
  return fs.readFileSync(configPath, 'utf8');
} catch (error) {
  if (isMissingPathError(error)) return undefined;
  throw error;
}
```

## Adoption checks

The package includes a ReadyUp kit. A project that installs it can ask how far its adoption got:

```sh
rdy run --sources
```

The kit reads the project's tracked sources and reports every `instanceof Error` in them, and every test of an error's `code` against `ENOENT` or `ENOTDIR`, each named by what it is doing and counted against the calls that the project already makes into this package. The kit reports a hand-rolled description or missing-path predicate at `warn`, and a narrowing, a hand-rolled coercion, or an inline missing-path test at `recommend`; it reports nothing at `error`, because none of it breaks the package.

The kit reports a function whose whole body re-implements `describeError` or `isMissingPathError` once, naming the function, since one import replaces the whole helper rather than a single expression.

A test of one code alone is reported under `no-partial-missing-path-test`, apart from a test of both: `isMissingPathError` treats `ENOENT` and `ENOTDIR` alike, so adopting it there also treats the other code as a missing path. A site that tests one code on purpose takes a pragma naming that check.

Bootstrap wrappers under `bin/` are exempt: Such a wrapper imports only builtins so that its build-first message survives an incomplete install, and importing this package there would replace that message with a module-resolution failure. Tests are exempt too, since they construct error shapes deliberately. A source declared generated or vendored by the project in its own `.gitattributes`, under `linguist-generated` or `linguist-vendored`, is exempt as well: The sweep drops it before the kit sees it, so committed bundler output yields no advice that anyone could act on. Because the sweep is readyup's, this holds on readyup 0.35.0 or later.

A reviewed site is silenced by an `rdy-ignore` pragma on its own line, or `rdy-ignore-next-line` on the line above. A pragma naming a check's id suppresses that check alone; with no id it covers every check on the line. A failed check prints its id ahead of its fraction, which is the form to write:

```ts
// rdy-ignore-next-line toolbelt.errors/no-instanceof-error -- the value is constructed in this module
if (error instanceof Error) throw error;
```

Add the package to `.config/readyup.config.ts` to include it in a routine sweep, a spelling that readyup 0.40.0 or later reads:

```ts
export default defineRdyConfig({
  sources: ['npm:@williamthorsen/toolbelt.errors'],
});
```
