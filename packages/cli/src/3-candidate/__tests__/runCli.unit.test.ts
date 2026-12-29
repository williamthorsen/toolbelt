import { captureStdio } from '@williamthorsen/toolbelt.testing';
import { throwOnProcessExit } from '@williamthorsen/toolbelt.vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CliError } from '../CliError.ts';
import { createCli, defineCommand, defineGroup } from '../createCli.ts';
import { createTextBuffer } from '../createTextBuffer.ts';
import type { CommandNode } from '../nodes.ts';
import { runCli } from '../runCli.ts';
import { UsageError } from '../UsageError.ts';

interface RootContext {
  env: string;
}

interface ToolContext extends RootContext {
  quiet: boolean;
  filter: string | undefined;
}

const rootCli = createCli<RootContext>();
const toolCli = createCli<ToolContext>();

/** Records what each command received, newest last. */
const received: unknown[] = [];

const tool = rootCli.defineGroup({
  summary: 'A tool',
  flags: {
    quiet: { type: 'boolean', description: 'Quiet', short: 'q' },
    filter: { type: 'string', description: 'Filter', short: 'F' },
  },
  deriveContext: (flags, context) => ({ ...context, ...flags }),
  commands: {
    issue: toolCli.defineGroup({
      summary: 'Issues',
      commands: {
        list: toolCli.defineCommand({
          summary: 'List issues',
          flags: { all: { type: 'boolean', description: 'All', short: 'a' } },
          run: ({ context, flags }) => {
            received.push({ context, flags });
          },
        }),
      },
    }),
    exec: defineCommand({
      summary: 'Run a program',
      passthrough: true,
      run: ({ args }) => {
        received.push(args);
      },
    }),
    fail: defineCommand({
      summary: 'Fail',
      run: () => {
        throw new UsageError('Bad input');
      },
    }),
    halt: defineCommand({
      summary: 'Fail without a usage error',
      run: () => {
        throw new CliError('The keychain is locked; unlock it, then run tool halt again', { exitCode: 3 });
      },
    }),
    hint: defineCommand({
      summary: 'Fail with a suggestion',
      run: () => {
        throw new UsageError('Unknown format: jsno', { suggestion: 'json' });
      },
    }),
    crash: defineCommand({
      summary: 'Crash',
      run: () => {
        throw new Error('boom');
      },
    }),
    later: defineCommand({ summary: 'Async', run: () => Promise.resolve(3) }),
    invalid: defineCommand({ summary: 'Invalid', run: () => 300 }),
    logged: defineCommand({ summary: 'Logged', run: () => log() }),
  },
});

const v11y = defineGroup({
  summary: 'Audit',
  flags: { quiet: { type: 'boolean', description: 'Quiet', short: 'q' } },
  commands: {
    check: defineCommand({
      summary: 'Check',
      flags: { json: { type: 'boolean', description: 'JSON', short: 'j' } },
      operands: [{ name: 'paths', description: 'Paths', optional: true, variadic: true }],
      run: ({ flags, operands }) => {
        received.push({ command: 'check', flags, operands });
      },
    }),
    fix: defineCommand({
      summary: 'Fix',
      run: () => {
        received.push({ command: 'fix' });
      },
    }),
  },
  defaultCommand: 'check',
});

interface StoreContext extends RootContext {
  store: string;
}

const storeCli = createCli<StoreContext>();

/** A tree that moved `check` into the `store` group and renamed `ls` to `list`, keeping both old names. */
const memex = rootCli.defineGroup({
  summary: 'Memex',
  flags: { verbose: { type: 'boolean', description: 'Verbose', short: 'v' } },
  deriveContext: (flags, context) => ({ ...context, env: flags.verbose ? 'verbose' : context.env }),
  commands: {
    store: rootCli.defineGroup({
      summary: 'Store',
      flags: { name: { type: 'string', description: 'Store name', default: 'main' } },
      deriveContext: (flags, context): StoreContext => ({ ...context, store: flags.name }),
      commands: {
        check: storeCli.defineCommand({
          summary: 'Check the store',
          flags: { json: { type: 'boolean', description: 'JSON', short: 'j' } },
          operands: [{ name: 'paths', description: 'Paths', optional: true, variadic: true }],
          run: ({ context, flags, operands }) => {
            received.push({ context, flags, operands });
            return operands.paths?.includes('bad') === true ? 4 : 0;
          },
        }),
      },
    }),
    list: defineCommand({ summary: 'List', run: () => 0 }),
  },
  deprecatedNames: { check: ['store', 'check'], ls: ['list'] },
});

describe(runCli, () => {
  afterEach(() => {
    received.length = 0;
    vi.restoreAllMocks();
  });

  describe('help', () => {
    it.each([
      [['--help'], 'Usage: tool [options] <command>'],
      [['-q', '-h'], 'Usage: tool [options] <command>'],
      [['-qh'], 'Usage: tool [options] <command>'],
      [['--filter', '--help'], 'Usage: tool [options] <command>'],
      [['issue', '-h'], 'Usage: tool issue [options] <command>'],
      [['-q', 'issue', 'list', '--help'], 'Usage: tool issue list [options]'],
      [['issue', 'list', '-ah'], 'Usage: tool issue list [options]'],
    ])('prints help for %j and returns 0', async (argv, usage) => {
      const result = await run(argv, tool);

      expect(result.code).toBe(0);
      expect(result.stdout.startsWith(`${usage}\n\n`)).toBe(true);
      expect(result.stdout).toMatch(/[^\n]\n$/);
      expect(result.stderr).toBe('');
    });

    it("names a nested group's scoped invocation in its pointer to the commands' help", async () => {
      const { stdout } = await run(['-q', 'issue', '--help'], tool);

      expect(stdout).toContain("\n\nRun 'tool issue <command> --help' for a command's options.\n");
    });

    it('wins over a parse error at the same level', async () => {
      await expect(run(['--bogus', '--help'], tool)).resolves.toMatchObject({ code: 0, stderr: '' });
      await expect(run(['issue', 'list', '--bogus', '--help'], tool)).resolves.toMatchObject({ code: 0, stderr: '' });
    });

    it('loses to a parse error at an earlier level', async () => {
      await expect(run(['--bogus', 'issue', '--help'], tool)).resolves.toMatchObject({
        code: 2,
        stdout: '',
        stderr: expect.stringContaining("Try 'tool --help'.\n"),
      });
    });

    it('ignores a help flag after --', async () => {
      await expect(run(['--', '--help'], v11y)).resolves.toMatchObject({ code: 0 });
      expect(received).toStrictEqual([{ command: 'check', flags: { json: false }, operands: { paths: ['--help'] } }]);
    });

    it('is not intercepted after a passthrough command token', async () => {
      await expect(run(['exec', '--help', 'x'], tool)).resolves.toMatchObject({ code: 0, stdout: '' });
      expect(received).toStrictEqual([['--help', 'x']]);
    });

    it('lists the version line at the root only', async () => {
      const version = () => '1.2.3';

      expect((await run(['-h'], tool, { version })).stdout).toContain('-V, --version');
      expect((await run(['issue', '-h'], tool, { version })).stdout).not.toContain('--version');
    });
  });

  describe('version', () => {
    const version = vi.fn(() => '1.2.3');

    it('prints the version at the root and returns 0', async () => {
      await expect(run(['-V'], tool, { version })).resolves.toStrictEqual({ code: 0, stdout: '1.2.3\n', stderr: '' });
      await expect(run(['-q', '--version'], tool, { version })).resolves.toMatchObject({ stdout: '1.2.3\n' });
    });

    it('is called only when requested', async () => {
      version.mockClear();
      await run(['later'], tool, { version });

      expect(version).not.toHaveBeenCalled();
    });

    it('loses to help', async () => {
      expect((await run(['-V', '-h'], tool, { version })).stdout).toMatch(/^Usage: /);
    });

    it('is not reserved below the root', async () => {
      await expect(run(['issue', '--version'], tool, { version })).resolves.toMatchObject({
        code: 2,
        stdout: '',
        stderr: expect.stringContaining('--version'),
      });
    });

    it('is not reserved without a version', async () => {
      await expect(run(['-V'], tool)).resolves.toMatchObject({
        code: 2,
        stdout: '',
        stderr: expect.stringContaining('-V'),
      });
    });

    it('is suggested for a misspelling at a versioned root alone', async () => {
      await expect(run(['--versio'], tool, { version })).resolves.toStrictEqual({
        code: 2,
        stdout: '',
        stderr: "tool: Unknown option: --versio\nDid you mean '--version'?\nTry 'tool --help'.\n",
      });
      expect((await run(['--versio'], tool)).stderr).not.toContain('Did you mean');
      expect((await run(['issue', 'list', '--versio'], tool, { version })).stderr).not.toContain('Did you mean');
    });

    it('is suggested for a misspelling on a versioned root command', async () => {
      const command = defineCommand({ summary: 'S', run: () => 0 });

      await expect(run(['--versio'], command, { version })).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining("Did you mean '--version'?\n"),
      });
    });

    it('works on a root command', async () => {
      const command = defineCommand({ summary: 'S', run: () => 0 });

      await expect(run(['--version'], command, { version })).resolves.toMatchObject({ stdout: '1.2.3\n' });
    });

    it('throws when the root declares a flag that collides with it', async () => {
      const root = defineCommand({
        summary: 'S',
        flags: { verbose: { type: 'boolean', description: 'V', short: 'V' } },
        run: () => 0,
      });

      await expect(run([], root, { version })).rejects.toThrow(/collides with -V, --version/);
    });
  });

  describe('context', () => {
    it.each([
      [['-q', '-F', 'pkg', 'issue', 'list', '-a']],
      [['-qF', 'pkg', 'issue', 'list', '-a']],
      [['-q', '-Fpkg', 'issue', 'list', '-a']],
    ])('derives the context from the group flags in %j and supplies it to run', async (argv) => {
      await expect(run(argv, tool)).resolves.toMatchObject({ code: 0 });
      expect(received).toStrictEqual([{ context: { env: 'test', quiet: true, filter: 'pkg' }, flags: { all: true } }]);
    });

    it('reports a UsageError from deriveContext with its group scope', async () => {
      const root = rootCli.defineGroup({
        summary: 'S',
        flags: { style: { type: 'string', description: 'Style' } },
        deriveContext: (flags, context) => {
          if (flags.style === 'loud') throw new UsageError('Unsupported style: loud');
          return context;
        },
        commands: { ping: rootCli.defineCommand({ summary: 'Ping', run: () => 0 }) },
      });

      await expect(run(['--style', 'loud', 'ping'], root)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringMatching(/Unsupported style: loud\nTry 'tool --help'\.\n/),
      });
    });

    it('reports a CliError from deriveContext without a pointer to help', async () => {
      const root = rootCli.defineGroup({
        summary: 'S',
        deriveContext: () => {
          throw new CliError('The host is unreachable');
        },
        commands: { ping: rootCli.defineCommand({ summary: 'Ping', run: () => 0 }) },
      });

      await expect(run(['ping'], root)).resolves.toStrictEqual({
        code: 1,
        stdout: '',
        stderr: 'tool: The host is unreachable\n',
      });
    });
  });

  describe('deprecated names', () => {
    it('runs the target with its flags, operands, and the context of each group along the path', async () => {
      await expect(run(['-v', 'check', '-j', 'a', 'b'], memex)).resolves.toMatchObject({ code: 0, stdout: '' });
      expect(received).toStrictEqual([
        { context: { env: 'verbose', store: 'main' }, flags: { json: true }, operands: { paths: ['a', 'b'] } },
      ]);
    });

    it("returns the target's exit code", async () => {
      await expect(run(['check', 'bad'], memex)).resolves.toMatchObject({ code: 4 });
    });

    it.each([
      [['check'], 'tool check is deprecated; use tool store check\n'],
      [['ls'], 'tool ls is deprecated; use tool list\n'],
    ])('writes one warning to stderr for %j', async (argv, warning) => {
      await expect(run(argv, memex)).resolves.toStrictEqual({ code: 0, stdout: '', stderr: warning });
    });

    it("prints the target's help, and the warning", async () => {
      const result = await run(['check', '--help'], memex);

      expect(result.code).toBe(0);
      expect(result.stdout.startsWith('Usage: tool store check [options] [<paths>...]\n\n')).toBe(true);
      expect(result.stderr).toBe('tool check is deprecated; use tool store check\n');
    });

    it("points a usage error to the target's help", async () => {
      await expect(run(['check', '--bogus'], memex)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringMatching(
          /^tool check is deprecated; use tool store check\n.*Try 'tool store check --help'\.\n$/s,
        ),
      });
    });

    it('does not suggest a deprecated name for an unknown command', async () => {
      const { stderr } = await run(['chek'], memex);

      expect(stderr).toContain('Unknown command: chek\n');
      expect(stderr).not.toContain('Did you mean');
    });
  });

  describe('default command', () => {
    it('runs when the level has no command token', async () => {
      await expect(run([], v11y)).resolves.toMatchObject({ code: 0 });
      await expect(run(['--json'], v11y)).resolves.toMatchObject({ code: 0 });
      await expect(run(['-q', '--json'], v11y)).resolves.toMatchObject({ code: 0 });

      expect(received).toStrictEqual([
        { command: 'check', flags: { json: false }, operands: { paths: [] } },
        { command: 'check', flags: { json: true }, operands: { paths: [] } },
        { command: 'check', flags: { json: true }, operands: { paths: [] } },
      ]);
    });

    it('splits a cluster at the first flag that the group does not claim', async () => {
      await expect(run(['-qj', 'src'], v11y)).resolves.toMatchObject({ code: 0 });

      expect(received).toStrictEqual([{ command: 'check', flags: { json: true }, operands: { paths: ['src'] } }]);
    });

    it('passes a cluster that starts with a flag that the group does not claim to the command whole', async () => {
      const { code, stderr } = await run(['-jq'], v11y);

      expect(code).toBe(2);
      expect(stderr).toContain('-q');
      expect(stderr).toContain("Try 'tool check --help'.\n");
    });

    it('receives -- and what follows it as operands', async () => {
      await run(['--', '--json'], v11y);

      expect(received).toStrictEqual([{ command: 'check', flags: { json: false }, operands: { paths: ['--json'] } }]);
    });

    it('does not run when the level names a command', async () => {
      await run(['fix'], v11y);

      expect(received).toStrictEqual([{ command: 'fix' }]);
    });

    it('treats an unrecognized word as an unknown command', async () => {
      await expect(run(['fux'], v11y)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringMatching(/^tool: Unknown command: fux\n/),
      });
      expect(received).toStrictEqual([]);
    });

    it('reports its own usage errors with its scope', async () => {
      await expect(run(['--bogus'], v11y)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining("Try 'tool check --help'.\n"),
      });
    });

    it('prints its own help for a help flag after a flag that the group does not claim', async () => {
      expect((await run(['--json', '--help'], v11y)).stdout).toMatch(
        /^Usage: tool check \[options\] \[<paths>\.\.\.\]\n/,
      );
    });
  });

  describe('usage errors', () => {
    it('reports an unknown command', async () => {
      const { code, stderr } = await run(['nope'], tool);

      expect(code).toBe(2);
      expect(stderr).toContain('Unknown command: nope\n');
      expect(stderr).not.toContain('Did you mean');
    });

    it.each([[[]], [['-q']], [['--', 'issue']]])('reports a missing command for %j', async (argv) => {
      await expect(run(argv, tool)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining('A command is required.\n'),
      });
    });

    it('reports a parse error with the scope of the command reached', async () => {
      await expect(run(['issue', 'list', '--bogus'], tool)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining("Try 'tool issue list --help'.\n"),
      });
    });

    it('reports a UsageError thrown by run with that command scope', async () => {
      await expect(run(['fail'], tool)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringMatching(/Bad input\nTry 'tool fail --help'\.\n/),
      });
    });

    it('reports a CliError thrown by run with its exit code and without a pointer to help', async () => {
      await expect(run(['halt'], tool)).resolves.toStrictEqual({
        code: 3,
        stdout: '',
        stderr: 'tool: The keychain is locked; unlock it, then run tool halt again\n',
      });
    });

    it('suggests the closest command between the error and the help pointer', async () => {
      await expect(run(['isue'], tool)).resolves.toStrictEqual({
        code: 2,
        stdout: '',
        stderr: "tool: Unknown command: isue\nDid you mean 'issue'?\nTry 'tool --help'.\n",
      });
    });

    it('suggests the closest long option between the error and the help pointer', async () => {
      await expect(run(['issue', 'list', '--al'], tool)).resolves.toStrictEqual({
        code: 2,
        stdout: '',
        stderr: "tool: Unknown option: --al\nDid you mean '--all'?\nTry 'tool issue list --help'.\n",
      });
    });

    it('suggests --help, which runCli reserves', async () => {
      await expect(run(['issue', 'list', '--hlep'], tool)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining("Did you mean '--help'?\n"),
      });
    });

    it('suggests a group flag that is misspelt before the command token', async () => {
      await expect(run(['--qiuet', 'issue', 'list'], tool)).resolves.toMatchObject({
        code: 2,
        stderr: "tool: Unknown option: --qiuet\nDid you mean '--quiet'?\nTry 'tool --help'.\n",
      });
    });

    it('omits the suggestion for an option far from every long name', async () => {
      const { code, stderr } = await run(['issue', 'list', '--bogus'], tool);

      expect(code).toBe(2);
      expect(stderr).not.toContain('Did you mean');
    });

    it('writes the suggestion of a UsageError thrown by run', async () => {
      await expect(run(['hint'], tool)).resolves.toStrictEqual({
        code: 2,
        stdout: '',
        stderr: "tool: Unknown format: jsno\nDid you mean 'json'?\nTry 'tool hint --help'.\n",
      });
    });

    it('breaks a tie between suggestions in favour of the alphabetically first command', async () => {
      const tied = defineGroup({
        summary: 'Tied',
        commands: {
          cat: defineCommand({ summary: 'Cat', run: () => {} }),
          bar: defineCommand({ summary: 'Bar', run: () => {} }),
        },
      });

      await expect(run(['bat'], tied)).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining("Did you mean 'bar'?\n"),
      });
    });

    it('propagates any other error', async () => {
      await expect(run(['crash'], tool)).rejects.toThrow('boom');
    });
  });

  describe('exit codes', () => {
    it('maps a run that returns nothing to 0, and resolves an async run', async () => {
      await expect(run(['issue', 'list'], tool)).resolves.toMatchObject({ code: 0 });
      await expect(run(['later'], tool)).resolves.toMatchObject({ code: 3 });
    });

    it('maps a result that is not a number to 0, as a void handler may return one', async () => {
      await expect(run(['logged'], tool)).resolves.toMatchObject({ code: 0 });
    });

    it('throws on an exit code outside 0 to 255', async () => {
      await expect(run(['invalid'], tool)).rejects.toThrow('A command returned an invalid exit code: 300');
    });
  });

  it('routes a tree built at runtime from a record like a literal one', async () => {
    const codes: Record<string, number> = { alpha: 4, beta: 5 };
    const root = defineGroup({
      summary: 'Runtime',
      commands: Object.fromEntries(
        Object.entries(codes).map(([name, code]) => [name, defineCommand({ summary: name, run: () => code })]),
      ),
    });

    await expect(run(['beta'], root)).resolves.toMatchObject({ code: 5 });
    expect((await run(['--help'], root)).stdout).toContain('Commands:\n  alpha');
  });

  it('writes only to the injected writers and never exits', async () => {
    using exit = throwOnProcessExit();
    using stdio = captureStdio();

    for (const argv of [['--help'], ['nope'], ['issue', 'list'], ['fail'], ['exec', 'x']]) {
      await run(argv, tool, { version: () => '1' });
    }

    expect(exit.spy).not.toHaveBeenCalled();
    expect(stdio.stdout).toBe('');
    expect(stdio.stderr).toBe('');
  });

  it('runs a context-free root without a context', async () => {
    const stdout = createTextBuffer();
    const root = defineCommand({ summary: 'S', run: () => 0 });

    await expect(runCli([], root, { name: 'tool', stdout, stderr: createTextBuffer() })).resolves.toBe(0);
  });
});

// region | Helpers

/** Returns a value that its type hides, as a logger typed to return `void` may. */
function log(): void {
  const hidden: () => void = () => true;
  return hidden();
}

/** Runs a tree whose root context is `RootContext`, recording both streams. */
async function run(
  argv: string[],
  root: CommandNode<RootContext>,
  options: { version?: () => string } = {},
): Promise<{ code: number; stdout: string; stderr: string }> {
  const stdout = createTextBuffer();
  const stderr = createTextBuffer();
  const code = await runCli(argv, root, { name: 'tool', context: { env: 'test' }, stdout, stderr, ...options });
  return { code, stdout: stdout.text, stderr: stderr.text };
}

// endregion | Helpers
