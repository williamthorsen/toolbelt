import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { describe, expect, it } from 'vitest';

import { createGreetingToolServer } from '../../test-utils/createGreetingToolServer.ts';
import { BRIDGE_TOKEN_VARIABLE, BRIDGE_URL_VARIABLE } from '../mcpStdioBridge.ts';
import { resolveBridgePath, startStdioToolServing } from '../startToolServing.ts';

describe(resolveBridgePath, () => {
  it.each(['mcpStdioBridge.ts', 'mcpStdioBridge.js'])('returns the path of a bridge module named %s', (fileName) => {
    const modulePath = `/opt/app/node_modules/@williamthorsen/toolbelt.acp/dist/esm/internal/${fileName}`;

    expect(resolveBridgePath(pathToFileURL(modulePath).href)).toBe(modulePath);
  });

  it('throws, naming the module and the remedy, when the URL names a bundle', () => {
    expect(() => resolveBridgePath(pathToFileURL('/opt/app/dist/server.js').href)).toThrow(
      'The MCP stdio bridge resolves to /opt/app/dist/server.js, which is not the bridge module.',
    );
  });
});

describe(startStdioToolServing, () => {
  it('declares no servers without tools', async () => {
    await using serving = await startStdioToolServing(undefined);

    expect(serving.mcpServers).toStrictEqual([]);
  });

  it('declares the bridge, run with this Node, pointed at a live endpoint', async () => {
    await using serving = await startStdioToolServing({ name: 'app', createServer: createGreetingToolServer() });

    expect(serving.mcpServers).toHaveLength(1);
    const [declaration] = serving.mcpServers;
    expect(declaration).toMatchObject({ name: 'app', command: process.execPath });
    expect(path.basename(declaration?.args[0] ?? '')).toMatch(/^mcpStdioBridge\.[cm]?[jt]s$/);
    expect(declaration?.env.map(({ name }) => name)).toStrictEqual([BRIDGE_URL_VARIABLE, BRIDGE_TOKEN_VARIABLE]);

    const url = declaration?.env.find(({ name }) => name === BRIDGE_URL_VARIABLE)?.value ?? '';
    const response = await fetch(url, { method: 'POST' });
    expect(response.status).toBe(401);
  });
});
