import { defineConfig } from '@williamthorsen/nmr/taze';

/** Dependency-upgrade configuration for this monorepo. */
export default defineConfig({
  // Hold packages at their current versions, so that an upgrade pass never proposes them.
  exclude: [
    // Hold at 2.15.0 until #835 migrates `acp` to 2.16.0's `token_usage` reporting.
    '@agentclientprotocol/sdk',
    // Hold at 7.1.9: Every later release depends on `@vercel/oidc` 6.x, published without the provenance attestation
    // of 3.x, which pnpm's `trustPolicy: no-downgrade` refuses to install.
    'ai',
  ],
  // Hold packages that must track a particular version line, so that an upgrade pass never moves them past it.
  packageMode: {
    // Track the engines floor (>=24), which stays until Node 24 reaches end of life (#566); a newer major types APIs
    // that the floor lacks.
    '@types/node': 'minor',
    // Hold typescript at 6.0.x: `typescript-eslint`, pinned by `@williamthorsen/eslint-config-typescript`, requires
    // <6.1.0, and `nmr-compile` requires <7.
    typescript: 'patch',
  },
});
