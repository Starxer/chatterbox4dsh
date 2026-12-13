/**
 * The turn progress card: ONE card per turn carrying the turn's tool activity.
 *
 * Active at the `compact` level only (`DisplayPolicy.turnCard`). It answers the
 * question `compact` step cards deliberately do not: WHICH tools ran, how long
 * each took, and how long each step took. The turn's steps become sections, each
 * tool call one line, and the whole card is updated in place from the first tool
 * call until `turn/end`.
 *
 * Design rules, all decided before the first line was written (2026-10-09):
 *
 * - **No arguments, no results, no reasoning.** That is what `compact` means;
 *   the detailed levels show the payloads inside their step cards.
 * - **A step's narration is a row, not a card.** Assistant text that is followed
 *   by tool calls in the SAME step is process narration, never the turn's answer
 *   (WebUI parity: only a reply-bearing message without tool calls is an answer).
 *   `compact` therefore renders it as one `💬 …` row under that step's header
 *   instead of posting a step card the user would read as a reply — the answer
 *   card stays the only card carrying prose.
 * - **No buttons and no `interactive_container` rows, ever.** A card carrying
 *   buttons stops delivering callbacks after ~2-3 in-place updates (关键坑 11)
 *   and a tapped `interactive_container` row stops delivering row callbacks
 *   (关键坑 55). This card's entire model is "one message, many updates", so
 *   anything tappable would break it.
 * - **The step that is still running carries a live light.** The step header is
 *   the only line of this card about the PRESENT (the rows below it are what
 *   already happened), so that is where "what the model is doing right now" read
 *   belongs: `▸ **[2]** · 🧠 思考中 · 4.8s…`. The phase comes from the transient
 *   `agent/assistant-stream` frames — the module's only live signal — and a tool
 *   still waiting for its result outranks it. Frames arrive per token, but only
 *   a PHASE CHANGE repaints, so a long reasoning phase costs one write.
 * - **One card per turn, per session.** A CardKit card entity may only be sent
 *   once and is only operable for 14 days, and this card's lifetime is one turn,
 *   so nothing here is reused across turns and nothing is persisted: after a
 *   restart the card simply stops updating (the stale-card text notice in
 *   `feishu-streaming.ts` is the fallback, never a second card).
 * - **Writes are coalesced and serialized.** A tool-heavy turn emits one tool
 *   event per call; Feishu answers a burst of edits to one message with
 *   `230020` (关键坑 45). So: leading-edge write, then at most one write per
 *   {@link PROGRESS_WRITE_GAP_MS}, one write in flight per card, always the
 *   NEWEST render (superseded renders are dropped, not replayed).
 *
 * @module @starxer/chatterbox4dsh/feishu-progress
 */

import type { ConversationMessage } from './conversation.ts'
import type { Translations } from './i18n.ts'
import { interleaveHits, type CardInterleave, type InterleaveTarget } from './card-interleave.ts'
import { COMPACT_PAGE_STEPS, DEFAULT_COMPACT_TOOL_ROW, type CompactToolRowStyle } from './display-level.ts'
import { errorText } from './error-text.ts'
import { foldedPanel } from './card-fold.ts'
import { neutralizeCardMarkdown } from './card-markdown.ts'
import { truncateInline } from './text-chunk.ts'
import { DEFAULT_ELAPSED_REFRESH_SECONDS, parseElapsedRefreshSeconds } from './config.ts'

/**
 * UTF-8 budget for ONE step's folded thinking body on the compact card.
 *
 * The body ships inside the card JSON (a folded panel saves pixels, not bytes —
 * 关键坑 42/57), the card itself is capped at ~30KB, and the visible window keeps
 * up to {@link PROGRESS_MAX_STEPS} steps: 4KB each leaves room for the rows and
 * chrome while still holding a normal chain (about 1,300 Chinese characters).
 * A longer chain is cut here and the tail says where the full text lives (the
 * `detailed` level's step card, which carries it whole).
 */
export const PROGRESS_THINKING_MAX_BYTES = 4 * 1024

/** Tool lines kept visible before older ones fold away. */
export const PROGRESS_MAX_ROWS = 40

/**
 * Whole steps kept visible before older ones fold away.
 *
 * **The window is counted in STEPS, not rows** (2026-10-11, at the user's
 * request): whole steps are what makes the card's height predictable whatever a
 * step happens to contain, and a step that is visible without its header reads
 * as belonging to the step above it. Older steps are one tap away inside the
 * folded panel. {@link PROGRESS_MAX_ROWS} stays as the outer bound, because one
 * step can hold dozens of calls on its own.
 *
 * Five since 2026-10-12 (it was three that same day, five before that): three
 * turned out to be too short a memory for a turn that keeps working — by the
 * time a step is worth re-reading, its header had folded away. Five leaves the
 * running step, the one that led to it and three more of how it got there.
 */
export const PROGRESS_MAX_STEPS = 5

/** Folded lines carried in the panel body (the panel is collapsed, not free). */
export const PROGRESS_MAX_FOLDED = 60

/**
 * Row budget of a PAGINATED card (fold switch off).
 *
 * The fold switch is what normally keeps a card short; with it off the budget is
 * spent on whole STEPS instead ({@link COMPACT_PAGE_STEPS}), so the row bound has
 * to grow or a single tool-heavy page would fold away steps the operator asked
 * to keep visible. 60 rows of one-line markdown stay far below the ~30KB card
 * limit.
 */
export const PROGRESS_PAGE_MAX_ROWS = 60

/**
 * JSON byte budget of a PAGINATED card.
 *
 * A fixed step count alone is not safe: each step may carry a folded thinking
 * body up to {@link PROGRESS_THINKING_MAX_BYTES} (4 KB) plus its rows, so ten
 * such steps pass Feishu's ~30 KB card limit and the whole card is refused
 * (关键坑 42). A page therefore also ends when its render passes this budget —
 * whichever comes first, the step count or the bytes.
 *
 * 16 KB, not 24: the check runs at a step boundary and measures the page with
 * the COMPLETED steps only, while the step that starts next still grows into it
 * before the following boundary — up to 4 KB of thinking plus the rest of the
 * {@link PROGRESS_PAGE_MAX_ROWS} row budget (~7 KB worst case). 16 + 11 stays
 * under the ~30 KB refusal point; light pages never reach 16 KB, so the step
 * count is still what ends them.
 */
export const PROGRESS_PAGE_MAX_BYTES = 16 * 1024

/**
 * How often a still-running step repaints its elapsed clock. A step that settles
 * sooner never pays for a tick: the timer is dropped as soon as nothing on the
 * card is live any more (no tool waiting for its result and no stream frame
 * pending), and the repaint itself goes through the normal write throttle.
 */
export const PROGRESS_RUNNING_TICK_MS = DEFAULT_ELAPSED_REFRESH_SECONDS * 1_000

/**
 * Shortest gap between two writes to the same progress card. Measured against
 * the failure in 关键坑 45: edits to one message in the same second are refused
 * with `230020`.
 */
export const PROGRESS_WRITE_GAP_MS = 900

/**
 * Characters a step's narration keeps on its one card row. The row is a pointer,
 * not the text: the answer card (or the reply card) carries the prose.
 */
export const PROGRESS_NOTE_MAX = 80

/**
 * Characters a SUB-CALL row keeps for its "what" (see
 * {@link ProgressTool.children}).
 *
 * Shorter than {@link PROGRESS_NOTE_MAX}: that row is one level in and a single
 * program often dispatches several of them, while the parent row already carries
 * the step's intent.
 */
export const PROGRESS_SUBTOOL_DETAIL_MAX = 40

/**
 * Spacing between two card elements. The measured default is visibly loose for a
 * list of one-line rows, and this card is nothing else: a tool-heavy turn renders
 * 40+ rows. `vertical_spacing` takes a size token or px (see 关键坑 58).
 */
export const PROGRESS_ELEMENT_SPACING = '4px'

/**
 * What a COMPACT tool row carries, chosen by the operator (`/display`):
 *
 * - `tool` — the tool row as it always was: the tool name plus the short "what"
 *   this turn touched (a bare file name / the programs a shell command ran);
 * - `tool-description` — the model's own one-line description FIRST, then the
 *   tool row (name + what);
 * - `description` — the model's description ONLY. A call that wrote none keeps
 *   just its tool name: the row does not fall back to the derived "what".
 */

/** One tool call as the card renders it. */
export interface ProgressTool {
  name: string
  /** The call's id, used only to settle the right row (never rendered). */
  callId?: string | undefined
  startedAt: number
  /** Absent while the call is still running. */
  elapsed?: number | undefined
  isError?: boolean | undefined
  /**
   * The short names this call touched, already derived by the streaming layer
   * (`progressToolDetails`): the file a read/write touches, or the programs a
   * shell command runs. A LIST, so a merged run names the first few across all
   * of its calls instead of repeating one call's whole list. Rendered right
   * after the tool name, so a row says what happened rather than only which tool
   * ran. Absent when the call has nothing short and useful to name.
   */
  detail?: readonly string[] | undefined
  /**
   * The model's own one-line description of this call (the `description`
   * argument most tools accept), already condensed by the streaming layer.
   * Rendered by the row styles that show it (see {@link CompactToolRowStyle});
   * absent for a call that did not write one.
   */
  description?: string | undefined
  /**
   * The "what" the MINIMAL card may print next to a call's action name, derived
   * by the streaming layer with the WIDER rule that card wants
   * (`minimalToolDetail`: a shell program, a bare file name, a search pattern, a
   * URL host). Kept apart from {@link detail} because the compact row shows only
   * the file/program names: widening THAT would change the compact card too.
   *
   * Absent when the minimal card can name nothing (an id, a flag), in which case
   * the row falls back to the bare tool name.
   */
  minimalDetail?: readonly string[] | undefined
  /**
   * The calls THIS call made on its own, i.e. the tools a PTC `run_code`
   * program dispatched (`tool/ptc-dispatch-start` / `tool/ptc-dispatch`).
   *
   * They render as ordinary rows one level in, each prefixed with
   * {@link PROGRESS_CHILD_PREFIX} — the arrow goes BEFORE the status icon
   * (`↳ ✅ \`read\` ×2 · a.ts · 40ms`), never inside the tool-name code span,
   * which is what makes it read as "under the row above" instead of as part of
   * the name (the user's call, 2026-10-28). Markdown nesting cannot do this job:
   * the card renderer drops nested blockquotes (see 关键坑 70).
   *
   * Only the parent's own `elapsed` settles the parent row; a child row carries
   * its own clock.
   */
  children?: readonly ProgressTool[] | undefined
}

/**
 * What the model is doing in a step that has not ended yet, as far as the
 * transient assistant stream can tell. `undefined` means "nothing observed"
 * (`StepLivePhase.none`: `step/start` landed but no request frame did), which is
 * NOT the same as thinking — the same distinction the step card's placeholder
 * makes.
 *
 * Deliberately its own type instead of the streaming module's: this module must
 * not import from the layer that drives it.
 */
export type ProgressPhase = 'awaiting' | 'thinking' | 'replying' | 'tool'

/** One step as the card renders it. */
export interface ProgressStep {
  step: number
  startedAt: number
  /** Absent while the step is still running. */
  endedAt?: number | undefined
  tools: ProgressTool[]
  /**
   * Live phase of this step's model call, set by {@link ProgressCardsHandle.stepPhase}.
   * Only ever rendered while the step is still open: a finished step's header
   * must not keep claiming the model is thinking.
   */
  phase?: ProgressPhase | undefined
  /**
   * Time already spent in each phase of this step (`thinking` / `replying` /
   * `tool` / `awaiting`), accumulated as the clock crosses a phase boundary.
   *
   * The header prints these once the step is over, so a finished step still says
   * WHAT it did and for how long (`▸ **[2]** · 🧠 1.4s · 🔧 5.2s`) instead of
   * collapsing to one opaque total (the operator's choice, 2026-11-25).
   */
  phaseMs?: Partial<Record<ProgressPhase, number>> | undefined
  /**
   * The phases this step actually WENT THROUGH, in the order they first ran, so
   * the header reads along the step's real timeline (`📡 12.4s · 🧠 400ms · 🔧
   * 2.1s`) instead of a fixed vocabulary order (operator's request, 2026-11-25).
   */
  phaseOrder?: ProgressPhase[] | undefined
  /**
   * When the CURRENT phase began, so the renderer can show its running clock and
   * the next boundary can bank the interval. Cleared at `step/end`.
   */
  phaseSince?: number | undefined
  /**
   * The step's own narration, when it had one: the assistant text of a step that
   * went on to call tools, i.e. PROCESS rather than the turn's answer (WebUI
   * parity — only a reply-bearing message WITHOUT tool calls is an answer,
   * `ui-chat/src/client/conversation-nodes/turn-process.ts`). Already collapsed
   * to one line by {@link condenseStepNote}; absent when the step said nothing.
   */
  note?: string | undefined
  /**
   * The FULL assistant text of the narration step, untruncated and preserving
   * its line breaks. Only the `minimal` card renders it: that card shows what
   * the model SAID in full (the operator's rule, 2026-11-25), while the compact
   * card keeps the condensed one-line `note`. Absent when the step said nothing.
   */
  reply?: string | undefined
  /**
   * This step's thinking chain (the whole thing, not a digest), set by
   * {@link ProgressCardsHandle.stepReasoning} from `assistant/message`.
   *
   * It is rendered as a FOLDED PANEL directly under the step header and above
   * the step's rows — the real order inside a step is "think, then call tools"
   * (the operator corrected this on 2026-11-25). Folded by construction: compact
   * has no step card to give a long chain, so the panel body is capped at
   * {@link PROGRESS_THINKING_MAX_BYTES} with a note pointing at the detailed
   * level for the full text.
   */
  reasoning?: string | undefined
  /**
   * Context-injection notice lines this step claimed (`📥 注入上下文 · …`).
   * Under `compact` they belong to the PROCESS, so they render here instead of
   * forcing a step card of their own — the card that used to say nothing but
   * "本步无输出" plus the notice. One line per injected message, in arrival order.
   */
  injections?: string[] | undefined
  /**
   * Tool calls this step's LAST model attempt streamed but never committed
   * (`assistant/attempt`): DSH appends that event exactly when an attempt did
   * NOT commit, and the loop never runs the calls such an attempt had started
   * streaming — no `tool/call` follows, no `tool/result` either.
   *
   * They are therefore NOT tool rows: they own no status, no clock, and they are
   * deliberately excluded from {@link ProgressFacts.calls} (the title's count is
   * "calls that ran"). They exist so the step that killed the turn says WHICH
   * call it was making instead of showing a bare `▸ 第 N 步` (2026-10-14, the
   * user's report: a failed turn's dying step showed nothing about its tools).
   *
   * Replaced by every later attempt of the same step and cleared the moment the
   * step commits a message or runs a real call — a retry that succeeds must not
   * leave a stale "never ran" row behind.
   */
  unrun?: readonly string[] | undefined
  /**
   * This is the step the turn died in (`turn/end` → `reason.kind === 'error'`),
   * marked by {@link ProgressCardsHandle.finish} on the NEWEST step.
   *
   * Newest, not "the still-open one": DSH closes the dying step with its own
   * `step/end` a moment before `turn/end`, so by the time the failure is known
   * every step looks settled. The mark is what keeps a red title from reading as
   * if the step had simply done nothing.
   */
  failed?: boolean | undefined
}

/** Everything one render needs. */
export interface ProgressFacts {
  steps: ProgressStep[]
  /** Exact number of tool calls (rows merge runs, so it cannot be derived). */
  calls: number
  failed: number
  /** When the turn started (`turn/start`). */
  turnStart: number
  /**
   * The host-assigned turn number (`turn/start` / `step/start`'s `turn`), used
   * by the finished title ("第 12 轮"). Absent or 0 when the instance never saw
   * a frame that carried it, and the title then omits the round instead of
   * claiming "第 0 轮".
   */
  turn?: number | undefined
  /** Set once the turn ended. */
  endedAt?: number | undefined
  /** The turn ended in an error (`turn/end` → `reason.kind === 'error'`). */
  failedTurn: boolean
  /** The clock for the running labels; injected so renders are deterministic. */
  now: number
  /**
   * Index into {@link steps} where THIS card's content begins. Another module
   * posting a message into the chat ends the segment: the card that is on screen
   * above it stops growing and the next event opens a new one carrying only what
   * happened since (see `src/card-interleave.ts`).
   */
  segmentFrom?: number | undefined
}

/** The channel surface this module needs (structurally satisfied by the channel). */
export interface ProgressCardChannel {
  send(
    to: string,
    input: { card?: object; text?: string },
    opts?: { replyInThread?: boolean; replyTo?: string },
  ): Promise<{ messageId?: string }>
  createCardInstance?(card: object): Promise<string>
  sendCardByReference?(
    to: string,
    cardId: string,
    opts?: { replyInThread?: boolean; replyTo?: string },
  ): Promise<{ messageId?: string }>
  updateCardInstance?(cardId: string, card: object, sequence: number): Promise<void>
  updateCard?(messageId: string, card: object): Promise<void>
}

/** Compact duration label (`3.2s` / `850ms` / `1m05s`), same as the other cards. */
export function formatProgressMs(ms: number): string {
  if (ms < 1_000) return `${Math.max(0, Math.round(ms))}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.round((ms % 60_000) / 1000)
  return `${m}m${s.toString().padStart(2, '0')}s`
}

/** One rendered line plus the step it belongs to. */
interface Line {
  text: string
  /** The step section header line, which must stay with its first visible row. */
  header: boolean
  step: number
  /**
   * A step's narration: MODEL text. It may join its step's element only when its
   * own inline markup is balanced — see {@link inlineMarkupBalanced}.
   */
  note?: boolean
}

/**
 * Distinct details one merged run may name.
 *
 * A run of same-named calls (a `bash` run, a `read` run) is one row, and the row
 * can only carry so much: the first three are what tells the run apart ("it ran
 * npm, then node, then git") without turning the row into a command line.
 */
export const PROGRESS_MAX_DETAILS = 3

/**
 * Whether one line's inline markup may share a multi-line markdown element.
 *
 * Feishu pairs `**` / backticks across the whole element, so a note carrying an
 * ODD number of them would pair with the next line's markup and render the wrong
 * thing as bold (关键坑 60). Such a note keeps an element of its own; every other
 * line on this card is machine-generated and safe to join.
 *
 * @param text - one rendered line.
 * @returns true when the line can be joined with its neighbours.
 */
export function inlineMarkupBalanced(text: string): boolean {
  const count = (token: string): number => text.split(token).length - 1
  return count('**') % 2 === 0 && count('`') % 2 === 0
}

/**
 * Collapse a step's narration into the single row the progress card carries.
 *
 * First non-empty line only (a narration is a sentence, not a document),
 * whitespace runs squeezed, cut at {@link PROGRESS_NOTE_MAX}. Pure so the render
 * tests can pin the shape; the caller passes raw assistant text.
 *
 * @param text - the step's accumulated assistant text.
 * @returns the row body, or `''` when there is nothing worth a row.
 */
export function condenseStepNote(text: string): string {
  const first = text.split('\n').map(line => line.trim()).find(line => line !== '') ?? ''
  const squeezed = first.replace(/\s+/g, ' ').trim()
  // `truncateInline`, not `slice`: a cut inside `**加粗…**` left the row showing
  // a literal `**` on the card (2026-10-10).
  return squeezed.length > PROGRESS_NOTE_MAX ? truncateInline(squeezed, PROGRESS_NOTE_MAX) : squeezed
}

/** How a merged run of consecutive same-named calls reads. */
type RunStatus = 'running' | 'error' | 'done'

/** Status of one tool call. */
function statusOf(tool: ProgressTool): RunStatus {
  if (tool.elapsed === undefined) return 'running'
  return tool.isError === true ? 'error' : 'done'
}

/**
 * One line for a run of `count` consecutive same-named calls in the same state.
 *
 * The row's "what" rides on the label (`✅ \`read\` · src/x.ts · 40ms`) rather
 * than needing its own template: the templates only take a label and a duration,
 * and every locale already prints them as `icon label · duration`.
 */
function toolLine(
  t: Translations,
  name: string,
  status: RunStatus,
  elapsed: number,
  count: number,
  now: number,
  details: readonly string[],
  description: string | undefined,
  style: CompactToolRowStyle,
): string {
  const tool = `\`${name}\`${count > 1 ? ` ×${count}` : ''}`
  const description_ = description === undefined ? '' : progressRowText(description, PROGRESS_NOTE_MAX)
  // A PTC `run_code` row's derived "what" IS its own description: the program's
  // code cannot be shortened to a name the way a file or a shell program can, so
  // `progressToolDetails` returns the `description` argument itself (2026-10-28,
  // under the old tool-only row). A style that already prints the description
  // must therefore not print it a second time — otherwise the row reads
  // `<desc> · \`run_code\` · <desc> · 1.2s` (reported 2026-11-18). Only the
  // description-first style needs the filter: `tool` has no description to
  // repeat, and `description` never renders the "what" at all.
  const named = style === 'tool-description'
    ? details.filter(detail => detail !== description_)
    : details
  const what = named.length === 0 ? '' : ` · ${named.join(' / ')}`
  // The style decides what comes before the clock: the tool row, the
  // description before it, or the description alone (with no fallback — a call
  // that wrote none keeps just its name so the row still says something ran).
  const label = style === 'description'
    ? (description_ === '' ? tool : description_)
    : style === 'tool-description'
      ? (description_ === '' ? `${tool}${what}` : `${description_} · ${tool}${what}`)
      : `${tool}${what}`
  const ms = status === 'running' ? Math.max(0, now - elapsed) : elapsed
  if (status !== 'running') {
    return status === 'error' ? t.turnCardToolFailed(label, formatProgressMs(ms)) : t.turnCardToolDone(label, formatProgressMs(ms))
  }
  // A call that has not been running for a measurable moment says so instead of
  // printing a frozen `0ms` — and once a tick has passed, the elapsed time it
  // shows is real (the card repaints at the configured interval while
  // anything is still running).
  const text = ms < 1_000 ? t.turnCardRunningLabel : formatProgressMs(ms)
  return t.turnCardToolRunning(label, text)
}

/**
 * The marker that puts a step's CONTENT inside one quote block, so the shape is
 * one decision in one place (chosen by the user on rendered samples, 2026-10-12).
 *
 * A step reads as `▸ **[N]** · 4.8s` — the heading, OUTSIDE the block —
 * followed by its content: the injection notices, the narration and the tool
 * rows, all quoted. The heading stays plain so it is the section's title rather
 * than the first line of a quotation; everything under it is what the step did.
 *
 * Every content line carries the marker EXPLICITLY instead of leaning on the
 * renderer's lazy continuation: a narration whose inline markup is unbalanced
 * keeps an element of its own (关键坑 60), and lazy continuation would break the
 * block exactly there, leaving that step's tool rows outside the quote — the same
 * card then showing some steps framed and others not.
 *
 * Tool rows were tried as `- ` list items and the user kept them plain: with a
 * rule between steps the list bullets were one piece of punctuation too many.
 */
export const PROGRESS_QUOTE_MARKER = '> '

/**
 * The prefix of a sub-call row (see {@link ProgressTool.children}).
 *
 * It sits at the START of the row's content, i.e. BEFORE the status icon:
 * `> ↳ ✅ \`read\` ×2 · a.ts / b.ts · 40ms`. Placing it inside the tool-name code
 * span (the first attempt) read as part of the name and was rejected; placing
 * it out here reads as "this one belongs to the row above".
 */
export const PROGRESS_CHILD_PREFIX = '↳ '

/**
 * The live light of one step: what the model is doing RIGHT NOW.
 *
 * A tool waiting for its result outranks the stream phase. The frames that carry
 * a tool call's deltas report `replying` (the model is emitting markup, not
 * prose), and without this rule the header would keep saying `✍️ 回复中` for the
 * whole tool run — the one thing the light must never do is name a phase the
 * step has already left.
 *
 * @param t - translations for the active locale.
 * @param step - the step whose light is being rendered.
 * @returns the light text, or `''` when the step observed nothing yet.
 */
export function stepLivePhase(step: ProgressStep): ProgressPhase | undefined {
  // A tool waiting for its result outranks the stream phase: the frames that
  // carry a tool call's deltas report `replying`, and naming that while a 30 s
  // `bash` runs is the one thing the light must never do.
  if (step.tools.some(tool => tool.elapsed === undefined)) return 'tool'
  return step.phase
}

/**
 * One icon per phase, language-neutral (the WORDS are translated, the icon is
 * not): a finished step's header shows the icon plus that phase's duration.
 */
const PHASE_ICON: Record<ProgressPhase, string> = {
  awaiting: '📡', thinking: '🧠', replying: '✍️', tool: '🔧',
}

/** The phases in the order a step usually runs them, which is how they print. */
const PHASE_ORDER: readonly ProgressPhase[] = ['thinking', 'replying', 'tool', 'awaiting']

/**
 * Bank the time since the last boundary into the phase that was running.
 *
 * Called at every phase boundary (a phase change, a tool starting or settling, a
 * step ending), with the event's own timestamp so the split matches the event
 * stream instead of the wall clock at repaint time.
 *
 * @param step - the step whose clock advances.
 * @param at - the boundary's timestamp (event time).
 */
function advancePhaseClock(step: ProgressStep, at: number): void {
  const since = step.phaseSince
  const phase = stepLivePhase(step)
  if (phase !== undefined) {
    const order = step.phaseOrder ?? (step.phaseOrder = [])
    if (!order.includes(phase)) order.push(phase)
  }
  if (since !== undefined && phase !== undefined) {
    const spent = Math.max(0, at - since)
    if (spent > 0) {
      const buckets = step.phaseMs ?? (step.phaseMs = {})
      buckets[phase] = (buckets[phase] ?? 0) + spent
    }
  }
  step.phaseSince = at
}

/**
 * The header's phase segments: banked phases as `icon + duration`, plus the
 * LIVE phase as `icon + label + running clock` while the step is open.
 *
 * @param t - translations (the live phase's words).
 * @param step - the step to describe.
 * @param now - the render clock.
 * @returns the segments in run order; empty when no phase was ever observed.
 */
function phaseSegments(t: Translations, step: ProgressStep, now: number): string[] {
  // No timing was ever observed for this step (a frame stream that never
  // reported a phase): keep the pre-existing shape (live words + the step's
  // total), instead of printing a meaningless `0ms`.
  const banked = step.phaseMs
  const hasTiming = step.phaseSince !== undefined
    || (banked !== undefined && Object.keys(banked).length > 0)
  if (!hasTiming) return []
  const live = step.endedAt === undefined ? stepLivePhase(step) : undefined
  // Run order first, then anything only present in the buckets (a hand-built
  // `ProgressFacts` has no history); the live phase still comes last.
  const order = step.phaseOrder ?? PHASE_ORDER
  const sequence = [...order, ...PHASE_ORDER.filter(phase => !order.includes(phase))]
  const parts: string[] = []
  for (const phase of sequence) {
    if (phase === live) continue
    let ms = step.phaseMs?.[phase] ?? 0
    if (ms <= 0) continue
    parts.push(`${PHASE_ICON[phase]} ${formatProgressMs(ms)}`)
  }
  if (live !== undefined) {
    const banked = step.phaseMs?.[live] ?? 0
    const running = step.phaseSince === undefined ? banked : banked + Math.max(0, now - step.phaseSince)
    parts.push(`${stepLight(t, step)} · ${formatProgressMs(running)}…`)
  }
  return parts
}

export function stepLight(t: Translations, step: ProgressStep): string {
  switch (stepLivePhase(step)) {
    case 'tool': return t.turnCardPhaseTool
    case 'awaiting': return t.turnCardPhaseAwaiting
    case 'thinking': return t.turnCardPhaseThinking
    case 'replying': return t.turnCardPhaseReplying
    default: return ''
  }
}

/** One merged run of consecutive same-named calls in the same state. */
interface ToolRun {
  name: string
  status: RunStatus
  /** First call of the run: a RUNNING row's clock is anchored here. */
  first: ProgressTool
  /** Summed elapsed of finished calls (0 while running). */
  elapsed: number
  count: number
  /** The run's "what": at most {@link PROGRESS_MAX_DETAILS} distinct names. */
  details: string[]
  /** First non-empty description across the run's calls (row styles 2 and 3). */
  description?: string
  /** The sub-calls of every call in the run, in call order. */
  subCalls: ProgressTool[]
}

/**
 * Merge consecutive calls with the same name AND the same state: a `read` run is
 * one row, not ten. A run's elapsed is its own total (sum for finished calls,
 * `now - first start` for a running one), and so is its "what": a `bash` run that
 * ran three programs names the first three (the distinct ones — the same file
 * twice is one name).
 */
function mergeRuns(tools: readonly ProgressTool[]): ToolRun[] {
  const runs: ToolRun[] = []
  let index = 0
  while (index < tools.length) {
    const first = tools[index]!
    const status = statusOf(first)
    const run: ToolRun = {
      name: first.name, status, first, elapsed: first.elapsed ?? 0, count: 1, details: [], subCalls: [],
      ...(first.description === undefined || first.description === '' ? {} : { description: first.description }),
    }
    // At most PROGRESS_MAX_DETAILS NAMES on the row, first come first served:
    // a run of three commands that each ran two programs reads `npm / tail /
    // git`, not the five it happened to touch.
    const addDetails = (names: readonly string[] | undefined): void => {
      for (const name of names ?? []) {
        if (run.details.length >= PROGRESS_MAX_DETAILS) return
        if (name !== '' && !run.details.includes(name)) run.details.push(name)
      }
    }
    addDetails(first.detail)
    run.subCalls.push(...first.children ?? [])
    while (index + run.count < tools.length) {
      const next = tools[index + run.count]!
      if (next.name !== run.name || statusOf(next) !== status) break
      run.elapsed += next.elapsed ?? 0
      run.count += 1
      if (run.description === undefined && next.description !== undefined && next.description !== '') {
        run.description = next.description
      }
      addDetails(next.detail)
      run.subCalls.push(...next.children ?? [])
    }
    runs.push(run)
    index += run.count
  }
  return runs
}

/**
 * Condense a model-written row fragment so it cannot break the card markdown:
 * one line, whitespace collapsed, backticks dropped, and the characters the card
 * would interpret as inline markup escaped. Same rule as the streaming layer's
 * `rowText`, re-stated here because this module cannot import it (it imports
 * this one).
 */
function progressRowText(text: string, maxLen: number): string {
  const first = text.split('\n')[0] ?? ''
  const plain = first.replace(/\s+/gu, ' ').trim().replace(/`/gu, '')
  const cut = plain.length > maxLen ? truncateInline(plain, maxLen) : plain
  return cut.replace(/[*_~[\]<>]/gu, char => `&#${char.codePointAt(0)!};`)
}

/** One rendered row for a merged run (`✅ \`read\` ×2 · a.ts / b.ts · 40ms`). */
function toolRow(t: Translations, run: ToolRun, now: number, style: CompactToolRowStyle): string {
  const clock = run.status === 'running' ? run.first.startedAt : run.elapsed
  return toolLine(t, run.name, run.status, clock, run.count, now, run.details, run.description, style)
}

/** Flatten the facts into ordered lines. */
function buildLines(t: Translations, facts: ProgressFacts, style: CompactToolRowStyle): Line[] {
  const lines: Line[] = []
  for (const step of facts.steps) {
    const end = step.endedAt ?? facts.now
    const stepElapsed = `${formatProgressMs(end - step.startedAt)}${step.endedAt === undefined ? '…' : ''}`
    // What the step did, per phase, with the running phase's clock while it is
    // still open (`🧠 1.4s · 🔧 5.2s`, `▸ **[3]** · 🧠 0.6s · 🔧 工具调用中 · 8.0s…`).
    // With no phase ever observed (an interruption before any request frame)
    // the header keeps the old total-only shape.
    const segments = phaseSegments(t, step, facts.now)
    const light = step.endedAt === undefined ? stepLight(t, step) : ''
    const detail = segments.length > 0
      ? segments.join(' · ')
      : `${light === '' ? '' : `${light} · `}${stepElapsed}`
    lines.push({
      // The step the turn died in carries one more suffix than the others: the
      // red title names the TURN, this names the step (see `ProgressStep.failed`).
      text: t.turnCardStepDetail(step.step, detail)
        + (step.failed === true ? ` · ${t.turnCardStepFailed}` : ''),
      header: true,
      step: step.step,
    })
    // Injection notices are the preamble of the request this step sends, so they
    // read first — above the narration and above the tool rows.
    for (const notice of step.injections ?? []) {
      if (notice === '') continue
      lines.push({ text: `${PROGRESS_QUOTE_MARKER}${notice}`, header: false, step: step.step })
    }
    // The step's narration (if it had one) sits directly under its header: it is
    // what the step said BEFORE it decided to call tools, so it reads as the
    // section's preamble rather than as another tool row.
    if (step.note !== undefined && step.note !== '') {
      lines.push({ text: `${PROGRESS_QUOTE_MARKER}${t.turnCardStepNote(step.note)}`, header: false, step: step.step, note: true })
    }
    // Merge consecutive calls with the same name AND the same state: a `read`
    // run is one row, not ten (see `mergeRuns` for the clock and the "what").
    for (const run of mergeRuns(step.tools)) {
      lines.push({
        text: `${PROGRESS_QUOTE_MARKER}${toolRow(t, run, facts.now, style)}`,
        header: false,
        step: step.step,
      })
      // The program this row ran, if any: a PTC `run_code` call reports the
      // tools its program dispatched, and each reads one level in — same quote
      // block, with an arrow before the status icon. Same run merging, so a
      // program that read twelve files stays one row.
      for (const sub of mergeRuns(run.subCalls)) {
        lines.push({
          text: `${PROGRESS_QUOTE_MARKER}${PROGRESS_CHILD_PREFIX}${toolRow(t, sub, facts.now, style)}`,
          header: false,
          step: step.step,
        })
      }
    }
    // Calls the step's last attempt streamed but never committed, LAST: they are
    // the newest thing the step did (it died on them). One row per name, no clock
    // and no status — there is no run to report (see `ProgressStep.unrun`).
    for (const name of step.unrun ?? []) {
      lines.push({ text: `${PROGRESS_QUOTE_MARKER}${t.turnCardCallUnrun(name)}`, header: false, step: step.step })
    }
  }
  return lines
}

/**
 * Group rows into whole-step blocks — one block per markdown element.
 *
 * A block boundary is the only thing that CLOSES a quote block. `> ` on every
 * content line is not enough: Feishu's card markdown is CommonMark, so a
 * blockquote continues through a following UNMARKED line (lazy continuation,
 * 关键坑 65), and a step heading is ordinary paragraph text. The folded body
 * used to be one element for every older step, so the frame that opened on its
 * first content row ran to the panel's last row and swallowed every later step
 * heading — reported from a live card 2026-10-12. One element per step ends the
 * frame with the step, which is why the visible rows and the folded rows share
 * this one grouping instead of each rolling their own.
 *
 * A narration whose inline markup is unbalanced keeps an element of its own
 * (关键坑 60): inside a shared element an odd `**` would pair with the next
 * row's, which renders as the wrong text being emphasised.
 *
 * @param lines - the rows, in render order.
 * @returns one `{ step, content }` block per element, `content` newline-joined.
 */
function groupByStep(lines: readonly Line[]): Array<{ step: number; content: string }> {
  const groups: Array<{ step: number; content: string }> = []
  let block: string[] = []
  let blockStep: number | undefined
  const flush = (): void => {
    if (block.length === 0) return
    groups.push({ step: blockStep ?? 0, content: block.join('\n') })
    block = []
    blockStep = undefined
  }
  for (const line of lines) {
    const loneNote = line.note === true && !inlineMarkupBalanced(line.text)
    if (loneNote || (blockStep !== undefined && line.step !== blockStep)) flush()
    if (loneNote) {
      groups.push({ step: line.step, content: line.text })
      continue
    }
    blockStep = line.step
    block.push(line.text)
  }
  flush()
  return groups
}

/**
 * Cut one step's thinking chain to the compact card's byte budget.
 *
 * Cutting by UTF-8 bytes (not characters) is what keeps a mostly-emoji or
 * mostly-CJK chain inside the card despite the 30KB limit; the cut lands on a
 * code-unit boundary, so no half character is ever rendered.
 *
 * @param text - the step's chain.
 * @param maxBytes - UTF-8 budget.
 * @returns the body (whole, or the prefix) and whether anything was dropped.
 */
function capThinking(text: string, maxBytes: number): { body: string; dropped: number } {
  const encoder = new TextEncoder()
  if (encoder.encode(text).length <= maxBytes) return { body: text, dropped: 0 }
  let low = 0
  let high = text.length
  while (low < high) {
    const mid = (low + high + 1) >> 1
    if (encoder.encode(text.slice(0, mid)).length <= maxBytes) low = mid
    else high = mid - 1
  }
  // Do not leave a dangling high surrogate behind.
  const cut = low > 0 && /[\uD800-\uDBFF]/.test(text[low - 1] ?? '') ? low - 1 : low
  return { body: text.slice(0, cut), dropped: text.length - cut }
}

/**
 * Render the card for the facts known so far.
 *
 * `now` is a parameter (not `Date.now()`) so the running labels are testable.
 *
 * @param t - translations for the active locale.
 * @param facts - the turn's steps, counters and clock.
 * @param style - the compact tool-row shape.
 * @param options.thinking - whether each step's chain renders as a folded panel
 *   (`showReasoning`; omitted = shown). The panel sits BETWEEN the step header
 *   and that step's rows, because inside a step the model thinks first and calls
 *   tools afterwards (the operator corrected the first draft on 2026-11-25).
 * @returns the full card JSON.
 */
export function renderProgressCard(
  t: Translations,
  facts: ProgressFacts,
  style: CompactToolRowStyle = DEFAULT_COMPACT_TOOL_ROW,
  options: { thinking?: boolean; foldSteps?: boolean } = {},
): object {
  // Two ways to keep a growing turn card readable (the `/display steps` switch):
  // fold earlier steps away (default) or page the card — the caller opens a new
  // card every COMPACT_PAGE_STEPS steps, so this page shows every one of them.
  const folded = options.foldSteps !== false
  const maxSteps = folded ? PROGRESS_MAX_STEPS : COMPACT_PAGE_STEPS
  const maxRows = folded ? PROGRESS_MAX_ROWS : PROGRESS_PAGE_MAX_ROWS
  const running = facts.endedAt === undefined
  const end = facts.endedAt ?? facts.now
  const total = formatProgressMs(end - facts.turnStart)
  // The running title is the product's own wording and stays CONSTANT for the
  // whole turn (`🐳 深度求索中 · 12.3s`). The live facts belong to the step's own
  // light below (which names the running tool), NOT to the header: changing the
  // header per phase was tried on 2026-10-27 and the operator asked for the
  // original wording back.
  const title = running
    ? t.turnCardTitleRunning(total)
    : facts.failedTurn
      ? t.turnCardTitleFailed(facts.turn ?? 0, facts.steps.length, total)
      : t.turnCardTitleDone(facts.turn ?? 0, facts.steps.length, facts.failed, total)
  const template = running ? 'grey' : facts.failedTurn ? 'red' : 'green'

  // This card owns the turn from `segmentFrom` on: an earlier card — one that is
  // now above a card some other module posted — carries everything before it.
  const lines = buildLines(t, { ...facts, steps: facts.steps.slice(facts.segmentFrom ?? 0) }, style)
  // Keep the NEWEST rows: a live process card is about what is happening now.
  // Rows are grouped into whole STEP blocks, because a section's rows without
  // their header read as belonging to the section above them.
  const blocks: Line[][] = []
  for (const line of lines) {
    const last = blocks[blocks.length - 1]
    if (last !== undefined && last[0]!.step === line.step) last.push(line)
    else blocks.push([line])
  }
  let visible: Line[] = []
  let steps = 0
  for (let i = blocks.length - 1; i >= 0; i--) {
    const block = blocks[i]!
    if (steps >= maxSteps) break
    if (visible.length > 0 && visible.length + block.length > maxRows) break
    visible = block.concat(visible)
    steps += 1
  }
  // A single step larger than the whole budget still keeps its header plus its
  // newest rows; the dropped ones join the folded part.
  if (visible.length > maxRows) {
    const header = visible.find(line => line.header)
    const rows = visible.filter(line => !line.header)
    visible = header === undefined
      ? rows.slice(rows.length - maxRows)
      : [header, ...rows.slice(Math.max(0, rows.length - (maxRows - 1)))]
  }
  const shown = new Set(visible)
  const hidden = lines.filter(line => !shown.has(line))

  const elements: object[] = []
  if (hidden.length > 0) {
    // The panel header counts STEPS, not rows (the user's request, 2026-11-11):
    // the visible window is counted in whole steps too (`PROGRESS_MAX_STEPS`),
    // so "how much is hidden" reads in the same unit the window uses. A row
    // count was misleading — ten rows can be one step or ten.
    const hiddenSteps = new Set(hidden.map(line => line.step)).size
    // The body itself is capped: the folded panel may carry at most
    // PROGRESS_MAX_FOLDED lines (its JSON still ships with the card, and a whole
    // turn of rows is not worth a 30KB rejection).
    const body = hidden.slice(Math.max(0, hidden.length - PROGRESS_MAX_FOLDED))
    const truncated = body.length < hidden.length
    // One element per step HERE TOO — not one element for the whole body. A
    // single element lets the first step's quote block run to the panel's last
    // line (see `groupByStep`); only an element boundary stops it.
    const folded = groupByStep(body)
    if (truncated && folded.length > 0) {
      folded[0] = { step: folded[0]!.step, content: `…\n${folded[0]!.content}` }
    }
    elements.push(foldedPanel(t, t.turnCardOlderSteps(hiddenSteps), folded.map(group => ({ tag: 'markdown', content: group.content }))))
  }
  // One element per STEP, not one per row (2026-10-11).
  //
  // Every Feishu element is its own block and pays `vertical_spacing` on both
  // sides (关键坑 58), and this card used to render 40 single-line elements: a
  // measured turn spent 64px of pure spacing on 327 characters of text. Lines
  // inside ONE element are separated by an ordinary newline instead, so a step
  // costs one block — and that block boundary is also what ends the step's quote
  // frame, so `groupByStep` is the single place this shape is decided.
  //
  // Steps are separated by a real `hr` ELEMENT (2026-10-12, at the user's
  // request). A text rule (`---`) is not an option: card markdown does not
  // necessarily draw one, and a line of box-drawing characters would be a fake
  // rule that still takes a text line. The rule goes between GROUPS, never
  // before the first one and never between a step's own elements.
  const groups = groupByStep(visible)
  let separated: number | undefined
  /** One panel per step, even when a narration split the step into two groups. */
  const thinkingShown = new Set<number>()
  const thinkingOf = (stepNumber: number): string | undefined => {
    if (options.thinking === false) return undefined
    const step = facts.steps.find(candidate => candidate.step === stepNumber)
    if (step?.reasoning === undefined || step.reasoning === '') return undefined
    const { body, dropped } = capThinking(step.reasoning, PROGRESS_THINKING_MAX_BYTES)
    const text = dropped > 0 ? `${body}\n\n${t.turnCardThinkingTruncated(dropped)}` : body
    // Model text: neutralize BEFORE it reaches the card (关键坑 39 — one image
    // reference with a path target rejects the whole card, and this block is far
    // more likely than a one-line narration to contain model-written links).
    return neutralizeCardMarkdown(text)
  }
  for (const group of groups) {
    if (separated !== undefined && group.step !== separated) elements.push({ tag: 'hr' })
    const thinking = thinkingShown.has(group.step) ? undefined : thinkingOf(group.step)
    if (thinking === undefined) {
      elements.push({ tag: 'markdown', content: group.content })
    } else {
      // The group's FIRST line is the step header (buildLines pushes it first):
      // keep the header out of the panel, so the order reads
      // 「第 N 步 → 深度思考（折叠）→ 该步的工具行」.
      thinkingShown.add(group.step)
      const newline = group.content.indexOf('\n')
      const header = newline < 0 ? group.content : group.content.slice(0, newline)
      const rest = newline < 0 ? '' : group.content.slice(newline + 1)
      elements.push({ tag: 'markdown', content: header })
      elements.push(foldedPanel(t, t.turnCardStepThinking, [
        { tag: 'markdown', content: thinking },
      ]))
      if (rest !== '') elements.push({ tag: 'markdown', content: rest })
    }
    separated = group.step
  }

  return {
    schema: '2.0',
    config: { wide_screen_mode: true },
    header: { title: { tag: 'plain_text', content: title }, template },
    body: { vertical_spacing: PROGRESS_ELEMENT_SPACING, elements },
  }
}

/**
 * The row text of one call on the MINIMAL card: `✅ ` + this.
 *
 * Three shapes, in this order (the operator's rule, 2026-11-25):
 *
 * 1. the model's own `description` when the call wrote one — it is already a
 *    sentence in the conversation's language (`查最近的提交与工作区状态`);
 * 2. the curated action name for the tool (`读取`, `编辑`, `搜索`) plus the object
 *    it touched when the plugin can name one (`读取 feishu-progress.ts`, `搜索
 *    progressToolDetails`) — a file name alone would not say WHICH tool ran, which
 *    is exactly what the operator rejected;
 * 3. `name · object` for a tool the table does not know (a plugin-provided one),
 *    and the bare name when there is no object either.
 *
 * The object goes through {@link progressRowText}, the same sanitizer model prose
 * uses: a file name or a search pattern is still foreign text to the card
 * markdown (关键坑 39/60).
 *
 * @param t - active locale strings (the action table follows the plugin language).
 * @param tool - the call as the card knows it.
 * @returns the row text, never empty.
 */
export function minimalToolRowText(t: Translations, tool: ProgressTool): string {
  const description = tool.description?.trim() ?? ''
  if (description !== '') return progressRowText(description, PROGRESS_NOTE_MAX)
  const objects = (tool.minimalDetail ?? tool.detail ?? [])
    .map(item => progressRowText(item, PROGRESS_NOTE_MAX))
    .filter(item => item !== '')
  const what = objects.join(' / ')
  const action = t.turnCardToolAction(tool.name)
  if (action !== undefined) return what === '' ? action : `${action} ${what}`
  return what === '' ? tool.name : `${tool.name} · ${what}`
}

/**
 * The `minimal` process card: each step's reply line, then one line per tool call
 * carrying only its action (with the object it touched) and a status marker.
 *
 * This is the whole card — no step headers, phase icons, durations, tool names,
 * arguments, results, PTC child rows, injection notices or thinking (the operator
 * picked this shape from a sample, 2026-11-25). A reply line carries the `💬`
 * marker; a call line carries only its status marker.
 *
 * **PTC (`run_code`) is supported by omission**: a program's own dispatched
 * calls have no `description` of their own (their derived "what" is args-derived,
 * not model prose), so only the program's OWN line is rendered — the parent row
 * with its description and the status of the whole program. The alternative
 * (naming inner tools without a sentence) would put machine noise back into the
 * one card that exists to stay quiet. The card HEADER is unchanged, so
 * "still running / which round / how many calls / total time" still reads at a
 * glance, and pagination/folding do not apply: the reduced card is small by
 * construction.
 *
 * Deliberate detail choices:
 * - a call with no `description` shows the tool's curated action plus the object
 *   it touched (`读取 feishu-progress.ts`), and a tool the table does not know
 *   falls back to `name · object` (see {@link minimalToolRowText});
 * - a reply line whose inline markup is unbalanced gets its own element, or it
 *   would pair its `**` with the next step's line (关键坑 60);
 * - descriptions go through `progressRowText`, the same sanitizer the compact
 *   rows use, because they are free text from the model.
 *
 * @param t - active locale strings (header wording only).
 * @param facts - the turn's steps and counters.
 * @returns the Card JSON 2.0 object.
 */
export function renderMinimalProgressCard(
  t: Translations,
  facts: ProgressFacts,
  options: { media?: boolean } = {},
): object {
  const running = facts.endedAt === undefined
  const end = facts.endedAt ?? facts.now
  const total = formatProgressMs(end - facts.turnStart)
  const title = running
    ? t.turnCardTitleRunning(total)
    : facts.failedTurn
      ? t.turnCardTitleFailed(facts.turn ?? 0, facts.steps.length, total)
      : t.turnCardTitleDone(facts.turn ?? 0, facts.steps.length, facts.failed, total)
  const template = running ? 'grey' : facts.failedTurn ? 'red' : 'green'
  const elements: object[] = []
  for (const step of facts.steps.slice(facts.segmentFrom ?? 0)) {
    // The FULL reply, not the condensed one-liner: this card exists to show what
    // the model said, so it is not truncated (2026-11-25, the operator's rule).
    // Media: with a hydrator the Markdown keeps its `![](…)` references, which
    // `cardImages.hydrate` turns into real inline images; without one, the
    // references are neutralized to text so a model-written image cannot reject
    // the WHOLE card (关键坑 39).
    const rawReply = step.reply?.trim()
    const reply = rawReply === undefined || rawReply === ''
      ? step.note?.trim()
      : options.media === true ? rawReply : neutralizeCardMarkdown(rawReply)
    const lines: string[] = []
    for (const tool of step.tools) {
      const icon = tool.elapsed === undefined ? '⏳' : tool.isError === true ? '❌' : '✅'
      // No arrow and no indent: the status marker IS the line's only prefix
      // (2026-11-25, the operator's call — the reduced card keeps no hierarchy).
      lines.push(`${icon} ${minimalToolRowText(t, tool)}`)
    }
    if (reply !== undefined && reply !== '') {
      // The reply line is marked with the SAME speech bubble the compact card
      // uses for a step's narration, so "what the model said" and "what it ran"
      // read apart at a glance.
      const marked = t.turnCardStepNote(reply)
      // An unbalanced `**` / backtick in model prose would pair with the next
      // element's line and bold the wrong thing (关键坑 60): give it its own
      // element instead of joining.
      if (!inlineMarkupBalanced(reply)) {
        elements.push({ tag: 'markdown', content: marked })
      } else if (lines.length > 0) {
        elements.push({ tag: 'markdown', content: [marked, ...lines].join('\n') })
        continue
      } else {
        elements.push({ tag: 'markdown', content: marked })
        continue
      }
      if (lines.length > 0) elements.push({ tag: 'markdown', content: lines.join('\n') })
    } else if (lines.length > 0) {
      elements.push({ tag: 'markdown', content: lines.join('\n') })
    }
  }
  return {
    schema: '2.0',
    config: { wide_screen_mode: true },
    header: { title: { tag: 'plain_text', content: title }, template },
    body: { vertical_spacing: PROGRESS_ELEMENT_SPACING, elements },
  }
}

/** One live progress card. */
interface CardEntry {
  sessionId: string
  chat: ConversationMessage
  cardId: Promise<string | undefined>
  messageId: Promise<string | undefined>
  sequence: number
  /** Serializes writes per card; never rejects. */
  chain: Promise<unknown>
  /** A write is in flight right now. */
  writing: boolean
  /** Changes arrived while writing: re-render once the write lands. */
  dirty: boolean
  /** Timer implementing the trailing edge of the write throttle. */
  timer: ReturnType<typeof setTimeout> | undefined
  /**
   * Timer that repaints the elapsed clock of a tool that has been running for a
   * while. Armed only while something runs, dropped as soon as it settles, so a
   * fast call never costs an extra write.
   */
  runningTick: ReturnType<typeof setTimeout> | undefined
  /** The send itself failed: stop updating and answer in text at the end. */
  dead: boolean
  /**
   * Another message was posted after this one: it is a closed segment. Writes
   * already in flight may land; nothing new is scheduled.
   */
  superseded: boolean
  /**
   * `compact` answer mode: this turn turned out to be a pure answer (no tool
   * call), so the card that has been showing the thinking phase is repainted
   * as the ANSWER at `turn/end` — one card for the whole turn instead of a
   * process card plus a separate answer card. Set only through
   * `finish(..., answerCard)`; once set it wins over the process render.
   */
  answer?: object | Promise<object>
  /**
   * Whether the LAST write reached Feishu. `writeNow` clears it in flight and
   * sets it on success/failure; `finish` reports it so the caller can withdraw
   * its optimistic "the answer is on screen" note when the write was refused.
   */
  lastWriteOk: boolean
  facts: ProgressFacts
}

/** The controller's public surface, driven by the streaming module. */
export interface ProgressCardsHandle {
  /**
   * `turn/start`: forget the previous turn's card and start a new row set.
   *
   * @param turn - the host-assigned turn number, when the frame carried one;
   *               the finished title names it ("第 12 轮").
   */
  beginTurn(chat: ConversationMessage, sessionId: string, at: number, turn?: number): void
  /**
   * `step/start`: open a new section.
   *
   * @param turn - the step's turn number (`step/start` carries it). Recorded on
   *               the facts so a card opened lazily (mode switched mid-turn)
   *               still gets the round in its finished title.
   */
  stepStarted(sessionId: string, step: number, at: number, turn?: number): void
  /**
   * `agent/assistant-stream`: what the model is doing in the open step.
   *
   * This is the cards' ONLY live signal — no token delta is a durable session
   * event any more — so without it the running step's header can say nothing but
   * how long it has been running. Call it on every phase CHANGE (the streaming
   * layer already dedupes frames); an unchanged phase is dropped here too, so a
   * per-token caller would still cost one write per phase.
   *
   * @param phase - the new phase, or `undefined` when the attempt was abandoned
   *                and DSH is about to retry (the light goes out until the retry
   *                publishes its own `start`).
   */
  stepPhase(sessionId: string, step: number, phase: ProgressPhase | undefined, at: number): void
  /**
   * Assistant text of a step that went on to call tools: the step's narration,
   * rendered as one row under its header instead of as a card of its own.
   */
  stepNote(sessionId: string, step: number, text: string, at: number): void
  /**
   * An injection notice this step claimed. It is process, so it renders on this
   * card rather than opening a step card (which used to appear as an empty card
   * carrying nothing but the notice).
   */
  stepInjection(sessionId: string, step: number, notice: string, at: number): void
  /**
   * `assistant/attempt`: the tool calls this attempt streamed but never
   * committed (see {@link ProgressStep.unrun}).
   *
   * Only ever mutates a section `step/start` already opened — the same rule
   * `stepPhase` follows: an attempt for a step this module never saw has no
   * section to hang a row on, and creating one would invent a step.
   *
   * @param names - the attempt's uncommitted call names, in stream order. An
   *                EMPTY list CLEARS the row set, which is what a committed
   *                message or a real `tool/call` means: the step either ran its
   *                calls or moved on, and a stale "never ran" row would lie.
   */
  stepAttempt(sessionId: string, step: number, names: readonly string[], at: number): void
  /** Whether this turn has a card on screen (used to decide who shows injections). */
  hasCard(sessionId: string): boolean
  /**
   * Whether {@link beginTurn} has already been called for the turn that is
   * running now.
   *
   * This is the "is this turn known?" question the lazy opener in the streaming
   * layer must ask — NOT {@link isOpen}, which is also false the instant an
   * interruption closed a segment (and asking that re-ran `beginTurn` mid-turn:
   * it dropped the closed card's outcome and the facts `endSegment` keeps for
   * the new segment, 2026-11-23).
   */
  hasTurn(sessionId: string): boolean
  /**
   * Whether that card is still usable (a failed send marks it dead). The
   * streaming layer only repaints a pure answer onto a live card and otherwise
   * falls back to its own step card.
   */
  isOpen(sessionId: string): boolean
  /**
   * `tool/call`: append a running row (and open the card on the first one).
   * @param detail - the row's short "what" (`progressToolDetail`); omit when the
   *                 call has nothing short and useful to name.
   * @param description - the model's own one-line description of the call, when
   *                 it wrote one; rendered by the row styles that show it.
   * @param minimalDetail - the WIDER "what" the minimal card may print next to
   *                 the action name (a search pattern, a URL host, a file);
   *                 compact rows keep using `detail` alone.
   */
  toolStarted(
    sessionId: string,
    toolName: string,
    callId: string,
    at: number,
    detail?: readonly string[],
    description?: string,
    minimalDetail?: readonly string[],
  ): void
  /** `tool/result`: settle the row with that call id (fallback: oldest running). */
  toolFinished(sessionId: string, callId: string, elapsed: number, isError: boolean, at: number): void
  /**
   * `tool/ptc-dispatch-start`: a tool a PTC `run_code` program dispatched, i.e. a
   * sub-call of the row named by `parentCallId`. Dropped when that parent is not
   * on the card — a sub-call with nothing to hang under is not worth a row.
   * @param detail - the sub-call's short "what" (`progressSubtoolDetails`).
   */
  subtoolStarted(
    sessionId: string,
    parentCallId: string,
    toolName: string,
    subCallId: string,
    at: number,
    detail?: readonly string[],
  ): void
  /** `tool/ptc-dispatch`: settle the sub-call row named by `subCallId`. */
  subtoolFinished(sessionId: string, parentCallId: string, subCallId: string, at: number, isError: boolean): void
  /**
   * The step's thinking chain (`assistant/message`), rendered as a folded panel
   * under the step header. Only kept while the compact turn card exists: at the
   * step levels the chain lives on the step card itself.
   *
   * @param text - the step's accumulated reasoning; `''` clears it.
   */
  stepReasoning(sessionId: string, step: number, text: string, at: number): void
  /** `step/end`: close the current section's clock. */
  stepEnded(sessionId: string, at: number): void
  /**
   * `turn/end`: final render (green, or red when the turn failed).
   *
   * @param answerCard - a pure-answer turn renders THIS card instead of the
   *                     process view: the card on screen becomes the answer.
   *                     Pass a bounded payload promise to claim the card now
   *                     even if the optional turn estimate is still pending.
   * @returns whether the last write reached Feishu (false withdraws the caller's
   *          optimistic delivery note, so the fallback reply still goes out).
   */
  finish(sessionId: string, at: number, failedTurn: boolean, answerCard?: object | Promise<object>): Promise<boolean>
  /** Dispose: no late event may re-open a card. */
  stop(): void
}

export interface ProgressCardsDeps {
  channel: ProgressCardChannel
  logger: { warn(message: string): unknown }
  /** Strings for the ACTIVE locale, read at render time. */
  getTranslations: () => Translations
  /** Read on every re-arm; a live settings write needs no channel restart. */
  elapsedRefreshSeconds?: (() => number) | undefined
  /**
   * What one tool row carries (`compactToolRow`), read per render so a settings
   * write applies to the next card without a remount. Omitted = the pre-existing
   * row (tool name + what it touched).
   */
  toolRow?: (() => CompactToolRowStyle) | undefined
  /**
   * Whether the compact card carries each step's thinking chain (`showReasoning`
   * via the display policy). Read per render, so toggling it repaints the next
   * card without a remount; omitted = shown (the plugin default).
   */
  showReasoning?: (() => boolean) | undefined
  /**
   * Compact turn card only: whether earlier steps fold away (default) or the
   * card pages itself. Read per render, so a `/display steps` write applies to
   * the next event; omitted = folded (the pre-switch behavior).
   */
  foldSteps?: (() => boolean) | undefined
  /**
   * `minimal` mode: render the reduced process card (reply + description lines
   * only) instead of the compact one. Read per render like the switches above;
   * omitted = the compact shape.
   */
  minimal?: (() => boolean) | undefined
  /**
   * Hydrate the card's media references before it is written — the SAME
   * hydrator the step cards and the answer card use (`cardImages.hydrate`).
   *
   * Present, a `minimal` reply keeps its image/video references in Markdown, so
   * a screenshot or clip the model wrote actually shows up inline (the operator's
   * point, 2026-11-25: media inlining already exists, do not degrade it to text).
   * Absent (tests, a deployment without the hydrator) the reply is neutralized to
   * text instead, which is the 关键坑 39 safety net rather than a choice.
   */
  hydrateCard?: ((card: object, sessionId: string) => Promise<object>) | undefined
  /**
   * "Another message was posted into this chat" (`src/card-interleave.ts`).
   * Ends the current segment: this card stops growing, the next event opens a
   * new one below the interruption.
   */
  interleave?: CardInterleave | undefined
}

/**
 * Start the turn progress-card writer.
 *
 * One card per session per turn. The card is opened LAZILY by the first tool
 * call: a turn that calls no tool has nothing to show here and gets no card
 * (which is also what keeps this feature invisible outside `compact` tool work).
 *
 * @param deps - channel, logger and the live translations.
 * @returns the handle the streaming module drives.
 */
export function createProgressCards(deps: ProgressCardsDeps): ProgressCardsHandle {
  const { channel, logger, getTranslations } = deps
  /** The live row style (`compactToolRow`); a settings write applies to the next render. */
  const rowStyle = (): CompactToolRowStyle => deps.toolRow?.() ?? DEFAULT_COMPACT_TOOL_ROW
  const cards = new Map<string, CardEntry>()
  /**
   * Cards whose segment an interrupting card closed. They never grow again but
   * still have to render the turn's outcome at `finish` (see {@link endSegment}).
   */
  const closedSegments = new Map<string, CardEntry[]>()
  /** Per-turn row state, kept for sessions whose card never opened. */
  const turns = new Map<string, { chat: ConversationMessage; facts: ProgressFacts }>()
  /** Set by {@link stop}: every entry point becomes a no-op. */
  let stopped = false

  /** Send opts that land in the chat's topic when it has one. */
  const topicOpts = (chat: ConversationMessage): { replyInThread?: boolean; replyTo?: string } =>
    chat.threadId !== undefined && chat.rootId !== undefined
      ? { replyInThread: true, replyTo: chat.rootId }
      : {}

  /**
   * Plain text the card can never carry: the summary plus every row, as one
   * text message. Text (not another card) is deliberate — the reason this runs
   * is that card writes are failing (关键坑 40).
   */
  const sendTextFallback = (entry: CardEntry): void => {
    const t = getTranslations()
    const lines = buildLines(t, entry.facts, rowStyle()).map(line => line.text)
    void channel.send(entry.chat.chatId, { text: [renderTitle(t, entry.facts), ...lines].join('\n') }, topicOpts(entry.chat))
      .catch((error: unknown) => {
        logger.warn(`dsh-feishu: progress card notice failed: ${errorText(error, 'unknown error')}`)
      })
  }

  /**
   * Whether anything on these facts is still expected to change on its own: a
   * tool waiting for its result, or a step whose model call is still streaming
   * (its light and its clock both go stale without a repaint).
   */
  const hasLiveStep = (facts: ProgressFacts): boolean =>
    facts.steps.some(step => step.endedAt === undefined
      && (step.tools.some(tool => tool.elapsed === undefined) || step.phase !== undefined))

  /**
   * Repaint while a step is still live. Without it the card keeps whatever
   * elapsed time the row had when it was written — usually `0ms`, because the
   * card is written the moment the call starts. A step that settles before the
   * first tick clears the timer, so fast work costs nothing.
   */
  const armRunningTick = (entry: CardEntry): void => {
    // The minimal card carries no clocks and no running rows: its lines only
    // change when an EVENT says so, so a periodic repaint would be pure API
    // spend (the operator's rule for this mode: cheapest possible).
    if (deps.minimal?.() === true) return
    if (entry.runningTick !== undefined || entry.dead) return
    entry.runningTick = setTimeout(() => {
      entry.runningTick = undefined
      if (stopped || entry.dead) return
      // Switched to `minimal` while this tick was armed: stop repainting (and
      // stop re-arming) — that card has nothing that changes on a clock.
      if (deps.minimal?.() === true) return
      if (!hasLiveStep(entry.facts)) return
      entry.facts.now = Date.now()
      // Straight to the write: this repaint is the point of the timer, so it
      // must not wait for another event to trigger the throttle.
      if (entry.writing) entry.dirty = true
      else writeNow(entry)
      armRunningTick(entry)
    }, parseElapsedRefreshSeconds(deps.elapsedRefreshSeconds?.()) * 1_000)
  }

  /** Cancel the running tick once nothing is live any more. */
  const disarmRunningTick = (entry: CardEntry): void => {
    if (entry.runningTick === undefined) return
    if (hasLiveStep(entry.facts)) return
    clearTimeout(entry.runningTick)
    entry.runningTick = undefined
  }

  /**
   * Render with the live switches: the row style and whether a step's thinking
   * chain renders (a settings write applies to the next card, no remount).
   */
  const renderCard = (facts: ProgressFacts): object =>
    deps.minimal?.() === true
      ? renderMinimalProgressCard(getTranslations(), facts, { media: deps.hydrateCard !== undefined })
      : renderProgressCard(getTranslations(), facts, rowStyle(), {
        thinking: deps.showReasoning?.() ?? true,
        foldSteps: deps.foldSteps?.() ?? true,
      })

  /**
   * Resolve the card's media references into Feishu keys before a write, using
   * the shared hydrator. Best-effort by construction: the hydrator never
   * rejects, and a throw here falls back to the un-hydrated card (whose
   * references the channel's writer then neutralizes to text).
   */
  const prepare = async (card: object, sessionId: string): Promise<object> => {
    if (deps.hydrateCard === undefined) return card
    try {
      return await deps.hydrateCard(card, sessionId)
    } catch (error: unknown) {
      logger.warn(`dsh-feishu: progress card hydration failed: ${errorText(error, 'unknown error')}`)
      return card
    }
  }

  /** Render one write, serialized behind the card's previous write. */
  const writeNow = (entry: CardEntry): void => {
    entry.writing = true
    entry.lastWriteOk = false
    entry.chain = entry.chain.then(async () => {
      if (entry.dead) return
      const answer = entry.answer
      const card = await prepare(answer instanceof Promise ? await answer : answer ?? renderCard(entry.facts), entry.sessionId)
      const cardId = await entry.cardId
      const messageId = await entry.messageId
      // CardKit instance first: its update API has no edit cap, unlike
      // im.v1.message.patch (关键坑 11 / 45).
      if (cardId !== undefined && cardId !== '' && channel.updateCardInstance !== undefined) {
        entry.sequence += 1
        await channel.updateCardInstance(cardId, card, entry.sequence)
        entry.lastWriteOk = true
        return
      }
      if (messageId !== undefined && channel.updateCard !== undefined) {
        await channel.updateCard(messageId, card)
        entry.lastWriteOk = true
        return
      }
      // Neither an instance nor a message id: nothing can ever be updated.
      entry.dead = true
    }).catch((error: unknown) => {
      logger.warn(`dsh-feishu: progress card update failed: ${errorText(error, 'unknown error')}`)
    }).then(() => {
      entry.writing = false
      // Coalesced changes: render the LATEST state, never replay the ones that
      // were superseded (their content is older than what is on the card).
      if (entry.dirty && !entry.dead && !entry.superseded) {
        entry.dirty = false
        writeNow(entry)
      }
    })
  }

  /** Leading-edge throttled write: first change writes now, the rest coalesce. */
  const schedule = (entry: CardEntry): void => {
    if (entry.superseded || entry.dead) return
    if (entry.writing) {
      entry.dirty = true
      return
    }
    if (entry.timer !== undefined) return
    entry.timer = setTimeout(() => {
      entry.timer = undefined
      if (!stopped && !entry.dead && !entry.superseded) writeNow(entry)
    }, PROGRESS_WRITE_GAP_MS)
  }

  /** Open the card with the render the caller already has. */
  const open = (entry: CardEntry): void => {
    const opts = topicOpts(entry.chat)
    const rendered = prepare(renderCard(entry.facts), entry.sessionId)
    const useInstance = channel.createCardInstance !== undefined && channel.sendCardByReference !== undefined
    entry.cardId = useInstance
      ? rendered.then(card => channel.createCardInstance!(card))
        .then(id => (id === '' ? undefined : id))
        .catch((error: unknown) => {
          logger.warn(`dsh-feishu: progress card create failed: ${errorText(error, 'unknown error')}`)
          return undefined
        })
      : Promise.resolve(undefined)
    entry.messageId = entry.cardId.then(async (id): Promise<string | undefined> => {
      if (id !== undefined) {
        return channel.sendCardByReference!(entry.chat.chatId, id, opts).then(r => r.messageId)
      }
      return rendered.then(card => channel.send(entry.chat.chatId, { card }, opts)).then(r => r.messageId)
    }).catch((error: unknown) => {
      logger.warn(`dsh-feishu: progress card send failed: ${errorText(error, 'unknown error')}`)
      // No card exists any more: the turn's summary goes out as ONE text message
      // when it ends (a text line per tool event would be worse than silence).
      entry.dead = true
      return undefined
    })
    cards.set(entry.sessionId, entry)
  }

  /**
   * Forget one card WITHOUT writing to it again: both timers off, and every
   * in-flight/queued write disarmed.
   *
   * Dropping an entry from its map is not enough — the elapsed-time tick is a
   * self-rearming `setTimeout` that holds its own reference to the entry, so a
   * forgotten card keeps repainting itself every `elapsedRefreshSeconds`
   * FOREVER. That is not a cosmetic leak: it burns one Feishu API call per tick
   * per orphaned card. On 2026-11-24 the account had spent 348,734
   * `update card instance` calls this month (~5 calls/second all day), while
   * only 736 cards had been created — the imbalance is orphaned ticks (the
   * segment-closing bug fixed in 9add12f, plus the turn-without-`turn/end` path
   * below).
   */
  const dropEntry = (entry: CardEntry): void => {
    if (entry.timer !== undefined) {
      clearTimeout(entry.timer)
      entry.timer = undefined
    }
    if (entry.runningTick !== undefined) {
      clearTimeout(entry.runningTick)
      entry.runningTick = undefined
    }
    entry.superseded = true
    entry.dirty = false
  }

  const beginTurn = (chat: ConversationMessage, sessionId: string, at: number, turn?: number): void => {
    if (stopped) return
    // A new turn owns a new card: the previous one is a historical record and a
    // card entity may only be sent once, so it is simply forgotten here — after
    // freezing it. A previous turn that never got its `turn/end` (interrupted,
    // or auto-resent) leaves entries behind with a running tick; dropping the
    // map entry alone would orphan that timer for the life of the process.
    const previous = cards.get(sessionId)
    if (previous !== undefined) dropEntry(previous)
    for (const closed of closedSegments.get(sessionId) ?? []) dropEntry(closed)
    cards.delete(sessionId)
    closedSegments.delete(sessionId)
    turns.set(sessionId, {
      chat,
      facts: {
        steps: [], calls: 0, failed: 0, turnStart: at, failedTurn: false, now: at,
        ...(turn === undefined || turn <= 0 ? {} : { turn }),
      },
    })
  }

  /**
   * Whether the page rendered RIGHT NOW would exceed {@link PROGRESS_PAGE_MAX_BYTES}.
   *
   * Rendered from the same facts the card would use, so the answer is the bytes
   * Feishu would actually receive. Called once per `step/start` in paginated
   * mode only — one extra render per step, never per token.
   */
  const pageOverflows = (facts: ProgressFacts): boolean => {
    try {
      // Render through the SAME path the card uses, so the number is the bytes
      // Feishu would actually receive (the minimal card has its own shape and
      // untruncated replies).
      return Buffer.byteLength(JSON.stringify(renderCard(facts)), 'utf8') > PROGRESS_PAGE_MAX_BYTES
    } catch {
      // A render that throws (malformed model text reaching a helper) must not
      // take the rotation decision down with it; the step count still bounds
      // the page.
      return false
    }
  }

  /**
   * Freeze the card of a FINISHED page and start the next page from scratch.
   *
   * Used only when the fold switch is off (`/display steps off`): the card shows
   * every step, so a new one opens every {@link COMPACT_PAGE_STEPS} steps. The
   * closed card is kept exactly like an interleave-closed segment — its body is
   * frozen, it still receives the turn's outcome at `finish`, and it never grows
   * again — while `segmentFrom` tells the renderer that the new card owns only
   * the steps from here on.
   */
  const rotatePage = (sessionId: string, turn: { chat: ConversationMessage; facts: ProgressFacts }, at: number): void => {
    const facts = turn.facts
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      // A write still in flight must not land the NEXT page's steps on this
      // card: freeze the facts it has rendered so far.
      entry.facts = { ...facts, steps: [...facts.steps] }
      if (entry.timer !== undefined) {
        clearTimeout(entry.timer)
        entry.timer = undefined
      }
      if (entry.runningTick !== undefined) {
        clearTimeout(entry.runningTick)
        entry.runningTick = undefined
      }
      entry.dirty = false
      // Write the page's FINAL state now, before disarming it. The rotation
      // happens at the very next `step/start`, milliseconds after the previous
      // `step/end`, so the throttled write that carries that step's settled
      // state (its elapsed time, its last tool row) is still pending — cancelling
      // it is what left the last step of every page looking unfinished
      // (2026-11-25, operator's report: "最后一个步骤显示不完整，没有更新最后
      // 的状态，就发新的卡片"). `finish` would repaint the closed page, but only
      // when the TURN ends, which can be minutes away.
      entry.superseded = false
      writeNow(entry)
      // …and it never grows again: the write above is already in the chain.
      entry.superseded = true
      const closed = closedSegments.get(sessionId) ?? []
      closed.push(entry)
      closedSegments.set(sessionId, closed)
      cards.delete(sessionId)
    }
    // Every step so far belongs to the card just frozen; the new card starts
    // empty and the caller pushes the step that triggered the rotation.
    facts.segmentFrom = facts.steps.length
    facts.now = at
  }

  const stepStarted = (sessionId: string, step: number, at: number, turnNumber?: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    if (turnNumber !== undefined && turnNumber > 0) turn.facts.turn = turnNumber
    // A card belongs to ONE turn and its steps are numbered INSIDE that turn, so
    // a step number that does not move forward means a second turn is writing
    // into this card (the operator reported "step 11 showed as step 1",
    // 2026-11-23). Treat it as the new turn it is: drop the stale facts and open
    // a fresh card instead of mixing two turns' numbering into one record.
    const previous = turn.facts.steps.at(-1)
    if (previous !== undefined && step <= previous.step) {
      console.warn(`dsh-feishu: [progress] step went backwards in one card: ${previous.step} -> ${step} (session ${sessionId}); starting a new card for the new turn`)
      turn.facts.steps = []
      turn.facts.calls = 0
      turn.facts.failed = 0
      turn.facts.failedTurn = false
      turn.facts.turnStart = at
      const stale = cards.get(sessionId)
      if (stale !== undefined) dropEntry(stale)
      for (const closed of closedSegments.get(sessionId) ?? []) dropEntry(closed)
      cards.delete(sessionId)
      closedSegments.delete(sessionId)
    }
    // Paginated mode (`/display steps off`): nothing folds, so a page ends at
    // COMPACT_PAGE_STEPS steps OR as soon as its render would outgrow the card
    // budget — whichever comes first. The step count alone is not safe: ten
    // steps each carrying a 4 KB thinking body pass Feishu's ~30 KB card limit
    // and the card is refused whole (关键坑 42).
    if (turn.facts.steps.length > (turn.facts.segmentFrom ?? 0)) {
      const minimal = deps.minimal?.() === true
      const tooManySteps = !minimal
        && deps.foldSteps?.() === false
        && turn.facts.steps.length - (turn.facts.segmentFrom ?? 0) >= COMPACT_PAGE_STEPS
      // A minimal page has no step-count cap (its lines are few), but a long
      // reply must not build a card Feishu would refuse whole: the byte budget
      // is checked in BOTH paginated shapes, at step boundaries only.
      if (tooManySteps || pageOverflows(turn.facts)) rotatePage(sessionId, turn, at)
    }
    turn.facts.steps.push({ step, startedAt: at, tools: [] })
    turn.facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) {
      // `minimal` has no phase and no clock to show: a card opened here would be
      // a bare HEADER (a blank card) until the first narration or description
      // line lands. It opens on the first real line instead (stepNote/toolStarted).
      if (deps.minimal?.() === true) return
      // Open the card with the step the model just started: `step/start` is
      // appended BEFORE the request is sent, so this is the earliest moment a
      // "what is happening now" card can be honest — and it is what removed the
      // silent wait that used to last until the first tool call.
      openTurnCard(sessionId, turn.chat, turn.facts)
      return
    }
    entry.facts = turn.facts
    schedule(entry)
  }

  /**
   * Open this turn's card from the facts it already has, and arm its clock.
   *
   * Used from `stepStarted` (the normal path) and `toolStarted` (a tool call
   * whose `step/start` frame was lost).
   */
  const openTurnCard = (sessionId: string, chat: ConversationMessage, facts: ProgressFacts): CardEntry => {
    const entry: CardEntry = {
      sessionId,
      chat,
      cardId: Promise.resolve(undefined),
      messageId: Promise.resolve(undefined),
      sequence: 0,
      chain: Promise.resolve(),
      writing: false,
      dirty: false,
      timer: undefined,
      runningTick: undefined,
      dead: false,
      superseded: false,
      lastWriteOk: false,
      facts,
    }
    open(entry)
    // The card that was just opened already shows the step as running, so the
    // elapsed-time tick has to start with it (not with the NEXT call).
    armRunningTick(entry)
    return entry
  }

  /**
   * Record a step's narration. It lands on the step's own section, so it is
   * stored on the facts even when no card exists yet — the first tool call opens
   * the card from these very facts and renders the note with it.
   */
  const stepNote = (sessionId: string, step: number, text: string, at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const note = condenseStepNote(text)
    if (note === '') return
    const facts = turn.facts
    // `step/start` normally opened the section already; a lost frame falls back
    // to opening it here rather than dropping the narration.
    let target = facts.steps.find(candidate => candidate.step === step)
    if (target === undefined) {
      target = { step, startedAt: at, tools: [] }
      facts.steps.push(target)
    }
    // The compact card renders the condensed one-liner; the minimal card shows
    // the whole text, so both are kept (the raw text is also the source the
    // condensed form came from — no second parse).
    const reply = text.trim()
    if (target.note === note && target.reply === reply) return
    target.note = note
    if (reply !== '') target.reply = reply
    else delete target.reply
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      entry.facts = facts
      schedule(entry)
      return
    }
    // First visible line of a `minimal` turn: open the card now (facts already
    // carry the note, so the first render is complete).
    if (deps.minimal?.() === true) openTurnCard(sessionId, turn.chat, facts)
  }

  /**
   * Record the step's thinking chain (`assistant/message`).
   *
   * Stored on the facts like a narration (a card that opens later renders it),
   * and dropped instead of rendered when empty. Rendering is a folded panel
   * under the step header — see {@link ProgressStep.reasoning}.
   */
  const stepReasoning = (sessionId: string, step: number, text: string, at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    const value = text.trim()
    if (value === '') return
    let target = facts.steps.find(candidate => candidate.step === step)
    if (target === undefined) {
      target = { step, startedAt: at, tools: [] }
      facts.steps.push(target)
    }
    if (target.reasoning === value) return
    target.reasoning = value
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      entry.facts = facts
      schedule(entry)
    }
  }

  /**
   * Record what the model is doing in the open step.
   *
   * Stored on the facts even when no card exists yet (the first tool call opens
   * the card from these facts), and dropped for a step that already ended — a
   * late frame must not relight a settled header. Unlike a narration, a phase
   * never opens a section of its own: "thinking" with no step around it would be
   * a row about nothing.
   */
  const stepPhase = (sessionId: string, step: number, phase: ProgressPhase | undefined, at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    const target = facts.steps.find(candidate => candidate.step === step)
    if (target === undefined || target.endedAt !== undefined) return
    // A per-token caller must not repaint per token: only a real transition is
    // worth a write (the streaming layer already drops repeat frames).
    if (target.phase === phase) return
    advancePhaseClock(target, at)
    target.phase = phase
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) return
    entry.facts = facts
    schedule(entry)
    armRunningTick(entry)
  }

  /**
   * Record (or clear) the calls a failed attempt streamed without committing.
   *
   * Stored on the facts even when no card exists yet — the card opens on the
   * first real tool call, and `finish` renders whatever the facts hold — and
   * dropped for a step this module never saw, so an attempt frame can never
   * invent a section.
   */
  const stepAttempt = (sessionId: string, step: number, names: readonly string[], at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    const target = facts.steps.find(candidate => candidate.step === step)
    if (target === undefined) return
    const next: readonly string[] | undefined = names.length === 0 ? undefined : [...names]
    const current = target.unrun
    // A per-record caller (the streaming layer walks the attempt's stream) must
    // not repaint the same row set twice.
    const same = current === undefined
      ? next === undefined
      : next !== undefined && current.length === next.length && current.every((name, i) => name === next[i])
    if (same) return
    target.unrun = next
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) return
    entry.facts = facts
    schedule(entry)
  }

  /**
   * Close a row's still-running sub-calls the moment the row settles.
   *
   * A program that was aborted never reports its in-flight sub-calls, and a card
   * that will never be repainted again must not keep a row claiming to run: the
   * clock it really had is the honest value. A sub-call abandoned by a FAILED
   * parent inherits that failure; one abandoned by a successful parent is a lost
   * frame, not a failure, and settles as done.
   */
  const closeChildren = (tool: ProgressTool, at: number, failed: boolean): void => {
    for (const child of tool.children ?? []) {
      if (child.elapsed !== undefined) continue
      child.elapsed = Math.max(0, at - child.startedAt)
      if (failed) child.isError = true
    }
  }

  /** Whether anything on this card is still running — a row or a sub-call. */
  const hasRunningRow = (facts: ProgressFacts): boolean =>
    facts.steps.some(step => step.tools.some(tool =>
      tool.elapsed === undefined || (tool.children ?? []).some(child => child.elapsed === undefined)))

  /** The row with that call id, anywhere on the card. */
  const findTool = (facts: ProgressFacts, callId: string): ProgressTool | undefined => {
    for (const step of facts.steps) {
      const found = step.tools.find(tool => tool.callId === callId)
      if (found !== undefined) return found
    }
    return undefined
  }

  const toolStarted = (
    sessionId: string,
    toolName: string,
    callId: string,
    at: number,
    detail?: readonly string[],
    description?: string,
    minimalDetail?: readonly string[],
  ): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    // A tool call outside any step (a lost frame, a resumed session) still gets
    // a section rather than being dropped.
    let current = facts.steps[facts.steps.length - 1]
    if (current === undefined || current.endedAt !== undefined) {
      current = { step: facts.steps.length + 1, startedAt: at, tools: [] }
      facts.steps.push(current)
    }
    // The tool is about to start: bank the phase that ran until now, so the
    // running row takes over from here and the header's split stays honest.
    advancePhaseClock(current, at)
    current.tools.push({
      name: toolName,
      callId,
      startedAt: at,
      ...detail === undefined || detail.length === 0 ? {} : { detail },
      ...description === undefined || description === '' ? {} : { description },
      ...minimalDetail === undefined || minimalDetail.length === 0 ? {} : { minimalDetail },
    })
    facts.calls += 1
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) {
      openTurnCard(sessionId, turn.chat, facts)
      return
    }
    entry.facts = facts
    schedule(entry)
    armRunningTick(entry)
  }

  const toolFinished = (sessionId: string, callId: string, elapsed: number, isError: boolean, at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    facts.now = at
    // Settle by call id. A result whose call id was never seen (a lost frame)
    // settles the oldest running row instead of being dropped.
    const running = (tool: ProgressTool): boolean => tool.elapsed === undefined
    // Bank while the row still looks running: that interval belonged to the tool
    // phase, and settling may switch the effective phase back.
    for (const step of facts.steps) if (step.endedAt === undefined) advancePhaseClock(step, at)
    let row: ProgressTool | undefined
    for (const step of facts.steps) {
      row = step.tools.find(tool => running(tool) && tool.callId === callId)
      if (row !== undefined) break
    }
    if (row === undefined) {
      for (const step of facts.steps) {
        row = step.tools.find(running)
        if (row !== undefined) break
      }
    }
    if (row !== undefined) {
      row.elapsed = elapsed
      if (isError) {
        row.isError = true
        facts.failed += 1
      }
      // The program's own calls end with it: anything it left running (an abort)
      // would otherwise tick forever on a card that stops being written.
      closeChildren(row, at, isError)
    }
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      entry.facts = facts
      schedule(entry)
      // The last running row just settled: no repaint is worth scheduling any
      // more (this is what makes a fast tool cost nothing).
      if (!hasRunningRow(facts)) disarmRunningTick(entry)
    }
  }

  const subtoolStarted = (
    sessionId: string,
    parentCallId: string,
    toolName: string,
    subCallId: string,
    at: number,
    detail?: readonly string[],
  ): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    const parent = findTool(facts, parentCallId)
    // A sub-call has nothing to hang under when its parent is not on this card
    // (the parent call was never seen, or the card already moved on). Dropping it
    // is right: a row with no program would read as a top-level call that the
    // model never made.
    if (parent === undefined) return
    if ((parent.children ?? []).some(child => child.callId === subCallId)) return
    parent.children = [
      ...parent.children ?? [],
      { name: toolName, callId: subCallId, startedAt: at, ...detail === undefined || detail.length === 0 ? {} : { detail } },
    ]
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) return
    entry.facts = facts
    schedule(entry)
    armRunningTick(entry)
  }

  const subtoolFinished = (sessionId: string, parentCallId: string, subCallId: string, at: number, isError: boolean): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    const parent = findTool(facts, parentCallId)
    const child = parent?.children?.find(candidate => candidate.callId === subCallId)
    if (child === undefined || child.elapsed !== undefined) return
    child.elapsed = Math.max(0, at - child.startedAt)
    if (isError) child.isError = true
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry === undefined) return
    entry.facts = facts
    schedule(entry)
    if (!hasRunningRow(facts)) disarmRunningTick(entry)
  }

  const stepEnded = (sessionId: string, at: number): void => {
    if (stopped) return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    facts.now = at
    const current = facts.steps[facts.steps.length - 1]
    if (current !== undefined && current.endedAt === undefined) {
      // Bank the last phase before the step closes, then stop the clock: a
      // settled step prints its banked split, nothing runs any more.
      advancePhaseClock(current, at)
      current.phaseSince = undefined
      current.endedAt = at
    }
    // A step that ends with a program still open (a lost frame) closes its
    // sub-call rows here, not at the next repaint: the card is about to stop
    // ticking and a "running" row would freeze mid-sentence.
    for (const tool of current?.tools ?? []) closeChildren(tool, at, false)
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      entry.facts = facts
      schedule(entry)
      // The step just closed: nothing on this card is live any more unless the
      // next one has already started, so drop the timer instead of letting it
      // fire once for nothing.
      disarmRunningTick(entry)
    }
  }

  const finish = async (sessionId: string, at: number, failedTurn: boolean, answerCard?: object | Promise<object>): Promise<boolean> => {
    if (stopped) return false
    const turn = turns.get(sessionId)
    turns.delete(sessionId)
    const entry = cards.get(sessionId)
    cards.delete(sessionId)
    const closed = closedSegments.get(sessionId) ?? []
    closedSegments.delete(sessionId)
    if (turn === undefined) {
      // Nothing describes this turn any more (a re-mounted plugin, a mode switch
      // between turns) but the card entries just dropped may still own a running
      // tick: freeze them, or they repaint themselves for the life of the
      // process (one Feishu API call each, every `elapsedRefreshSeconds`).
      if (entry !== undefined) dropEntry(entry)
      for (const frozen of closed) dropEntry(frozen)
      return false
    }
    const facts = turn.facts
    facts.now = at
    for (const step of facts.steps) {
      if (step.endedAt === undefined) advancePhaseClock(step, at)
      step.phaseSince = undefined
    }
    facts.endedAt = at
    facts.failedTurn = failedTurn
    const current = facts.steps[facts.steps.length - 1]
    if (current !== undefined && current.endedAt === undefined) current.endedAt = at
    // Name the step the turn died in. `turn/end` is the only event that says the
    // turn failed, and the dying step has already closed itself with `step/end`,
    // so the NEWEST step is the one to mark (2026-10-14).
    if (failedTurn && current !== undefined) current.failed = true
    // Sub-call rows settle with the turn as well: this is the LAST write the card
    // will ever get, so nothing on it may still claim to be running.
    for (const step of facts.steps) for (const tool of step.tools) closeChildren(tool, at, failedTurn)
    // A closed segment still has to say how the turn ended: its body is frozen
    // (it is not the newest card any more, so new rows must not appear in it),
    // but a card claiming "进行中" after the turn ended is a lie. Counters come
    // from the live facts; the steps stay the snapshot.
    for (const frozen of closed) {
      if (frozen.timer !== undefined) clearTimeout(frozen.timer)
      if (frozen.runningTick !== undefined) clearTimeout(frozen.runningTick)
      frozen.facts = { ...frozen.facts, calls: facts.calls, failed: facts.failed, endedAt: at, failedTurn, now: at }
      frozen.dirty = false
      writeNow(frozen)
    }
    if (entry === undefined) {
      // Nothing is on screen for the newest segment: the closed card above the
      // interruption already carries this turn's outcome.
      await Promise.all(closed.map(frozen => frozen.chain))
      return false
    }
    if (entry.timer !== undefined) {
      clearTimeout(entry.timer)
      entry.timer = undefined
    }
    if (entry.runningTick !== undefined) {
      clearTimeout(entry.runningTick)
      entry.runningTick = undefined
    }
    entry.facts = facts
    // `compact` pure-answer turn: the card becomes the answer instead of the
    // process record. The render below then writes `entry.answer`.
    if (answerCard !== undefined) entry.answer = answerCard
    // The final render bypasses the throttle: a card that stays grey after the
    // turn ended is a lie, and one extra write is affordable here. Nothing is
    // dirty any more — this render already carries the final facts.
    entry.dirty = false
    writeNow(entry)
    await Promise.all([...closed.map(frozen => frozen.chain), entry.chain])
    if (entry.dead) sendTextFallback(entry)
    return entry.lastWriteOk
  }

  /**
   * Record an injection notice on the step that claimed it, so it renders as a
   * row of this card instead of opening a step card of its own.
   */
  const stepInjection = (sessionId: string, step: number, notice: string, at: number): void => {
    if (stopped || notice === '') return
    const turn = turns.get(sessionId)
    if (turn === undefined) return
    const facts = turn.facts
    let target = facts.steps.find(candidate => candidate.step === step)
    if (target === undefined) {
      target = { step, startedAt: at, tools: [] }
      facts.steps.push(target)
    }
    const list = target.injections ?? (target.injections = [])
    // The same notice can arrive twice for one step (a re-injection, a retried
    // frame); one row is enough.
    if (list[list.length - 1] === notice) return
    list.push(notice)
    facts.now = at
    const entry = cards.get(sessionId)
    if (entry !== undefined) {
      entry.facts = facts
      schedule(entry)
    }
  }

  /** Whether this turn already has a card on screen. */
  const hasCard = (sessionId: string): boolean => cards.has(sessionId)

  /** Whether this turn was opened at all (see the handle doc). */
  const hasTurn = (sessionId: string): boolean => turns.has(sessionId)

  /** Whether the on-screen card can still be written (see the handle doc). */
  const isOpen = (sessionId: string): boolean => {
    const entry = cards.get(sessionId)
    return entry !== undefined && !entry.dead && !entry.superseded
  }

  /**
   * Another message was posted into this chat: close this segment. What is on
   * screen stays as it is (it now sits above the interruption), and the next
   * event that really has something new — a tool call, a step — opens a new card
   * below it. Nothing is opened here on purpose: a question card, its
   * confirmation card and its retirement notice are three interruptions in a
   * row, and opening one card each produced exactly the "碎卡片" the user
   * reported (2026-10-09): several identical cards carrying the same running
   * step and no new row at all.
   */
  const endSegment = (target: InterleaveTarget, at: number): void => {
    for (const [sessionId, turn] of turns) {
      // One topic is one session: a message in ANOTHER topic of the same chat
      // (or in the main timeline) must never cut this turn's card (user rule,
      // 2026-10-19).
      if (!interleaveHits(turn.chat, target)) continue
      const facts = turn.facts
      const entry = cards.get(sessionId)
      if (entry !== undefined) {
        // Freeze what THIS card has already rendered: a write still in flight
        // must not suddenly switch the old card to the new segment's content.
        entry.facts = { ...facts, steps: [...facts.steps] }
        entry.superseded = true
        if (entry.timer !== undefined) {
          clearTimeout(entry.timer)
          entry.timer = undefined
        }
        // The running tick is deliberately left alone: a call that is still
        // running keeps its elapsed clock on the closed card (that is a status
        // write, not a new row — new rows only ever go to the new segment).
        // Keep the entry as the turn's closed segment: it still has to show the
        // turn's outcome (a card that says "进行中" forever is a lie), but it
        // never grows again.
        const closed = closedSegments.get(sessionId) ?? []
        closed.push(entry)
        closedSegments.set(sessionId, closed)
        // Forget it as the CURRENT card: the next real event opens a new one (a
        // card entity may be sent once, and updating in place is exactly what
        // would read out of order once another card sits below it).
        cards.delete(sessionId)
      }
      const last = facts.steps[facts.steps.length - 1]
      // A step that is still running stays in the next segment (with its header),
      // otherwise its remaining tools would land in a card that never shows them.
      facts.segmentFrom = Math.max(0, last !== undefined && last.endedAt === undefined
        ? facts.steps.length - 1
        : facts.steps.length)
      facts.now = at
    }
  }

  const unsubscribe = deps.interleave?.onNotice(target => endSegment(target, Date.now()))

  const stop = (): void => {
    // A late event must not re-open a card: this module is disposed with the
    // listener, but an event already queued can still be delivered.
    stopped = true
    unsubscribe?.()
    for (const entry of [...cards.values(), ...[...closedSegments.values()].flat()]) {
      if (entry.timer !== undefined) clearTimeout(entry.timer)
      if (entry.runningTick !== undefined) clearTimeout(entry.runningTick)
    }
    cards.clear()
    closedSegments.clear()
    turns.clear()
  }

  return {
    beginTurn, stepStarted, stepNote, stepReasoning, stepPhase, stepAttempt, stepInjection, hasCard, hasTurn, isOpen,
    toolStarted, toolFinished, subtoolStarted, subtoolFinished, stepEnded, finish, stop,
  }
}

/** The card's title, for the plain-text fallback. */
function renderTitle(t: Translations, facts: ProgressFacts): string {
  const end = facts.endedAt ?? facts.now
  const total = formatProgressMs(end - facts.turnStart)
  if (facts.endedAt === undefined) return t.turnCardTitleRunning(total)
  if (facts.failedTurn) return t.turnCardTitleFailed(facts.turn ?? 0, facts.steps.length, total)
  return t.turnCardTitleDone(facts.turn ?? 0, facts.steps.length, facts.failed, total)
}
