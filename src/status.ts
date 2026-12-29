import type { ApiUsageSnapshot } from './api-usage.ts'
import type { ConversationMessage } from './conversation.ts'
import { PERMISSION_LABELS } from './feishu-permission.ts'
import { formatTokenCount } from './format.ts'
import type { HarnessConversationService } from './harness.ts'
import { translationsFor, type Translations } from './i18n.ts'
import { statusVersions } from './status-versions.ts'

export type StatusUsageSource = () => (ApiUsageSnapshot & { quota?: number }) | undefined

/** Read per-instance data once for either /status transport. */
export async function collectStatus(
  bridge: Pick<HarnessConversationService, 'getSessionMeta'>,
  message: ConversationMessage,
  usage?: StatusUsageSource,
) {
  const meta = await bridge.getSessionMeta(message)
  return { meta, usage: usage?.() }
}

/** Render the /status result as a Feishu interactive card. */
export function renderStatusCard(meta: {
  sessionId: string; workspace: string; agentPreset: string; model: string; reasoningEffort: string; title: string
  turns: number; steps: number; toolCalls: number; inputTokens: number; outputTokens: number
  contextWindow: number; lastInputTokens: number
}, agentRunning: boolean, sandboxMode?: string, busyMode?: string, t: Translations = translationsFor('zh'),
  apiUsage?: Pick<ApiUsageSnapshot, 'month' | 'today' | 'labels'>): object {
  const fields: string[] = []
  fields.push(statusVersions)
  fields.push(`**${t.statusSessionLabel}:** \`${meta.sessionId}\``)
  if (meta.title !== '') fields.push(`**${t.statusTitleLabel}:** ${meta.title}`)
  fields.push(`**${t.statusWorkspaceLabel}:** \`${meta.workspace || '(default)'}\``)
  fields.push(`**${t.statusPresetLabel}:** \`${meta.agentPreset || '(default)'}\``)
  fields.push(`**${t.statusModelLabel}:** \`${meta.model}\``)
  if (meta.reasoningEffort !== '') fields.push(`**${t.statusReasoningLabel}:** \`${meta.reasoningEffort}\``)
  if (sandboxMode !== undefined) {
    const label = PERMISSION_LABELS[sandboxMode] ?? sandboxMode
    const icon = sandboxMode === 'workspace-write' ? ' ✍️' : sandboxMode === 'danger-full-access' ? ' 🔓' : sandboxMode === 'read-only' ? ' 📖' : ''
    fields.push(`**${t.statusPermissionLabel}:** \`${sandboxMode}\` ${label}${icon}`)
  }
  if (busyMode !== undefined) {
    // The WebUI calls this "Send behavior while busy" (zh 繁忙时的发送行为).
    const label = busyMode === 'steer' ? t.busySteerWord : t.busyQueueWord
    const icon = busyMode === 'steer' ? '🎯' : '📥'
    fields.push(`**${t.statusBusyLabel}:** ${icon} ${label}`)
  }
  fields.push(`**${t.statusAgentLabel}:** ${agentRunning ? t.statusAgentRunning : t.statusAgentIdle}`)
  if (meta.turns > 0 || meta.steps > 0) {
    fields.push(`**${t.statusActivityLabel}:** ${t.statusActivityLine(meta.turns, meta.steps, meta.toolCalls)}`)
    if (meta.inputTokens > 0 || meta.outputTokens > 0) {
      fields.push(`**${t.statusTokensLabel}:** ${t.statusTokensLine(formatTokenCount(meta.inputTokens), formatTokenCount(meta.outputTokens))}`)
    }
  }
  if (meta.contextWindow > 0) {
    const pct = Math.min(100, Math.round(meta.lastInputTokens / meta.contextWindow * 100))
    fields.push(`**${t.statusContextLabel}:** ${t.statusContextLine(formatTokenCount(meta.lastInputTokens), formatTokenCount(meta.contextWindow), pct)}`)
  }
  if (apiUsage !== undefined) {
    const labels = apiUsage.labels.length === 0
      ? ''
      : ` · ${apiUsage.labels.map(item => `${item.label} ${item.count}`).join(' · ')}`
    // No "/ 1M (35%)": this counter only sees THIS plugin's calls, while the
    // app's monthly quota is shared with every other consumer of the app — a
    // percentage here would read as a budget gauge it cannot know (2026-11-24).
    fields.push(t.statusApiLine(formatTokenCount(apiUsage.month), formatTokenCount(apiUsage.today), labels))
  }
  if (agentRunning) {
    fields.push('')
    fields.push(t.statusRunWarning)
  }
  return {
    schema: '2.0',
    config: { wide_screen_mode: true },
    header: {
      title: { tag: 'plain_text', content: '📊 Session Status' },
      template: 'turquoise',
    },
    body: { elements: [{ tag: 'markdown', content: fields.join('\n') }] },
  }
}
