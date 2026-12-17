<!-- readme-type: library -->

# @williamthorsen/toolbelt.text-file-store

A store of named text files, with Web Storage, HTTP, and memory backends, and a Node server for the HTTP protocol.

<!-- section:release-notes --><!-- /section:release-notes -->

## Installation

```sh
pnpm add @williamthorsen/toolbelt.text-file-store
```

Requires Node.js 24 or later.

## Usage

```ts
import { createWebStorageFileStore } from '@williamthorsen/toolbelt.text-file-store/proposed';

const store = createWebStorageFileStore(() => sessionStorage, 'my-app:files:');
await store.write('notes.md', '# Notes\n', { replace: false });
```

Every backend implements `FileStore`: `list`, `read`, `write`, and `remove`. Apart from `list`, which rejects, a method does not throw; it resolves to `{ ok: true }` or to `{ ok: false, reason }`, so a caller can tell a missing file from a name already held, a refused write, or a store out of reach.

All exports are in the `/proposed` tier, and their shape may change in any release. The Node server is exported from `/proposed/node`, so a browser bundle that imports `/proposed` does not reach `node:fs`; the [root README](../../README.md#maturity-tiers) states the rule.

## Backends

### Web Storage

`createWebStorageFileStore(storage, keyPrefix)` keeps each file under `{keyPrefix}{name}` of a storage area such as `sessionStorage` or `localStorage`. It reports a write past the area's quota as refused, and a browser that blocks storage as unavailable.

### HTTP

`createHttpFileStore(basePath, fetch?)` reads and writes the files that a server serves under `basePath`, a path on the page's origin or an absolute URL. The server implements this protocol:

| Request                                                                                                   | Success                             | Failure statuses that the client distinguishes |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------- |
| `GET {basePath}`                                                                                          | `{ files: [{ name, modifiedAt }] }` | any, as a rejection                            |
| `GET {basePath}/{name}`                                                                                   | `{ text }`                          | `404` missing                                  |
| `PUT {basePath}/{name}` with the text as a `text/plain; charset=utf-8` body, `?replace=true` to overwrite | any `2xx`                           | `409` exists; `400`, `413`, `422` refused      |
| `DELETE {basePath}/{name}`                                                                                | any `2xx`, such as `204`            | `404` missing; `400`, `409` refused            |

`{name}` is URI-encoded. A failure answers `{ problems: [{ path, message }] }`, whose messages the client returns. For `read`, `write`, and `remove`, any other failure, and a server out of reach, is unavailable.

#### Serving a directory

`createFileStoreHandler` implements the protocol for the regular files of one directory, as a Fetch handler that any server taking a `(request: Request) => Promise<Response>` can mount:

```ts
import { createFileStoreHandler } from '@williamthorsen/toolbelt.text-file-store/proposed/node';

const handler = createFileStoreHandler({ directory: '/srv/notes', basePath: '/api/files', authorize: () => true });
```

- `directory`: The absolute directory that holds the files.
- `basePath`: The path under which the handler serves them, such as `/api/files`. It is a path rather than a URL, so it matches the path part of the `basePath` that `createHttpFileStore` takes.
- `authorize`: Required. A predicate on the request; a refused request is answered `403`.
- `acceptsName`: Optional. A predicate on a file's name; a refused name is answered `400`. Every name that is empty, starts with `.`, or contains `/`, `\`, or NUL is refused regardless.
- `validate`: Optional. Returns the problems with a write's name and text; a write with any is answered `422` with them, and the directory is left unchanged.

A replacement is atomic, and a file or a body past 1 MiB is answered `413`; the cap is not configurable. The handler's doc comment lists every status.

### Memory

`createMemoryFileStore(files?)` holds the files in memory, the last one given the newest, with a clock that does not depend on the system's. `add` stores a file directly, and setting `isUnreachable` makes every method report the store as out of reach, which suits a test of a caller's failure handling.
