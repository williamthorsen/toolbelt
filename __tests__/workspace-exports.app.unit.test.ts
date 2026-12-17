import fs from 'node:fs';
import path from 'node:path';

import { findMonorepoRoot, getWorkspacePackageDirs } from '@williamthorsen/nmr/workspace';
import { describe, expect, it } from 'vitest';

import { createTempDir } from '../test-utils/createTempDir.ts';
import { hasSourceFile } from '../test-utils/hasSourceFile.ts';
import { listExportTargets } from '../test-utils/listExportTargets.ts';
import { STRAWMAN_TIER, TIER_DIR_PATTERN } from '../test-utils/tier-dirs.ts';

const PACKAGE_MANIFEST = JSON.stringify({
  exports: { './candidate': { import: './dist/esm/3-candidate/index.js' } },
  name: 'fixture',
});
const NODE_ENTRY_MANIFEST = JSON.stringify({
  exports: {
    './candidate': { import: './dist/esm/3-candidate/index.js' },
    './candidate/node': { import: './dist/esm/3-candidate/node/index.js' },
  },
  name: 'fixture',
});
const WORKSPACE_MANIFEST = "packages:\n  - 'packages/*'\n";

describe('Workspace exports', () => {
  it('every export target resolves to a maturity tier holding an index module', () => {
    const { danglingTargets, targetCount } = auditWorkspaceExports(findMonorepoRoot());

    expect(danglingTargets).toStrictEqual([]);
    expect(targetCount).toBeGreaterThan(0);
  });

  it('every maturity tier but the strawman is reachable through an export subpath', () => {
    const { tierCount, unexportedTiers } = auditWorkspaceExports(findMonorepoRoot());

    expect(unexportedTiers).toStrictEqual([]);
    expect(tierCount).toBeGreaterThan(0);
  });

  it('counts no tier for a directory holding no source file', () => {
    using tree = createTempDir({
      'packages/fixture/package.json': PACKAGE_MANIFEST,
      'packages/fixture/src/2-draft/': '',
      'packages/fixture/src/3-candidate/index.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { tierCount, unexportedTiers } = auditWorkspaceExports(tree.dir);

    expect(unexportedTiers).toStrictEqual([]);
    expect(tierCount).toBe(1);
  });

  it('reports a populated tier without an export subpath', () => {
    using tree = createTempDir({
      'packages/fixture/package.json': PACKAGE_MANIFEST,
      'packages/fixture/src/2-draft/index.ts': '',
      'packages/fixture/src/3-candidate/index.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { tierCount, unexportedTiers } = auditWorkspaceExports(tree.dir);

    expect(unexportedTiers).toStrictEqual(['packages/fixture: src/2-draft has no export subpath']);
    expect(tierCount).toBe(2);
  });

  it("accepts a tier's Node entry index that an export subpath names", () => {
    using tree = createTempDir({
      'packages/fixture/package.json': NODE_ENTRY_MANIFEST,
      'packages/fixture/src/3-candidate/index.ts': '',
      'packages/fixture/src/3-candidate/node/index.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { danglingTargets, targetCount, unexportedTiers } = auditWorkspaceExports(tree.dir);

    expect(danglingTargets).toStrictEqual([]);
    expect(unexportedTiers).toStrictEqual([]);
    expect(targetCount).toBe(2);
  });

  it("reports a tier's Node entry index without an export subpath", () => {
    using tree = createTempDir({
      'packages/fixture/package.json': PACKAGE_MANIFEST,
      'packages/fixture/src/3-candidate/index.ts': '',
      'packages/fixture/src/3-candidate/node/index.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { unexportedTiers } = auditWorkspaceExports(tree.dir);

    expect(unexportedTiers).toStrictEqual(['packages/fixture: src/3-candidate/node/index.ts has no export subpath']);
  });

  it('reports a Node export target whose entry index is absent', () => {
    using tree = createTempDir({
      'packages/fixture/package.json': NODE_ENTRY_MANIFEST,
      'packages/fixture/src/3-candidate/index.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { danglingTargets } = auditWorkspaceExports(tree.dir);

    expect(danglingTargets).toStrictEqual([
      'packages/fixture: ./dist/esm/3-candidate/node/index.js has no src/3-candidate/node/index.ts',
    ]);
  });
});

// region | Helpers

/**
 * Audits every workspace's `exports` map against its maturity-tier directories, reporting export targets that
 * reach no tier index and tiers, or tiers' Node entry indexes, without a subpath. The counts separate a clean audit
 * from a broken walk, which would report no defects either.
 */
function auditWorkspaceExports(monorepoRoot: string): {
  danglingTargets: string[];
  targetCount: number;
  tierCount: number;
  unexportedTiers: string[];
} {
  const danglingTargets: string[] = [];
  const unexportedTiers: string[] = [];
  let targetCount = 0;
  let tierCount = 0;

  for (const packageDirectory of getWorkspacePackageDirs(monorepoRoot)) {
    const tiers = listTierDirectories(packageDirectory);
    // A workspace organized without maturity tiers exposes its source directly, so no correspondence exists to check.
    if (tiers.length === 0) continue;

    const workspace = path.relative(monorepoRoot, packageDirectory);
    const exportedTiers = new Set<string>();
    const exportedNodeTiers = new Set<string>();

    for (const { entry, target, tier } of listExportTargets(packageDirectory)) {
      if (tier === undefined || entry === undefined) {
        danglingTargets.push(`${workspace}: ${target} is not a maturity-tier entry point`);
        continue;
      }

      targetCount += 1;
      (entry === 'node' ? exportedNodeTiers : exportedTiers).add(tier);

      const entryIndex = entry === 'node' ? `${tier}/node/index.ts` : `${tier}/index.ts`;
      if (!fs.existsSync(path.join(packageDirectory, 'src', entryIndex))) {
        danglingTargets.push(`${workspace}: ${target} has no src/${entryIndex}`);
      }
    }

    for (const tier of tiers) {
      if (tier === STRAWMAN_TIER) continue;

      tierCount += 1;
      if (!exportedTiers.has(tier)) {
        unexportedTiers.push(`${workspace}: src/${tier} has no export subpath`);
      }

      const hasNodeIndex = fs.existsSync(path.join(packageDirectory, 'src', tier, 'node', 'index.ts'));
      if (hasNodeIndex && !exportedNodeTiers.has(tier)) {
        unexportedTiers.push(`${workspace}: src/${tier}/node/index.ts has no export subpath`);
      }
    }
  }

  return {
    danglingTargets: danglingTargets.toSorted((a, b) => a.localeCompare(b)),
    targetCount,
    tierCount,
    unexportedTiers: unexportedTiers.toSorted((a, b) => a.localeCompare(b)),
  };
}

/**
 * Lists the maturity-tier directory names under a package's `src`, taking a tier as present only when it holds a
 * TypeScript file.
 */
function listTierDirectories(packageDirectory: string): string[] {
  const sourceDirectory = path.join(packageDirectory, 'src');
  if (!fs.existsSync(sourceDirectory)) return [];

  return fs
    .readdirSync(sourceDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && TIER_DIR_PATTERN.test(entry.name))
    .map((entry) => entry.name)
    .filter((tier) => hasSourceFile(path.join(sourceDirectory, tier)))
    .toSorted((a, b) => a.localeCompare(b));
}

// endregion | Helpers
