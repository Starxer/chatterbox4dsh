import type { Context } from '@deepseek-ai/cordis'
import { statusVersions } from './status-versions.ts'
import type { CommandInvocation, CommandResult, CommandRuntime } from '@deepseek-ai/dsh-commands'
import type { AgentDefaultModelConfig } from '@deepseek-ai/dsh-agent-default-model'
import type { LlmProviderInfo, LlmModelInfo } from '@deepseek-ai/dsh-llm'
import type { HarnessConversationService } from './harness.ts'
import type { ConversationMessage } from './conversation.ts'
import type { PendingApprovalView } from './feishu-approvals.ts'
import { type CompactToolRowStyle, type DisplayMode, type TranscriptView } from './display-level.ts'
import type { ApiUsageSnapshot } from './api-usage.ts'
import type { DisplaySettings, PreviewLengthField, ToolDetail } from './display-level.ts'
import { PREVIEW_LENGTH_CHOICES } from './display-level.ts'
import { clampPreviewChars, PREVIEW_CHARS } from './config.ts'
import { zh } from './i18n.ts'
import { isElapsedRefreshSeconds, parseElapsedRefreshSeconds, type ElapsedRefreshSeconds } from './config.ts'

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Provided by `@deepseek-ai/dsh-commands`; declared here so this file
     *  does not need a runtime import. */
    commands: CommandRuntime
  }
}

export interface LlmDirectoryLike {
  listProviders(): readonly LlmProviderInfo[]
  listModels(provider: string): Promise<readonly LlmModelInfo[]>
  resolveModelInfo(provider: string, model: string): Promise<{ reasoning?: { efforts: readonly { id: string }[]; defaultEffort?: string } | undefined }>
}

/**
 * Discover every provider/model route so the user can pick one in chat.
 * Returns a sorted list of `provider/model` strings plus the human-readable
 * catalog used to render the response.
 */
async function buildModelCatalog(
  llm: LlmDirectoryLike,
  t: Pick<CommandTranslations, 'modelListHeader' | 'modelListEmpty'>,
): Promise<string> {
  const providers = llm.listProviders()
  if (providers.length === 0) {
    return t.modelListEmpty
  }
  const lines: string[] = [t.modelListHeader]
  for (const provider of providers) {
    let models: readonly LlmModelInfo[]
    try {
      models = await llm.listModels(provider.id)
    } catch {
      models = []
    }
    if (models.length === 0) {
      lines.push(`• \`${provider.id}\` (no models available)`)
      continue
    }
    for (const model of models) {
      lines.push(`• \`${provider.id}/${model.id}\``)
    }
  }
  return lines.join('\n')
}

/** The four card-display switches `/display` manages (see `showReasoning`,
 *  `showToolCalls`, `showToolArgs`, `showToolResults` in the config schema). */
export type DisplayToggleKey = 'reasoning' | 'tools' | 'args' | 'results'

/** Read/write face for the card-display settings, shared by the `/display`
 *  command and the WebUI settings panel (both persist the same config fields). */
export interface DisplayControl {
  get: () => Record<DisplayToggleKey, boolean>
  /**
   * Persist one switch. Persisting is asynchronous, and the readable snapshot
   * only changes once it lands — a caller that re-reads {@link get} afterwards
   * (the interactive card repaints itself) MUST await this.
   */
  set: (key: DisplayToggleKey, value: boolean) => void | Promise<void>
  /** The work-detail level (`transcriptView`), mirroring the WebUI's four. */
  getLevel: () => DisplayMode
  /** Whether the thinking block folds into a panel (default) or shows flat. */
  getFold: () => boolean
  /** Effective display settings (`transcriptView` mode + the switches). */
  getSettings: () => DisplaySettings
  /** Tool detail (`tools` switch); the card and `/display tools` set it. */
  getToolDetail: () => ToolDetail
  setToolDetail: (detail: ToolDetail) => void | Promise<void>
  /** Whether tool argument/result blocks are carried untruncated. */
  getOutputFull: () => boolean
  setOutputFull: (full: boolean) => void | Promise<void>
  /** One truncation length, in characters (see `PREVIEW_CHARS`). */
  getPreviewChars: (field: PreviewLengthField) => number
  setPreviewChars: (field: PreviewLengthField, chars: number) => void | Promise<void>
  /** Persist the fold choice. Asynchronous for the same reason as {@link set}. */
  setFold: (folded: boolean) => void | Promise<void>
  /**
   * Compact turn card: whether earlier steps fold away (default). Off means
   * nothing folds — the card carries every step and a new card opens every 10.
   */
  getStepsFold: () => boolean
  /** Persist the step-fold choice. Asynchronous for the same reason as {@link set}. */
  setStepsFold: (folded: boolean) => void | Promise<void>
  /** Persist the level. Asynchronous for the same reason as {@link set}. */
  setLevel: (level: DisplayMode) => void | Promise<void>
  /** Shared clock refresh interval for compact progress and step placeholders. */
  getElapsedRefreshSeconds: () => number
  setElapsedRefreshSeconds: (seconds: ElapsedRefreshSeconds) => void | Promise<void>
  /** What one tool row of the compact turn card carries (`compactToolRow`). */
  getToolRow: () => CompactToolRowStyle
  /** Persist the row style. Asynchronous for the same reason as {@link setLevel}. */
  setToolRow: (style: CompactToolRowStyle) => void | Promise<void>
}

export interface CommandTranslations {
  readonly modelDescription: string
  readonly modelCurrentHeader: string
  readonly modelUsage: string
  readonly modelListHeader: string
  readonly modelListEmpty: string
  readonly modelSwitched: (provider: string, model: string) => string
  readonly modelUnknown: (route: string) => string
  readonly modelPersisted: string
  readonly modelLiveApplied: string
  /** `/model last` reported no earlier route to go back to. */
  readonly modelLastNone: string
  /** `/model last` needs a live Session; this chat's has to be resumed first. */
  readonly modelLastNoAgent: string
  /** The host's agent exposes no request hooks (older host). */
  readonly modelLastUnsupported: string
  /** Confirmation that only THIS session's route changed. */
  readonly modelLastSwitched: (provider: string, model: string) => string
  readonly newDescription: string
  readonly newUsage: string
  readonly newSessionReady: (sessionId: string) => string
  readonly threadDescription: string
  readonly threadUsage: string
  readonly threadListHeader: string
  readonly threadListEmpty: string
  readonly threadListEntry: (index: number, id: string, title: string, lastActive: string) => string
  readonly threadListEntryOwned: (index: number, id: string, title: string, lastActive: string, ownerLabel: string) => string
  readonly threadSwitched: (index: number, id: string) => string
  readonly threadInvalidIndex: string
  readonly threadArchived: string
  readonly threadOccupied: (ownerLabel: string) => string
  readonly detachDescription: string
  readonly detachUsage: string
  readonly detachInvalidIndex: string
  readonly detachFree: string
  readonly detachReleased: (index: number, id: string, ownerLabel: string) => string
  /** Title fallback when the bridge has no in-memory events for a cold
   *  session; receives the session id so the surface can show a short prefix
   *  that distinguishes multiple cold sessions from one another. */
  readonly threadIdle: (id: string) => string
  readonly threadLastActiveJustNow: string
  readonly threadLastActiveMinutesAgo: (n: number) => string
  readonly threadLastActiveHoursAgo: (n: number) => string
  readonly threadLastActiveDaysAgo: (n: number) => string
  readonly threadLastActiveUnknown: string
  readonly helpDescription: string
  readonly helpFeishuHeader: string
  readonly helpNativeHeader: string
  readonly helpUsage: string
  readonly helpEntry: (name: string, description: string, hint: string | undefined) => string
  readonly helpEmpty: string
  /** Approval-flavored slash command translations. Feishu users without a
   *  clickable card can answer the most recent (or `<shortCode>`-targeted)
   *  pending approval with `/approve` / `/deny`. */
  readonly approveDescription: string
  readonly approveApproveHint: string
  readonly approveApprovedNoPending: string
  readonly approveApproved: (shortCode: string, toolName: string) => string
  readonly approveUnknownShort: (shortCode: string) => string
  readonly denyDescription: string
  readonly denyHint: string
  readonly denyDenied: (shortCode: string, toolName: string) => string
  readonly approveDenyUsage: string
  readonly approvalsDescription: string
  readonly approvalsEmpty: string
  readonly approvalsHeader: string
  readonly approvalsEntry: (index: number, shortCode: string, toolName: string, age: string) => string
  readonly approvalsAgeJustNow: string
  readonly approvalsAgeSeconds: (n: number) => string
  readonly approvalsAgeMinutes: (n: number) => string
  readonly approvalsAgeHours: (n: number) => string
  readonly statusDescription: string
  readonly statusOutput: (meta: { sessionId: string; workspace: string; agentPreset: string; model: string; title: string; turns: number; steps: number; toolCalls: number; inputTokens: number; outputTokens: number; contextWindow: number; lastInputTokens: number; cacheHitRate: number; ttftAvgMs: number; tokensPerSecond: number; llmDurationMs: number; toolDurationMs: number }, apiUsage?: ApiUsageSnapshot & { quota?: number }) => string
  readonly stopDescription: string
  readonly reasoningDescription: string
  readonly reasoningUsage: string
  readonly reasoningCurrent: (effort: string) => string
  readonly reasoningCurrentDefault: string
  readonly reasoningSwitched: (effort: string) => string
  readonly reasoningLevels: string
  readonly reasoningLevelsFrom: (effortIds: readonly string[]) => string
  readonly reasoningUnknown: (level: string) => string
  readonly reasoningShowToggled: (enabled: boolean) => string
  /** The quick effort switch needs a live agent. */
  readonly reasoningNoSession: string
  /** The host exposes no request hooks for an in-session switch. */
  readonly reasoningUnsupported: string
  readonly displayDescription: string
  readonly displayHeader: string
  readonly displayUsage: string
  readonly displayLabel: (key: DisplayToggleKey) => string
  readonly displayState: (label: string, enabled: boolean) => string
  readonly displaySet: (label: string, enabled: boolean) => string
  readonly displayUnknown: (value: string) => string
  /** One work-detail level's own name, spelled as the WebUI spells it. */
  readonly displayLevelName: (level: TranscriptView) => string
  readonly displayLevelSet: (name: string) => string
  /** Shown next to the level in the text listing. */
  readonly displayLevelLabel: string
  readonly displayTickCurrent: (seconds: number) => string
  readonly displayTickSet: (seconds: number) => string
  readonly displayTickUsage: string
  /** Label of the compact tool-row style in `/display` listings. */
  /** Thinking-block fold choice (`/display fold on|off`). */
  readonly displayFoldLabel: string
  readonly displayFoldName: (folded: boolean) => string
  /** Compact always folds the thinking block; the fold choice cannot apply. */
  readonly displayFoldFixedCompact: string
  readonly displayFoldSet: (name: string) => string
  readonly displayFoldUsage: string
  /** Turn-card step behaviour (`/display steps on|off`; compact only). */
  readonly displayStepsFoldLabel: string
  readonly displayStepsFoldName: (folded: boolean) => string
  readonly displayStepsFoldSet: (name: string) => string
  readonly displayStepsFoldUsage: string
  /** Mode (two layouts) and preset (a named bundle of switches). */
  readonly displayModeLabel: string
  readonly displayModeName: (mode: DisplayMode) => string
  /** Tool detail + output truncation. */
  readonly displayToolDetailName: (detail: 'off' | 'summary' | 'full') => string
  readonly displayToolDetailSet: (name: string) => string
  readonly displayToolDetailUsage: string
  readonly displayOutputName: (full: boolean) => string
  readonly displayOutputSet: (name: string) => string
  readonly displayOutputUsage: string
  /** Labels for the override rows in the `/display` report. */
  readonly displayToolDetailLabel: string
  readonly displayOutputLabel: string
  /** Truncation-length rows (`/display length`). */
  readonly displayLengthLabel: string
  readonly displayLengthName: (field: PreviewLengthField, chars: number) => string
  readonly displayLengthSet: (name: string) => string
  readonly displayLengthUsage: string
  /** The retired presets are named in the error so the user knows where to go. */
  readonly displayPresetsGone: string
  readonly displayToolRowLabel: string
  /** One row style's short name (`工具` / `描述 + 工具` / `仅描述`). */
  readonly displayToolRowName: (style: CompactToolRowStyle) => string
  readonly displayToolRowSet: (name: string) => string
  readonly displayToolRowUsage: string
}

/**
 * Format a millisecond timestamp as a coarse relative-time string (e.g.
 * "just now", "5m ago", "3h ago", "2d ago"). Returns the unknown label
 * when the timestamp is missing or invalid.
 */
export function formatRelativeTime(timestamp: number, t: CommandTranslations, now: number = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return t.threadLastActiveUnknown
  const delta = now - timestamp
  if (delta < 0) return t.threadLastActiveJustNow
  const minutes = Math.floor(delta / 60_000)
  if (minutes < 1) return t.threadLastActiveJustNow
  if (minutes < 60) return t.threadLastActiveMinutesAgo(minutes)
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t.threadLastActiveHoursAgo(hours)
  const days = Math.floor(hours / 24)
  return t.threadLastActiveDaysAgo(days)
}

/** Format the age of a pending approval as a short relative-time string. */
function formatApprovalAge(createdAt: number, t: Pick<CommandTranslations, 'approvalsAgeJustNow' | 'approvalsAgeSeconds' | 'approvalsAgeMinutes' | 'approvalsAgeHours'>, now: number = Date.now()): string {
  const delta = Math.max(0, now - createdAt)
  const seconds = Math.floor(delta / 1000)
  if (seconds < 5) return t.approvalsAgeJustNow
  if (seconds < 60) return t.approvalsAgeSeconds(seconds)
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return t.approvalsAgeMinutes(minutes)
  const hours = Math.floor(minutes / 60)
  return t.approvalsAgeHours(hours)
}

/** Parse `provider/model` or `provider/model:reasoning-effort` from the raw input. */
function parseModelRoute(rawInput: string): { provider: string; model: string; reasoningEffort?: string } | undefined {
  const trimmed = rawInput.trim()
  if (trimmed === '') return undefined
  const segments = trimmed.split('/')
  if (segments.length !== 2) return undefined
  const provider = segments[0]?.trim() ?? ''
  const modelSegment = segments[1]?.trim() ?? ''
  if (provider === '' || modelSegment === '') return undefined
  const modelParts = modelSegment.split(':')
  const model = modelParts[0]?.trim() ?? ''
  const reasoningEffort = modelParts[1]?.trim()
  if (model === '') return undefined
  return reasoningEffort === undefined || reasoningEffort === ''
    ? { provider, model }
    : { provider, model, reasoningEffort }
}

/**
 * Surface that backs the approval slash commands. Held by `index.ts` so the
 * approvals listener owns the registry; the command handlers receive only
 * read access plus a `settle` callback that mirrors the card-click path
 * (so the card-click and slash-command paths share one apiproxy call site).
 */
export interface ApprovalControl {
  pendingForSession(sessionId: string): PendingApprovalView[]
  findPending(sessionId: string, rpcIdOrShort: string): PendingApprovalView | undefined
  settle(view: PendingApprovalView, outcome: 'allowed-once' | 'rejected'): Promise<void>
}

/**
 * Register every `/`-prefixed command owned by the Feishu channel. The bridge
 * is supplied as a narrow structural view so handlers can read and mutate the
 * per-chat state without depending on the full service surface.
 *
 * `chatMessageFor` recovers the inbound chat coordinates from a closure
 * maintained by `index.ts` because the `CommandInvocation` shape only carries
 * the agent (and therefore the session), not the chatId/threadId the bridge
 * needs.
 */
export interface SessionControllerLike {
  selectModel(request: { sessionId: string; provider: string; model: string; reasoningEffort?: string }): Promise<unknown>
}

export function registerLarkCommands(
  ctx: Context,
  llm: LlmDirectoryLike,
  agentDefaultModel: AgentDefaultModelConfig,
  bridge: Pick<
    HarnessConversationService,
    'startNewSession' | 'switchToSession' | 'detachSession' | 'listSessions' | 'getSessionMeta' | 'sessionCurrentSelection' | 'recentRoutes' | 'switchRoute' | 'rememberModelRoute' | 'resolveAgent' | 'resolveSessionIdFor' | 'describeChatKey'
  >,
  chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
  commands: Pick<CommandRuntime, 'list'>,
  approvals: ApprovalControl,
  showReasoning: { get: () => boolean; toggle: () => void },
  display: DisplayControl,
  sessionController: SessionControllerLike,
  apiUsage?: () => (ApiUsageSnapshot & { quota?: number }) | undefined,
): void {
  ctx.effect(function* () {
    yield ctx.commands.register({
      name: 'model',
      description: t.modelDescription,
      handler: invocation => handleModelCommand(
        invocation,
        llm,
        agentDefaultModel,
        bridge,
        chatMessageFor,
        t,
        sessionController,
      ),
    })
    yield ctx.commands.register({
      name: 'new',
      description: t.newDescription,
      handler: invocation => handleNewCommand(
        invocation,
        bridge,
        chatMessageFor,
        t,
      ),
    })
    yield ctx.commands.register({
      name: 'session',
      description: t.threadDescription,
      handler: invocation => handleThreadCommand(
        invocation,
        bridge,
        chatMessageFor,
        t,
      ),
    })
    yield ctx.commands.register({
      name: 'detach',
      description: t.detachDescription,
      handler: invocation => handleDetachCommand(
        invocation,
        bridge,
        t,
      ),
    })
    yield ctx.commands.register({
      name: 'help',
      description: t.helpDescription,
      handler: invocation => handleHelpCommand(invocation, commands, t),
    })
    yield ctx.commands.register({
      name: 'approve',
      description: t.approveDescription,
      handler: invocation => handleApprovalCommand(invocation, approvals, 'allowed-once', t),
    })
    yield ctx.commands.register({
      name: 'deny',
      description: t.denyDescription,
      handler: invocation => handleApprovalCommand(invocation, approvals, 'rejected', t),
    })
    yield ctx.commands.register({
      name: 'approvals',
      description: t.approvalsDescription,
      handler: invocation => handleListApprovalsCommand(invocation, approvals, t),
    })
    yield ctx.commands.register({
      name: 'status',
      description: t.statusDescription,
      handler: invocation => handleStatusCommand(invocation, bridge, chatMessageFor, t, apiUsage),
    })
    yield ctx.commands.register({
      name: 'reasoning',
      description: t.reasoningDescription,
      handler: invocation => handleReasoningCommand(
        invocation,
        llm,
        agentDefaultModel,
        bridge,
        chatMessageFor,
        t,
        showReasoning,
        sessionController,
      ),
    })
    yield ctx.commands.register({
      name: 'display',
      description: t.displayDescription,
      handler: invocation => handleDisplayCommand(invocation, t, display),
    })
  }, 'dsh-feishu: /model /new /session /detach /help /approve /deny /approvals /status /reasoning /display commands')
}

export async function handleModelCommand(
  invocation: CommandInvocation,
  llm: LlmDirectoryLike,
  agentDefaultModel: AgentDefaultModelConfig,
  bridge: Pick<HarnessConversationService, 'resolveAgent' | 'resolveSessionIdFor' | 'sessionCurrentSelection' | 'recentRoutes' | 'switchRoute' | 'rememberModelRoute'>,
  chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
  sessionController: SessionControllerLike,
): Promise<CommandResult> {
  const rawInput = invocation.rawInput.trim()
  if (rawInput === 'list') {
    const list = await buildModelCatalog(llm, t)
    return { kind: 'success', text: list }
  }
  if (rawInput === 'last') {
    // Quick switch back to the previous route. Deliberately Session-local: the
    // global default is never written here, so no other chat (and no rebuilt
    // session after a restart) can pick this up.
    const message = chatMessageFor(invocation)
    const routes = await bridge.recentRoutes(message)
    let current: { provider?: string; model?: string } | undefined
    try {
      current = await bridge.sessionCurrentSelection(message)
    } catch {
      current = undefined
    }
    const target = routes.find(candidate => candidate.provider !== current?.provider || candidate.model !== current?.model)
    if (target === undefined) return { kind: 'error', text: t.modelLastNone }
    const providers = new Set(llm.listProviders().map(provider => provider.id))
    if (!providers.has(target.provider)) {
      return { kind: 'error', text: `${t.modelUnknown(`${target.provider}/${target.model}`)}\n${t.modelUsage}` }
    }
    const outcome = await bridge.switchRoute(message, {
      provider: target.provider,
      model: target.model,
      ...(target.reasoningEffort === undefined ? {} : { reasoningEffort: target.reasoningEffort }),
    })
    if (!outcome.ok) {
      return {
        kind: 'error',
        text: outcome.reason === 'no-agent'
          ? t.modelLastNoAgent
          : outcome.reason === 'rejected' && outcome.detail !== undefined ? outcome.detail : t.modelLastUnsupported,
      }
    }
    return { kind: 'success', text: t.modelLastSwitched(target.provider, target.model) }
  }
  const route = parseModelRoute(rawInput)
  if (rawInput !== '' && route === undefined) {
    return { kind: 'error', text: `${t.modelUnknown(rawInput)}\n${t.modelUsage}` }
  }
  const defaultCurrent = agentDefaultModel.currentSelection()
  if (route === undefined) {
    // Show the model THIS session actually runs, not the global default. A
    // WebUI switch / session creation can set a per-session model without
    // touching the global default (see `sessionCurrentSelection`).
    let sessionCurrent: { provider: string; model: string; reasoningEffort?: string } | undefined
    try {
      sessionCurrent = await bridge.sessionCurrentSelection(chatMessageFor(invocation))
    } catch {
      sessionCurrent = undefined
    }
    const current = sessionCurrent ?? {
      provider: defaultCurrent.provider,
      model: defaultCurrent.model,
      ...(defaultCurrent.reasoningEffort !== undefined ? { reasoningEffort: String(defaultCurrent.reasoningEffort) } : {}),
    }
    return {
      kind: 'success',
      text: `${t.modelCurrentHeader}\n• \`${current.provider}/${current.model}\``,
    }
  }
  const providers = new Set(llm.listProviders().map(provider => provider.id))
  if (!providers.has(route.provider)) {
    return { kind: 'error', text: `${t.modelUnknown(`${route.provider}/${route.model}`)}\n${t.modelUsage}` }
  }
  const selection = {
    provider: route.provider,
    model: route.model,
    ...route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort as never },
  }
  // saveSelection accepts a string-typed reasoning effort; cast at the boundary
  // because the parser does not yet know the target provider's brand type.
  await agentDefaultModel.saveSelection(selection as Parameters<AgentDefaultModelConfig['saveSelection']>[0])
  // Sync to the live agent and WebUI via the session controller. This
  // internally calls `selectForNextRequest` (writes the agent-scoped ref the
  // WebUI reads) AND `agentDefaultModel.saveSelection` (persists). For chats
  // without a live agent yet, the session controller's `resolveAgent` will
  // create one — that's an intentional consequence of the new atomic API.
  try {
    const message = chatMessageFor(invocation)
    const sessionId = bridge.resolveSessionIdFor(message)
    await sessionController.selectModel({
      sessionId,
      provider: route.provider,
      model: route.model,
      ...route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort },
    })
    bridge.rememberModelRoute({
      provider: route.provider,
      model: route.model,
      ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }),
    })
    return { kind: 'success', text: `${t.modelSwitched(route.provider, route.model)}\n${t.modelLiveApplied}` }
  } catch {
    return { kind: 'success', text: `${t.modelSwitched(route.provider, route.model)}\n${t.modelPersisted}` }
  }
}

/**
 * Handle `/reasoning [level] [show on|off]`. Show or change the reasoning effort.
 * The setting is persisted through agentDefaultModel.saveSelection so it
 * survives DSH restarts. `show on|off` toggles reasoning content display.
 *
 * Effort levels are resolved dynamically from the model's actual capabilities
 * via `llm.resolveModelInfo()`, not from a hardcoded list.
 */
export async function handleReasoningCommand(
  invocation: CommandInvocation,
  llm: LlmDirectoryLike,
  agentDefaultModel: AgentDefaultModelConfig,
  bridge: Pick<HarnessConversationService, 'resolveSessionIdFor' | 'sessionCurrentSelection' | 'switchRoute'>,
  chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
  showReasoning: { get: () => boolean; toggle: () => void },
  sessionController: SessionControllerLike,
): Promise<CommandResult> {
  const rawInput = invocation.rawInput.trim().toLowerCase()
  const message = chatMessageFor(invocation)
  // Prefer the route THIS session runs: the global default is only the fallback
  // for a session that never recorded one.
  const sessionRoute = await bridge.sessionCurrentSelection(message).catch(() => undefined)
  const fallback = agentDefaultModel.currentSelection()
  const current = sessionRoute ?? {
    provider: fallback.provider,
    model: fallback.model,
    ...(fallback.reasoningEffort !== undefined ? { reasoningEffort: String(fallback.reasoningEffort) } : {}),
  }
  const currentEffort = current.reasoningEffort ? String(current.reasoningEffort) : undefined

  // Resolve this model's actual supported efforts dynamically.
  let supportedEffortIds: string[] | undefined
  let modelDefaultEffort: string | undefined
  try {
    const info = await llm.resolveModelInfo(current.provider, current.model)
    if (info.reasoning?.efforts && info.reasoning.efforts.length > 0) {
      supportedEffortIds = info.reasoning.efforts.map(e => e.id)
      modelDefaultEffort = info.reasoning.defaultEffort
    }
  } catch {
    // If resolution fails, we can still show current state but cannot validate new levels.
  }

  // Handle "show on/off" sub-command
  if (rawInput.startsWith('show')) {
    const arg = rawInput.slice(4).trim()
    if (arg === 'on' || arg === 'off') {
      const desired = arg === 'on'
      if (showReasoning.get() !== desired) {
        showReasoning.toggle()
      }
      return { kind: 'success', text: t.reasoningShowToggled(desired) }
    }
    // Show current state
    const state = showReasoning.get() ? 'on' : 'off'
    return { kind: 'success', text: `🧠 Reasoning content display: **${state}**\nUse \`/reasoning show on|off\` to toggle.` }
  }

  // Build dynamic levels string from actual model capabilities
  const buildLevelsString = (): string => {
    if (supportedEffortIds && supportedEffortIds.length > 0) {
      return t.reasoningLevelsFrom(supportedEffortIds)
    }
    // Fallback if we couldn't resolve model info
    return t.reasoningLevels
  }

  // No argument → show current level + show state
  if (rawInput === '') {
    const display = currentEffort ?? t.reasoningCurrentDefault
    const showState = showReasoning.get() ? 'on' : 'off'
    const lines = [
      t.reasoningCurrent(display),
      `🧠 Reasoning display: **${showState}**`,
      '',
      buildLevelsString(),
    ]
    return { kind: 'success', text: lines.join('\n') }
  }

  // Validate level against model's actual supported efforts
  if (supportedEffortIds !== undefined) {
    if (!supportedEffortIds.includes(rawInput)) {
      return { kind: 'error', text: `${t.reasoningUnknown(rawInput)}\n${buildLevelsString()}` }
    }
  } else {
    // Fallback if we couldn't resolve model info: allow the input (DSH will validate)
    if (!['off', 'low', 'high', 'max'].includes(rawInput)) {
      return { kind: 'error', text: `${t.reasoningUnknown(rawInput)}\n${buildLevelsString()}` }
    }
  }

  const level = rawInput

  // Auto-downgrade: if the level is not supported, fall back to model default or undefined
  let effectiveLevel: string | undefined = level
  if (supportedEffortIds !== undefined && !supportedEffortIds.includes(level)) {
    effectiveLevel = (modelDefaultEffort !== undefined && supportedEffortIds.includes(modelDefaultEffort))
      ? modelDefaultEffort
      : undefined
  }

  // Preserve existing provider/model, only change reasoningEffort
  // Session-local on purpose: the old path saved the effort as the GLOBAL
  // default and rebuilt other sessions from it. `switchRoute` installs the
  // route on the live agent only; the next request records it, which is what a
  // later resume reads.
  const outcome = await bridge.switchRoute(message, {
    provider: current.provider,
    model: current.model,
    ...(effectiveLevel === undefined ? {} : { reasoningEffort: effectiveLevel }),
  })
  if (!outcome.ok) {
    return {
      kind: 'error',
      text: outcome.reason === 'no-agent'
        ? t.reasoningNoSession
        : outcome.reason === 'rejected' && outcome.detail !== undefined ? outcome.detail : t.reasoningUnsupported,
    }
  }
  return { kind: 'success', text: t.reasoningSwitched(level) }
}

/** Accepted aliases for a `/display` target key. */
const DISPLAY_KEY_ALIASES: Record<string, DisplayToggleKey> = {
  reasoning: 'reasoning',
  think: 'reasoning',
  thinking: 'reasoning',
  tools: 'tools',
  tool: 'tools',
  args: 'args',
  arguments: 'args',
  params: 'args',
  parameters: 'args',
  results: 'results',
  result: 'results',
}

/** Resolve a `/display` target token to its key, or `undefined` when unknown. */
function resolveDisplayKey(value: string | undefined): DisplayToggleKey | undefined {
  return value === undefined ? undefined : DISPLAY_KEY_ALIASES[value]
}

/** Parse an on/off token (`on|off`, `true|false`, `1|0`, `开|关`). */
function parseDisplayValue(value: string | undefined): boolean | undefined {
  switch (value) {
    case 'on': case 'true': case '1': case '开': return true
    case 'off': case 'false': case '0': case '关': return false
    default: return undefined
  }
}

const DISPLAY_KEYS: readonly DisplayToggleKey[] = ['reasoning', 'tools', 'args', 'results']

/** Accepted spellings for each compact tool-row style. */
const DISPLAY_TOOL_ROW_ALIASES: Record<string, CompactToolRowStyle> = {
  tool: 'tool',
  tools: 'tool',
  both: 'tool-description',
  'tool-description': 'tool-description',
  'tool+description': 'tool-description',
  description: 'description',
  desc: 'description',
  only: 'description',
}

/**
 * Accepted MODE spellings, including the WebUI's two legacy names.
 *
 * Three modes now: `minimal`, `compact` and `detailed`. The retired level names
 * still type, because a habit should not become an error: `standard` / `verbose`
 * are intercepted above with their "presets are gone" hint, and the rest map
 * onto the mode that reads closest to what they meant.
 */
const DISPLAY_LEVEL_ALIASES: Record<string, DisplayMode> = {
  minimal: 'minimal',
  min: 'minimal',
  compact: 'compact',
  simple: 'compact',
  concise: 'compact',
  normal: 'detailed',
  detailed: 'detailed',
  detail: 'detailed',
  full: 'detailed',
  expanded: 'detailed',
  verbose: 'detailed',
}

/**
 * Handle `/display [reasoning|tools|args|results] [on|off]`,
 * `/display <level>`, `/display tick [3|5|10|30]` and
 * `/display toolrow tool|both|description`.
 *
 * With no argument it reports the level plus all four switches; with a switch
 * and a value it flips that one; with a bare level name it switches the level.
 * All of them are the same config fields the WebUI settings panel writes
 * (`transcriptView` / `showReasoning` / `showToolCalls` / `showToolArgs` /
 * `showToolResults`), so the two surfaces always agree.
 *
 * Note the WebUI's own legacy reading: a stored `normal` means `detailed` and a
 * stored `expanded` also means `detailed` (0.2.0 no longer offers either). The
 * `/display` aliases are deliberately NOT that mapping — this is a command the
 * user types NOW, so `expanded` is the natural spelling for the most detailed
 * level ("完全展开"). {@link parseTranscriptView} still reads a stored value the
 * WebUI way, and that is the only thing that decides what an upgrade does.
 */
export async function handleDisplayCommand(
  invocation: CommandInvocation,
  t: CommandTranslations,
  display: DisplayControl,
): Promise<CommandResult> {
  const raw = invocation.rawInput.trim().toLowerCase()
  if (raw === '') {
    const settings = display.getSettings()
    // `minimal` renders no clock, no thinking and no tool payloads, so every row
    // below the mode would be inert there — the report lists only the mode.
    const others = settings.mode === 'minimal'
      ? []
      : [
        `${t.displayFoldLabel}: ${t.displayFoldName(settings.reasoningFold)}`,
        ...(settings.mode === 'compact' ? [t.displayFoldFixedCompact] : []),
        ...(settings.mode === 'compact' ? [`${t.displayStepsFoldLabel}: ${t.displayStepsFoldName(display.getStepsFold())}`] : []),
        `${t.displayToolRowLabel}: ${t.displayToolRowName(display.getToolRow())}`,
        `${t.displayToolDetailLabel}: ${t.displayToolDetailName(settings.tools)}`,
        `${t.displayOutputLabel}: ${t.displayOutputName(display.getOutputFull())}`,
        `${t.displayLengthLabel}: ${t.displayLengthName('args', display.getPreviewChars('args'))}`
          + ` · ${t.displayLengthName('result', display.getPreviewChars('result'))}`,
        t.displayTickCurrent(parseElapsedRefreshSeconds(display.getElapsedRefreshSeconds())),
      ]
    const lines = [
      `${t.displayModeLabel}: ${t.displayModeName(settings.mode)}`,
      ...others,
    ]
    return { kind: 'success', text: `${t.displayHeader}\n${lines.join('\n')}` }
  }
  const [rawKey, rawValue, extra] = raw.split(/\s+/u)
  if (rawKey === 'fold') {
    if (rawValue === undefined) {
      return {
        kind: 'success',
        text: `${t.displayFoldLabel}: ${t.displayFoldName(display.getFold())}`
          + `${display.getSettings().mode === 'compact' ? `\n${t.displayFoldFixedCompact}` : ''}`
          + `\n${t.displayFoldUsage}`,
      }
    }
    const folded = rawValue === 'on' || rawValue === 'fold' || rawValue === 'folded'
      ? true
      : rawValue === 'off' || rawValue === 'flat' ? false : undefined
    if (extra !== undefined || folded === undefined) {
      return { kind: 'error', text: t.displayFoldUsage }
    }
    await display.setFold(folded)
    return { kind: 'success', text: t.displayFoldSet(t.displayFoldName(folded)) }
  }
  if (rawKey === 'steps') {
    if (rawValue === undefined) {
      return {
        kind: 'success',
        text: `${t.displayStepsFoldLabel}: ${t.displayStepsFoldName(display.getStepsFold())}\n${t.displayStepsFoldUsage}`,
      }
    }
    const folded = rawValue === 'on' || rawValue === 'fold' || rawValue === 'folded'
      ? true
      : rawValue === 'off' || rawValue === 'page' || rawValue === 'paged' ? false : undefined
    if (extra !== undefined || folded === undefined) {
      return { kind: 'error', text: t.displayStepsFoldUsage }
    }
    await display.setStepsFold(folded)
    return { kind: 'success', text: t.displayStepsFoldSet(t.displayStepsFoldName(folded)) }
  }
  if (rawKey === 'tools') {
    const detail = rawValue === undefined
      ? undefined
      : (['off', 'summary', 'full'] as const).find(value => value === rawValue)
    if (detail === undefined) {
      return rawValue === undefined
        ? { kind: 'success', text: `${t.displayToolDetailLabel}: ${t.displayToolDetailName(display.getToolDetail())}\n${t.displayToolDetailUsage}` }
        : { kind: 'error', text: t.displayToolDetailUsage }
    }
    await display.setToolDetail(detail)
    return { kind: 'success', text: t.displayToolDetailSet(t.displayToolDetailName(detail)) }
  }
  if (rawKey === 'output') {
    if (rawValue === undefined) {
      return { kind: 'success', text: `${t.displayOutputLabel}: ${t.displayOutputName(display.getOutputFull())}\n${t.displayOutputUsage}` }
    }
    const full = rawValue === 'full' || rawValue === 'on' || rawValue === 'true'
      ? true
      : rawValue === 'cut' || rawValue === 'off' || rawValue === 'false' ? false : undefined
    if (full === undefined || extra !== undefined) return { kind: 'error', text: t.displayOutputUsage }
    await display.setOutputFull(full)
    return { kind: 'success', text: t.displayOutputSet(t.displayOutputName(full)) }
  }
  if (rawKey === 'length') {
    const field = rawValue === 'args' || rawValue === 'argument' || rawValue === 'arguments' ? 'args'
      : rawValue === 'result' || rawValue === 'results' ? 'result'
        : undefined
    if (field === undefined) {
      return { kind: 'error', text: t.displayLengthUsage }
    }
    if (extra === undefined) {
      return {
        kind: 'success',
        text: `${t.displayLengthLabel}: ${t.displayLengthName(field, display.getPreviewChars(field))}\n${t.displayLengthUsage}`,
      }
    }
    const chars = clampPreviewChars(field, Number(extra))
    await display.setPreviewChars(field, chars)
    return { kind: 'success', text: t.displayLengthSet(t.displayLengthName(field, chars)) }
  }
  if (rawKey === 'toolrow' || rawKey === 'tool-row') {
    if (rawValue === undefined) {
      return {
        kind: 'success',
        text: `${t.displayToolRowLabel}: ${t.displayToolRowName(display.getToolRow())}\n${t.displayToolRowUsage}`,
      }
    }
    const style = DISPLAY_TOOL_ROW_ALIASES[rawValue]
    if (extra !== undefined || style === undefined) {
      return { kind: 'error', text: t.displayToolRowUsage }
    }
    await display.setToolRow(style)
    return { kind: 'success', text: t.displayToolRowSet(t.displayToolRowName(style)) }
  }
  if (rawKey === 'tick') {
    if (rawValue === undefined) {
      return { kind: 'success', text: `${t.displayTickCurrent(parseElapsedRefreshSeconds(display.getElapsedRefreshSeconds()))}\n${t.displayTickUsage}` }
    }
    const seconds = Number(rawValue)
    if (extra !== undefined || !/^(3|5|10|30)$/u.test(rawValue) || !isElapsedRefreshSeconds(seconds)) {
      return { kind: 'error', text: t.displayTickUsage }
    }
    await display.setElapsedRefreshSeconds(seconds)
    return { kind: 'success', text: t.displayTickSet(seconds) }
  }

  // A bare mode name (one token) switches the topology. The old `standard` /
  // `verbose` presets are gone on purpose: they duplicated the mode row and the
  // switches, so those two words now point at the switches instead.
  if (rawValue === undefined) {
    if (rawKey === 'standard' || rawKey === 'verbose') {
      return { kind: 'error', text: t.displayPresetsGone }
    }
    const level = DISPLAY_LEVEL_ALIASES[rawKey ?? '']
    if (level === 'minimal' || level === 'compact' || level === 'detailed') {
      await display.setLevel(level)
      return { kind: 'success', text: t.displayLevelSet(t.displayModeName(level)) }
    }
  }

  const key = resolveDisplayKey(rawKey)
  if (key === undefined) {
    return { kind: 'error', text: `${t.displayUnknown(rawKey ?? raw)}\n${t.displayUsage}` }
  }
  const value = parseDisplayValue(rawValue)
  if (value === undefined) {
    return { kind: 'error', text: t.displayUsage }
  }
  await display.set(key, value)
  return { kind: 'success', text: t.displaySet(t.displayLabel(key), value) }
}

/**
 * Handle `/new`. Since the card flow (workspace → preset → model) is the
 * primary path and is started by the channel-level handler, the command
 * runtime entry only surfaces the required text form. The channel handler
 * intercepts `/new` before reaching the agent's command runtime, so this
 * fallback is defensive: it requires explicit workspace + preset arguments.
 */
async function handleNewCommand(
  invocation: CommandInvocation,
  _bridge: Pick<HarnessConversationService, 'startNewSession'>,
  _chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
): Promise<CommandResult> {
  const args = invocation.rawInput.trim().split(/\s+/).filter(s => s !== '')
  if (args.length < 2) {
    return { kind: 'error', text: t.newUsage }
  }
  // The channel handler performs the actual creation with card feedback;
  // reaching this fallback means the message bypassed the channel, so we
  // refuse rather than silently create a session without workspace/preset.
  return { kind: 'error', text: t.newUsage }
}

/**
 * Handle `/session`. With no argument, list every persisted session so the
 * user can pick one by index; with a numeric argument, switch the chat to
 * that session. Listing never mutates state, so it is always safe to call.
 */
async function handleThreadCommand(
  invocation: CommandInvocation,
  bridge: Pick<HarnessConversationService, 'switchToSession' | 'listSessions' | 'describeChatKey'>,
  chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
): Promise<CommandResult> {
  const rawInput = invocation.rawInput.trim()
  if (rawInput === '') {
    const sessions = await bridge.listSessions()
    if (sessions.length === 0) {
      return { kind: 'success', text: t.threadListEmpty }
    }
    const lines = [t.threadListHeader]
    sessions.forEach((entry, index) => {
      // Cold sessions have no in-memory log to read titles from; show a short
      // id prefix instead of "(untitled)" so the user can still distinguish
      // them from live ones they have just started.
      const title = entry.title === '' ? t.threadIdle(entry.id) : entry.title.replace(/\s+/g, ' ').slice(0, 60)
      const lastActive = formatRelativeTime(entry.updatedAt, t)
      const ownerLabel = entry.ownedBy === undefined ? undefined : bridge.describeChatKey(entry.ownedBy)
      lines.push(ownerLabel === undefined
        ? t.threadListEntry(index + 1, entry.id, title, lastActive)
        : t.threadListEntryOwned(index + 1, entry.id, title, lastActive, ownerLabel))
    })
    lines.push(t.threadUsage)
    return { kind: 'success', text: lines.join('\n') }
  }
  const index = Number.parseInt(rawInput, 10)
  if (!Number.isInteger(index) || index < 1) {
    return { kind: 'error', text: `${t.threadInvalidIndex}\n${t.threadUsage}` }
  }
  const sessions = await bridge.listSessions()
  const entry = sessions[index - 1]
  if (entry === undefined) {
    return { kind: 'error', text: `${t.threadInvalidIndex}\n${t.threadUsage}` }
  }
  const result = bridge.switchToSession(chatMessageFor(invocation), entry.id)
  if (result === 'archived') {
    return { kind: 'error', text: t.threadArchived }
  }
  if (result === 'occupied') {
    const ownerLabel = entry.ownedBy === undefined ? '另一个对话框' : bridge.describeChatKey(entry.ownedBy)
    return { kind: 'error', text: t.threadOccupied(ownerLabel) }
  }
  return { kind: 'success', text: t.threadSwitched(index, entry.id) }
}

/**
 * Handle `/detach`. Force-releases one session (by `/session` list index) so
 * any dialog can switch onto it; the previous owner is reset to a brand-new
 * session (same effect as `/new` in that dialog).
 */
async function handleDetachCommand(
  invocation: CommandInvocation,
  bridge: Pick<HarnessConversationService, 'detachSession' | 'listSessions'>,
  t: CommandTranslations,
): Promise<CommandResult> {
  const index = Number.parseInt(invocation.rawInput.trim(), 10)
  if (!Number.isInteger(index) || index < 1) {
    return { kind: 'error', text: `${t.detachInvalidIndex}\n${t.detachUsage}` }
  }
  const sessions = await bridge.listSessions()
  const entry = sessions[index - 1]
  if (entry === undefined) {
    return { kind: 'error', text: `${t.detachInvalidIndex}\n${t.detachUsage}` }
  }
  const outcome = bridge.detachSession(entry.id)
  if (outcome.kind === 'free') {
    return { kind: 'success', text: t.detachFree }
  }
  return { kind: 'success', text: t.detachReleased(index, entry.id, outcome.ownerLabel) }
}

/**
 * Slash commands owned by this Feishu plugin. Used by `/help` to split the
 * runtime's command list into a "dsh-feishu" section and a "DSH built-in"
 * section, so the user sees which commands come from this plugin and which are
 * part of DSH itself.
 */
const FEISHU_OWNED_COMMANDS = new Set<string>([
  'model', 'new', 'session', 'detach', 'help', 'approve', 'deny', 'approvals',
  'status', 'reasoning', 'display', 'busy', 'steer', 'queue', 'permission', 'stop', 'fork',
])
export { FEISHU_OWNED_COMMANDS }

/**
 * Feishu commands handled directly in `src/index.ts`'s `executeSlashCommand`
 * rather than registered on the command runtime, so they never appear in
 * `commands.list()`. `/help` supplies their metadata here so they still show up
 * in the dsh-feishu section.
 */
const FEISHU_INTERCEPTED_COMMANDS: Array<{ name: string; description: string; hint?: string }> = [
  { name: 'stop', description: '停止当前运行中的智能体（同 WebUI 的停止按钮），并丢弃排队中的消息' },
  { name: 'busy', description: '设置智能体繁忙时发送消息的处理方式（排队发送 / 插话发送，持久化）', hint: '[queue|steer]' },
  { name: 'steer', description: '把一条消息注入当前运行中的本轮（插话发送）', hint: '<内容>' },
  { name: 'queue', description: '把一条消息排队为新一轮运行（排队发送）', hint: '<内容>' },
  { name: 'permission', description: '切换权限预设（沙箱模式与审批策略）', hint: '[read-only|workspace-write|danger-full-access]' },
  { name: 'subagents', description: zh.subagentsCommandDescription, hint: '[tree]' },
  { name: 'lang', description: '切换语言（中文 / English，或跟随 DSH）', hint: '[zh|en|auto]' },
  { name: 'fork', description: '分叉会话：不带参数打开可预览的轮次选择卡片；/fork <轮次> 直接分叉', hint: '[turn]' },
]
export { FEISHU_INTERCEPTED_COMMANDS }

/**
 * Handle `/help`. Lists every slash command currently registered on the
 * receiving agent's command view, split into the commands this Feishu plugin
 * contributes and the commands DSH (and other plugins) provide. Commands
 * intercepted directly by the plugin (busy/steer/queue/permission/stop) are
 * appended to the plugin section even though they are not registered on the
 * command runtime. Listing reads the command runtime directly so newly-added
 * DSH commands appear without any change to this plugin.
 */
export async function handleHelpCommand(
  invocation: CommandInvocation,
  commands: Pick<CommandRuntime, 'list'>,
  t: CommandTranslations,
): Promise<CommandResult> {
  const descriptors = commands.list(invocation.agent)
  const native = descriptors.filter(d => !FEISHU_OWNED_COMMANDS.has(d.name))
  // Registered Feishu commands first, then any intercepted ones not already
  // present (e.g. busy/steer/queue/permission/stop, which only exist here).
  // Normalize to a single { name, description, hint } shape for rendering.
  const feishu: Array<{ name: string; description: string; hint?: string }> = [
    ...descriptors.filter(d => FEISHU_OWNED_COMMANDS.has(d.name)).map(d => ({
      name: d.name,
      description: d.description,
      ...(d.input?.hint !== undefined ? { hint: d.input.hint } : {}),
    })),
    ...FEISHU_INTERCEPTED_COMMANDS.filter(d => !descriptors.some(x => x.name === d.name)),
  ]
  // Stable, readable ordering within each group.
  native.sort((a, b) => a.name.localeCompare(b.name))
  feishu.sort((a, b) => a.name.localeCompare(b.name))
  if (feishu.length === 0 && native.length === 0) {
    return { kind: 'success', text: t.helpEmpty }
  }
  const lines: string[] = []
  if (feishu.length > 0) {
    lines.push(t.helpFeishuHeader)
    for (const d of feishu) {
      lines.push(t.helpEntry(d.name, d.description, d.hint))
    }
  }
  if (native.length > 0) {
    lines.push(t.helpNativeHeader)
    for (const d of native) {
      lines.push(t.helpEntry(d.name, d.description, d.input?.hint))
    }
  }
  lines.push(t.helpUsage)
  return { kind: 'success', text: lines.join('\n') }
}

/**
 * Render only the dsh-feishu section of `/help`. Used when no conversation
 * exists at all (so there is no live agent to enumerate scoped commands): the
 * plugin's own commands are always available and listed via their static
 * metadata. DSH-native commands are omitted because they need a session.
 */
export function renderFeishuCommandsOnly(t: CommandTranslations): string {
  const names: Array<{ name: string; description: string; hint?: string }> = [
    { name: 'help', description: t.helpDescription },
    { name: 'model', description: t.modelDescription, hint: '[list|last|provider/model]' },
    { name: 'status', description: t.statusDescription },
    { name: 'reasoning', description: t.reasoningDescription, hint: '[off|low|high|max]' },
    { name: 'display', description: t.displayDescription, hint: '[level|switch on/off|tick 3/5/10/30|toolrow|steps on/off]' },
    { name: 'new', description: t.newDescription },
    { name: 'session', description: t.threadDescription, hint: '[N]' },
    { name: 'detach', description: t.detachDescription, hint: '<N>' },
    { name: 'busy', description: '设置智能体繁忙时发送消息的处理方式（排队发送 / 插话发送，持久化）', hint: '[queue|steer]' },
    { name: 'steer', description: '把一条消息注入当前运行中的本轮（插话发送）', hint: '<内容>' },
    { name: 'queue', description: '把一条消息排队为新一轮运行（排队发送）', hint: '<内容>' },
    { name: 'stop', description: '停止当前运行中的智能体（同 WebUI 的停止按钮），并丢弃排队中的消息' },
    { name: 'permission', description: '切换权限预设（沙箱模式与审批策略）', hint: '[read-only|workspace-write|danger-full-access]' },
    { name: 'subagents', description: zh.subagentsCommandDescription, hint: '[tree]' },
    { name: 'approvals', description: t.approvalsDescription },
    { name: 'approve', description: t.approveDescription, hint: '[shortCode]' },
    { name: 'deny', description: t.denyDescription, hint: '[shortCode]' },
  ]
  names.sort((a, b) => a.name.localeCompare(b.name))
  const lines = [t.helpFeishuHeader]
  for (const cmd of names) {
    lines.push(t.helpEntry(cmd.name, cmd.description, cmd.hint))
  }
  lines.push(t.helpUsage)
  return lines.join('\n')
}

/**
 * Handle `/approve` and `/deny`. With no input, targets the most-recent
 * pending approval in the receiving agent's session; with a shortCode
 * argument, targets the matching pending approval. Replies with a short
 * human-readable summary the user can verify in the chat log.
 */
export async function handleApprovalCommand(
  invocation: CommandInvocation,
  approvals: ApprovalControl,
  outcome: 'allowed-once' | 'rejected',
  t: CommandTranslations,
): Promise<CommandResult> {
  const sessionId = invocation.agent.session.id as unknown as string
  const rawInput = invocation.rawInput.trim()
  const list = approvals.pendingForSession(sessionId)
  if (list.length === 0) {
    // Either nothing is pending, or the matching session belongs to a
    // chat that is not this Feishu chat (an in-flight webui approval on
    // the same session would still be on the list — but webui users would
    // have answered it themselves before this command fires). Surface a
    // clear error so the user does not assume the slash command succeeded.
    return { kind: 'error', text: t.approveApprovedNoPending }
  }
  const target = rawInput === ''
    ? list[0]
    : approvals.findPending(sessionId, rawInput)
  if (target === undefined) {
    return { kind: 'error', text: `${t.approveUnknownShort(rawInput)}\n${t.approveDenyUsage}` }
  }
  await approvals.settle(target, outcome)
  return {
    kind: 'success',
    text: outcome === 'allowed-once'
      ? t.approveApproved(target.shortCode, target.toolName)
      : t.denyDenied(target.shortCode, target.toolName),
  }
}

/**
 * Handle `/approvals`. Lists every pending approval for the receiving
 * agent's session so the user can identify the shortCode to feed back
 * into `/approve<short>` / `/deny<short>`.
 */
export async function handleListApprovalsCommand(
  invocation: CommandInvocation,
  approvals: ApprovalControl,
  t: CommandTranslations,
): Promise<CommandResult> {
  const sessionId = invocation.agent.session.id as unknown as string
  const list = approvals.pendingForSession(sessionId)
  if (list.length === 0) {
    return { kind: 'success', text: t.approvalsEmpty }
  }
  const now = Date.now()
  const lines = [t.approvalsHeader]
  list.forEach((view, index) => {
    const age = formatApprovalAge(view.createdAt, t, now)
    lines.push(t.approvalsEntry(index + 1, view.shortCode, view.toolName, age))
  })
  lines.push(t.approveDenyUsage)
  return { kind: 'success', text: lines.join('\n') }
}

/**
 * Handle `/status`. Shows the current session's metadata: session id,
 * workspace, agent preset, and model — matching the reply-card footer.
 */
async function handleStatusCommand(
  invocation: CommandInvocation,
  bridge: Pick<HarnessConversationService, 'getSessionMeta'>,
  chatMessageFor: (invocation: CommandInvocation) => ConversationMessage,
  t: CommandTranslations,
  apiUsage?: () => (ApiUsageSnapshot & { quota?: number }) | undefined,
): Promise<CommandResult> {
  const meta = await bridge.getSessionMeta(chatMessageFor(invocation))
  return { kind: 'success', text: `${statusVersions}\n${t.statusOutput(meta, apiUsage?.())}` }
}
