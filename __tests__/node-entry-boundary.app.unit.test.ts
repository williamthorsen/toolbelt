import path from 'node:path';

import { findMonorepoRoot, getWorkspacePackageDirs } from '@williamthorsen/nmr/workspace';
import { describe, expect, it } from 'vitest';

import { collectReachableModuleSet } from '../test-utils/collectReachableModuleSet.ts';
import { createTempDir } from '../test-utils/createTempDir.ts';
import { listExportedTierDirectories } from '../test-utils/listExportedTierDirectories.ts';

const WORKSPACE_MANIFEST = "packages:\n  - 'packages/*'\n";

describe('Node entry boundary', () => {
  it("no tier's main index reaches a module of that tier's Node entry", () => {
    const { crossings, indexCount } = auditNodeEntryBoundary(findMonorepoRoot());

    expect(crossings).toStrictEqual([]);
    // Guard against a vacuous pass: A broken walk would report no crossings either.
    expect(indexCount).toBeGreaterThan(0);
  });

  it("reports a module under a tier's `node/` directory that the tier's main index reaches", () => {
    using tree = createTempDir({
      'packages/fixture/package.json': JSON.stringify({
        exports: {
          './candidate': './dist/esm/3-candidate/index.js',
          './candidate/node': './dist/esm/3-candidate/node/index.js',
        },
        name: 'fixture',
      }),
      'packages/fixture/src/3-candidate/index.ts': "export { serve } from './node/serve.ts';",
      'packages/fixture/src/3-candidate/node/index.ts': "export { serve } from './serve.ts';",
      'packages/fixture/src/3-candidate/node/serve.ts': 'export function serve() {}',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { crossings } = auditNodeEntryBoundary(tree.dir);

    expect(crossings).toStrictEqual([
      'packages/fixture/src/3-candidate/index.ts -> packages/fixture/src/3-candidate/node/serve.ts',
    ]);
  });
});

// region | Helpers

/**
 * Audits every exported tier's main index, reporting each module under the tier's `node/` directory that it reaches.
 * Such a module is Node-only API, which the main index must not reach, so that a browser bundle importing the tier
 * does not reach it either.
 */
function auditNodeEntryBoundary(monorepoRoot: string): { crossings: string[]; indexCount: number } {
  const crossings: string[] = [];
  let indexCount = 0;

  for (const packageDirectory of getWorkspacePackageDirs(monorepoRoot)) {
    for (const tierDirectory of listExportedTierDirectories(packageDirectory)) {
      const mainIndex = path.join(tierDirectory, 'index.ts');
      const nodeDirectory = path.join(tierDirectory, 'node');
      indexCount += 1;

      for (const filePath of collectReachableModuleSet(mainIndex)) {
        if (filePath.startsWith(`${nodeDirectory}${path.sep}`)) {
          crossings.push(`${path.relative(monorepoRoot, mainIndex)} -> ${path.relative(monorepoRoot, filePath)}`);
        }
      }
    }
  }

  return { crossings: crossings.toSorted((a, b) => a.localeCompare(b)), indexCount };
}

// endregion | Helpers
