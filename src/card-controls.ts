/** Card 2.0 callbacks carry the original opaque payload in `behaviors`. */
export function cardButton(label: string, value: unknown, type: 'default' | 'primary' = 'default'): object {
  return {
    tag: 'button',
    text: { tag: 'plain_text', content: label },
    type,
    behaviors: [{ type: 'callback', value }],
  }
}

/** Stretch allows auto-width columns to stack on mobile rather than clip labels. */
export function buttonRow(buttons: readonly object[]): object {
  return {
    tag: 'column_set',
    flex_mode: 'stretch',
    horizontal_spacing: 'small',
    columns: buttons.map(button => ({
      tag: 'column',
      width: 'auto',
      vertical_align: 'top',
      elements: [button],
    })),
  }
}

/** Only thread messages request a topic reply; target the root when known. */
export function replyOpts<T extends { chatId?: string; threadId?: string; rootId?: string }>(chat: T): { replyInThread?: boolean; replyTo?: string } {
  if (chat.threadId === undefined) return {}
  return { replyInThread: true, ...(chat.rootId === undefined ? {} : { replyTo: chat.rootId }) }
}
