import { describe, expect, it } from 'vitest'
import { buttonRow, cardButton, replyOpts } from '../src/card-controls.ts'

describe('shared Feishu card controls', () => {
  it('retains callback values, button order, style defaults and mobile layout', () => {
    const send = { p: 'send', token: 'token' }
    const back = { kind: 'back' }
    const row = buttonRow([cardButton('Send', send, 'primary'), cardButton('Back', back)])
    expect(row).toStrictEqual({
      tag: 'column_set', flex_mode: 'stretch', horizontal_spacing: 'small',
      columns: [
        { tag: 'column', width: 'auto', vertical_align: 'top', elements: [{
          tag: 'button', text: { tag: 'plain_text', content: 'Send' }, type: 'primary',
          behaviors: [{ type: 'callback', value: send }],
        }] },
        { tag: 'column', width: 'auto', vertical_align: 'top', elements: [{
          tag: 'button', text: { tag: 'plain_text', content: 'Back' }, type: 'default',
          behaviors: [{ type: 'callback', value: back }],
        }] },
      ],
    })
  })

  it('omits absent reply keys and never infers a thread from a root alone', () => {
    expect(replyOpts({})).toStrictEqual({})
    expect(replyOpts({ rootId: 'r' })).toStrictEqual({})
    expect(replyOpts({ threadId: 't' })).toStrictEqual({ replyInThread: true })
    expect(replyOpts({ threadId: 't', rootId: 'r' })).toStrictEqual({ replyInThread: true, replyTo: 'r' })
  })
})
