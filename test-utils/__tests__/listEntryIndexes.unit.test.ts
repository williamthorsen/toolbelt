import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { createTempDir } from '../createTempDir.ts';
import { listEntryIndexes } from '../listEntryIndexes.ts';

describe(listEntryIndexes, () => {
  it("lists the index of each tier entry point and each tier's Node entry point", () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({
        exports: {
          '.': { import: './dist/esm/4-release/index.js' },
          './proposed': { import: './dist/esm/1-proposed/index.js' },
          './proposed/node': { import: './dist/esm/1-proposed/node/index.js' },
        },
      }),
      'src/1-proposed/index.ts': '',
      'src/1-proposed/node/index.ts': '',
      'src/4-release/index.ts': '',
    });

    expect(listEntryIndexes(tree.dir)).toStrictEqual([
      path.join(tree.dir, 'src', '1-proposed', 'index.ts'),
      path.join(tree.dir, 'src', '1-proposed', 'node', 'index.ts'),
      path.join(tree.dir, 'src', '4-release', 'index.ts'),
    ]);
  });

  it('omits an index named by a target but absent from disk', () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({
        exports: {
          './proposed': './dist/esm/1-proposed/index.js',
          './proposed/node': './dist/esm/1-proposed/node/index.js',
        },
      }),
      'src/1-proposed/index.ts': '',
    });

    expect(listEntryIndexes(tree.dir)).toStrictEqual([path.join(tree.dir, 'src', '1-proposed', 'index.ts')]);
  });

  it('omits a target that names no tier', () => {
    using tree = createTempDir({
      'package.json': JSON.stringify({ exports: { '.': './src/mod.ts' } }),
      'src/mod.ts': '',
    });

    expect(listEntryIndexes(tree.dir)).toStrictEqual([]);
  });
});
