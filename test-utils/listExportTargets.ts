import { listStringLeaves } from './listStringLeaves.ts';
import { readManifest } from './readManifest.ts';

const EXPORT_TARGET_PATTERN = /^\.\/dist\/esm\/(?<tier>[^/]+)(?:\/(?<node>node))?\/index\.js$/;

/**
 * Reads a package's `exports` map, pairing each target with the maturity tier named by its path and the tier's entry
 * point that it names: `main` for the tier's own index, `node` for the index of its Node-only API. A target naming no
 * tier pairs with `undefined` for both, which lets a caller tell an unrecognized entry point from a missing one.
 */
export function listExportTargets(packageDirectory: string): ExportTarget[] {
  return listStringLeaves(readManifest(packageDirectory)['exports']).map((target) => {
    const groups = EXPORT_TARGET_PATTERN.exec(target)?.groups;
    const tier = groups?.['tier'];
    if (tier === undefined) return { target, tier, entry: undefined };
    return { target, tier, entry: groups?.['node'] === undefined ? 'main' : 'node' };
  });
}

/** A target declared by an `exports` map, and the maturity tier and the tier's entry point named by its path. */
export interface ExportTarget {
  readonly target: string;
  readonly tier: string | undefined;
  readonly entry: TierEntry | undefined;
}

/** A tier's entry point: its own index, or the index of its Node-only API in the tier's `node/` directory. */
export type TierEntry = 'main' | 'node';
