import fs from 'node:fs';

import { createTempTree, type TempTree } from '@williamthorsen/toolbelt.testing/candidate';
import { describe, expect, it } from 'vitest';

import { createHttpFileStore } from '../../createHttpFileStore.ts';
import { createFileStoreHandler, type FileStoreHandlerOptions } from '../createFileStoreHandler.ts';

const CAP = 1024 * 1024;

describe(createFileStoreHandler, () => {
  describe('the list', () => {
    it('answers the regular files newest first, with or without a trailing slash', async () => {
      using tree = createTempTree({ 'store/old.md': 'a', 'store/new.md': 'b', 'store/.hidden': 'c', 'store/sub/': '' });
      fs.utimesSync(tree.resolve('store/old.md'), 1000, 1000);
      fs.utimesSync(tree.resolve('store/new.md'), 2000, 2000);
      tree.symlink('store/link.md', tree.resolve('store/new.md'));
      const handler = createHandler(tree);

      for (const path of ['/api/files', '/api/files/']) {
        const response = await handler(request(path));
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain('application/json');
        await expect(response.json()).resolves.toStrictEqual({
          files: [
            { name: 'new.md', modifiedAt: new Date(2_000_000).toISOString() },
            { name: 'old.md', modifiedAt: new Date(1_000_000).toISOString() },
          ],
        });
      }
    });

    it('lists a missing directory as empty, and leaves out names that acceptsName refuses', async () => {
      using tree = createTempTree({ 'store/a.md': '', 'store/b.txt': '' });

      await expect(
        readJson(createHandler(tree, { directory: tree.resolve('absent') })(request('/api/files'))),
      ).resolves.toStrictEqual({ status: 200, body: { files: [] } });
      const accepted = createHandler(tree, { acceptsName: (name) => name.endsWith('.md') });
      const { body } = await readJson(accepted(request('/api/files')));
      expect(body).toMatchObject({ files: [{ name: 'a.md' }] });
    });

    it('ignores a trailing slash on basePath', async () => {
      using tree = createTempTree({ 'store/a.md': 'A' });
      const handler = createHandler(tree, { basePath: '/api/files/' });

      await expect(readJson(handler(request('/api/files/a.md')))).resolves.toStrictEqual({
        status: 200,
        body: { text: 'A' },
      });
    });

    it('refuses a method other than GET with 405 and an Allow header', async () => {
      using tree = createTempTree({ 'store/': '' });

      const response = await createHandler(tree)(request('/api/files', { method: 'POST' }));

      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('GET');
    });
  });

  describe('a read', () => {
    it('answers a stored file’s text by its encoded name', async () => {
      using tree = createTempTree({ 'store/a b.md': '# A\n' });

      await expect(readJson(createHandler(tree)(request('/api/files/a%20b.md')))).resolves.toStrictEqual({
        status: 200,
        body: { text: '# A\n' },
      });
    });

    it('answers 404 for a file that is not stored or is not a regular file, and 413 for one past the cap', async () => {
      using tree = createTempTree({ 'store/big.md': 'x'.repeat(CAP + 1), 'store/sub/': '', 'outside.md': 'secret' });
      tree.symlink('store/link.md', tree.resolve('outside.md'));
      const handler = createHandler(tree);

      expect((await handler(request('/api/files/absent.md'))).status).toBe(404);
      expect((await handler(request('/api/files/sub'))).status).toBe(404);
      expect((await handler(request('/api/files/link.md'))).status).toBe(404);
      const tooLarge = await readJson(handler(request('/api/files/big.md')));
      expect(tooLarge.status).toBe(413);
      expect(tooLarge.body).toMatchObject({ problems: [{ path: '' }] });
    });

    it('refuses with 400 a name that the store refuses, a path below a name, and a malformed escape', async () => {
      using tree = createTempTree({ 'store/a.txt': '' });
      const handler = createHandler(tree, { acceptsName: (name) => name !== 'a.txt' });

      for (const path of [
        '/api/files/a.txt',
        '/api/files/.env',
        '/api/files/a%2Fb',
        '/api/files/a%5Cb',
        '/api/files/a%00b',
        '/api/files/a/b',
        '/api/files/%E0%A4%A',
      ]) {
        expect((await handler(request(path))).status, path).toBe(400);
      }
    });

    it('answers 404 for a path outside basePath', async () => {
      using tree = createTempTree({ 'store/': '' });

      expect((await createHandler(tree)(request('/api/other'))).status).toBe(404);
      expect((await createHandler(tree)(request('/api/filesx'))).status).toBe(404);
    });

    it('answers 405 with an Allow header for a method that a stored file does not serve', async () => {
      using tree = createTempTree({ 'store/a.md': '' });

      const response = await createHandler(tree)(request('/api/files/a.md', { method: 'POST' }));

      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('GET, PUT, DELETE');
    });
  });

  describe('a write', () => {
    it('creates a file with 201, and refuses to overwrite it without replace', async () => {
      using tree = createTempTree({});
      const handler = createHandler(tree);

      await expect(readJson(handler(put('/api/files/a.md', 'first')))).resolves.toStrictEqual({
        status: 201,
        body: { name: 'a.md' },
      });
      const refused = await readJson(handler(put('/api/files/a.md', 'second')));
      expect(refused.status).toBe(409);
      expect(refused.body).toMatchObject({ problems: [{ path: '' }] });
      expect(tree.read('store/a.md')).toBe('first');
    });

    it('replaces a file with 200 under replace=true, and treats any other value as no replace', async () => {
      using tree = createTempTree({ 'store/a.md': 'old' });
      const handler = createHandler(tree);

      expect((await handler(put('/api/files/a.md?replace=1', 'new'))).status).toBe(409);
      await expect(readJson(handler(put('/api/files/a.md?replace=true', 'new')))).resolves.toStrictEqual({
        status: 200,
        body: { name: 'a.md' },
      });
      expect(tree.read('store/a.md')).toBe('new');
    });

    it('replaces a file atomically, renaming a new file over the name', async () => {
      using tree = createTempTree({ 'store/a.md': 'old' });
      // A hard link keeps the old inode, which an in-place truncation would rewrite.
      fs.linkSync(tree.resolve('store/a.md'), tree.resolve('kept.md'));

      expect((await createHandler(tree)(put('/api/files/a.md?replace=true', 'new'))).status).toBe(200);
      expect(tree.read('store/a.md')).toBe('new');
      expect(tree.read('kept.md')).toBe('old');
      expect(tree.list('store')).toStrictEqual(['a.md']);
    });

    it('creates a file with 201 when replace=true names one that is not stored', async () => {
      using tree = createTempTree({});

      expect((await createHandler(tree)(put('/api/files/a.md?replace=true', 'new'))).status).toBe(201);
      expect(tree.read('store/a.md')).toBe('new');
    });

    it('answers 409 for a name whose entry is not a regular file, with or without replace', async () => {
      using tree = createTempTree({ 'store/sub/': '' });
      const handler = createHandler(tree);

      expect((await handler(put('/api/files/sub', 'x'))).status).toBe(409);
      expect((await handler(put('/api/files/sub?replace=true', 'x'))).status).toBe(409);
      expect(fs.statSync(tree.resolve('store/sub')).isDirectory()).toBe(true);
    });

    it('refuses a body that validate refuses with 422 and its problems, without touching the directory', async () => {
      using tree = createTempTree({});
      const problems = [{ path: 'title', message: 'A title is required.' }];
      const handler = createHandler(tree, { validate: (_name, text) => (text === '' ? problems : []) });

      await expect(readJson(handler(put('/api/files/a.md', '')))).resolves.toStrictEqual({
        status: 422,
        body: { problems },
      });
      expect(tree.exists('store')).toBe(false);
    });

    it('refuses a body that is not UTF-8 with 422, and drops a byte-order mark', async () => {
      using tree = createTempTree({});
      const handler = createHandler(tree);

      expect((await handler(put('/api/files/bad.md', new Uint8Array([0xff, 0xfe, 0x00])))).status).toBe(422);
      expect(tree.exists('store/bad.md')).toBe(false);
      const withMark = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('text')]);
      expect((await handler(put('/api/files/marked.md', withMark))).status).toBe(201);
      expect(tree.read('store/marked.md')).toBe('text');
    });

    it('refuses a body past the cap with 413, whether or not it declares its length', async () => {
      using tree = createTempTree({});
      const handler = createHandler(tree);
      const declared = new Request('http://localhost/api/files/a.md', {
        method: 'PUT',
        headers: { 'content-length': String(CAP + 1) },
        body: 'x',
      });
      const undeclared = new Request('http://localhost/api/files/b.md', {
        method: 'PUT',
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(CAP));
            controller.enqueue(new Uint8Array(1));
            controller.close();
          },
        }),
        duplex: 'half',
      });

      expect((await handler(declared)).status).toBe(413);
      expect((await handler(undeclared)).status).toBe(413);
      expect(tree.exists('store')).toBe(false);
    });

    it('does not write a file for a name that reaches outside the directory', async () => {
      // The URL parser resolves a literal or an encoded `..` segment, which then falls outside `basePath`.
      using tree = createTempTree({});
      const handler = createHandler(tree);

      for (const path of ['/api/files/..', '/api/files/%2E%2E%2Fescape.md', '/api/files/..%5Cescape.md']) {
        expect((await handler(put(`${path}?replace=true`, 'x'))).status, path).toBeGreaterThanOrEqual(400);
      }
      expect(tree.listFiles()).toStrictEqual([]);
    });
  });

  describe('a removal', () => {
    it('removes a stored file with 204 and an empty body', async () => {
      using tree = createTempTree({ 'store/a.md': '' });

      const response = await createHandler(tree)(request('/api/files/a.md', { method: 'DELETE' }));

      expect(response.status).toBe(204);
      await expect(response.text()).resolves.toBe('');
      expect(tree.exists('store/a.md')).toBe(false);
    });

    it('answers 404 for a file that is not stored', async () => {
      using tree = createTempTree({ 'store/': '' });

      expect((await createHandler(tree)(request('/api/files/a.md', { method: 'DELETE' }))).status).toBe(404);
    });

    it('refuses a name that the store does not accept with 400, without removing anything', async () => {
      using tree = createTempTree({ 'store/.keep': '', 'store/a.txt': '' });
      const handler = createHandler(tree, { acceptsName: (name) => name.endsWith('.md') });

      expect((await handler(request('/api/files/.keep', { method: 'DELETE' }))).status).toBe(400);
      expect((await handler(request('/api/files/a.txt', { method: 'DELETE' }))).status).toBe(400);
      expect(tree.list('store')).toStrictEqual(['.keep', 'a.txt']);
    });

    it('answers 409 for a name whose entry is not a regular file, and leaves it in place', async () => {
      using tree = createTempTree({ 'store/sub/': '', 'outside.md': '' });
      tree.symlink('store/link.md', tree.resolve('outside.md'));
      const handler = createHandler(tree);

      expect((await handler(request('/api/files/sub', { method: 'DELETE' }))).status).toBe(409);
      expect((await handler(request('/api/files/link.md', { method: 'DELETE' }))).status).toBe(409);
      expect(tree.list('store')).toStrictEqual(['link.md', 'sub']);
    });
  });

  describe('authorization', () => {
    it('refuses every request that authorize refuses with 403, without touching the directory', async () => {
      using tree = createTempTree({ 'store/a.md': 'A' });
      const handler = createHandler(tree, { authorize: () => Promise.resolve(false) });

      for (const init of [
        request('/api/files'),
        put('/api/files/b.md', 'B'),
        request('/api/files/a.md', { method: 'DELETE' }),
      ]) {
        const response = await readJson(handler(init));
        expect(response.status).toBe(403);
        expect(response.body).toMatchObject({ problems: [{ path: '' }] });
      }
      expect(tree.list('store')).toStrictEqual(['a.md']);
    });

    it('answers 500 without disclosing the cause when authorize or the filesystem fails', async () => {
      using tree = createTempTree({ store: 'a file where the directory belongs' });
      const failing = createHandler(tree, {
        authorize: () => {
          throw new Error(`Refused at ${tree.dir}.`);
        },
      });

      for (const response of [
        await readJson(failing(request('/api/files'))),
        await readJson(createHandler(tree)(put('/api/files/a.md', 'A'))),
      ]) {
        expect(response.status).toBe(500);
        expect(JSON.stringify(response.body)).not.toContain(tree.dir);
      }
    });
  });

  describe('with createHttpFileStore', () => {
    it('round-trips list, read, write, and remove', async () => {
      using tree = createTempTree({});
      const handler = createHandler(tree);
      const store = createHttpFileStore('/api/files', (input, init) =>
        handler(new Request(new URL(input instanceof Request ? input.url : input, 'http://localhost'), init)),
      );

      await expect(store.write('a.md', 'first', { replace: false })).resolves.toStrictEqual({ ok: true });
      await expect(store.write('a.md', 'second', { replace: false })).resolves.toMatchObject({
        ok: false,
        reason: 'exists',
      });
      await expect(store.write('a.md', 'second', { replace: true })).resolves.toStrictEqual({ ok: true });
      await expect(store.write('.a.md', 'x', { replace: false })).resolves.toMatchObject({
        ok: false,
        reason: 'refused',
      });
      await expect(store.read('a.md')).resolves.toStrictEqual({ ok: true, text: 'second' });
      await expect(store.list()).resolves.toMatchObject([{ name: 'a.md' }]);
      await expect(store.remove('a.md')).resolves.toStrictEqual({ ok: true });
      await expect(store.read('a.md')).resolves.toMatchObject({ ok: false, reason: 'missing' });
      await expect(store.remove('a.md')).resolves.toMatchObject({ ok: false, reason: 'missing' });
      await expect(store.list()).resolves.toStrictEqual([]);
    });
  });
});

// region | Helpers
/** Creates a handler for the tree's `store/` directory under `/api/files`, which authorizes every request. */
function createHandler(
  tree: TempTree,
  overrides: Partial<FileStoreHandlerOptions> = {},
): (request: Request) => Promise<Response> {
  return createFileStoreHandler({
    directory: tree.resolve('store'),
    basePath: '/api/files',
    authorize: () => true,
    ...overrides,
  });
}

/** Builds a `PUT` of the body to the path. */
function put(path: string, body: string | Uint8Array): Request {
  return request(path, { method: 'PUT', body });
}

/** Returns the response's status and JSON body. */
async function readJson(pending: Promise<Response>): Promise<{ status: number; body: unknown }> {
  const response = await pending;
  return { status: response.status, body: await response.json() };
}

/** Builds a request to the path on a local origin. */
function request(path: string, init?: RequestInit): Request {
  return new Request(`http://localhost${path}`, init);
}
// endregion | Helpers
