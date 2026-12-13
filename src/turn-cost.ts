import { settleWithin } from './outbound-timeout.ts'

/** API charge and plan-equivalent value are kept separate in mixed turns. */
export type TurnCost =
  | { kind: 'api' | 'plan'; amount: string }
  | { kind: 'mixed'; amount: string; planAmount: string }

const TURN_COST_TIMEOUT_MS = 300
const MIN_DISPLAY_AMOUNT = 0.0001

const isMoney = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' ? value as Record<string, unknown> : undefined

const allPriced = (rows: unknown): boolean =>
  Array.isArray(rows) && rows.every(row => asRecord(row)?.priced === true)

const formatAmount = (symbol: string, value: number): string =>
  value > 0 && value < MIN_DISPLAY_AMOUNT ? `<${symbol}0.0001` : `${symbol}${value.toFixed(4)}`

function readCost(raw: unknown): TurnCost | undefined {
  const result = asRecord(raw)
  if (!result || result.found !== true || !isMoney(result.cost) ||
      !allPriced(result.rows) || !Array.isArray(result.calls) || result.calls.length === 0) return undefined

  let api = false
  let plan = false
  for (const value of result.calls) {
    const call = asRecord(value)
    // The meter can mark a call priced but flag individual pricing rows unknown.
    if (call?.priced !== true || !allPriced(call.rows) || typeof call.plan !== 'boolean') return undefined
    const metering = asRecord(call.metering)
    // Known incomplete proxy usage is not a full turn total. The meter uses
    // complete:false even for its verified, complete Host-usage fallback.
    if (metering?.complete === false && !(metering.upstream === 'host-usage' && metering.status === 'complete')) return undefined
    if (call.plan) plan = true
    else api = true
  }

  // With no display-currency argument, the Host returns frozen CNY per sample
  // and canonical USD totals. No local FX or session-level fallback.
  const { cost, apiCost, costCny, apiCostCny } = result
  if (costCny !== undefined && !isMoney(costCny)) return undefined
  if (!(api && plan)) {
    return { kind: plan ? 'plan' : 'api', amount: formatAmount(costCny === undefined ? '$' : '¥', costCny ?? cost) }
  }
  if (!isMoney(apiCost) || apiCost > cost || (apiCostCny !== undefined && !isMoney(apiCostCny))) return undefined
  const frozen = costCny !== undefined && apiCostCny !== undefined
  const total = frozen ? costCny : cost
  const charged = frozen ? apiCostCny : apiCost
  if (charged > total) return undefined
  const symbol = frozen ? '¥' : '$'
  return { kind: 'mixed', amount: formatAmount(symbol, charged), planAmount: formatAmount(symbol, total - charged) }
}

/** Resolve the optional Host service at call time; cost must not delay delivery. */
export function createTurnCostReader(lookup: () => unknown) {
  return async (sessionId: string, startSeq: number, endSeq: number): Promise<TurnCost | undefined> => {
    if (!sessionId || sessionId.length > 512 || !Number.isSafeInteger(startSeq) || startSeq < 0 ||
        !Number.isSafeInteger(endSeq) || endSeq <= startSeq) return undefined

    try {
      // This bounds waiting, not the Host's work; its own history limits
      // apply unchanged, as they do to the Web UI.
      const result = await settleWithin(Promise.resolve().then(() => {
        const service = asRecord(lookup())
        const getTurnCost = service?.getTurnCost
        return typeof getTurnCost === 'function' ? getTurnCost.call(service, sessionId, startSeq, endSeq) : undefined
      }), 'read turn cost', TURN_COST_TIMEOUT_MS)
      return readCost(result)
    } catch {
      return undefined
    }
  }
}
