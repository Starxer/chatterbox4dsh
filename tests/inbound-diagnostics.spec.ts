import { describe, expect, it, vi } from 'vitest'
import { createSafeChannelLogger } from '../src/log-redact.ts'
import { inboundMessageRef, sdkInboundDiagnostic } from '../src/inbound-diagnostics.ts'

const sampleId = 'om_fixture_inbound'

describe('Feishu SDK inbound diagnostics', () => {
  it('records only fixed transport markers and hashed silent-drop references', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    try {
      const logger = createSafeChannelLogger(['fixture-credential'], sdkInboundDiagnostic)
      logger.debug(['[ws]', 'receive message, message_type: event; message_id: transport-id; trace_id: trace-id; data: private message'])
      logger.debug(['[ws]', 'get connect config success, ws url: https://example.invalid?ticket=fixture-credential'])
      logger.debug(['[ws]', 'client closed'])
      logger.debug([`safety: drop duplicate message ${sampleId}`])
      logger.debug([`safety: drop stale message ${sampleId}`])
      logger.debug([`safety: drop in-flight message ${sampleId}`])
      logger.debug(['execute im.message.receive_v1 handle'])
      logger.debug([`safety: drop stale message ${sampleId}\nforged line`])
      logger.debug([{ content: 'private message' }])
      logger.trace(['private message'])
      const ref = inboundMessageRef(sampleId)
      expect(info.mock.calls.map(([line]) => line)).toEqual([
        'dsh-feishu: [inbound] stage=sdk-frame type=event',
        'dsh-feishu: [inbound] stage=socket-closed',
        `dsh-feishu: [inbound] stage=sdk-dropped reason=duplicate ref=${ref}`,
        `dsh-feishu: [inbound] stage=sdk-dropped reason=stale ref=${ref}`,
        `dsh-feishu: [inbound] stage=sdk-dropped reason=in-flight ref=${ref}`,
        'dsh-feishu: [inbound] stage=sdk-im-dispatched',
      ])
      expect(ref).toMatch(/^[a-f0-9]{16}$/)
      expect(debug).not.toHaveBeenCalled()
    } finally {
      info.mockRestore()
      debug.mockRestore()
    }
  })
})
