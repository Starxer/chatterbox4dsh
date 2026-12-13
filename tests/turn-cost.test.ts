import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTurnCostReader } from '../src/turn-cost.ts'

const line = { priced: true }
const call = { priced: true, plan: false, rows: [line] }
const planCall = { ...call, plan: true }
const pricedTurn = { found: true, cost: 0.125, apiCost: 0.125, costCny: 0.85, apiCostCny: 0.85, rows: [line], calls: [call] }
const mixedTurn = { ...pricedTurn, cost: 0.25, costCny: 1.7, calls: [call, planCall] }
const read = (result: unknown) => createTurnCostReader(() => ({ getTurnCost: () => result }))('session-id', 10, 21)

afterEach(() => vi.useRealTimers())

describe('createTurnCostReader', () => {
  it('looks up the optional Host service per read and passes the exact three arguments with its receiver', async () => {
    let service: unknown
    const lookup = vi.fn(() => service)
    const readTurnCost = createTurnCostReader(lookup)
    await expect(readTurnCost('session-id', 0, 21)).resolves.toBeUndefined()
    const getTurnCost = vi.fn(async function (this: unknown) {
      expect(this).toBe(service)
      return pricedTurn
    })
    service = { getTurnCost }
    await expect(readTurnCost('session-id', 0, 21)).resolves.toEqual({ kind: 'api', amount: '¥0.8500' })
    expect(getTurnCost).toHaveBeenCalledExactlyOnceWith('session-id', 0, 21)
    expect(lookup).toHaveBeenCalledTimes(2)
  })

  it('quietly omits missing services or methods, and never tries an aggregate', async () => {
    const getSessionCost = vi.fn()
    const readTurnCost = createTurnCostReader(() => ({ getSessionCost }))
    await expect(readTurnCost('session-id', 10, 21)).resolves.toBeUndefined()
    expect(getSessionCost).not.toHaveBeenCalled()
  })

  it.each([
    ['', 0, 1], ['x'.repeat(513), 0, 1], ['session-id', -1, 1], ['session-id', 1, 1],
    ['session-id', 2, 1], ['session-id', 0.5, 2], ['session-id', 0, Infinity],
  ])('does not look up a service for an invalid turn identity', async (sessionId, startSeq, endSeq) => {
    const lookup = vi.fn()
    await expect(createTurnCostReader(lookup)(sessionId, startSeq, endSeq)).resolves.toBeUndefined()
    expect(lookup).not.toHaveBeenCalled()
  })

  it('formats pure plan-equivalent value, including priced zero and tiny positive amounts', async () => {
    await expect(read({ ...pricedTurn, apiCost: 0, apiCostCny: 0, calls: [planCall] }))
      .resolves.toEqual({ kind: 'plan', amount: '¥0.8500' })
    await expect(read({ ...pricedTurn, cost: 0, apiCost: 0, costCny: 0, apiCostCny: 0 }))
      .resolves.toEqual({ kind: 'api', amount: '¥0.0000' })
    await expect(read({ ...pricedTurn, costCny: 0.00003, apiCostCny: 0.00003 }))
      .resolves.toEqual({ kind: 'api', amount: '<¥0.0001' })
  })

  it('separates frozen CNY API and plan amounts for mixed turns', async () => {
    await expect(read({ ...mixedTurn, costCny: 2.35, apiCostCny: 0.85 }))
      .resolves.toEqual({ kind: 'mixed', amount: '¥0.8500', planAmount: '¥1.5000' })
  })

  it('falls back to canonical USD rather than combining denominations or converting locally', async () => {
    await expect(read({ ...pricedTurn, costCny: undefined, apiCostCny: undefined }))
      .resolves.toEqual({ kind: 'api', amount: '$0.1250' })
    await expect(read({ ...mixedTurn, apiCostCny: undefined }))
      .resolves.toEqual({ kind: 'mixed', amount: '$0.1250', planAmount: '$0.1250' })
  })

  it.each([
    null, { ...pricedTurn, found: false }, { ...pricedTurn, calls: [] }, { ...pricedTurn, cost: '0.125' },
    { ...pricedTurn, costCny: NaN }, { ...pricedTurn, costCny: -1 }, { ...mixedTurn, apiCost: undefined },
    { ...mixedTurn, apiCost: 1 }, { ...mixedTurn, apiCostCny: 2 },
    { ...pricedTurn, calls: [call, { ...call, priced: false }] },
    { ...pricedTurn, calls: [call, { ...call, rows: [{ priced: false }] }] },
    { ...pricedTurn, rows: [line, { priced: false }] },
    { ...pricedTurn, calls: [call, { ...call, plan: undefined }] },
    { ...pricedTurn, calls: [{ ...call, metering: { complete: false, status: 'error' } }] },
  ].map(value => [value] as const))('quietly omits unknown, unpriced, or partial data (%j)', async (value) => {
    await expect(read(value)).resolves.toBeUndefined()
  })

  it('accepts complete Host usage explicitly verified by the proxy history', async () => {
    await expect(read({ ...pricedTurn, calls: [{ ...call, metering: { complete: false, status: 'complete', upstream: 'host-usage' } }] }))
      .resolves.toEqual({ kind: 'api', amount: '¥0.8500' })
  })

  it('quietly omits thrown lookup, sync failure, and async failure', async () => {
    const fail = () => { throw new Error('unavailable') }
    await expect(createTurnCostReader(fail)('session-id', 10, 21)).resolves.toBeUndefined()
    await expect(createTurnCostReader(() => ({ getTurnCost: fail }))('session-id', 10, 21)).resolves.toBeUndefined()
    await expect(createTurnCostReader(() => ({ getTurnCost: async () => fail() }))('session-id', 10, 21)).resolves.toBeUndefined()
  })

  it('lets delivery proceed after 300 ms without retry and safely ignores a late rejection', async () => {
    vi.useFakeTimers()
    let reject!: (reason: Error) => void
    const getTurnCost = vi.fn(() => new Promise((_resolve, fail) => { reject = fail }))
    const result = createTurnCostReader(() => ({ getTurnCost }))('session-id', 10, 21)
    await vi.advanceTimersByTimeAsync(300)
    await expect(result).resolves.toBeUndefined()
    reject(new Error('late'))
    await vi.advanceTimersByTimeAsync(0)
    expect(getTurnCost).toHaveBeenCalledTimes(1)
  })
})
