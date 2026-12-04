import { mkdtempSync } from 'node:fs';
import { lstat, mkdir, readdir, readFile, readlink, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { McpServerStdio } from '@agentclientprotocol/sdk/unstable';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AgentLaunch } from '../../types/run.ts';
import { rovoDevProfile } from '../rovoDevProfile.ts';

const fsMocks = vi.hoisted(() => ({ failWrites: false }));

vi.mock(import('node:fs/promises'), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    writeFile: (...args: Parameters<typeof original.writeFile>) =>
      fsMocks.failWrites ? Promise.reject(new Error('disk full')) : original.writeFile(...args),
  };
});

const SITE_URL = 'https://example.atlassian.net';

const SERVER: McpServerStdio = {
  name: 'app',
  command: '/usr/local/bin/node',
  args: ['/opt/app/mcpStdioBridge.js'],
  env: [
    { name: 'BRIDGE_URL', value: 'http://127.0.0.1:4000/mcp' },
    { name: 'BRIDGE_TOKEN', value: 'secret' },
  ],
};

const ORIGINAL_PLATFORM = process.platform;

describe(rovoDevProfile, () => {
  let scratch: string;

  beforeEach(async () => {
    scratch = mkdtempSync(path.join(tmpdir(), 'toolbelt-acp-rovo-test-'));
    await mkdir(path.join(scratch, 'tmp'));
    await mkdir(path.join(scratch, 'home'));
    // `os.tmpdir()` and `os.homedir()` read these on POSIX.
    vi.stubEnv('TMPDIR', path.join(scratch, 'tmp'));
    vi.stubEnv('HOME', path.join(scratch, 'home'));
  });

  afterEach(async () => {
    fsMocks.failWrites = false;
    setPlatform(ORIGINAL_PLATFORM);
    vi.unstubAllEnvs();
    await rm(scratch, { recursive: true, force: true });
  });

  it('starts the CLI with a generated config that names the site, asks for every tool, and allows the server', async () => {
    await using launch = await prepareLaunch([SERVER]);

    const configPath = readConfigPath(launch);
    const mcpConfigPath = path.join(path.dirname(configPath), 'mcp.json');
    expect(JSON.parse(await readFile(configPath, 'utf8'))).toStrictEqual({
      atlassianBillingSite: { siteUrl: SITE_URL },
      toolPermissions: { default: 'ask', bash: { default: 'ask' } },
      mcp: { mcpConfigPath, allowedMcpServers: ['stdio:/usr/local/bin/node:/opt/app/mcpStdioBridge.js'] },
      smartTasks: { enabled: false },
      sessionFeedback: { permanentlyDisabled: true },
      agent: { enableSubagents: false },
    });
    expect(JSON.parse(await readFile(mcpConfigPath, 'utf8'))).toStrictEqual({
      mcpServers: {
        app: {
          command: '/usr/local/bin/node',
          args: ['/opt/app/mcpStdioBridge.js'],
          env: { BRIDGE_URL: 'http://127.0.0.1:4000/mcp', BRIDGE_TOKEN: 'secret' },
        },
      },
    });
  });

  it('writes the config files readable only by the user', async () => {
    await using launch = await prepareLaunch([SERVER]);

    const configPath = readConfigPath(launch);
    for (const file of [configPath, path.join(path.dirname(configPath), 'mcp.json')]) {
      expect((await stat(file)).mode & 0o777).toBe(0o600);
    }
  });

  it('declares no MCP servers for a run without tools', async () => {
    await using launch = await prepareLaunch([]);

    const configPath = readConfigPath(launch);
    const config: unknown = JSON.parse(await readFile(configPath, 'utf8'));
    expect(config).toMatchObject({ mcp: { allowedMcpServers: [] } });
    expect(JSON.parse(await readFile(path.join(path.dirname(configPath), 'mcp.json'), 'utf8'))).toStrictEqual({
      mcpServers: {},
    });
  });

  it('joins several args of a server with a space in its signature', async () => {
    await using launch = await prepareLaunch([{ ...SERVER, args: ['--inspect', 'server.js'] }]);

    const config: unknown = JSON.parse(await readFile(readConfigPath(launch), 'utf8'));
    expect(config).toMatchObject({ mcp: { allowedMcpServers: ['stdio:/usr/local/bin/node:--inspect server.js'] } });
  });

  it("on macOS, gives the run a fresh HOME whose keychains link to the user's", async () => {
    setPlatform('darwin');

    await using launch = await prepareLaunch([]);

    const home = launch.env?.['HOME'];
    expect(home).toBe(path.join(path.dirname(readConfigPath(launch)), 'home'));
    const link = path.join(home ?? '', 'Library', 'Keychains');
    expect((await lstat(link)).isSymbolicLink()).toBe(true);
    await expect(readlink(link)).resolves.toBe(path.join(scratch, 'home', 'Library', 'Keychains'));
  });

  it("outside macOS, keeps the user's HOME", async () => {
    setPlatform('linux');

    await using launch = await prepareLaunch([]);

    expect(launch.env).toStrictEqual({});
    await expect(readdir(path.dirname(readConfigPath(launch)))).resolves.not.toContain('home');
  });

  it('removes the run directory on disposal, leaving the linked keychains alone', async () => {
    setPlatform('darwin');
    const keychains = path.join(scratch, 'home', 'Library', 'Keychains');
    await mkdir(keychains, { recursive: true });

    const launch = await prepareLaunch([SERVER]);
    await launch[Symbol.asyncDispose]();

    await expect(readdir(path.join(scratch, 'tmp'))).resolves.toStrictEqual([]);
    expect((await stat(keychains)).isDirectory()).toBe(true);
  });

  it('removes the run directory when the config cannot be written', async () => {
    fsMocks.failWrites = true;

    await expect(prepareLaunch([SERVER])).rejects.toThrow('disk full');
    await expect(readdir(path.join(scratch, 'tmp'))).resolves.toStrictEqual([]);
  });
});

// region | Helpers
/** Prepares a launch of the profile for a run whose tool server is declared as `mcpServers`. */
async function prepareLaunch(mcpServers: readonly McpServerStdio[]): Promise<AgentLaunch> {
  const { prepareLaunch: prepare } = rovoDevProfile({ siteUrl: SITE_URL });
  if (prepare === undefined) throw new Error('The profile does not prepare its launch.');
  return prepare({ cwd: process.cwd(), mcpServers });
}

/** Returns the config path that the launch passes after `--config-file`. */
function readConfigPath(launch: AgentLaunch): string {
  const [flag, configPath] = launch.args ?? [];
  expect(flag).toBe('--config-file');
  if (configPath === undefined) throw new Error('The launch does not name a config file.');
  return configPath;
}

/** Sets `process.platform`, which is read-only by default. */
function setPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, 'platform', { value: platform, configurable: true });
}
// endregion | Helpers
