import { createHash } from 'node:crypto'

/** Correlate stages without putting Feishu message IDs in the journal. */
export function inboundMessageRef(id: unknown): string {
  return typeof id === 'string' && id !== '' && id.length <= 256
    ? createHash('sha256').update(id).digest('hex').slice(0, 16)
    : '-'
}

export function inboundLog(stage: string, fields: string = ''): void {
  console.info(`dsh-feishu: [inbound] stage=${stage}${fields === '' ? '' : ' ' + fields}`)
}

/** The SDK nests arguments in its LoggerProxy. Never render its debug arguments. */
export function sdkInboundDiagnostic(args: readonly unknown[]): void {
  let items: readonly unknown[] = args
  for (let i = 0; i < 5 && items.length === 1 && Array.isArray(items[0]); i++) items = items[0]
  const [tag, detail] = items
  if (items.length === 2 && tag === '[ws]' && typeof detail === 'string') {
    if (detail === 'client closed') inboundLog('socket-closed')
    else if (detail.startsWith('receive message, message_type: event; message_id: ')) {
      // This is the transport envelope, not necessarily an IM event. Do not
      // extract the ID or payload: neither is guaranteed to match the IM ID.
      inboundLog('sdk-frame', 'type=event')
    }
    return
  }
  if (items.length !== 1 || typeof tag !== 'string') return
  const drop = /^safety: drop (stale|duplicate|in-flight) message (om_[A-Za-z0-9_-]{1,128})$/.exec(tag)
  if (drop !== null) inboundLog('sdk-dropped', `reason=${drop[1]} ref=${inboundMessageRef(drop[2])}`)
  else if (tag === 'execute im.message.receive_v1 handle') inboundLog('sdk-im-dispatched')
}
