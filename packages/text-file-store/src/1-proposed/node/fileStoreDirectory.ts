import type { Stats } from 'node:fs';
import { lstat, mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { isMissingPathError } from '@williamthorsen/toolbelt.errors/candidate';
import { writeAtomic } from '@williamthorsen/toolbelt.filesystem/candidate';

import type { StoredFileEntry } from '../FileStore.ts';

/**
 * The largest file, in bytes, that the store reads or writes.
 *
 * @internal
 */
export const MAX_STORED_FILE_BYTES = 1024 * 1024;

/**
 * Reports whether the store holds files of this name; the store also refuses every name that `isValidName` refuses.
 *
 * @internal
 */
export type AcceptsName = (name: string) => boolean;

/**
 * Reports whether the store can hold a file of this name: one that `acceptsName` accepts, that is not empty, that
 * does not start with `.`, and that contains neither a path separator nor NUL, so that it cannot reach outside the
 * directory.
 *
 * @internal
 */
export function isValidName(name: string, acceptsName: AcceptsName): boolean {
  return name !== '' && !name.startsWith('.') && !/[/\\\0]/.test(name) && acceptsName(name);
}

/**
 * Lists the regular files of the directory that the store accepts, newest first and then by name; a missing
 * directory lists as empty. A symlink, a subdirectory, and a dotfile are left out.
 *
 * @internal
 */
export async function listStoredFiles(directory: string, acceptsName: AcceptsName): Promise<StoredFileEntry[]> {
  let names: string[];
  try {
    const dirents = await readdir(directory, { withFileTypes: true });
    names = dirents
      .filter((dirent) => dirent.isFile() && isValidName(dirent.name, acceptsName))
      .map((dirent) => dirent.name);
  } catch (error) {
    if (isMissingPathError(error)) return [];
    throw error;
  }

  const files: Array<StoredFileEntry & { modifiedMs: number }> = [];
  for (const name of names) {
    try {
      const { mtime, mtimeMs } = await stat(path.join(directory, name));
      files.push({ name, modifiedAt: mtime.toISOString(), modifiedMs: mtimeMs });
    } catch (error) {
      // Skip a file removed between the listing and the stat.
      if (!isMissingPathError(error)) throw error;
    }
  }
  return files
    .toSorted((a, b) => b.modifiedMs - a.modifiedMs || compareNames(a.name, b.name))
    .map(({ name, modifiedAt }) => ({ name, modifiedAt }));
}

/**
 * Returns the text of a regular file of the directory, reporting a name that the store refuses as missing.
 *
 * @internal
 */
export async function readStoredFile(
  directory: string,
  name: string,
  acceptsName: AcceptsName,
): Promise<DirectoryRead> {
  if (!isValidName(name, acceptsName)) return { ok: false, reason: 'missing' };
  const filePath = path.join(directory, name);
  try {
    const stats = await lstat(filePath);
    if (!stats.isFile()) return { ok: false, reason: 'missing' };
    if (stats.size > MAX_STORED_FILE_BYTES) return { ok: false, reason: 'too-large' };
    return { ok: true, text: await readFile(filePath, 'utf8') };
  } catch (error) {
    if (isMissingPathError(error)) return { ok: false, reason: 'missing' };
    throw error;
  }
}

/**
 * Removes a regular file of the directory, leaving a symlink or a subdirectory in place; throws for a name that
 * `isValidName` refuses.
 *
 * @internal
 */
export async function removeStoredFile(
  directory: string,
  name: string,
  acceptsName: AcceptsName,
): Promise<DirectoryRemoval> {
  assertValidName(name, acceptsName);
  const filePath = path.join(directory, name);
  const existing = await findEntry(filePath);
  if (existing === undefined) return { ok: false, reason: 'missing' };
  if (!existing.isFile()) return { ok: false, reason: 'not-a-file' };
  try {
    await unlink(filePath);
  } catch (error) {
    if (isMissingPathError(error)) return { ok: false, reason: 'missing' };
    throw error;
  }
  return { ok: true };
}

/**
 * Writes the file, creating the directory when it is missing; throws for a name that `isValidName` refuses. Without
 * `replace`, the file is created exclusively and a name that exists is refused; with it, `writeAtomic` renames a new
 * file over the name, so that a reader never sees a partial file.
 *
 * @internal
 */
export async function writeStoredFile(
  directory: string,
  name: string,
  text: string,
  { acceptsName, replace }: { acceptsName: AcceptsName; replace: boolean },
): Promise<DirectoryWrite> {
  assertValidName(name, acceptsName);
  await mkdir(directory, { recursive: true });
  const filePath = path.join(directory, name);

  if (!replace) {
    // An atomic exclusive create needs a hard link, which some filesystems lack.
    try {
      await writeFile(filePath, text, { encoding: 'utf8', flag: 'wx' });
    } catch (error) {
      if (!hasErrorCode(error, 'EEXIST')) throw error;
      return { ok: false, reason: (await findEntry(filePath))?.isFile() === true ? 'exists' : 'not-a-file' };
    }
    return { ok: true, outcome: 'created' };
  }

  const existing = await findEntry(filePath);
  if (existing !== undefined && !existing.isFile()) return { ok: false, reason: 'not-a-file' };
  await writeAtomic(filePath, text);
  return { ok: true, outcome: existing === undefined ? 'created' : 'replaced' };
}

// region | Helpers
/** The text of a stored file, or why it is not returned. */
type DirectoryRead = { ok: true; text: string } | { ok: false; reason: 'missing' | 'too-large' };

/** Whether a removal removed the file, or why it did not. */
type DirectoryRemoval = { ok: true } | { ok: false; reason: 'missing' | 'not-a-file' };

/** Whether a write created or replaced the file, or why it did not write. */
type DirectoryWrite = { ok: true; outcome: 'created' | 'replaced' } | { ok: false; reason: 'exists' | 'not-a-file' };

/** Throws for a name that `isValidName` refuses, before the name is joined to the directory. */
function assertValidName(name: string, acceptsName: AcceptsName): void {
  if (!isValidName(name, acceptsName)) throw new Error(`The store does not accept the name ${name}.`);
}

/** Orders names as a person reads them, with runs of digits compared as numbers. */
function compareNames(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}

/** Returns the entry's own stats, without following a symlink, or `undefined` when the path does not exist. */
async function findEntry(filePath: string): Promise<Stats | undefined> {
  try {
    return await lstat(filePath);
  } catch (error) {
    if (isMissingPathError(error)) return undefined;
    throw error;
  }
}

/** Reports whether the error is a Node system error with the code. */
function hasErrorCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}
// endregion | Helpers
