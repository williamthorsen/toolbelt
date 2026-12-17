import type { StoreProblem } from '../FileStore.ts';
import {
  type AcceptsName,
  isValidName,
  listStoredFiles,
  MAX_STORED_FILE_BYTES,
  readStoredFile,
  removeStoredFile,
  writeStoredFile,
} from './fileStoreDirectory.ts';

/** How the handler serves a directory as a store of files. */
export interface FileStoreHandlerOptions {
  /** The absolute directory that holds the files. */
  readonly directory: string;
  /** The path of the store's resource, such as `/api/files`; a trailing `/` is ignored. */
  readonly basePath: string;
  /** Reports whether the handler may serve the request; a refused request is answered `403`. */
  readonly authorize: (request: Request) => boolean | Promise<boolean>;
  /** Reports whether the store holds files of this name; every name is accepted when it is omitted. */
  readonly acceptsName?: (name: string) => boolean;
  /** Returns the problems that refuse a write of the text under the name; an empty list allows it. */
  readonly validate?: (name: string, text: string) => StoreProblem[];
}

/**
 * Creates a Fetch handler that serves the regular files of a directory under `basePath`, implementing the protocol
 * that `createHttpFileStore` reads: `GET {basePath}` answers `{ files: [{ name, modifiedAt }] }`, newest first;
 * `GET {basePath}/{name}` answers `{ text }`; `PUT {basePath}/{name}` writes the body as the file, answering `201`
 * or, when `?replace=true` replaced a file, `200`, with `{ name }`; and `DELETE {basePath}/{name}` removes the file,
 * answering `204` without a body. A replacement is atomic, and a write is validated before the directory is touched.
 *
 * Every error body is `{ problems }`: `400` for a name that the store refuses or a path below a name, `403` for a
 * request that `authorize` refuses, `404` for a file that is not stored or a path outside `basePath`, `405` for a
 * method that the path does not serve, `409` for a name that exists without `replace` or that is not a regular file,
 * `413` for a body or a file past 1 MiB, `422` for a body that is not UTF-8 or that `validate` refuses, and `500`,
 * with a message that does not disclose the cause, for a filesystem or an `authorize` that fails.
 *
 * Besides any name that `acceptsName` refuses, the store refuses a name that is empty, starts with `.`, or contains
 * `/`, `\`, or NUL. The 1 MiB cap is not configurable.
 *
 * @category File store
 * @stage proposed
 */
export function createFileStoreHandler(options: FileStoreHandlerOptions): (request: Request) => Promise<Response> {
  const settings: HandlerSettings = {
    directory: options.directory,
    basePath: options.basePath.replace(/\/+$/, ''),
    acceptsName: options.acceptsName ?? acceptEveryName,
    validate: options.validate ?? findNoProblems,
  };
  return async (request) => {
    try {
      if (!(await options.authorize(request))) return respondWithProblem(403, 'The store refused the request.');
      return await route(request, settings);
    } catch {
      return respondWithProblem(500, 'The store failed to answer the request.');
    }
  };
}

// region | Helpers
/** The options that the routes read, with defaults applied. */
interface HandlerSettings {
  readonly directory: string;
  readonly basePath: string;
  readonly acceptsName: AcceptsName;
  readonly validate: (name: string, text: string) => StoreProblem[];
}

/** Accepts every name. */
function acceptEveryName(): boolean {
  return true;
}

/** Returns the body as text, or `undefined` when its bytes are not UTF-8; a byte-order mark is dropped. */
function decodeUtf8(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** Finds no problems in any write. */
function findNoProblems(): StoreProblem[] {
  return [];
}

/** Reads a body of at most `MAX_STORED_FILE_BYTES`, or returns `undefined` when it is longer. */
async function readBoundedBody(request: Request): Promise<Uint8Array | undefined> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_STORED_FILE_BYTES) return undefined;
  if (request.body === null) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let length = 0;
  const reader = request.body.getReader();
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    // Node types a request body's chunks as `any`, though a Fetch body always yields bytes.
    const chunk: unknown = read.value;
    if (!(chunk instanceof Uint8Array)) throw new TypeError('The request body is not a byte stream.');
    length += chunk.byteLength;
    if (length > MAX_STORED_FILE_BYTES) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(chunk);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/** Answers `405` with one problem and the `Allow` header that RFC 9110 requires of it. */
function respondWithMethodNotAllowed(allowed: string, message: string): Response {
  return Response.json({ problems: [{ path: '', message }] }, { status: 405, headers: { allow: allowed } });
}

/** Answers with one problem, which does not name a path. */
function respondWithProblem(status: number, message: string): Response {
  return respondWithProblems(status, [{ path: '', message }]);
}

/** Answers with a `{ problems }` body. */
function respondWithProblems(status: number, problems: StoreProblem[]): Response {
  return Response.json({ problems }, { status });
}

/** Answers a request that `authorize` allowed, by its path and method. */
async function route(request: Request, settings: HandlerSettings): Promise<Response> {
  const { basePath } = settings;
  const url = new URL(request.url);
  const { pathname } = url;
  if (pathname === basePath || pathname === `${basePath}/`) {
    if (request.method !== 'GET') {
      return respondWithMethodNotAllowed('GET', `The store's list does not serve ${request.method}.`);
    }
    return Response.json({ files: await listStoredFiles(settings.directory, settings.acceptsName) });
  }
  if (!pathname.startsWith(`${basePath}/`)) return respondWithProblem(404, `The store does not serve ${pathname}.`);

  const segment = pathname.slice(basePath.length + 1);
  if (segment.includes('/')) return respondWithProblem(400, 'A stored file’s path has one segment below the store.');
  let name: string;
  try {
    name = decodeURIComponent(segment);
  } catch {
    return respondWithProblem(400, `${segment} is not a valid encoded name.`);
  }
  if (!isValidName(name, settings.acceptsName)) return respondWithProblem(400, `The store does not accept ${name}.`);

  switch (request.method) {
    case 'GET':
      return serveRead(name, settings);
    case 'PUT':
      return serveWrite(request, name, url.searchParams.get('replace') === 'true', settings);
    case 'DELETE':
      return serveRemoval(name, settings);
    default:
      return respondWithMethodNotAllowed('GET, PUT, DELETE', `A stored file does not serve ${request.method}.`);
  }
}

/** Answers a read of a stored file. */
async function serveRead(name: string, settings: HandlerSettings): Promise<Response> {
  const read = await readStoredFile(settings.directory, name, settings.acceptsName);
  if (read.ok) return Response.json({ text: read.text });
  return read.reason === 'too-large'
    ? respondWithProblem(413, `${name} is larger than 1 MiB.`)
    : respondWithProblem(404, `The store does not hold ${name}.`);
}

/** Answers a removal of a stored file. */
async function serveRemoval(name: string, settings: HandlerSettings): Promise<Response> {
  const removal = await removeStoredFile(settings.directory, name, settings.acceptsName);
  if (removal.ok) return new Response(null, { status: 204 });
  return removal.reason === 'missing'
    ? respondWithProblem(404, `The store does not hold ${name}.`)
    : respondWithProblem(409, `${name} in the store is not a regular file.`);
}

/** Validates the body and writes it as the file, unless the file exists and `replace` is false. */
async function serveWrite(
  request: Request,
  name: string,
  replace: boolean,
  settings: HandlerSettings,
): Promise<Response> {
  const bytes = await readBoundedBody(request);
  if (bytes === undefined) return respondWithProblem(413, `The body for ${name} is larger than 1 MiB.`);
  const text = decodeUtf8(bytes);
  if (text === undefined) return respondWithProblem(422, `The body for ${name} is not UTF-8 text.`);
  const problems = settings.validate(name, text);
  if (problems.length > 0) return respondWithProblems(422, problems);

  const write = await writeStoredFile(settings.directory, name, text, { acceptsName: settings.acceptsName, replace });
  if (write.ok) return Response.json({ name }, { status: write.outcome === 'created' ? 201 : 200 });
  return respondWithProblem(
    409,
    write.reason === 'exists'
      ? `The store already holds ${name}; replace it to overwrite it.`
      : `${name} in the store is not a regular file.`,
  );
}
// endregion | Helpers
