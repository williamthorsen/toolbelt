import type {
  Cost,
  CumulativeUsage,
  McpServerStdio,
  RequestPermissionRequest,
  SessionUpdate,
  StopReason,
} from '@agentclientprotocol/sdk/unstable';
import type { McpServerFactory } from '@modelcontextprotocol/server';

/**
 * The command that starts an agent harness as an ACP agent, the sign-in method that it is given, the permission
 * mode in which its session runs, and the harness-specific options of its session.
 */
export interface AgentProfile {
  readonly command: string;
  readonly args?: readonly string[];
  /** Variables set over the parent process's environment. */
  readonly env?: Readonly<Record<string, string>>;
  /** The method to authenticate with, used only when the agent lists it. */
  readonly authMethodId?: string;
  /**
   * The session mode in which the harness asks before it runs a tool. The run fails before the prompt is sent
   * when the session does not list it. Without one, the session stays in the mode that the harness chose, which
   * can be a mode of the user's own settings that runs tools without asking.
   */
  readonly permissionModeId?: string;
  /**
   * Sent as `_meta` on `session/new`, through which a harness takes options that ACP does not standardize, such as
   * the settings that isolate the session from the user's own configuration.
   */
  readonly sessionMeta?: Readonly<Record<string, unknown>>;
  /**
   * Reports whether a permission request is a call of a tool on the session's MCP server named `serverName`. A profile
   * without one cannot identify such calls, so `ToolServer.isPreapproved` allows nothing on it. A predicate that throws
   * cancels the turn and fails the run.
   */
  readonly isToolServerCall?: (request: RequestPermissionRequest, serverName: string) => boolean;
  /**
   * Prepares the agent's launch for one run, before `runPrompt` starts the agent, for a harness that reads its MCP
   * servers only from the configuration that it is started with. Its presence serves the run's tools over the stdio
   * bridge, declared only to this hook, whatever MCP transports the agent advertises, and `session/new` declares no
   * `mcpServers`. The launch is disposed once the agent process has exited, however the run ends. A disposal that
   * throws fails a run that otherwise succeeded with an `AgentRunError`, and is ignored when the run has already failed.
   */
  readonly prepareLaunch?: (context: AgentLaunchContext) => Promise<AgentLaunch>;
}

/** What `AgentProfile.prepareLaunch` is given for a run. */
export interface AgentLaunchContext {
  /** The run's working directory, an absolute path. */
  readonly cwd: string;
  /** The stdio declarations of the run's tool server, which the harness must start; empty when the run has none. */
  readonly mcpServers: readonly McpServerStdio[];
}

/** What `AgentProfile.prepareLaunch` adds to the agent's process for a run, disposed when the run ends. */
export interface AgentLaunch extends AsyncDisposable {
  /** Arguments passed after the profile's `args`. */
  readonly args?: readonly string[];
  /** Variables set over the parent process's environment and the profile's `env`. */
  readonly env?: Readonly<Record<string, string>>;
}

/** What a policy decides about one permission request. */
export type PermissionVerdict = 'allow' | 'reject';

/** What a policy is given beside the request. */
export interface PermissionPolicyContext {
  /** Aborts when the turn is cancelled or the run ends, after which the policy's answer is discarded. */
  readonly signal: AbortSignal;
}

/**
 * Decides one of the agent's permission requests. `'allow'` grants the request once, and any other result
 * refuses it once; the client never selects an option that makes the harness stop asking. A request whose
 * options cannot express the decision is answered as cancelled, which refuses it. A policy that throws cancels
 * the turn and fails the run.
 */
export type PermissionPolicy = (
  request: RequestPermissionRequest,
  context: PermissionPolicyContext,
) => PermissionVerdict | undefined | Promise<PermissionVerdict | undefined>;

/** The MCP server through which the app gives the agent its tools. */
export interface ToolServer {
  /** The server's name in the session, under which the agent lists its tools. */
  readonly name: string;
  /** Returns a fresh server for each MCP request, with the app's tools registered on it. */
  readonly createServer: McpServerFactory;
  /**
   * Allows once, without consulting `permissionPolicy`, each of the agent's permission requests that the profile's
   * `isToolServerCall` identifies as a call of one of this server's tools. Allows nothing on a profile that cannot
   * identify such calls.
   */
  readonly isPreapproved?: boolean;
}

/** What `runPrompt` runs, and where. */
export interface RunPromptOptions {
  readonly agent: AgentProfile;
  /** An absolute path, used as the agent's working directory and the session's. */
  readonly cwd: string;
  readonly prompt: string;
  /** Sent as the session's system prompt when the agent supports one, and ahead of the prompt otherwise. */
  readonly instructions?: string;
  /**
   * Served to the agent for the run, over the first MCP transport that the agent advertises among ACP, HTTP, and
   * stdio, or, for a profile with `prepareLaunch`, over stdio declared to that hook. Without one, the session has no
   * MCP servers.
   */
  readonly tools?: ToolServer;
  /** Answers the agent's permission requests. Without one, every request is refused. */
  readonly permissionPolicy?: PermissionPolicy;
  /** Cancels the turn once the prompt is sent, and abandons the run before that. */
  readonly signal?: AbortSignal;
}

/** An update that the agent sent during the turn, or the turn's end, which is always the last event. */
export type RunEvent =
  | { readonly type: 'update'; readonly update: SessionUpdate }
  | {
      readonly type: 'stopped';
      readonly stopReason: StopReason;
      /**
       * The token counts of the run's session and its subagents, as the last `usage_update` that reported a total
       * left them, or, from an agent that reports no total, the counts that its prompt response contains. Absent
       * when the agent reports neither, or cleared its total.
       */
      readonly usage?: CumulativeUsage;
      /** The cost of the session's last `usage_update`, when the agent reports one. */
      readonly cost?: Cost;
    };
