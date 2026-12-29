import { describe, expect, it, vi } from 'vitest'
import { mkdir, symlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { startFeishuSendFileTool } from '../src/feishu-send-file.ts'
import { mp4Bytes, oggBytes } from './stubs/media-bytes.ts'
import { tempDir } from './stubs/temp-dir.ts'
import type { Context } from '@deepseek-ai/cordis'
import type { LarkChannel } from '@larksuiteoapi/node-sdk'
import type { HarnessConversationService } from '../src/harness.ts'

/** Minimal Cordis context exposing only tools.register. */
function fakeCtx() {
  const registered: Array<any> = []
  return {
    registered,
    scope: { fork: undefined },
    tools: {
      register: (tool: any) => {
        registered.push(tool)
        return () => undefined
      },
    },
  }
}

function fakeChannel() {
  return {
    send: vi.fn(async () => ({ messageId: 'm' })),
    rawClient: {
      im: { v1: { image: { create: vi.fn(async () => ({ image_key: 'img_cover' })) } } },
    },
  } as unknown as LarkChannel
}

/** Fake bridge that binds every session to a main chat. */
function fakeBridge(): HarnessConversationService {
  return {
    resolveChat: (() => ({ chatId: 'oc_x', chatType: 'p2p' })) as any,
  } as unknown as HarnessConversationService
}

async function tempFile(contents: Buffer, name = 'f'): Promise<string> {
  const dir = await tempDir('dsh-send-')
  const p = join(dir, name)
  await writeFile(p, contents)
  return p
}

function execCtx(cwd?: string): any {
  return {
    agent: { id: 'session-1', session: { header: { cwd } } },
    signal: { throwIfAborted: () => undefined },
  }
}

// PNG magic: 89 50 4E 47 0D 0A 1A 0A ...
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00])
// Plain text → not an image
const TXT_BYTES = Buffer.from('hello world')
// A real (synthetic) MP4 header + H.264 video track → inline-playable video.
const MP4_BYTES = mp4Bytes()
// ProRes keeps the plain-file path: the codec is not one Feishu clients play.
const PRORES_BYTES = mp4Bytes({ codec: 'apcn' })
// Ogg/Opus → voice bubble.
const OPUS_BYTES = oggBytes('OpusHead')
const COVER_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])

/** Register the tool over the given channel and return its execute(). */
function toolOver(ch: LarkChannel, overrides: Partial<Parameters<typeof startFeishuSendFileTool>[0]> = {}) {
  const fake = fakeCtx()
  startFeishuSendFileTool({
    ctx: fake as unknown as Context,
    bridgeHolder: { current: fakeBridge() },
    channelHolder: { current: ch },
    logger: { warn: vi.fn(), error: vi.fn() },
    ...overrides,
  })
  return fake.registered.find(t => t.name === 'feishu_send_file')!
}

describe('sendWorkspaceFile (the shared bounded sender)', () => {
  it('gives up on a send that never settles instead of hanging the caller', async () => {
    const { sendWorkspaceFile } = await import('../src/feishu-send-file.ts')
    const p = await tempFile(TXT_BYTES, 'note.txt')
    const channel = {
      // The SDK's HTTP client is built with `timeout: 0`; a half-open socket
      // would leave this promise pending forever (关键坑 29).
      send: vi.fn(() => new Promise(() => undefined)),
      rawClient: { im: { v1: { image: { create: vi.fn() } } } },
    } as unknown as LarkChannel
    await expect(sendWorkspaceFile({
      channel,
      chatId: 'oc_x',
      path: p,
      logger: { warn: vi.fn(), error: vi.fn() },
      timeoutMs: 20,
    })).rejects.toThrow(/timed out after 20ms/)
    // A timeout is NOT a rejection: the request may still land, so the sender
    // must not follow it with a second (file) send.
    expect((channel.send as any).mock.calls).toHaveLength(1)
  })

  it('records a completed tool send so the deliverable auto-send can skip it', async () => {
    const { wasDeliveredFile, resetDeliveredFiles } = await import('../src/deliver-files.ts')
    resetDeliveredFiles()
    const p = await tempFile(TXT_BYTES, 'note.txt')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    // The cards print this argument verbatim; required, or the model skips it.
    expect(((tool as any).parameters as any).required).toContain('description')
    await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))
    // The tracker is keyed on the REAL path, which is what the delivery planner
    // validates and records.
    expect(wasDeliveredFile('session-1', p)).toBe(true)
    resetDeliveredFiles()
  })
})

describe('startFeishuSendFileTool', () => {
  it('resolves relative paths against the bound session only', async () => {
    const p = await tempFile(TXT_BYTES, 'note.txt')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    await tool.execute({ description: '发送文件', path: './note.txt' }, execCtx(dirname(p)))
    expect(ch.send).toHaveBeenCalledOnce()
  })

  it('rejects unavailable or invalid workspaces before sending a caption', async () => {
    const p = await tempFile(TXT_BYTES)
    const ch = fakeChannel()
    for (const root of [undefined, '', '.', p, join(dirname(p), 'missing')]) {
      await expect(toolOver(ch).execute({ description: '发送文件', path: p, caption: 'note' }, execCtx(root))).rejects.toThrow(/workspace unavailable/)
    }
    expect(ch.send).not.toHaveBeenCalled()
  })

  it('rejects absolute, traversal and linked paths to a sibling with a common prefix', async () => {
    const parent = await tempDir('dsh-boundary-')
    const root = join(parent, 'work')
    const sibling = join(parent, 'work-other')
    await mkdir(root)
    await mkdir(sibling)
    const outside = join(sibling, 'note.txt')
    await writeFile(outside, TXT_BYTES)
    await symlink(sibling, join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    for (const path of [outside, '../work-other/note.txt', 'link/note.txt']) {
      await expect(tool.execute({ description: '发送文件', path, caption: 'note' }, execCtx(root))).rejects.toThrow(/outside/)
    }
    expect(ch.send).not.toHaveBeenCalled()
  })

  it('registers a tool named feishu_send_file', async () => {
    const fake = fakeCtx()
    startFeishuSendFileTool({
      ctx: fake as unknown as Context,
      bridgeHolder: { current: fakeBridge() },
      channelHolder: { current: fakeChannel() },
      logger: { warn: vi.fn(), error: vi.fn() },
    })
    expect(fake.registered.some(t => t.name === 'feishu_send_file')).toBe(true)
  })

  it('sends real image bytes as an inline-preview image message', async () => {
    const p = await tempFile(PNG_BYTES, 'pic.png')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))
    expect(ch.send).toHaveBeenCalledWith(
      'oc_x',
      expect.objectContaining({ image: expect.objectContaining({ source: expect.any(Buffer) }) }),
      {},
    )
    expect((ch.send as any).mock.calls[0][1].file).toBeUndefined()
    expect(result.file_name).toBe('pic.png')
    expect(result.sent_as).toBe('image')
  })

  it('sends non-image bytes as a file message', async () => {
    const p = await tempFile(TXT_BYTES, 'note.txt')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))
    expect(ch.send).toHaveBeenCalledWith(
      'oc_x',
      expect.objectContaining({ file: expect.objectContaining({ source: expect.any(Buffer), fileName: 'note.txt' }) }),
      {},
    )
    expect((ch.send as any).mock.calls[0][1].image).toBeUndefined()
    expect(result.sent_as).toBe('file')
  })

  it('sends a playable MP4 as a native video message with an ffmpeg cover', async () => {
    const p = await tempFile(MP4_BYTES, 'clip.mp4')
    const ch = fakeChannel()
    const extractCoverFrame = vi.fn(async () => COVER_JPEG)
    const tool = toolOver(ch, { extractCoverFrame })
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect(extractCoverFrame).toHaveBeenCalledWith(p)
    expect((ch.rawClient as any).im.v1.image.create).toHaveBeenCalledWith({
      data: { image_type: 'message', image: COVER_JPEG },
    })
    expect(ch.send).toHaveBeenCalledWith(
      'oc_x',
      expect.objectContaining({
        video: { source: expect.any(Buffer), coverImageKey: 'img_cover' },
      }),
      {},
    )
    expect((ch.send as any).mock.calls[0][1].file).toBeUndefined()
    expect(result.sent_as).toBe('video')
  })

  it('sends the video without a cover when none can be extracted', async () => {
    const p = await tempFile(MP4_BYTES, 'clip.mp4')
    const ch = fakeChannel()
    const tool = toolOver(ch, { extractCoverFrame: async () => undefined })
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    const payload = (ch.send as any).mock.calls[0][1]
    expect(payload.video).toEqual({ source: expect.any(Buffer) })
    expect(payload.video.coverImageKey).toBeUndefined()
    expect((ch.rawClient as any).im.v1.image.create).not.toHaveBeenCalled()
    expect(result.sent_as).toBe('video')
  })

  it('still sends the video when the cover upload fails', async () => {
    const p = await tempFile(MP4_BYTES, 'clip.mp4')
    const ch = fakeChannel()
    ;(ch.rawClient as any).im.v1.image.create = vi.fn(async () => { throw new Error('boom') })
    const tool = toolOver(ch, { extractCoverFrame: async () => COVER_JPEG })
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect((ch.send as any).mock.calls[0][1].video.coverImageKey).toBeUndefined()
    expect(result.sent_as).toBe('video')
  })

  it('falls back to a file when the inline video send fails', async () => {
    const p = await tempFile(MP4_BYTES, 'clip.mp4')
    const ch = fakeChannel()
    ;(ch.send as any).mockRejectedValueOnce(new Error('duration could not be determined for video'))
    const tool = toolOver(ch, { extractCoverFrame: async () => undefined })
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect((ch.send as any).mock.calls).toHaveLength(2)
    expect((ch.send as any).mock.calls[1][1]).toEqual(
      expect.objectContaining({ file: expect.objectContaining({ fileName: 'clip.mp4' }) }),
    )
    expect(result.sent_as).toBe('file')
    expect(result.message_id).toBe('m')
  })

  it('falls back to a file when the inline image send is refused', async () => {
    // A long screenshot under 10 MB but over Feishu's resolution ceiling is
    // refused with 234039. Before this fallback the whole call threw and the
    // user got nothing; the API's own advice is to send such a picture as a file.
    const p = await tempFile(PNG_BYTES, 'tall.png')
    const ch = fakeChannel()
    ;(ch.send as any).mockRejectedValueOnce(
      new Error('Failed to create card content, ext=ErrCode: 234039; ErrMsg: Image resolution exceeds limit'),
    )
    const tool = toolOver(ch)
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect((ch.send as any).mock.calls).toHaveLength(2)
    expect((ch.send as any).mock.calls[0][1]).toEqual(expect.objectContaining({ image: expect.anything() }))
    expect((ch.send as any).mock.calls[1][1]).toEqual(
      expect.objectContaining({ file: expect.objectContaining({ fileName: 'tall.png' }) }),
    )
    expect(result.sent_as).toBe('file')
    expect(result.message_id).toBe('m')
  })

  it('keeps an unplayable video codec (ProRes) on the file path', async () => {
    const p = await tempFile(PRORES_BYTES, 'graded.mov')
    const ch = fakeChannel()
    const tool = toolOver(ch, { extractCoverFrame: async () => COVER_JPEG })
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect((ch.send as any).mock.calls[0][1]).toEqual(
      expect.objectContaining({ file: expect.objectContaining({ fileName: 'graded.mov' }) }),
    )
    expect(result.sent_as).toBe('file')
  })

  it('sends Ogg/Opus audio as a voice message', async () => {
    const p = await tempFile(OPUS_BYTES, 'voice.opus')
    const ch = fakeChannel()
    const tool = toolOver(ch)
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect(ch.send).toHaveBeenCalledWith(
      'oc_x',
      expect.objectContaining({ audio: expect.objectContaining({ source: expect.any(Buffer) }) }),
      {},
    )
    expect(result.sent_as).toBe('audio')
  })

  it('falls back to a file when the voice send fails', async () => {
    const p = await tempFile(OPUS_BYTES, 'voice.opus')
    const ch = fakeChannel()
    ;(ch.send as any).mockRejectedValueOnce(new Error('duration could not be determined for audio'))
    const tool = toolOver(ch)
    const result: any = await tool.execute({ description: '测试调用', path: p }, execCtx(dirname(p)))

    expect((ch.send as any).mock.calls[1][1]).toEqual(
      expect.objectContaining({ file: expect.objectContaining({ fileName: 'voice.opus' }) }),
    )
    expect(result.sent_as).toBe('file')
  })
})
