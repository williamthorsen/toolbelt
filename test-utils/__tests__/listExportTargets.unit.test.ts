import { describe, expect, it } from 'vitest';

import { createTempDir } from '../createTempDir.ts';
import { listExportTargets } from '../listExportTargets.ts';

describe(listExportTargets, () => {
  it('pairs each tier entry point with the tier named by its path', () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({
        exports: {
          '.': { import: './dist/esm/4-release/index.js' },
          './candidate': { import: './dist/esm/3-candidate/index.js' },
        },
      }),
    });

    expect(listExportTargets(tree.dir)).toStrictEqual([
      { target: './dist/esm/4-release/index.js', tier: '4-release', entry: 'main' },
      { target: './dist/esm/3-candidate/index.js', tier: '3-candidate', entry: 'main' },
    ]);
  });

  it("pairs a tier's Node entry point with its tier and the node entry", () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({ exports: { './proposed/node': './dist/esm/1-proposed/node/index.js' } }),
    });

    expect(listExportTargets(tree.dir)).toStrictEqual([
      { target: './dist/esm/1-proposed/node/index.js', tier: '1-proposed', entry: 'node' },
    ]);
  });

  it('pairs a target naming no tier with undefined', () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({ exports: { './src': './src/mod.ts' } }),
    });

    expect(listExportTargets(tree.dir)).toStrictEqual([{ target: './src/mod.ts', tier: undefined, entry: undefined }]);
  });

  it('names no tier for an entry point below a tier index', () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({ exports: { '.': './dist/esm/4-release/nested/index.js' } }),
    });

    expect(listExportTargets(tree.dir)).toStrictEqual([
      { target: './dist/esm/4-release/nested/index.js', tier: undefined, entry: undefined },
    ]);
  });

  it('returns nothing for a manifest declaring no exports', () => {
    using tree = createTempDir({ 'package.json': '{ "name": "@scope/pkg" }' });

    expect(listExportTargets(tree.dir)).toStrictEqual([]);
  });
});
