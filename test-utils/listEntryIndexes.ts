import fs from 'node:fs';
import path from 'node:path';

import { listExportTargets } from './listExportTargets.ts';

/**
 * Lists the source index of every tier entry point that a package's `exports` map names and that exists on disk:
 * `src/{tier}/index.ts` for a tier's own entry, `src/{tier}/node/index.ts` for its Node-only entry. These are the
 * roots from which a consumer can import the package's modules.
 */
export function listEntryIndexes(packageDirectory: string): string[] {
  const indexes = new Set<string>();

  for (const { entry, tier } of listExportTargets(packageDirectory)) {
    if (tier === undefined || entry === undefined) continue;

    const segments = entry === 'node' ? [tier, 'node', 'index.ts'] : [tier, 'index.ts'];
    indexes.add(path.join(packageDirectory, 'src', ...segments));
  }

  return [...indexes].filter((indexPath) => fs.existsSync(indexPath)).toSorted((a, b) => a.localeCompare(b));
}
