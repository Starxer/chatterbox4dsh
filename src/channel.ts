import { basename } from 'node:path'
import { Readable } from 'node:stream'
import { Domain, LoggerLevel, createLarkChannel } from '@larksuiteoapi/node-sdk'
import type { LarkChannel, LarkChannelOptions, NormalizedMessage, ResourceDescriptor } from '@larksuiteoapi/node-sdk'
import type { AttachmentStore, FileAttachmentRef, ImageAttachmentRef, SaveImageAttachment } from '@deepseek-ai/dsh-attachment'
import type { RuntimeConfig, ProduceCardMode } from './config.ts'
import type { HarnessConversationService, InboundMessage } from './harness.ts'
import type { BusyMode } from './harness.ts'
import { translationsFor, type Translations } from './i18n.ts'
import { TurnDroppedError } from './harness.ts'
import type { TurnStats } from './feishu-streaming.ts'
import { errorText, isTransientNetworkError } from './error-text.ts'
import { TurnFailureError, renderTurnFailureCard, turnFailureText } from './turn-failure.ts'
import { chunkText, truncateInline, CARD_TEXT_MAX } from './text-chunk.ts'
import { sniffImageMime, type ImageMediaTypeId } from './media-sniff.ts'
import { downloadInboundResource, downloadMessageResource, type ResourceScope } from './feishu-resource.ts'
import { formatDuration, formatTokenCount } from './format.ts'
import { conversationKey } from './conversation.ts'
import { fitImageToLimits } from './image-fit.ts'
import { assertImageBudget, attachmentMessageText, createPendingAttachments, EMPTY_IMAGE_BUDGET, type ImageBudget } from './pending-attachments.ts'
import { createSafeChannelLogger, redactSecrets } from './log-redact.ts'
import { inboundLog, inboundMessageRef, sdkInboundDiagnostic } from './inbound-diagnostics.ts'
import { OUTBOUND_TIMEOUT_MS, withLinkTimeout, withTimeout } from './outbound-timeout.ts'
import { interleaveTargetOfSend, type InterleaveTarget } from './card-interleave.ts'
import type { CardImageHydrator } from './card-images.ts'
import { hasDeliverables, renderDeliverableElements, type DeliverChat, type DeliverPlan, type DeliverPlanInput, type DeliverRow } from './feishu-deliver.ts'
import { appendCompletionFooter, appendTurnCostFooter, renderDeliveryCard, turnCostText } from './turn-summary.ts'
import { mergeProducedArtifacts, producedArtifacts } from './produced-files.ts'

// Re-exported for callers that historically reached the sniffer through this
// module; the implementation now lives in `media-sniff.ts` next to the video
// and audio sniffers.
export { sniffImageMime } from './media-sniff.ts'
export type { ImageMediaTypeId } from './media-sniff.ts'

export type ChannelFactory = (options: LarkChannelOptions) => LarkChannel
export interface PluginLogger {
  info(message: string): unknown
  warn(message: string): unknown
  error(message: string): unknown
}

/** Max reasoning characters shown on a reply/thinking card (preview only). */
const REASONING_CAP = 200

/**
 * How long the fresh instance waits before resending a turn the previous one
 * lost. Short enough to feel automatic, long enough that the unloaded
 * instance's session handles are really closed (a hot reload tears them down
 * asynchronously).
 */
const PENDING_TURN_RESEND_DELAY_MS = 2_000

/**
 * Dispatch a parsed slash command against the receiving chat.
 * Returning `undefined` means the message is not a command; the bridge
 * falls back to its ordinary agent reply.  When `card` is present the
 * channel sends it as an interactive card instead of plain text.
 * Returning `{ kind: 'consumed' }` means the command was handled directly
 * (e.g. a V2 card instance already sent via cardkit) — the channel sends
 * no follow-up message and does NOT fall through to the agent loop.
 */
export type SlashCommandHandler = (
  message: NormalizedMessage,
) => Promise<
  | { kind: 'success' | 'error'; text: string; card?: object }
  | { kind: 'consumed' }
  | undefined
>

/** Narrow attachment-store view needed for image + file admission. The file
 *  verbs are required: this plugin targets DSH 0.1.3, whose `AttachmentStore`
 *  always provides streamed verbatim file storage (`saveFileStream`) and a
 *  host path (`fileHostPath`). No alpha.4 `.feishu-inbox` fallback is kept. */
type AttachmentLike = Pick<AttachmentStore, 'saveImages' | 'imageLimits'> & {
  saveFileStream: (input: { data: AsyncIterable<Uint8Array>; signal?: AbortSignal; name?: string }) => Promise<FileAttachmentRef>
  fileHostPath: (ref: FileAttachmentRef) => string | undefined
}

/** Extension hint as a fallback when magic bytes are inconclusive. */
function pickImageMimeByExt(descriptor: ResourceDescriptor): ImageMediaTypeId | undefined {
  const hint = descriptor.fileName?.toLowerCase() ?? ''
  if (hint.endsWith('.png')) return 'image/png'
  if (hint.endsWith('.jpg') || hint.endsWith('.jpeg')) return 'image/jpeg'
  if (hint.endsWith('.webp')) return 'image/webp'
  if (hint.endsWith('.gif')) return 'image/gif'
  return undefined
}

/**
 * Resolve the real media type for an image: magic bytes take priority (the
 * attachment store validates against actual bytes), the filename extension is
 * only a fallback when the header is unrecognizable. Never guesses JPEG.
 */
function pickImageMime(bytes: Uint8Array, descriptor: ResourceDescriptor): ImageMediaTypeId | undefined {
  return sniffImageMime(bytes) ?? pickImageMimeByExt(descriptor)
}

/**
 * Read the SDK download wrapper (which exposes its body as a Readable) into
 * a single buffer. `im.v1.image.get` and `im.v1.messageResource.get` both
 * return `{ writeFile, getReadableStream, headers }`, not a raw Buffer.
 */
async function readDownloadStream(raw: unknown): Promise<Buffer> {
  if (Buffer.isBuffer(raw)) return raw
  if (raw instanceof Uint8Array) return Buffer.from(raw)
  if (raw !== null && typeof raw === 'object' && typeof (raw as { getReadableStream?: () => unknown }).getReadableStream === 'function') {
    const stream = (raw as { getReadableStream: () => unknown }).getReadableStream()
    if (!(stream instanceof Readable)) throw new Error('dsh-feishu: unexpected stream type from messageResource.get')
    const chunks: Buffer[] = []
    for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array))
    return Buffer.concat(chunks)
  }
  throw new Error('dsh-feishu: unsupported download response shape')
}

/**
 * Expose the SDK download wrapper as an `AsyncIterable<Uint8Array>` so the
 * native attachment stream (`saveFileStream`) can pull bounded chunks with
 * backpressure instead of buffering the whole file in memory.
 */
async function* downloadStream(raw: unknown): AsyncGenerator<Uint8Array> {
  if (Buffer.isBuffer(raw)) { yield raw; return }
  if (raw instanceof Uint8Array) { yield raw; return }
  if (raw !== null && typeof raw === 'object' && typeof (raw as { getReadableStream?: () => unknown }).getReadableStream === 'function') {
    const stream = (raw as { getReadableStream: () => unknown }).getReadableStream()
    if (!(stream instanceof Readable)) throw new Error('dsh-feishu: unexpected stream type from messageResource.get')
    for await (const chunk of stream) yield Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array)
    return
  }
  throw new Error('dsh-feishu: unsupported download response shape')
}

/**
 * Pull every image resource off one normalized message, download it via the
 * correct `im.v1.messageResource` endpoint (user-sent images, NOT `im.v1.image`
 * which only serves bot-uploaded keys), and durably commit the bytes via the
 * attachment store. Returns an empty array when the message carries no images.
 */
async function admitImagesForMessage(
  channel: LarkChannel,
  message: NormalizedMessage,
  attachments: AttachmentLike,
  signal: AbortSignal,
  previous: ImageBudget = EMPTY_IMAGE_BUDGET,
  logger?: PluginLogger,
): Promise<{ blocks: readonly ImageAttachmentRef[]; notes: readonly string[]; files: readonly FileAdmission[]; budget: ImageBudget }> {
  const resources = (message.resources ?? []).filter(resource => resource.type === 'image')
  const budget: ImageBudget = { count: resources.length, bytes: 0, maxSingleBytes: 0 }
  assertImageBudget(attachments.imageLimits, { count: previous.count + budget.count, bytes: previous.bytes })
  if (resources.length === 0) return { blocks: [], notes: [], files: [], budget }
  const accepted = attachments.imageLimits.mediaTypes
  const limits = {
    maxDimension: attachments.imageLimits.maxImageDimension,
    maxPixels: attachments.imageLimits.maxImagePixels,
  }
  const inputs: SaveImageAttachment[] = []
  const notes: string[] = []
  const files: FileAdmission[] = []
  for (const resource of resources) {
    if (signal.aborted) throw new Error('dsh-feishu: image admission aborted')
    // `LarkChannel.downloadResource(fileKey, 'image')` resolves the wrong
    // endpoint (`im.v1.image.get`) which 400s for user-sent keys. The
    // `im.v1.messageResource.get` endpoint takes the message id plus the file
    // key — and a BATCHED dispatch hands us the LAST message's id with the
    // union of every resource, so the pair can be wrong; `downloadInboundResource`
    // recovers the owning message before giving up (see its module doc).
    const raw = await downloadInboundResource(channel, scopeOf(message), resource.fileKey, 'image', { logger })
    if (signal.aborted) throw new Error('dsh-feishu: image admission aborted')
    const bytes = await readDownloadStream(raw)
    budget.bytes += bytes.byteLength
    budget.maxSingleBytes = Math.max(budget.maxSingleBytes ?? 0, bytes.byteLength)
    assertImageBudget(attachments.imageLimits, {
      count: previous.count + budget.count,
      bytes: previous.bytes + budget.bytes,
    }, bytes.byteLength)
    // Resolve the media type FROM THE BYTES, not a guessed MIME. The
    // attachment store rejects declared-vs-actual mismatches, so a filename
    // hint is only a fallback and JPEG is never assumed.
    const mediaType = pickImageMime(bytes, resource)
    if (mediaType === undefined || !accepted.includes(mediaType)) {
      throw new Error(`dsh-feishu: image type "${mediaType ?? 'unknown'}" is not accepted by the deployment`)
    }
    const originalBytes = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    // A tall comic strip is over the store's per-side cap (600×8745 vs 8192):
    // fit it rather than bounce the message, and keep the untouched original as
    // a FILE next to it so the agent can crop detail out of the full-resolution
    // copy (the scaled preview alone cannot answer "read panel 4").
    const fitted = await fitImageToLimits({ data: originalBytes, mediaType, limits, logger })
    inputs.push({
      data: fitted?.scaled === true ? fitted.data : originalBytes,
      mediaType: fitted?.scaled === true ? (fitted.mediaType as ImageMediaTypeId) : mediaType,
      ...resource.fileName === undefined ? {} : { name: resource.fileName },
    })
    if (fitted?.scaled === true) {
      const index = resources.indexOf(resource) + 1
      // Name it by its real container so the agent's file tools see what it is.
      const extension = mediaType === 'image/png' ? 'png' : mediaType === 'image/gif' ? 'gif' : mediaType === 'image/webp' ? 'webp' : 'jpg'
      const fileName = `image-${message.messageId.slice(-8)}-${index}-original.${extension}`
      const fileRef = await attachments.saveFileStream({
        data: (async function* () { yield Buffer.from(originalBytes) })(),
        signal,
        name: fileName,
      })
      const hostPath = attachments.fileHostPath(fileRef)
      files.push({ fileRef, fileName, ...(hostPath === undefined ? {} : { hostPath }) })
      notes.push(`[image adjusted: ${fitted.original.width}x${fitted.original.height} → ${fitted.width}x${fitted.height}`
        + ` to fit the ${limits.maxDimension}px per-side limit`
        + `${hostPath === undefined ? '' : `; full-resolution original: ${hostPath}`}]`)
    }
  }
  // Batch admission is authoritative; a loop of saveImage calls bypasses the
  // host's count and aggregate-byte policy. Keep source-byte accounting above
  // as well: fitting/normalization must never lower the pending draft's budget.
  const refs = await attachments.saveImages(inputs)
  return { blocks: refs, notes, files, budget }
}

/**
 * User-facing text for a failed inbound attachment admission.
 *
 * Two very different failures used to share one line ("图片处理出错：<reason>"):
 * the plugin's own limits/store errors, and a host that cannot reach
 * `open.feishu.cn` at all. The second is a network/DNS problem the operator can
 * fix, so it says what to check; both say the message did NOT reach the agent,
 * because the admission failure returns before dispatch.
 *
 * @param label - `图片` or `文件`, for the first word of the sentence.
 * @param error - the thrown value.
 * @param fallback - the configured apology used when no reason can be read.
 * @returns the text message to post back into the chat.
 */
export function admissionFailureText(label: '图片' | '文件', error: unknown, fallback: string): string {
  if (isTransientNetworkError(error)) {
    return `${label}下载失败：这台机器暂时解析不了或连不上 open.feishu.cn（网络 / DNS / 代理问题）。\n`
      + '本条消息没有进入 agent；请检查网络后重新发送。\n'
      + `诊断：${errorText(error, fallback)}`
  }
  return `${label}处理出错：${errorText(error, fallback)}\n本条消息没有进入 agent。`
}

/** The chat/thread coordinates the owner lookup needs on the failure path. */
function scopeOf(message: NormalizedMessage): ResourceScope {
  return {
    messageId: message.messageId,
    ...(message.chatId === undefined ? {} : { chatId: message.chatId }),
    ...(message.threadId === undefined ? {} : { threadId: message.threadId }),
  }
}

/** One admitted inbound file. The bytes are persisted via the native
 *  attachment store (`attachments.saveFileStream`) and `fileRef` is the durable
 *  ref to attach as a `{ type:'file', attachment }` content block; `hostPath`
 *  is its absolute on-disk path (the agent reads the file there). */
export interface FileAdmission {
  fileRef: FileAttachmentRef
  hostPath?: string
  fileName: string
}

/**
 * Resource kinds that carry a downloadable attachment. The SDK normalizes a
 * user-sent video as `{ type: 'video' }` and a voice message as
 * `{ type: 'audio' }` — neither is `'file'`, so filtering on `'file'` alone
 * used to drop them and the agent only ever saw a bare `<video key="…"/>` tag.
 */
const ADMITTED_RESOURCE_TYPES = new Set(['file', 'video', 'audio'])

/**
 * Download every file/video/audio resource off one normalized message and
 * persist the bytes through DSH's native attachment store
 * (`saveFileStream`), so each is attached to the user message as a durable
 * `{ type:'file', attachment }` content block whose `hostPath` the agent can
 * open with its file tools. Returns an empty array when the message carries
 * no such resources.
 */
async function admitFilesForMessage(
  channel: LarkChannel,
  message: NormalizedMessage,
  signal: AbortSignal,
  attachments: AttachmentLike,
  logger?: PluginLogger,
): Promise<readonly FileAdmission[]> {
  const resources = (message.resources ?? []).filter(resource => ADMITTED_RESOURCE_TYPES.has(resource.type))
  if (resources.length === 0) return []
  const results: FileAdmission[] = []
  for (const resource of resources) {
    if (signal.aborted) throw new Error('dsh-feishu: file admission aborted')
    const raw = await downloadInboundResource(channel, scopeOf(message), resource.fileKey, 'file', { logger })
    if (signal.aborted) throw new Error('dsh-feishu: file admission aborted')
    const rawName = resource.fileName ?? resource.fileKey
    // A video/audio resource sometimes arrives without a file_name; keep a
    // usable extension so the agent's file tools see what it is.
    const fileName = rawName.includes('.') || resource.type === 'file'
      ? rawName
      : `${rawName}.${resource.type === 'video' ? 'mp4' : 'opus'}`
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileRef = await attachments.saveFileStream({
      data: downloadStream(raw),
      signal,
      name: safeName,
    })
    const hostPath = attachments.fileHostPath(fileRef)
    results.push(hostPath === undefined ? { fileRef, fileName } : { fileRef, hostPath, fileName })
  }
  return results
}

/** Metadata for the reply card footer. */
export interface ReplyCardMeta {
  workspace?: string
  agentPreset?: string
  model?: string
  reasoningEffort?: string
  contextWindow?: number
  lastInputTokens?: number
  /** Paired decode throughput of the turn (output tokens ÷ decode time). */
  tokensPerSecond?: number
  /** Per-chat send-behavior-while-busy mode (Queue / Steer), shown in the Turn Complete footer. */
  busyMode?: BusyMode
}

/** Chat coordinates passed to the footer callback for session lookup. */
export interface ChatCoordinates {
  chatId: string
  chatType: 'p2p' | 'group'
  threadId?: string
}

export async function startChannel(
  config: Omit<RuntimeConfig, 'appSecretRef'>,
  // `noteInboundSender` is optional so test doubles (and older embedders) do
  // not have to grow a method just to keep the channel booting.
  bridge: Pick<HarnessConversationService, 'reply' | 'dispose' | 'consumeIntermediateSent' | 'resolveSessionIdFor' | 'needsOnboarding' | 'noteTopic'>
    & {
      noteInboundSender?: HarnessConversationService['noteInboundSender']
      noteSessionActivity?: HarnessConversationService['noteSessionActivity']
      /**
       * Inbound liveness ping for the half-open-socket watchdog. Called from the
       * single `channel.on('message')` subscriber (`handleInbound`) — never from
       * a second subscription, which the SDK treats as a replacement.
       */
      noteInboundActivity?: () => void
      /** Automatic resend of a turn the previous instance did not finish. */
      notePendingTurn?: HarnessConversationService['notePendingTurn']
      clearPendingTurn?: HarnessConversationService['clearPendingTurn']
      claimPendingTurns?: HarnessConversationService['claimPendingTurns']
    },
  factory: ChannelFactory = createLarkChannel,
  logger: PluginLogger = console,
  terminalLogger?: Pick<PluginLogger, 'error'>,
  slashCommand?: SlashCommandHandler,
  attachments?: AttachmentLike,
  replyCardMeta?: (coords: ChatCoordinates) => ReplyCardMeta | Promise<ReplyCardMeta>,
  consumeReasoning?: (sessionId: string) => string | undefined,
  consumeLastStepHadContent?: (sessionId: string) => boolean,
  flushed?: (sessionId: string) => Promise<TurnStats | undefined>,
  messageInterceptor?: (msg: NormalizedMessage) => boolean | Promise<boolean>,
  onboarding?: {
    needsOnboarding(msg: NormalizedMessage): Promise<boolean>
    sendOnboardingCard(msg: NormalizedMessage): Promise<void>
  },
  getTranslations?: () => Translations,
  /**
   * Resolve the images a reply card references into Feishu image keys, so a
   * picture the model pointed at renders instead of degrading to text. Optional
   * and best-effort: `card-markdown.ts` already keeps the card valid without it.
   */
  hydrateImages?: CardImageHydrator,
  /**
   * Deliver the files DSH's `present` tool declared (see `feishu-deliver.ts`):
   * plan them for the Turn Complete card, then push the ones that need no
   * confirmation. Optional — without it the card keeps the plain list.
   */
  deliver?: {
    plan(input: DeliverPlanInput): Promise<DeliverPlan>
    autoSend(plan: DeliverPlan, chat: DeliverChat): Promise<void>
  },
  /**
   * Remember which topic a card message landed in, so a later tap on it can be
   * traced back (关键坑 31). Optional: without it the deliverable rows fall
   * back to the chat-level topic guess.
   */
  noteCardTopic?: (messageId: string, topic: { threadId?: string; rootId?: string }) => void,
  /**
   * Live `produceCard` setting: what to do with files this turn produced without
   * declaring them through `present` (`src/produced-files.ts`). `off` (and an
   * omitted callback) keeps them invisible, `summary` adds the count line,
   * `delivery` also routes the artifact-shaped ones through the delivery plan.
   */
  produceCardMode?: () => ProduceCardMode,
  /**
   * Whether the active level is `compact`. That level has no Turn Complete
   * card: its filtered summary is folded into the answer card's footer, and the
   * deliverable rows move to their own titled card (`src/turn-summary.ts`).
   */
  compactFooter?: () => boolean,
  /**
   * A message this module just posted landed in the chat: the reply, an overflow
   * continuation, a Turn Complete footer, a busy notice, a command result, an
   * error line. Long-lived progress cards above it are closed segments from here
   * on (see `src/card-interleave.ts`): their next content opens a NEW card below
   * the message instead of writing above it. The target carries the TOPIC the
   * message landed in (one topic = one session), so a message in one topic never
   * cuts a card that belongs to another. Optional so a bare channel keeps working
   * without a card registry.
   */
  noteMessagePosted?: (target: InterleaveTarget) => void,
  /** Observe successful chat bindings, including card-driven session changes. */
  subscribeBindingChanges?: (listener: (chat: import('./conversation.ts').ConversationMessage, sessionId: string) => void) => () => void,
  /**
   * True when streaming's newest card already renders this exact answer text.
   * Used only to avoid posting a second copy of an answer that is on screen.
   */
  answerOnCard?: (sessionId: string, text: string) => boolean,
  /**
   * Continuation affordance for a failed turn (DSH 0.2.2 Web UI parity: an
   * eligible failed turn is continued by an EMPTY retry prompt). Optional:
   * without it the failure card is exactly the Web UI's turn-error row.
   */
  turnActions?: {
    /** Whether the Host would accept an empty continuation prompt right now. */
    canContinue(sessionId: string): boolean
  },
): Promise<{ stop: () => Promise<void>; channel: LarkChannel }> {
  const logError = (message: string) => {
    logger.error(message)
    terminalLogger?.error(message)
  }
  /**
   * Report a failed request back into the chat.
   *
   * A terminal *turn* failure arrives as a {@link TurnFailureError} carrying the
   * same structured facts the DSH Web UI renders (`reason.error.message` +
   * `.code`); it is rendered with {@link renderTurnFailureCard} so both surfaces
   * show the same reason. Everything else is a plugin-side error (Feishu API,
   * slash command, media admission) and keeps the concrete `errorText()` reason.
   */
  const sendFailure = async (
    chat: import('./conversation.ts').ConversationMessage,
    error: unknown,
    opts: { replyTo: string; replyInThread: boolean },
  ): Promise<void> => {
    const chatId = chat.chatId
    const deliver = async (payload: { text: string } | { card: object }): Promise<boolean> => {
      try {
        await sendOutbound(chatId, payload, opts)
        return true
      } catch (sendError: unknown) {
        logError(`dsh-feishu: failure reply failed: ${sendError instanceof Error ? sendError.message : String(sendError)}`)
        return false
      }
    }
    if (error instanceof TurnFailureError) {
      const t = getTranslations?.() ?? translationsFor('zh')
      // Offer "continue" only when the Host says this failed turn is still
      // continuable: the projection already accounts for the error class
      // (only retryable failures) and for new input having arrived since.
      let continueSessionId: string | undefined
      if (turnActions !== undefined) {
        try {
          const sessionId = bridge.resolveSessionIdFor(chat)
          if (sessionId !== '' && turnActions.canContinue(sessionId)) continueSessionId = sessionId
        } catch {
          // No resolvable binding (or a failing projection read): no button.
        }
      }
      const card = renderTurnFailureCard(t, error.failure, continueSessionId === undefined ? {} : { continueSessionId })
      if (await deliver({ card })) return
      // The card is the richer shape, not the only one: if Feishu rejects it,
      // fall back to plain text carrying the same reason and code.
      await deliver({ text: turnFailureText(t, error.failure) })
      return
    }
    await deliver({ text: `处理这条消息时出错：${errorText(error, config.errorMessage)}` })
  }
  const channel = factory({
    appId: config.appId,
    appSecret: config.appSecret,
    transport: 'websocket',
    domain: config.domain === 'lark' ? Domain.Lark : Domain.Feishu,
    source: 'dsh-feishu',
    // The SDK's transport and silent-drop markers are DEBUG; the logger
    // discards everything at that level except metadata-only diagnostics.
    loggerLevel: LoggerLevel.debug,
    // The SDK's own logger dumps the whole axios error on a failed request,
    // and that error carries the token request body — app_secret in clear text.
    // Ours reduces errors to message + stack and scrubs known secrets (key
    // pitfall 29, secondary finding).
    logger: createSafeChannelLogger([config.appSecret], sdkInboundDiagnostic),
    // 8 s, not the SDK's 15: a failed handshake blocks the whole channel, and
    // the retry backoff only starts after it times out. Halving it makes a
    // transient boot-time hiccup recover in ~10 s instead of ~50 (2026-11-20).
    handshakeTimeoutMs: 8_000,
    includeRawEvent: true,
    // Self-healing inbound: on a silent network partition (TCP half-open) the
    // socket never emits a clean `close`, so the SDK's auto-reconnect never
    // fires and inbound messages stop while outbound (new HTTP connections per
    // send) still works. The SDK's liveness watchdog (no inbound frame within
    // `pingTimeout` of the last ping) terminates the dead socket to trigger a
    // reconnect — but it is DISABLED unless `wsConfig.pingTimeout` is set
    // (defaults to 0). Enabling it restores inbound self-healing.
    wsConfig: { pingTimeout: 60 },
    policy: {
      requireMention: config.requireMention,
      dmMode: config.dmMode,
      groupAllowlist: config.groupAllowlist,
      dmAllowlist: config.dmAllowlist,
      respondToMentionAll: false,
    },
    safety: {
      chatQueue: { enabled: true },
      // Own attachment staging below. SDK mergeBatch drops per-message/topic
      // identity and may swallow a following /command into a resource tag.
      // Keep strict serialization, but preserve each event's original identity.
      batch: { text: { delayMs: 0 } },
      staleMessageWindowMs: 5 * 60_000,
      dedup: { ttl: 10 * 60_000, maxEntries: 10_000 },
    },
  })

  /**
   * Every outbound message this module posts goes through here so the wait is
   * bounded.
   *
   * The SDK builds its HTTP client with `timeout: 0`, so a request the peer
   * never answers (half-open TLS socket behind a proxy — observed 2026-09-21)
   * stays pending forever. A handler that awaits it is stuck forever too, and
   * the user's reply never arrives (key pitfall 29).
   */
  const sendOutbound = async (
    to: string,
    input: { card: object } | { text: string },
    opts?: { replyInThread?: boolean; replyTo?: string },
  ): Promise<{ messageId?: string }> => {
    const sent = await withLinkTimeout(channel.send(to, input, opts), 'send message', OUTBOUND_TIMEOUT_MS)
    // This funnel is the single place every message `channel.ts` posts goes
    // through, so it is also the right place to announce it: a long-lived
    // progress card above it must not keep writing (see `noteMessagePosted`).
    // Text counts exactly like a card — a steer notice is the case that started
    // this rule (user request, 2026-10-19).
    try {
      const target = interleaveTargetOfSend(to, opts)
      if (target !== undefined) noteMessagePosted?.(target)
    } catch {
      // A listener must never break the send that fired it.
    }
    return sent
  }

  /**
   * Send a card, first letting the image hydrator inline whatever local paths it
   * references. Hydration is bounded and never rejects; a card that cannot be
   * hydrated is still sent (its references then render as text).
   *
   * Returns the message id so the caller can register which topic the card
   * landed in (关键坑 31): a card that carries clickable rows must be findable
   * from the tap that follows.
   */
  const sendCard = async (
    to: string,
    card: object,
    opts: { replyInThread?: boolean; replyTo?: string },
    workspace?: string,
  ): Promise<{ messageId?: string }> => {
    let prepared = card
    if (hydrateImages !== undefined) {
      prepared = await hydrateImages(card, workspace === undefined ? {} : { workspace }).catch(() => card)
    }
    return sendOutbound(to, { card: prepared }, opts)
  }

  const pending = createPendingAttachments({
    sessionId: chat => bridge.resolveSessionIdFor(chat),
    notice: async (batch, valid) => {
      const t = getTranslations?.() ?? translationsFor('zh')
      if (!valid()) return
      await sendOutbound(batch.message.chatId, {
        text: t.pendingAttachmentsNotice(batch.budget.count, batch.files),
      }, {
        replyTo: batch.replyTo,
        replyInThread: batch.message.threadId !== undefined,
      })
    },
    warn: message => logger.warn(message),
  })
  const bindingEpochs = new Map<string, number>()
  const stopBindingChanges = subscribeBindingChanges?.((chat, sessionId) => {
    const key = conversationKey(chat)
    bindingEpochs.set(key, (bindingEpochs.get(key) ?? 0) + 1)
    pending.bindingChanged(chat, sessionId)
  })
  let stopped = false
  /**
   * True while the auto-resend replays a claimed pending turn. The dispatch
   * must keep the record's resend budget instead of resetting it to zero,
   * otherwise a crash loop could resend the same message indefinitely.
   */
  let replaying = false
  /**
   * One inbound message, end to end. Named (rather than inline in the event
   * registration) because the automatic resend re-enters this exact pipeline
   * with a reconstructed message: same session resolution, same cards, same
   * topic coordinates, no second implementation.
   */
  const handleInbound = async (message: NormalizedMessage): Promise<void> => {
      const enteredAt = performance.now()
      const ref = inboundMessageRef(message.messageId)
      const record = (stage: string, detail = ''): void => {
        inboundLog(stage, `ref=${ref} elapsed_ms=${Math.round(performance.now() - enteredAt)}${detail === '' ? '' : ' ' + detail}`)
      }
      if (stopped) { record('ignored', 'reason=channel-stopped'); return }
      const age = typeof message.createTime === 'number' && Number.isFinite(message.createTime) && message.createTime > 0
        ? Math.max(0, Math.round(Date.now() - message.createTime)) : '-'
      record(replaying ? 'replay-handler' : 'handler', `message_age_ms=${age}`)
      // Inbound liveness for the half-open-socket watchdog. Feeding it here
      // keeps exactly one `channel.on('message')` subscriber alive: the SDK's
      // channel keeps one handler per event and a later `on('message')` would
      // REPLACE this function instead of adding to it.
      bridge.noteInboundActivity?.()
      const resources = (message.resources ?? []).filter(resource => resource.type === 'image' || ADMITTED_RESOURCE_TYPES.has(resource.type))
      const userText = attachmentMessageText(message)
      const key = conversationKey(message)
      // Remember who is speaking: a tenant-token document the bot creates is
      // owned by the bot, so the doc tools must grant this user access to it.
      bridge.noteInboundSender?.(message.chatId, message.senderId)
      // A message is activity too: the startup notice should be able to name a
      // chat even if the process restarts before the first turn completes.
      bridge.noteSessionActivity?.(bridge.resolveSessionIdFor(message))
      const startingSession = bridge.resolveSessionIdFor(message)
      const startingEpoch = bindingEpochs.get(key) ?? 0
      let initiallyUnbound = false
      const bindingStillCurrent = (): boolean => {
        if (stopped) return false
        const epoch = bindingEpochs.get(key) ?? 0
        return (startingSession === bridge.resolveSessionIdFor(message) && startingEpoch === epoch)
          || (initiallyUnbound && epoch === startingEpoch + 1)
      }
      // Cancel BEFORE downloads/commands: a slow new upload must not let an old
      // notice announce a completed batch while the next file is still arriving.
      let suspended: { accept(): void; restore(): void } | undefined
      const noticeWasArmed = pending.defer(message)
      try {
        // Message interceptor (e.g., for question custom-input collection).
        // If the interceptor returns true, the message is consumed.
        if (messageInterceptor !== undefined) {
          try {
            const consumed = await messageInterceptor(message)
            if (consumed) return
          } catch (error: unknown) {
            logger.warn(`dsh-feishu: message interceptor error: ${error instanceof Error ? error.message : String(error)}`)
          }
        }
        const replyInThread = message.threadId !== undefined
        // Feishu topic replies must target the topic ROOT message: replying to a
        // non-root topic message with `reply_in_thread` does not reliably land in
        // the topic. Root messages (no root_id) reply to themselves.
        const replyToId = message.rootId ?? message.messageId
        // Remember the topic's root for EVERY inbound message — slash commands
        // included, before they can return early. A WebUI-driven turn has no
        // inbound message of its own, so this persisted map is the only thing
        // that can keep its cards inside the topic.
        if (message.threadId !== undefined) {
          bridge.noteTopic({
            chatId: message.chatId,
            chatType: message.chatType,
            threadId: message.threadId,
            rootId: replyToId,
          })
        }
        if (config.reactEmoji !== '') {
          try {
            // A cosmetic acknowledgement must not hold the SDK's per-chat
            // queue behind an HTTP request that never settles.
            await withLinkTimeout(channel.addReaction(message.messageId, config.reactEmoji), 'inbound acknowledgement reaction', 3_000)
          } catch {
            record('reaction-failed')
            logger.warn('dsh-feishu: reaction failed; continuing without acknowledgement')
          }
        }
        // Slash commands bypass the agent loop entirely; the registered
        // command handler resolves the chat's session and produces a direct
        // textual result.
        if (slashCommand !== undefined) {
          try {
            const commandResult = await slashCommand(message)
            if (commandResult !== undefined) {
              record('command-handled')
              if (commandResult.kind === 'consumed') {
                // The handler already sent its response directly (e.g. a V2
                // card instance via cardkit). Do not send a follow-up and do
                // not fall through into the agent loop.
                return
              }
              const payload = commandResult.card !== undefined ? { card: commandResult.card } : { text: commandResult.text }
              await sendOutbound(message.chatId, payload, {
                replyTo: replyToId,
                replyInThread,
              })
              return
            }
          } catch (error: unknown) {
            record('command-failed')
            logError(`dsh-feishu: slash command failed: ${error instanceof Error ? error.message : String(error)}`)
            await sendOutbound(message.chatId, { text: `命令执行出错：${errorText(error, config.errorMessage)}` }, {
              replyTo: replyToId,
              replyInThread,
            }).catch((sendError: unknown) => {
              logError(`dsh-feishu: fallback reply failed: ${sendError instanceof Error ? sendError.message : String(sendError)}`)
            })
            return
          }
        }
        if (resources.length > 0) {
          initiallyUnbound = await (onboarding?.needsOnboarding(message) ?? bridge.needsOnboarding(message))
        }
        // Admit any image resources on the inbound message through the
        // attachment store so the bridge can attach durable ImageBlocks to
        // the user turn. Without an attachment service we reject image-bearing
        // messages so the bridge never falls back to a text-only user turn
        // that would silently drop the image.
        let inboundMessage: InboundMessage = {
          chatId: message.chatId,
          chatType: message.chatType,
          ...message.threadId === undefined ? {} : { threadId: message.threadId },
          ...message.threadId === undefined ? {} : { rootId: replyToId },
          content: message.content,
        }
        let imageBudget: ImageBudget = { count: 0, bytes: 0 }
        const checkDraftBudget = (): void => {
          if (attachments === undefined) return
          const currentBudget = pending.budget(message)
          assertImageBudget(attachments.imageLimits, {
            count: currentBudget.count + imageBudget.count,
            bytes: currentBudget.bytes + imageBudget.bytes,
            maxSingleBytes: Math.max(currentBudget.maxSingleBytes ?? 0, imageBudget.maxSingleBytes ?? 0),
          })
        }
        if ((message.resources ?? []).some(resource => resource.type === 'image')) {
          if (attachments === undefined) {
            await sendOutbound(message.chatId, {
              text: 'Image messages are not supported because the deployment has no attachment service composed.',
            }, { replyTo: replyToId, replyInThread }).catch(() => undefined)
            return
          }
          try {
            const admission = await admitImagesForMessage(channel, message, attachments, new AbortController().signal, pending.budget(message), logger)
            imageBudget = admission.budget
            inboundMessage = {
              ...inboundMessage,
              imageBlocks: admission.blocks,
              // A fitted image's untouched original rides along as a file, so the
              // agent keeps full resolution for any real cropping work.
              ...(admission.files.length === 0 ? {} : {
                fileBlocks: [
                  ...(inboundMessage.fileBlocks ?? []),
                  ...admission.files.map(f => f.hostPath === undefined
                    ? { attachment: f.fileRef }
                    : { attachment: f.fileRef, hostPath: f.hostPath }),
                ],
              }),
              // Big images are downscaled to fit the store; say so in the turn so
              // the model knows the pixels it sees are a reduction.
              ...(admission.notes.length === 0 ? {} : {
                content: [inboundMessage.content, ...admission.notes].filter(part => part !== '').join('\n\n'),
              }),
            }
            for (const note of admission.notes) logger.info(`dsh-feishu: ${note}`)
          } catch (error: unknown) {
            logError(`dsh-feishu: image admission failed: ${error instanceof Error ? error.message : String(error)}`)
            await sendOutbound(message.chatId, { text: admissionFailureText('图片', error, config.errorMessage) }, {
              replyTo: replyToId,
              replyInThread,
            }).catch(() => undefined)
            return
          }
        }
        // Admit file/video/audio resources: persist the bytes through the native
        // attachment store (`saveFileStream`) and attach each durable ref to the
        // user turn so the agent can read the file at `hostPath`.
        if ((message.resources ?? []).some(resource => ADMITTED_RESOURCE_TYPES.has(resource.type))) {
          if (attachments === undefined) {
            await sendOutbound(message.chatId, {
              text: 'File messages are not supported because the deployment has no attachment service composed.',
            }, { replyTo: replyToId, replyInThread }).catch(() => undefined)
            return
          }
          try {
            const files = await admitFilesForMessage(channel, message, new AbortController().signal, attachments, logger)
            if (files.length > 0) {
              inboundMessage = {
                ...inboundMessage,
                fileBlocks: [
                  ...(inboundMessage.fileBlocks ?? []),
                  ...files.map(f => f.hostPath === undefined
                    ? { attachment: f.fileRef }
                    : { attachment: f.fileRef, hostPath: f.hostPath }),
                ],
              }
            }
          } catch (error: unknown) {
            logError(`dsh-feishu: file admission failed: ${error instanceof Error ? error.message : String(error)}`)
            await sendOutbound(message.chatId, { text: admissionFailureText('文件', error, config.errorMessage) }, {
              replyTo: replyToId, replyInThread,
            }).catch(() => undefined)
            return
          }
        }
        if (stopped) return
        if (!bindingStillCurrent()) {
          await sendOutbound(message.chatId, { text: (getTranslations?.() ?? translationsFor('zh')).pendingAttachmentsDiscarded }, {
            replyTo: replyToId, replyInThread,
          }).catch(() => undefined)
          return
        }
        if (attachments !== undefined) {
          try {
            checkDraftBudget()
          } catch (error: unknown) {
            await sendOutbound(message.chatId, { text: admissionFailureText('图片', error, config.errorMessage) }, {
              replyTo: replyToId, replyInThread,
            }).catch(() => undefined)
            return
          }
        }
        if (resources.length > 0 && userText === '') {
          // Only successful durable refs enter the draft. Resource placeholders
          // are metadata, not a human instruction to start an Agent turn.
          const needsOnboarding = await (onboarding?.needsOnboarding(message) ?? bridge.needsOnboarding(message))
          if (!bindingStillCurrent()) { record('ignored', 'reason=binding-changed'); return }
          checkDraftBudget()
          pending.stash(message, {
            message: inboundMessage, budget: imageBudget,
            files: resources.filter(resource => resource.type !== 'image').length,
            replyTo: replyToId,
            ...(needsOnboarding && startingEpoch === (bindingEpochs.get(key) ?? 0) ? {} : { sessionId: bridge.resolveSessionIdFor(message) }),
          })
          record('attachment-staged')
          return
        }
        try {
          // First-message onboarding: a chat with no session history gets a
          // card (attach an existing session or create a new one) instead of
          // silently auto-creating a session. Only non-command messages reach
          // this point — slash commands (including `/new`) are handled above.
          if (onboarding !== undefined) {
            const needsOnboarding = await onboarding.needsOnboarding(message)
            if (needsOnboarding) {
              if (resources.length > 0 && bindingStillCurrent()) {
                checkDraftBudget()
                pending.stash(message, {
                  message: { ...inboundMessage, content: inboundMessage.content.replace(message.content, '').trim() },
                  budget: imageBudget,
                  files: resources.filter(resource => resource.type !== 'image').length,
                  replyTo: replyToId,
                  ...(startingEpoch === (bindingEpochs.get(key) ?? 0) ? {} : { sessionId: bridge.resolveSessionIdFor(message) }),
                })
              }
              await onboarding.sendOnboardingCard(message)
              record('onboarding-sent')
              return
            }
          }
          // Fire-and-forget: submit the message to the agent and return
          // immediately so the chatQueue can deliver the next message (e.g.
          // a slash command) without waiting for the agent turn to finish.
          // The reply card is sent asynchronously when the agent completes.
          const chatId = message.chatId
          const chatType = message.chatType
          const threadId = message.threadId
          if (!bindingStillCurrent()) { record('ignored', 'reason=binding-changed'); return }
          checkDraftBudget()
          const currentAddition = resources.length === 0 ? undefined : {
            message: { ...inboundMessage, content: inboundMessage.content.replace(message.content, '').trim() },
            budget: imageBudget,
            files: resources.filter(resource => resource.type !== 'image').length,
            replyTo: replyToId,
            sessionId: bridge.resolveSessionIdFor(message),
          }
          inboundMessage = pending.merge(message, inboundMessage)
          const restoreDraft = pending.reserve(message, currentAddition)
          suspended = restoreDraft
          let accepted = false
          // Durable "dispatched but unfinished" record (see `PendingTurn`): if
          // THIS instance is unloaded mid-turn the next one resends the message.
          // Written before the dispatch, cleared when the reply promise settles.
          bridge.notePendingTurn?.({
            key,
            sessionId: bridge.resolveSessionIdFor(inboundMessage),
            chatId,
            chatType: message.chatType,
            ...(threadId === undefined ? {} : { threadId }),
            ...(replyToId === undefined ? {} : { rootId: replyToId }),
            messageId: message.messageId,
            senderId: message.senderId,
            content: inboundMessage.content,
            attachments: resources.length > 0
              || (inboundMessage.imageBlocks?.length ?? 0) > 0
              || (inboundMessage.fileBlocks?.length ?? 0) > 0,
          }, replaying ? { keepAttempts: true } : undefined)
          const settlePendingTurn = (): void => {
            // A stop in progress means the record must survive for the next
            // instance's resend; `bridge.dispose()` refuses writes anyway.
            if (stopped) return
            bridge.clearPendingTurn?.(key)
          }
          record('dispatch')
          void bridge.reply(inboundMessage, {
            onAccepted: () => {
              record('accepted')
              accepted = true; restoreDraft?.accept(); suspended = undefined
            },
            // Plain-text acknowledgement when the agent is busy: steer injects
            // into the running turn, queue waits for it. Deliberately a text
            // message, not a card — it is transient feedback, not a result.
            onBusy: (mode) => {
              record(mode === 'steer' ? 'steered' : 'queued')
              const t = getTranslations?.() ?? translationsFor('zh')
              const notice = mode === 'steer' ? t.busySteeredNotice : t.busyQueuedNotice
              void sendOutbound(chatId, { text: notice }, {
                replyTo: replyToId,
                replyInThread,
              }).catch((error: unknown) => {
                logError(`dsh-feishu: busy notice failed: ${error instanceof Error ? error.message : String(error)}`)
              })
            },
          }).then(async (text) => {
            record(text === undefined ? 'no-separate-reply' : 'reply-ready')
            settlePendingTurn()
            // The channel is stopping (a restart landed while this turn was
            // finishing): posting cards now can only duplicate what is already on
            // screen. On 2026-11-25 a restart cut the delivery confirmation of an
            // answer card that HAD landed; `flushed()` therefore reported "not
            // delivered" and the fallback reply below posted a second card with
            // the same body (only its footer differed). The pending-turn record
            // survives a stop, so the next instance still owns the resend.
            if (stopped) {
              console.log('dsh-feishu: [reply] channel is stopping → posting no cards for this turn')
              return
            }
            // A steered message produces no reply of its own: the running turn's
            // reply card already answers it (otherwise the user gets two cards
            // for one turn).
            if (text === undefined) return
            const sessionId = bridge.resolveSessionIdFor(inboundMessage)
            const meta = await replyCardMeta?.({ chatId, chatType, ...(threadId !== undefined ? { threadId } : {}) })
            // Read the "the text is already on screen" flag AFTER flushed().
            // Streaming clears it there when the turn's cards never actually
            // reached Feishu, so that the branch below still posts the answer;
            // reading it earlier would miss that correction (key pitfall 29).
            const turnStats = await flushed?.(sessionId)
            const intermediateSent = bridge.consumeIntermediateSent(sessionId)
            record('reply-route', intermediateSent ? 'route=streamed' : 'route=fallback')
            // What this turn produced without declaring it through `present`
            // (TODO O3). `off` keeps the pre-2026-10-11 silence; `summary` only
            // announces the count; `delivery` also folds the artifact-shaped files
            // into the delivery plan below, so they get the SAME treatment a
            // presented file gets — media inlined, documents auto-sent, the rest a
            // tap-to-send row. Source files and scratch scripts are never part of
            // it (`producedArtifacts`), because a chat is not a file browser.
            const produceMode = produceCardMode?.() ?? 'off'
            const produced = produceMode === 'off' ? [] : producedArtifacts(turnStats?.produced ?? [])
            const producedCount = produceMode === 'off' ? undefined : produced.length
            const deliverChat: DeliverChat = {
              chatId,
              ...(threadId === undefined ? {} : { threadId }),
              rootId: replyToId,
            }
            // Plan the turn's `present` deliverables before the cards are built:
            // the plan decides which rows are clickable and which documents go out
            // by themselves (see `feishu-deliver.ts`). A planning failure must not
            // cost the answer, so it is contained here.
            const deliverPlan = deliver === undefined
              ? undefined
              : await deliver.plan({
                  sessionId,
                  chatId,
                  ...(threadId === undefined ? {} : { topic: { threadId, rootId: replyToId } }),
                  ...(meta?.workspace === undefined ? {} : { workspace: meta.workspace }),
                  files: produceMode === 'delivery'
                    ? mergeProducedArtifacts(turnStats?.deliverables ?? [], produced, meta?.workspace)
                    : turnStats?.deliverables ?? [],
                }).catch((error: unknown) => {
                  logError(`dsh-feishu: deliverable planning failed: ${error instanceof Error ? error.message : String(error)}`)
                  return undefined
                })
            /** Remember the topic of a card that carries clickable rows. */
            const noteTopic = (messageId: string | undefined): void => {
              if (messageId === undefined || threadId === undefined || noteCardTopic === undefined) return
              noteCardTopic(messageId, { threadId, rootId: replyToId })
            }
            const autoDeliver = async (): Promise<void> => {
              if (deliver === undefined || deliverPlan === undefined) return
              await deliver.autoSend(deliverPlan, deliverChat)
            }
            /**
             * `compact` has no Turn Complete card: the summary is folded into the
             * card that carries the answer (streaming's step card does it itself;
             * the reply cards below do it here), and the few rows a reader can
             * ACT on move to their own titled card — a card that is written once
             * and never updated is the only safe home for clickable rows
             * (关键坑 11 / 55).
             */
            const compactView = compactFooter?.() === true
            /**
             * Only the facts the fallback reply card's OWN footer does not already
             * print: it carries workspace, model, effort, context and tok/s, so a
             * summary repeating them would show the same line twice. The produced
             * count is not in that footer, hence it stays.
             */
            const completionFacts = {
              stats: turnStats,
              ...(producedCount === undefined ? {} : { producedCount }),
            }
            const sendDeliveryCard = async (): Promise<void> => {
              if (deliverPlan?.rows === undefined || deliverPlan.rows.length === 0) return
              const sent = await sendCard(chatId, renderDeliveryCard(getTranslations?.() ?? translationsFor('zh'), deliverPlan.rows), {
                replyTo: replyToId,
                replyInThread,
              }, meta?.workspace)
              noteTopic(sent.messageId)
            }
            if (intermediateSent) {
              // Streaming already sent a step card with the text content. At
              // `compact` that card also carries the turn summary, so only the
              // delivery card is left to post; every other level keeps the Turn
              // Complete footer.
              console.log(compactView
                ? 'dsh-feishu: [reply] a step card carried the text → compact summary in its footer'
                : 'dsh-feishu: [reply] a step card carried the text → footer only')
              const footerCard = compactView
                ? undefined
                : renderFooterCard(getTranslations?.() ?? translationsFor('zh'), meta, turnStats, deliverPlan?.rows, undefined, producedCount)
              // The auto-send runs even if posting the footer failed: the files
              // are what the operator asked for, and swallowing them behind a
              // card-send error would be the worse failure.
              try {
                if (footerCard !== undefined) {
                  const sent = await sendCard(chatId, footerCard, {
                    replyTo: replyToId,
                    replyInThread,
                  }, meta?.workspace)
                  noteTopic(sent.messageId)
                } else if (compactView) {
                  await sendDeliveryCard()
                }
              } finally {
                await autoDeliver()
              }
            } else {
              // No intermediate card made it to the chat — send the full reply,
              // split across multiple cards if the output exceeds one card's
              // content budget. This is the safety net that keeps a failed step
              // card from swallowing the whole answer.
              // Carry the turn's decode throughput so this fallback card shows a
              // tok/s line like every other assistant card.
              const tps = turnTokensPerSecond(turnStats)
              const cards = renderReplyCards(text, tps === undefined ? meta : { ...meta, tokensPerSecond: tps })
              // The summary rides the LAST reply card. Detailed fallback
              // normally posts no Turn Complete card unless there are files;
              // never create that card just for cost.
              const tr = getTranslations?.() ?? translationsFor('zh')
              const cost = turnStats?.cost
              const posted = cards.map((card, i) => {
                if (i !== cards.length - 1) return card
                if (compactView) return appendCompletionFooter(card, tr, completionFacts)
                return cost !== undefined && !hasDeliverables(deliverPlan)
                  ? appendTurnCostFooter(card, tr, cost) : card
              })
              if (answerOnCard?.(sessionId, text) === true) {
                // The step card already renders this exact answer; posting the
                // fallback too would duplicate it (2026-10-30: two identical
                // "✅ 完成" cards with the same body).
                console.log('dsh-feishu: [reply] step card already renders this answer → skipping the fallback reply card')
                await sendDeliveryCard()
                await autoDeliver()
                return
              }
              console.log(`dsh-feishu: [reply] no step card carried the text → posting ${posted.length} reply card(s)`)
              for (const card of posted) {
                await sendCard(chatId, card, {
                  replyTo: replyToId,
                  replyInThread,
                }, meta?.workspace)
              }
              // This path builds no footer of its own, so a turn that declared
              // deliverables would lose both the list and the auto-delivery. At
              // `compact` the delivery card is posted whenever there are rows;
              // otherwise the footer is only posted when there IS something to
              // deliver.
              try {
                if (compactView) {
                  await sendDeliveryCard()
                } else if (hasDeliverables(deliverPlan)) {
                  const footerCard = renderFooterCard(getTranslations?.() ?? translationsFor('zh'), meta, turnStats, deliverPlan.rows, undefined, producedCount)
                  if (footerCard !== undefined) {
                    const sent = await sendCard(chatId, footerCard, {
                      replyTo: replyToId,
                      replyInThread,
                    }, meta?.workspace)
                    noteTopic(sent.messageId)
                  }
                }
              } finally {
                await autoDeliver()
              }
            }
          }).catch((error: unknown) => {
            record(error instanceof TurnDroppedError ? 'turn-dropped' : stopped ? 'channel-stopped' : accepted ? 'reply-failed' : 'dispatch-failed')
            if (!accepted && !(error instanceof TurnDroppedError) && bindingStillCurrent()) restoreDraft?.restore()
            else restoreDraft?.accept()
            if (error instanceof TurnDroppedError) {
              // Message intentionally dropped because the session was stopped
              // while it waited for the current turn — no error card needed.
              settlePendingTurn()
              logError(`dsh-feishu: message dropped (session stopped): ${error.message}`)
              return
            }
            if (stopped) {
              // This instance is being unloaded (HMR reload / restart) and the
              // turn died with it. The pending record is left on disk, so the
              // NEXT instance resends it: a raw "flush on a closed handle"
              // error card here would only tell the user to resend by hand.
              logError(`dsh-feishu: turn interrupted by the plugin unloading; leaving it to the next start's auto-resend: ${error instanceof Error ? error.message : String(error)}`)
              return
            }
            settlePendingTurn()
            logError(`dsh-feishu: message handling failed: ${error instanceof Error ? error.message : String(error)}`)
            void sendFailure(message, error, { replyTo: replyToId, replyInThread })
          })
        } catch (error: unknown) {
          // Synchronous errors from bridge.reply() setup (rare)
          record('dispatch-failed')
          if (bindingStillCurrent()) suspended?.restore()
          else suspended?.accept()
          logError(`dsh-feishu: message dispatch failed: ${error instanceof Error ? error.message : String(error)}`)
          await sendFailure(message, error, { replyTo: replyToId, replyInThread })
        }
      } catch (error: unknown) {
        if (bindingStillCurrent()) suspended?.restore()
        else suspended?.accept()
        const replyTo = message.rootId ?? message.messageId
        await sendOutbound(message.chatId, { text: `附件处理出错：${errorText(error, config.errorMessage)}` }, {
          replyTo, replyInThread: message.threadId !== undefined,
        }).catch(() => undefined)
      } finally {
        // Re-arm after rejected additions or non-consuming slash commands. A
        // submitted text has already cleared the draft, so this is a no-op.
        if (resources.length > 0 || noticeWasArmed) pending.resume(message)
      }
  }
  let reconnectAt: number | undefined
  const unsubscribers = [
    channel.on('message', handleInbound),
    channel.on('reject', ({ messageId, reason }) => {
      const safeReason = ['group_not_allowed', 'sender_not_allowed', 'no_mention', 'dm_disabled', 'mention_all_blocked'].includes(reason)
        ? reason : 'unknown'
      inboundLog('sdk-rejected', `ref=${inboundMessageRef(messageId)} reason=${safeReason}`)
    }),
    channel.on('reconnecting', () => {
      reconnectAt ??= performance.now()
      inboundLog('reconnecting')
    }),
    channel.on('reconnected', () => {
      inboundLog('reconnected', `elapsed_ms=${reconnectAt === undefined ? '-' : Math.round(performance.now() - reconnectAt)}`)
      reconnectAt = undefined
    }),
    channel.on('error', (error) => {
      const reason = error instanceof Error ? error.message : 'connection failure'
      logError(`dsh-feishu: channel error: ${redactSecrets(reason, [config.appSecret])}`)
    }),
  ]
  try {
    await channel.connect()
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    const redacted = config.appSecret === '' ? detail : detail.split(config.appSecret).join('[redacted]')
    logError(`dsh-feishu: WebSocket connection failed: ${redacted}`)
    stopped = true
    pending.stop()
    stopBindingChanges?.()
    for (const unsubscribe of unsubscribers) unsubscribe()
    await bridge.dispose()
    throw error
  }
  // Also on stdout: the Host logger filters `info` in this deployment, and the
  // absence of these two lines is what made the 2026-10-29 lost-inbound
  // investigation guesswork. Lifecycle facts must survive that filter.
  logger.info('dsh-feishu: WebSocket connected')
  console.log('dsh-feishu: channel up (inbound live)')

  /**
   * Resend the message a previous instance was running when it was unloaded
   * (HMR reload, `dsh` restart) — see {@link PendingTurn}. Runs once per
   * process: the claim bumps the attempt counter, so a crash loop resends at
   * most once and then tells the user instead.
   *
   * The wait is deliberate: during a hot reload the previous instance's session
   * handles are still being closed, and dispatching into a half-disposed
   * session would just fail again.
   */
  const retryInterruptedTurns = async (): Promise<void> => {
    if (stopped) return
    const claim = bridge.claimPendingTurns?.()
    if (claim === undefined) return
    const t = getTranslations?.() ?? translationsFor('zh')
    for (const turn of claim.retry) {
      if (stopped) return
      const replyTo = turn.rootId ?? turn.messageId
      const replyInThread = turn.threadId !== undefined
      console.log(`dsh-feishu: auto-resending an interrupted turn in ${turn.chatId}`)
      await sendOutbound(turn.chatId, { text: t.pendingTurnResendNotice }, { replyTo, replyInThread })
        .catch((error: unknown) => {
          logError(`dsh-feishu: resend notice failed: ${error instanceof Error ? error.message : String(error)}`)
        })
      if (stopped) return
      replaying = true
      try {
        // The same pipeline an inbound message takes: session binding, topic
        // coordinates and every card come out exactly as if the user had sent
        // it again just now.
        await handleInbound({
          messageId: turn.messageId,
          chatId: turn.chatId,
          chatType: turn.chatType,
          senderId: turn.senderId,
          content: turn.content,
          rawContentType: 'text',
          resources: [],
          mentions: [],
          mentionAll: false,
          mentionedBot: true,
          createTime: turn.at,
          ...(turn.rootId === undefined ? {} : { rootId: turn.rootId }),
          ...(turn.threadId === undefined ? {} : { threadId: turn.threadId }),
        } as NormalizedMessage)
      } catch (error: unknown) {
        logError(`dsh-feishu: automatic resend failed: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        replaying = false
      }
    }
    for (const { turn, reason } of claim.giveUp) {
      if (stopped) return
      // An expired record carries no claim ("it was interrupted at some point");
      // the startup notice already covers that case.
      if (reason === 'expired') continue
      const text = reason === 'attachments' ? t.pendingTurnAttachmentsNotice : t.pendingTurnGaveUpNotice
      await sendOutbound(turn.chatId, { text }, {
        replyTo: turn.rootId ?? turn.messageId,
        replyInThread: turn.threadId !== undefined,
      }).catch((error: unknown) => {
        logError(`dsh-feishu: resend notice failed: ${error instanceof Error ? error.message : String(error)}`)
      })
    }
  }
  const retryTimer = setTimeout(() => { void retryInterruptedTurns() }, PENDING_TURN_RESEND_DELAY_MS)
  // A pending resend must never hold the process (or a test run) open.
  ;(retryTimer as unknown as { unref?: () => void }).unref?.()

  return {
    channel,
    stop: async () => {
      stopped = true
      clearTimeout(retryTimer)
      pending.stop()
      stopBindingChanges?.()
      for (const unsubscribe of unsubscribers) unsubscribe()
      // `channel.disconnect()` closes the socket first and only THEN drains the
      // SDK pipeline (`safety.dispose()` sits behind every in-flight card
      // send). A drain that never settles must not hold the whole stop — but
      // abandoning it silently is worse: on 2026-10-29 a hot reload left a
      // channel that looked replaced while events stopped arriving, and there
      // was no log line either way. Report the abandoned drain on stdout so the
      // next occurrence is visible, then keep going.
      try {
        await withTimeout(channel.disconnect(), 'disconnect channel')
        logger.info('dsh-feishu: WebSocket disconnected')
        console.log('dsh-feishu: channel down (socket closed, pipeline drained)')
      } catch (error: unknown) {
        const detail = error instanceof Error ? error.message : String(error)
        console.log(`dsh-feishu: channel down with an un-drained pipeline (${detail}); the socket close was already requested`)
      } finally {
        try {
          await withTimeout(bridge.dispose(), 'dispose conversation bridge')
        } catch (error: unknown) {
          const detail = error instanceof Error ? error.message : String(error)
          console.log(`dsh-feishu: conversation bridge disposal did not settle (${detail})`)
        }
      }
    },
  }
}

/**
 * Render a reasoning-only card for the two-phase reply pattern.
 * Shown first, then updated with the full reply content.
 */
function renderReasoningForReply(reasoning: string): object {
  // Reasoning is a preview only: keep a short window, never the full chain.
  const displayReasoning = reasoning.length > REASONING_CAP ? reasoning.slice(0, REASONING_CAP) + '\n…(truncated)' : reasoning
  return {
    schema: '2.0',
    config: { wide_screen_mode: true },
    header: {
      title: { tag: 'plain_text', content: 'Thinking' },
      template: 'violet',
    },
    body: { elements: [{ tag: 'markdown', content: `\`\`\`\n${displayReasoning}\n\`\`\`` }] },
  }
}

/**
 * Render an assistant reply as one or more Feishu interactive cards with
 * optional workspace/preset footer metadata. Card JSON 2.0 supports full
 * markdown (tables, headings, inline code) natively.
 *
 * Long model output is partitioned into multiple cards so none of them is
 * silently truncated by the card renderer. Reasoning is only drawn on the
 * first card; the footer metadata is only drawn on the last card.
 */
export function renderReplyCards(text: string, meta?: ReplyCardMeta, reasoning?: string): object[] {
  // Ensure content is never empty - use a placeholder if needed
  const displayText = text.trim() === '' ? '(empty response)' : text
  const reasonForHeader = (reasoning !== undefined && reasoning !== '') ? reasoning : undefined

  const textChunks = chunkText(displayText, CARD_TEXT_MAX)
  const total = textChunks.length
  const cards: object[] = []

  for (let i = 0; i < total; i++) {
    const isFirst = i === 0
    const isLast = i === total - 1
    const elements: object[] = []

    if (isFirst && reasonForHeader !== undefined) {
      // Reasoning is a preview only: keep a short window, never the full chain.
      const displayReasoning = reasonForHeader.length > REASONING_CAP ? reasonForHeader.slice(0, REASONING_CAP) + '\n…(truncated)' : reasonForHeader
      elements.push({
        tag: 'markdown',
        content: `🧠 **Reasoning**\n\`\`\`\n${displayReasoning}\n\`\`\``,
      })
      elements.push({ tag: 'hr' })
    }

    // A short continuation header helps the reader see a card is a fragment of
    // a longer reply instead of thinking the answer ended abruptly.
    if (total > 1) {
      elements.push({ tag: 'markdown', content: `*(${tReplyPart(i + 1, total)})*`, text_size: 'notation' })
    }
    elements.push({
      tag: 'markdown',
      content: textChunks[i],
    })

    if (isLast) {
      elements.push(...buildReplyFooter(meta))
    }

    cards.push({
      schema: '2.0',
      config: { wide_screen_mode: true },
      header: {
        title: { tag: 'plain_text', content: total > 1 ? `Reply (${i + 1}/${total})` : 'Reply' },
        template: 'blue',
      },
      body: { elements },
    })
  }
  return cards
}

/** Local "part i/total" label used in the reply card continuation header. */
function tReplyPart(i: number, total: number): string {
  return `Part ${i}/${total}`
}

/** Build the footer metadata elements (workspace/preset/model/context). */
function buildReplyFooter(meta?: ReplyCardMeta): object[] {
  const elements: object[] = []
  const line1: string[] = []
  const line2: string[] = []
  if (meta?.workspace !== undefined && meta.workspace !== '') {
    line1.push(`📂 ${meta.workspace}`)
  }
  if (meta?.agentPreset !== undefined && meta.agentPreset !== '') {
    line1.push(`⚙️ ${meta.agentPreset}`)
  }
  if (meta?.model !== undefined && meta.model !== '') {
    line2.push(`🧠 ${meta.model}`)
  }
  if (meta?.reasoningEffort !== undefined && meta.reasoningEffort !== '') {
    line2.push(`💡 ${meta.reasoningEffort}`)
  }
  if (meta?.contextWindow !== undefined && meta.contextWindow > 0 && meta?.lastInputTokens !== undefined) {
    const pct = Math.min(100, Math.round(meta.lastInputTokens / meta.contextWindow * 100))
    line2.push(`📊 ${formatTokenCount(meta.lastInputTokens)}/${formatTokenCount(meta.contextWindow)} (${pct}%)`)
  }
  if (meta?.tokensPerSecond !== undefined && meta.tokensPerSecond > 0) {
    line2.push(`🚀 ${meta.tokensPerSecond.toFixed(0)} tok/s`)
  }
  const noteElements: object[] = []
  if (line1.length > 0) noteElements.push({ tag: 'lark_md', content: line1.join(' · ') })
  if (line2.length > 0) noteElements.push({ tag: 'lark_md', content: line2.join(' · ') })
  if (noteElements.length > 0) {
    elements.push({ tag: 'hr' })
    // Card JSON 2.0 doesn't support 'note' tag — use markdown with notation text size
    const footerContent = (noteElements as Array<{ tag: string; content?: string }>)
      .filter((e) => e.tag === 'lark_md')
      .map((e) => e.content ?? '')
      .filter(Boolean)
      .join('\n')
    if (footerContent !== '') {
      elements.push({ tag: 'markdown', content: footerContent, text_size: 'notation' })
    }
  }
  return elements
}

/**
 * Paired decode throughput of a turn: output tokens ÷ decode time over the
 * SAME steps (a step with no timed first token contributes neither). Mirrors
 * the Web UI's `deriveTurnMetrics`; returns undefined when not computable.
 */
export function turnTokensPerSecond(turnStats?: TurnStats): number | undefined {
  if (turnStats === undefined || turnStats.totalDecodeMs <= 0 || turnStats.totalDecodeTokens <= 0) return undefined
  return turnStats.totalDecodeTokens / (turnStats.totalDecodeMs / 1000)
}

/** How many deliverables the Turn Complete card lists before collapsing. */
const DELIVERABLE_DISPLAY_CAP = 6

/** Cap for one deliverable's description on the card (characters). */
const DELIVERABLE_NOTE_CAP = 60

/** Shorten a deliverable description so one long note cannot dominate the card. */
function capDeliverableNote(value: string): string {
  const flat = value.replace(/[\r\n]+/gu, ' ').trim()
  return flat.length <= DELIVERABLE_NOTE_CAP ? flat : truncateInline(flat, DELIVERABLE_NOTE_CAP - 1)
}

/**
 * One deliverable as a Markdown LINK rather than a code span.
 *
 * The list is the one place where the operator is being handed files, so it has
 * to go through the same media hydrator as the reply text: `channel.ts`'s card
 * writer resolves `[label](path)` destinations against the session workspace, so
 * a delivered clip or still renders inline here exactly like one referenced in
 * the answer. A file the hydrator cannot inline degrades to `label · \`path\`` —
 * still naming the path, which is what the code span did before.
 *
 * Two escapes matter, both for the SCANNER (`card-markdown.ts`), which only
 * recognises `[label](target)` with a bracket-free label and a whitespace-free
 * target: a description may contain `[`/`]`/backticks, and a path may contain
 * spaces or parentheses → those targets use the `[label](<target>)` form.
 */
function deliverableLink(path: string, description?: string): string {
  const label = (description === undefined ? path : capDeliverableNote(description))
    .replace(/`/gu, "'")
    .replace(/[[\]]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  const target = /[\s()]/u.test(path) ? `<${path.replace(/[<>]/gu, '')}>` : path
  return `[${label === '' ? path : label}](${target})`
}

/**
 * Render a Turn Complete card with turn stats and optional session metadata.
 * Returns undefined when there's nothing to show.
 *
 * `deliverRows` (from `feishu-deliver.ts`) replaces the plain deliverable list
 * when the caller planned one: media is named and inlined, whitelisted
 * documents are marked as auto-sent, and everything else becomes a clickable
 * row carrying an opaque token. Omitting it keeps the pre-2026-10-06 rendering
 * (a plain list) — tests and any deployment without the deliver controller.
 */
export function renderFooterCard(
  t: Translations,
  meta?: ReplyCardMeta,
  turnStats?: TurnStats,
  deliverRows?: readonly DeliverRow[],
  /**
   * What started a turn that did NOT come from a Feishu message — the other
   * human surface, or the family of automation DSH woke the agent with. Set,
   * the card leads with a line naming it, because nothing else in the chat
   * announced that turn (see `feishu-external-turns.ts`). Omitted for a
   * Feishu-started turn.
   */
  externalSource?: string,
  /**
   * How many artifact-shaped files this turn produced without `present`, or
   * `undefined` when the `produceCard` setting is `off` (see
   * `src/produced-files.ts`). Rendered as one notation line under the metrics.
   */
  producedCount?: number,
): object | undefined {
  const elements: object[] = []
  if (externalSource !== undefined) {
    elements.push({ tag: 'markdown', content: t.turnCompleteExternalTurn(externalSource), text_size: 'notation' })
  }

  // Deliverables lead the card: they are the one part the user may want to act
  // on, so they must not sit underneath the metrics. A divider separates them
  // from the stats that follow. The list IS the Feishu deliverable surface:
  // media renders in the card itself, whitelisted documents are pushed right
  // after this card, and the remaining files are one confirmation away.
  const deliverables = turnStats?.deliverables ?? []
  if (deliverRows !== undefined && deliverRows.length > 0) {
    elements.push(...renderDeliverableElements(deliverRows, t))
    elements.push({ tag: 'hr' })
  } else if (deliverables.length > 0) {
    const shown = deliverables.slice(0, DELIVERABLE_DISPLAY_CAP)
    const lines = shown.map((file) => `• ${deliverableLink(file.path, file.description)}`)
    if (deliverables.length > shown.length) {
      lines.push(t.deliverablesMore(deliverables.length - shown.length))
    }
    elements.push({ tag: 'markdown', content: `${t.deliverablesTitle(deliverables.length)}\n${lines.join('\n')}` })
    elements.push({ tag: 'hr' })
  }

  // Turn stats section — all notation size
  if (turnStats !== undefined) {
    // Duration: total (wall-clock) / LLM / tools
    const totalMs = turnStats.totalTurnMs || turnStats.totalStepMs
    const llmMs = turnStats.totalStepMs
    const toolMs = turnStats.totalToolMs
    const durParts: string[] = [
      `⏱ ${formatDuration(totalMs)}`,
      `🧠 LLM ${formatDuration(llmMs)}`,
      `🔧 Tools ${formatDuration(toolMs)}`,
    ]
    elements.push({ tag: 'markdown', content: durParts.join(' · '), text_size: 'notation' })

    // What the turn PRODUCED beyond what `present` declared (TODO O3). One line,
    // no paths and no buttons: a chat is not a workspace browser, and this is
    // the count the WebUI's produced row carries — the artifact-shaped files
    // themselves are delivered through the row list above. Absent when the
    // `produceCard` setting is `off` (the caller passes nothing then).
    if (producedCount !== undefined && producedCount > 0) {
      elements.push({ tag: 'markdown', content: t.turnProducedLine(producedCount), text_size: 'notation' })
    }

    // Performance: TTFT · tok/s · steps
    const perfParts: string[] = []
    if (turnStats.firstStepTtftMs !== null && turnStats.firstStepTtftMs > 0) {
      perfParts.push(`⚡ TTFT ${formatDuration(turnStats.firstStepTtftMs)}`)
    }
    if (turnStats.totalDecodeMs > 0 && turnStats.totalDecodeTokens > 0) {
      // Pair tokens and decode time over the SAME steps (the Web UI does the
      // same): a step with no timed first token contributes neither, otherwise
      // tok/s is inflated.
      const tps = turnTokensPerSecond(turnStats)
      if (tps !== undefined) perfParts.push(`🚀 ${tps.toFixed(0)} tok/s`)
    }
    if (turnStats.stepCount > 0) {
      perfParts.push(`🔄 ${turnStats.stepCount} steps`)
    }
    if (perfParts.length > 0) {
      elements.push({ tag: 'markdown', content: perfParts.join(' · '), text_size: 'notation' })
    }

    // Tokens: total consumed (matches Web UI "consumed") · in/out · cache
    const tokenParts: string[] = []
    const billedIn = turnStats.totalInputTokens + turnStats.totalCacheReadTokens + turnStats.totalCacheWriteTokens
    const totalBilled = turnStats.totalBilledTokens > 0
      ? turnStats.totalBilledTokens
      : billedIn + turnStats.totalOutputTokens
    if (totalBilled > 0) {
      tokenParts.push(`📦 ${formatTokenCount(totalBilled)} tokens`)
    }
    if (billedIn > 0 || turnStats.totalOutputTokens > 0) {
      tokenParts.push(`📥 ${formatTokenCount(billedIn)} in · 📤 ${formatTokenCount(turnStats.totalOutputTokens)} out`)
    }
    if (billedIn > 0 && turnStats.totalCacheReadTokens > 0) {
      const cacheHitPct = Math.round(turnStats.totalCacheReadTokens / billedIn * 100)
      tokenParts.push(`💾 cache ${cacheHitPct}%`)
    }
    if (tokenParts.length > 0) {
      elements.push({ tag: 'markdown', content: tokenParts.join(' · '), text_size: 'notation' })
    }
  }

  // Metadata section — simplified (short names only)
  const metaParts: string[] = []
  if (meta?.workspace !== undefined && meta.workspace !== '') {
    // Show only the last directory name, not the full path. `basename` handles
    // both separators, so a Windows workspace shows the folder instead of the
    // whole `C:\Users\<user>` line the old `/`-only split fell back to.
    const short = basename(meta.workspace) || meta.workspace
    metaParts.push(`📂 ${short}`)
  }
  if (meta?.model !== undefined && meta.model !== '') {
    // Show only the model name, not the provider prefix.
    const short = meta.model.includes('/') ? meta.model.split('/').pop()! : meta.model
    metaParts.push(`🧠 ${short}`)
  }
  if (meta?.reasoningEffort !== undefined && meta.reasoningEffort !== '') {
    metaParts.push(`💡 ${meta.reasoningEffort}`)
  }
  if (meta?.contextWindow !== undefined && meta.contextWindow > 0 && meta?.lastInputTokens !== undefined) {
    const pct = Math.min(100, Math.round(meta.lastInputTokens / meta.contextWindow * 100))
    metaParts.push(`📊 ${formatTokenCount(meta.lastInputTokens)}/${formatTokenCount(meta.contextWindow)} (${pct}%)`)
  }
  if (meta?.busyMode !== undefined) {
    const label = meta.busyMode === 'steer' ? t.busySteerWord : t.busyQueueWord
    const icon = meta.busyMode === 'steer' ? '🎯' : '📥'
    metaParts.push(`**${t.busySendLabel}:** ${icon} ${label}`)
  }

  // If nothing to show, return undefined.
  if (elements.length === 0 && metaParts.length === 0) return undefined

  // Append metadata with divider if both stats and metadata exist.
  if (metaParts.length > 0) {
    if (elements.length > 0) elements.push({ tag: 'hr' })
    // Two items per line for mobile readability.
    const line1 = metaParts.slice(0, 2).join(' · ')
    const line2 = metaParts.slice(2).join(' · ')
    const metaContent = [line1, line2].filter(Boolean).join('\n')
    elements.push({ tag: 'markdown', content: metaContent, text_size: 'notation' })
  }

  if (turnStats?.cost !== undefined) {
    elements.push({ tag: 'markdown', content: turnCostText(t, turnStats.cost), text_size: 'notation' })
  }

  return {
    schema: '2.0',
    config: { wide_screen_mode: true },
    header: {
      title: { tag: 'plain_text', content: t.turnCompleteTitle },
      template: 'green',
    },
    body: { elements },
  }
}
