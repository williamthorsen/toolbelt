import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

import type { McpServerStdio } from '@agentclientprotocol/sdk/unstable';

import type { AgentLaunch, AgentLaunchContext, AgentProfile } from '../types/run.ts';

/** What `rovoDevProfile` lets the caller change. */
export interface RovoDevProfileOptions {
  /**
   * The URL of the Atlassian site that bills the session's Rovo Dev credits, such as `https://example.atlassian.net`.
   * Must be an absolute `https:` URL.
   */
  readonly siteUrl: string;
  /** The command that starts the Rovo CLI. Defaults to `rovo` on `PATH`. */
  readonly command?: string;
}

/**
 * Returns the profile for Atlassian's Rovo Dev, through the Rovo CLI's `rovo acp`. Install the CLI as
 * https://community.atlassian.com/forums/discussion/3315222/introducing-rovo-cli-beta describes, and sign in once by
 * running `rovo`; the profile does not handle credentials, and a run that is not signed in starts the CLI's interactive
 * login on stderr and waits rather than failing. `siteUrl` is required because a session without a billing site waits
 * for a choice that it cannot ask for, and hangs.
 *
 * Each run is started with a configuration of its own, in a temporary directory removed when the run ends: the
 * billing site, the run's tool server, and every tool and shell command set to ask, so that each call reaches
 * `permissionPolicy`. On macOS, the run also gets a fresh `HOME` whose `Library/Keychains` links to the user's, which
 * keeps the sign-in and drops the user's `~/.rovo/AGENTS.md`, skills, and session records. The session runs in the
 * `default` mode, and the CLI's update check is off.
 *
 * A request for a call of a tool on the run's server is titled with the bare tool name and does not name the server,
 * so the profile cannot identify such calls, and `ToolServer.isPreapproved` allows nothing on it. The profile cannot
 * isolate an `AGENTS.md` in the run's `cwd` or its ancestors, the CLI's built-in MCP servers, or file reads inside the
 * workspace, which never ask. Outside macOS, where the CLI's credential store was not examined, the run keeps the
 * user's `HOME`, and with it the user's `AGENTS.md`, skills, and session records.
 *
 * @category ACP
 * @stage proposed
 * @experimental
 */
export function rovoDevProfile(options: RovoDevProfileOptions): AgentProfile {
  const { siteUrl } = options;
  assertHttpsUrl(siteUrl);
  return {
    command: options.command ?? 'rovo',
    args: ['acp'],
    env: { ROVO_UPGRADE_MODE: 'off' },
    permissionModeId: 'default',
    prepareLaunch: (context) => prepareRovoLaunch(siteUrl, context),
  };
}

// region | Helpers
/** Throws a `TypeError` unless `value` parses as an absolute `https:` URL. */
function assertHttpsUrl(value: string): void {
  if (URL.parse(value)?.protocol !== 'https:') {
    throw new TypeError(`rovoDevProfile: siteUrl must be an absolute https: URL, not ${JSON.stringify(value)}`);
  }
}

/** Returns the CLI's configuration for a run whose MCP servers are declared in the file at `mcpConfigPath`. */
function buildConfig(siteUrl: string, mcpConfigPath: string, mcpServers: readonly McpServerStdio[]): object {
  return {
    atlassianBillingSite: { siteUrl },
    toolPermissions: { default: 'ask', bash: { default: 'ask' } },
    mcp: { mcpConfigPath, allowedMcpServers: mcpServers.map((server) => buildServerSignature(server)) },
    smartTasks: { enabled: false },
    sessionFeedback: { permanentlyDisabled: true },
    agent: { enableSubagents: false },
  };
}

/** Returns the contents of the CLI's MCP configuration file for `mcpServers`. */
function buildMcpConfig(mcpServers: readonly McpServerStdio[]): object {
  return {
    mcpServers: Object.fromEntries(
      mcpServers.map(({ name, command, args, env }) => [
        name,
        { command, args, env: Object.fromEntries(env.map((variable) => [variable.name, variable.value])) },
      ]),
    ),
  };
}

/** Returns the signature under which the CLI's `mcp.allowedMcpServers` allows a stdio server. */
function buildServerSignature({ command, args }: McpServerStdio): string {
  return `stdio:${command}:${args.join(' ')}`;
}

/**
 * Writes the run's configuration, and on macOS its `HOME`, into a temporary directory, and returns the launch that
 * points the CLI at them and removes the directory on disposal.
 */
async function prepareRovoLaunch(siteUrl: string, { mcpServers }: AgentLaunchContext): Promise<AgentLaunch> {
  const runDirectory = await mkdtemp(path.join(tmpdir(), 'toolbelt-acp-rovo-'));
  async function dispose(): Promise<void> {
    await rm(runDirectory, { recursive: true, force: true });
  }

  try {
    const mcpConfigPath = path.join(runDirectory, 'mcp.json');
    const configPath = path.join(runDirectory, 'config.yml');
    // The MCP configuration contains the bridge's bearer token.
    await writeJson(mcpConfigPath, buildMcpConfig(mcpServers));
    // JSON is valid YAML, which the CLI reads.
    await writeJson(configPath, buildConfig(siteUrl, mcpConfigPath, mcpServers));

    const env: Record<string, string> = {};
    if (process.platform === 'darwin') {
      const home = path.join(runDirectory, 'home');
      await mkdir(path.join(home, 'Library'), { recursive: true });
      // `rm` removes the link, not the keychains that it points to.
      await symlink(path.join(homedir(), 'Library', 'Keychains'), path.join(home, 'Library', 'Keychains'));
      env['HOME'] = home;
    }

    return { args: ['--config-file', configPath], env, [Symbol.asyncDispose]: dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}

/** Writes `value` as JSON to a file that only the user can read. */
async function writeJson(filePath: string, value: object): Promise<void> {
  await writeFile(filePath, `${JSON.stringify(value, undefined, 2)}\n`, { mode: 0o600 });
}
// endregion | Helpers
