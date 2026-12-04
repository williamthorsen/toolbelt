import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BRIDGE_URL_VARIABLE } from '../../internal/mcpStdioBridge.ts';
import type { FakeAgentConfig } from '../../test-utils/createFakeAgent.ts';
import {
  createGreetingToolServer,
  GREETING_TEXT,
  GREETING_TOOL_NAME,
} from '../../test-utils/createGreetingToolServer.ts';
import type { AgentLaunch, AgentLaunchContext, AgentProfile, RunPromptOptions } from '../../types/run.ts';
import { runPrompt } from '../runPrompt.ts';

const FAKE_AGENT_PATH = fileURLToPath(new URL('../../test-utils/runFakeAgentProcess.ts', import.meta.url));

describe(runPrompt, () => {
  it('runs a prompt on the agent process and reports its updates and stop', async () => {
    const events = await Array.fromAsync(
      runPrompt(
        buildOptions({ updates: [{ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }] }),
      ),
    );

    expect(events).toStrictEqual([
      { type: 'update', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } } },
      { type: 'stopped', stopReason: 'end_turn' },
    ]);
  });

  it('serves the tools through the stdio bridge to an agent that advertises no MCP transport', async () => {
    const options = buildOptions({ callTool: { name: GREETING_TOOL_NAME } });

    const events = await Array.fromAsync(
      runPrompt({ ...options, tools: { name: 'app', createServer: createGreetingToolServer() } }),
    );

    expect(events).toStrictEqual([
      {
        type: 'update',
        update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: GREETING_TEXT } },
      },
      { type: 'stopped', stopReason: 'end_turn' },
    ]);
  });

  it('rejects with the end of stderr when the agent exits before the handshake', async () => {
    const options = buildOptions({ exitBeforeInitialize: { stderr: 'not signed in', code: 3 } });

    await expect(Array.fromAsync(runPrompt(options))).rejects.toThrow(
      expect.objectContaining({ name: 'AgentRunError', exitCode: 3, stderrTail: 'not signed in' }),
    );
  });

  it('rejects naming the command when it cannot be started', async () => {
    const options: RunPromptOptions = { agent: { command: 'no-such-agent-command' }, cwd: tmpdir(), prompt: 'x' };

    await expect(Array.fromAsync(runPrompt(options))).rejects.toThrow(
      expect.objectContaining({ command: 'no-such-agent-command', cause: expect.objectContaining({ code: 'ENOENT' }) }),
    );
  });

  it('stops the agent process when the consumer stops iterating', async () => {
    const pidFile = path.join(mkdtempSync(path.join(tmpdir(), 'acp-run-')), 'pid');
    const options = buildOptions({
      pidFile,
      updates: [{ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }],
      holdUntilCancel: true,
    });

    for await (const _event of runPrompt(options)) break;

    const pid = Number(readFileSync(pidFile, 'utf8'));
    expect(() => process.kill(pid, 0)).toThrow(expect.objectContaining({ code: 'ESRCH' }));
  });

  it("rejects with the signal's reason itself, and stops the agent, when the signal aborts during the handshake", async () => {
    const pidFile = path.join(mkdtempSync(path.join(tmpdir(), 'acp-run-')), 'pid');
    const controller = new AbortController();
    const reason = new Error('stop');
    await using run = runPrompt({ ...buildOptions({ pidFile, holdInitialize: true }), signal: controller.signal });

    const first = run.next();
    const pid = await readPidWhenWritten(pidFile);
    controller.abort(reason);

    await expect(first).rejects.toBe(reason);
    expect(() => process.kill(pid, 0)).toThrow(expect.objectContaining({ code: 'ESRCH' }));
  });

  it('rejects without starting the agent when the signal is already aborted', async () => {
    const pidFile = path.join(mkdtempSync(path.join(tmpdir(), 'acp-run-')), 'pid');
    const options = { ...buildOptions({ pidFile }), signal: AbortSignal.abort(new Error('stop')) };

    await expect(Array.fromAsync(runPrompt(options))).rejects.toThrow('stop');
    expect(() => readFileSync(pidFile)).toThrow(expect.objectContaining({ code: 'ENOENT' }));
  });

  describe('with a profile that prepares its launch', () => {
    it("gives the agent the tools through the launch's config, whatever MCP transport it advertises", async () => {
      const { profile } = createLaunchingProfile({
        callTool: { name: GREETING_TOOL_NAME },
        mcpCapabilities: { http: true },
      });

      const events = await Array.fromAsync(
        runPrompt({
          agent: profile,
          cwd: tmpdir(),
          prompt: 'hello',
          tools: { name: 'app', createServer: createGreetingToolServer() },
        }),
      );

      expect(events).toStrictEqual([
        {
          type: 'update',
          update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: GREETING_TEXT } },
        },
        { type: 'stopped', stopReason: 'end_turn' },
      ]);
    });

    it('disposes the launch once the agent has exited, when the run ends normally', async () => {
      const launching = createLaunchingProfile({});

      await Array.fromAsync(runPrompt({ agent: launching.profile, cwd: tmpdir(), prompt: 'hello' }));

      expect(launching.disposals).toStrictEqual([{ isAgentRunning: false }]);
    });

    it('disposes the launch once the agent has exited, when the agent fails', async () => {
      const launching = createLaunchingProfile({ exitBeforeInitialize: { stderr: 'not signed in', code: 3 } });

      await expect(
        Array.fromAsync(runPrompt({ agent: launching.profile, cwd: tmpdir(), prompt: 'hello' })),
      ).rejects.toThrow(expect.objectContaining({ name: 'AgentRunError', exitCode: 3 }));
      expect(launching.disposals).toStrictEqual([{ isAgentRunning: false }]);
    });

    it('disposes the launch once the agent has exited, when the turn is aborted', async () => {
      const launching = createLaunchingProfile({
        updates: [{ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }],
        holdUntilCancel: true,
      });
      const controller = new AbortController();

      const run = runPrompt({ agent: launching.profile, cwd: tmpdir(), prompt: 'hello', signal: controller.signal });

      const events = [];
      for await (const event of run) {
        events.push(event);
        controller.abort(new Error('stop'));
      }

      expect(events.at(-1)).toStrictEqual({ type: 'stopped', stopReason: 'cancelled' });
      expect(launching.disposals).toStrictEqual([{ isAgentRunning: false }]);
    });

    it('disposes the launch once the agent has exited, when the consumer stops iterating', async () => {
      const launching = createLaunchingProfile({
        updates: [{ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }],
        holdUntilCancel: true,
      });

      const run = runPrompt({ agent: launching.profile, cwd: tmpdir(), prompt: 'hello' });

      for await (const _event of run) break;

      expect(launching.disposals).toStrictEqual([{ isAgentRunning: false }]);
    });

    it('rejects with an AgentRunError caused by a hook that throws, without starting the agent', async () => {
      const failure = new Error('cannot write the config');
      const profile: AgentProfile = {
        command: process.execPath,
        prepareLaunch: () => Promise.reject(failure),
      };

      await expect(Array.fromAsync(runPrompt({ agent: profile, cwd: tmpdir(), prompt: 'hello' }))).rejects.toThrow(
        expect.objectContaining({ name: 'AgentRunError', stderrTail: '', exitCode: undefined, cause: failure }),
      );
    });

    it('stops serving the tools when the hook throws', async () => {
      let bridgeUrl = '';
      const profile: AgentProfile = {
        command: process.execPath,
        prepareLaunch: ({ mcpServers }) => {
          bridgeUrl = mcpServers[0]?.env.find(({ name }) => name === BRIDGE_URL_VARIABLE)?.value ?? '';
          return Promise.reject(new Error('cannot write the config'));
        },
      };

      await expect(
        Array.fromAsync(
          runPrompt({
            agent: profile,
            cwd: tmpdir(),
            prompt: 'hello',
            tools: { name: 'app', createServer: createGreetingToolServer() },
          }),
        ),
      ).rejects.toThrow(expect.objectContaining({ name: 'AgentRunError' }));
      expect(bridgeUrl).not.toBe('');
      await expect(fetch(bridgeUrl, { method: 'POST' })).rejects.toThrow(TypeError);
    });

    it("disposes the launch and rejects with the signal's reason, without starting the agent, when the signal aborts during the hook", async () => {
      const launching = createLaunchingProfile({});
      const controller = new AbortController();
      const reason = new Error('stop');
      const profile: AgentProfile = {
        ...launching.profile,
        async prepareLaunch(context) {
          controller.abort(reason);
          return launching.prepareLaunch(context);
        },
      };

      await expect(
        Array.fromAsync(runPrompt({ agent: profile, cwd: tmpdir(), prompt: 'hello', signal: controller.signal })),
      ).rejects.toBe(reason);
      expect(existsSync(launching.pidFile)).toBe(false);
      expect(launching.disposals).toStrictEqual([{ isAgentRunning: false }]);
    });

    it('rejects a run that otherwise succeeded with an AgentRunError caused by a disposal that throws', async () => {
      const launching = createLaunchingProfile({});
      const failure = new Error('cannot remove the config');
      const profile: AgentProfile = {
        ...launching.profile,
        async prepareLaunch(context) {
          const launch = await launching.prepareLaunch(context);
          return { ...launch, [Symbol.asyncDispose]: () => Promise.reject(failure) };
        },
      };

      await expect(Array.fromAsync(runPrompt({ agent: profile, cwd: tmpdir(), prompt: 'hello' }))).rejects.toThrow(
        expect.objectContaining({ name: 'AgentRunError', cause: failure }),
      );
    });
  });
});

// region | Helpers
/**
 * Creates a profile whose `prepareLaunch` writes the run's MCP declarations to a file that the fake agent reads in
 * place of `session/new`'s, starts the fake agent through the launch's args and env, and records, at each disposal,
 * whether the agent process is still running.
 */
function createLaunchingProfile(config: FakeAgentConfig): {
  readonly profile: AgentProfile;
  readonly prepareLaunch: (context: AgentLaunchContext) => Promise<AgentLaunch>;
  readonly disposals: { readonly isAgentRunning: boolean }[];
  readonly pidFile: string;
} {
  const scratch = mkdtempSync(path.join(tmpdir(), 'acp-launch-'));
  const pidFile = path.join(scratch, 'pid');
  const mcpConfigFile = path.join(scratch, 'mcp.json');
  const disposals: { readonly isAgentRunning: boolean }[] = [];

  /** Writes the declarations and returns the launch that starts the fake agent with them. */
  async function prepareLaunch({ mcpServers }: AgentLaunchContext): Promise<AgentLaunch> {
    await writeFile(mcpConfigFile, JSON.stringify(mcpServers));
    return {
      args: [FAKE_AGENT_PATH],
      env: { FAKE_AGENT_CONFIG: JSON.stringify({ ...config, pidFile, mcpConfigFile }) },
      [Symbol.asyncDispose]() {
        disposals.push({ isAgentRunning: isProcessRunning(pidFile) });
        return Promise.resolve();
      },
    };
  }

  return { profile: { command: process.execPath, prepareLaunch }, prepareLaunch, disposals, pidFile };
}

/** Builds options that run the fake agent process with `config`. */
function buildOptions(config: FakeAgentConfig): RunPromptOptions {
  return {
    agent: {
      command: process.execPath,
      args: [FAKE_AGENT_PATH],
      env: { FAKE_AGENT_CONFIG: JSON.stringify(config) },
    },
    cwd: tmpdir(),
    prompt: 'hello',
  };
}

/** Reports whether the process whose pid the fake agent wrote to `pidFile` exists, and false when none was written. */
function isProcessRunning(pidFile: string): boolean {
  if (!existsSync(pidFile)) return false;
  try {
    process.kill(Number(readFileSync(pidFile, 'utf8')), 0);
    return true;
  } catch {
    return false;
  }
}

/** Polls for the pid that the fake agent process writes once it starts. */
async function readPidWhenWritten(pidFile: string): Promise<number> {
  for (;;) {
    if (existsSync(pidFile)) {
      const content = readFileSync(pidFile, 'utf8');
      if (content !== '') return Number(content);
    }
    // eslint-disable-next-line sky-pilot/no-real-time-sleep -- the pid file is written by another process, which fake timers do not reach.
    await delay(10);
  }
}
// endregion | Helpers
