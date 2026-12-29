# Changelog

## Unreleased

## 0.5.3

- **维护**：统一模型路由解析、状态数据采集、Token 格式化、文档通道检查，以及卡片按钮和话题回复参数。移除未使用的内部实现。
- **Maintenance**: Share model route parsing, status collection, token formatting, document channel checks, card buttons and thread reply options. Remove unused internal code.

- **状态**：`/status` 在卡片和文本回复中显示 DSH 和 Chatterbox 版本。
- **Status**: `/status` shows the DSH and Chatterbox versions in both card and text replies.

## 0.5.2

- **工作区兼容性**：适配 DSH `0.4.0-rc.2` 的工作区结构，新建会话使用默认环境的主目录，保留旧版单目录支持。
- **Workspace compatibility**: Use the default environment’s main directory on DSH `0.4.0-rc.2` while retaining legacy single-directory support.
- **文件发送**：`feishu_send_file` 仅发送当前会话工作目录内的文件。请先将要交付的文件保存到该目录。
- **File delivery**: `feishu_send_file` only sends files within the current session’s working directory. Save deliverables there first.

- **DSH 兼容性**：支持 `0.3.0-rc.5`，保留 `0.2.2-rc.5` 支持。按当前会话绑定提供改名工具，并兼容未设置默认预设的宿主。
- **DSH compatibility**: Support `0.3.0-rc.5` alongside `0.2.2-rc.5`. Scope the rename tool to bound sessions and handle hosts without a default preset.

## 0.5.1 (2026-12-13)

- **连续回合**：紧凑模式在本轮结束时锁定答案卡，避免紧接的下一轮占用旧卡；费用服务不可用时仍正常交付。
- **Consecutive turns**: Claim the compact answer card at turn end before a follow-up starts. Delivery continues when billing is unavailable.
- **飞书通道诊断**：新增不含正文、凭据或原始消息 ID 的入站与重连阶段日志；消息表情回执限时，回执接口挂起不会阻塞同一群的后续入站。
- **Feishu channel diagnostics**: Add metadata-only inbound and reconnect logs, and bound acknowledgement reactions so they cannot indefinitely block the chat queue.
- **团队卡**：突出显示 Lead、正在运行的队友和仍有待办的队友；其余空闲队友只显示人数。共享任务和历史记录不变，可用 `/subagents` 查看子代理详情。
- **Team card**: Highlights the Lead, running teammates, and teammates with open work. Other idle teammates are counted rather than listed; use `/subagents` for details.
- **回合费用**：同一 DSH 宿主启用 `dsh-cost-meter` 后，飞书会自动在现有回合页脚显示费用估算，并区分套餐折算与按量费用；没有可靠价格时保持原样，不新增设置或卡片。
- **Turn cost**: When `dsh-cost-meter` is active on the same DSH host, Feishu shows the turn estimate in the existing footer, with plan equivalents labeled separately. Unavailable estimates leave the card unchanged.

## 0.5.0 (2026-11-26)

- **三种展示模式**：`/display` 可选极简、紧凑（默认）或详细。极简保留完整回复和工具说明；紧凑支持折叠思考、折叠或分页查看早期步骤。极简和紧凑将回合摘要并入答案卡，不另发完成卡。
- **会话和模型**：可用自然语言修改当前飞书绑定的 DSH 会话标题；自动命名不覆盖手动标题，飞书话题不变。`/model` 和 `/new` 最多显示五个最近使用的模型设置。
- **稳定性**：改进连接超时和半开连接恢复，修复重启撞上回合收尾时的重复回复卡；失败可重试时提供「继续生成」，媒体无法内联时可回退发送原件（受飞书大小限制）。
- **DSH 集成**：适配 `0.2.2-rc.5` 的子代理和团队看板，修复 PTC 下后台任务和产出文件的漏记，`/status` 显示插件发出的飞书 API 调用计数。
- **升级注意**：直接调用插件模型工具时需补上必填 `description`（卡片上的调用说明）；旧展示档位仍可读取，未配置展示模式时默认用紧凑。DSH `0.2.3-alpha` 未验证。

**English**: Three card modes (Minimal, Compact by default, Detailed), on-demand session renaming, five recent model settings, and better reconnection, retry, and media fallback. Includes DSH `0.2.2-rc.5` subagent/team integration, PTC bookkeeping fixes, and Feishu API usage in `/status`. Direct callers of plugin tools must supply `description`. Existing display settings are still read; DSH `0.2.3-alpha` has not been verified.

### 新增：用自然语言修改当前会话标题

- `feishu_rename_session` 仅在宿主支持改名且当前 DSH 会话绑定飞书时可见。用户可指定标题，也可以请 agent 概括并改名。工具调用原生手动改名并返回实际保存的标题，不改飞书话题名或绑定关系；自动命名不会覆盖手动标题。

**English**: `feishu_rename_session` lets an agent rename its current Feishu-bound DSH session on request. It returns the accepted manual title, which automatic naming does not overwrite, without changing the Feishu topic name or binding.

### 变更：模型卡的「最近使用」最多显示五条

- `/model` 和 `/new` 的模型选择卡将最近模型设置的显示上限从 3 条提高到 5 条；排序、去重和推理等级的恢复方式不变。`/new` 的默认模型保留独立的可选行，不占最近记录的名额。

**English**: The `/model` and `/new` pickers now show up to five recent model settings instead of three, with the same ordering, deduplication, and reasoning-effort handling. The separate default-model row in `/new` does not count toward the five.

### 清理：删除死模块与重复实现，格式化器收成一处（`src/format.ts`，2026-11-25）

- **死代码**：删除 `src/feishu-toolcalls.ts`（253 行，`src/` 与 `tests/` 均无引用，从未被 `index.ts` 启动）；删除 7 个无引用导出（`CARD_MEDIA_MAX_FIELD`、`FEISHU_DOC_MAINTENANCE_SCOPES`、`FEISHU_MAX_FILE_MB`、`REASONING_PREVIEW_CHARS`、`SessionBridge`、`settleApprovalBySlash`、`threadChatKey`）。
- **重复实现**：`formatTokenCount` 原先有 5 份逐字相同的副本，耗时格式化也有 5 份（其中 panel 与卡片各有一套规则）。现在统一到 `src/format.ts`：`formatTokenCount` / `formatDuration`（状态行、回合摘要、`/status`） / `formatDurationPadded`（job、子代理面板的表格列，保留空格与补零）。卡片自己的 `formatProgressMs` 与思考头的 `formatMsShort` 保持独立——它们是刻意不同的排版，不参与合并。
- 顺带修一处潜在显示错误：耗时格式化对**非有限或负数**输入返回 `—`，不再印出 `NaNms`（这些值来自两个时间戳相减）。
- 净变化：**-260 行**（全提交删除 409 / 新增 149，包含 `src/format.ts` 和测试）。
- 测试：新增 `tests/format.spec.ts`（三个函数的边界与非法输入），`feishu-panel` 里那份迁走；全量 84 文件 / 1,673 用例、typecheck、build、privacy 全绿。

**English**: Dead-code and duplication pass. Removed the orphan `src/feishu-toolcalls.ts` (253 lines, referenced nowhere since the module was never started) and seven unreferenced exports. `formatTokenCount` existed five times verbatim and the duration formatter five times with two different rules; both now live in `src/format.ts` as `formatTokenCount` / `formatDuration` / `formatDurationPadded` (the padded flavour keeps the job and subagent tables' aligned seconds column). The turn card's own `formatProgressMs` and the reasoning header's `formatMsShort` stay separate on purpose — their padding is a layout decision, not wording. Non-finite or negative durations now render `—` instead of `NaNms`. Net -260 lines across the whole commit; a new `tests/format.spec.ts` covers the boundaries, and 84 files / 1,673 tests, typecheck, build and the privacy gate are green.

### 变更：插件自己的 6 个飞书工具全部要求必填 `description`（`src/tool-caption.ts` + 4 个工具文件，2026-11-25）

- 使用者要求：飞书插件自带的工具「全部要求 description」。同时反馈过程卡上有些说明太口语化（例：「跑 typecheck 与单测」）。
- 做法：新增 `src/tool-caption.ts` 的 `TOOL_CAPTION_PARAM`，与宿主 `bash` / `subagent` 同一契约——`type: 'string'`、**`required: true`**、5–10 词、主动语态、卡片原样显示；参数说明里明确要求**中性措辞**（不用第一人称、不用 "just"/"quickly" 这类填充词、结尾不加标点），并跟随当前对话语言。接进 `feishu_doc_read` / `feishu_doc_write` / `feishu_doc_blocks` / `feishu_doc_comments` / `feishu_receive_file` / `feishu_send_file` 六个工具（可选参数正是模型会跳过的那个，跳过之后卡上只剩 `读取`）。
- 效果：极简/紧凑回合卡上的这 6 个工具调用永远有一句模型写的说明，不再依赖预制动作名回退（回退只对宿主工具 `read` / `edit` / `grep` 等生效）。
- 测试：4 个 spec 的 55 处 `execute(...)` 补上该参数，并各加一条断言「`parameters.required` 含 `description`」，防止以后被误删。全量 83 文件 / 1,669 用例、typecheck、build、privacy 全绿。

**English**: Every tool this plugin registers now requires a `description` argument, on the same contract the host's `bash` / `subagent` carry: 5–10 words, active voice, printed verbatim by the chat UI. The shared schema entry lives in `src/tool-caption.ts` (`TOOL_CAPTION_PARAM`, `required: true`) and asks for **neutral** wording — no first person, no filler like "just" / "quickly", no trailing punctuation — in the language of the current conversation, because the operator found model prose such as "跑 typecheck 与单测" too colloquial for a card. Wired into `feishu_doc_read` / `feishu_doc_write` / `feishu_doc_blocks` / `feishu_doc_comments` / `feishu_receive_file` / `feishu_send_file`; the curated action-name fallback now only covers host tools (`read` / `edit` / `grep` …). 55 test call sites pass the new argument and each spec asserts `parameters.required` still contains `description`. 83 files / 1,669 tests, typecheck, build and privacy gate green.

### 变更：极简卡没有 `description` 的调用改显示「预制动作名 + 对象」（`src/i18n.ts` / `src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-11-25）

- 使用者发现的问题：没有 `description` 的调用只回退显示工具名（`✅ read`），而极简卡本来不显示工具名；使用者又明确否掉了「只列文件名」——看不出是 read 还是 edit。两条路都不成立。
- 现在：**按插件语言预制一张动作名表**（`ZH_TOOL_ACTIONS` / `EN_TOOL_ACTIONS`，覆盖 49 个工具：读取 / 编辑 / 搜索 / 发送文件 / 查看后台任务 / 委派任务……），没有 description 的调用渲染成「动作名 + 它碰到的对象」：`✅ 读取 feishu-progress.ts`、`✅ 编辑 config.ts`、`✅ 搜索 renderMinimalProgressCard`、`✅ 发送文件 report.pdf`；模型自己写了 description 的调用（`bash`、`ssh_*`、`subagent` 等）保持原样，因为那已经是对话语言的整句。表里没有的工具（插件自带工具）降级成 `工具名 · 对象`，没有对象就只写工具名——不会变成空行。
- 对象来源是**极简专用的更宽派生**（`minimalToolDetail`）：文件名 / shell 程序名 / 检索词 / URL host，外加 `feishu_send_file`、`present`、`create_worktree`、`skill`、`schedule_*` 等工具的具名参数。它单独走 `ProgressTool.minimalDetail`，**不改紧凑卡的 `detail`**（紧凑仍只显示文件名/程序名）。
- 语言跟随插件：同一份数据在英文界面渲成 `Read a.ts` / `Edit a.ts`；模型写的 description 不翻译（它本来就是对话语言）。
- 文档同步：`docs/display-modes-design.md`（极简小节的取值/回退表、取舍说明、决策记录）、`docs/architecture.md`、`README.md`。
- 测试：+2 组（极简行三档回退 + 双语动作名；`minimalToolDetail` 的文件/检索词/host/裸参数/无对象/转义）。全量 83 文件 / 1,669 用例、typecheck、build、privacy 全绿。

**English**: A minimal-card row for a call that wrote no `description` used to fall back to the bare tool name (`✅ read`). The operator rejected both halves of that: a file name alone cannot tell `read` from `edit`, and the raw tool name is a machine word on a Chinese card. Rows now use a **curated action table in the plugin's language** (`ZH_TOOL_ACTIONS` / `EN_TOOL_ACTIONS`, 49 tools) plus the object the call touched: `✅ 读取 feishu-progress.ts`, `✅ 编辑 config.ts`, `✅ 搜索 renderMinimalProgressCard`, `✅ 发送文件 report.pdf`. A call that DID write a description keeps it (it is already a sentence in the conversation's language), a tool the table does not know degrades to `name · object`, then to the bare name. The object comes from a minimal-only wider derivation (`minimalToolDetail`: bare file, shell program, search pattern, URL host, plus named arguments for `feishu_send_file` / `present` / `create_worktree` / …), carried in `ProgressTool.minimalDetail` so the compact row's `detail` is untouched. Same data renders `Read a.ts` under `en`. Docs and tests updated; 83 files / 1,669 tests, typecheck, build and privacy gate green.

### 修复：`api-usage` 的日/月跨桶测试依赖时区，CI（UTC）必红（`tests/api-usage.spec.ts`，2026-11-25）

- 首次推送 57 个积压提交后 CI 三个 job 全在 `Run tests` 失败：`tests/api-usage.spec.ts` 2 条（`rolls the day bucket over…` / `resets the month…`）；本机（UTC+8）同一批测试全绿。
- **根因**：计数器按**本地日期**分桶（`monthKeyOf` / `dayKeyOf` 用 `getFullYear` / `getMonth` / `getDate`，因为飞书控制台报的是本地月），而测试夹具写的是固定偏移的**瞬时时刻**（`Date.parse('2026-11-20T23:59:00+08:00')`）。同一瞬时在 UTC+8 是 11-20 23:59，在 UTC 是 11-20 15:59 —— 夹具往前推 2 分钟/2 小时，在 UTC 上根本没跨过本地午夜/月初，于是「跨桶」断言必失败。本机时区恰好与夹具偏移一致，所以本地永远看不到。
- **修法**：夹具改用**本地时间构造器** `new Date(y, m-1, d, h, min)`（新增 `local()` 助手，`clock()` 改为接收毫秒数），跑在哪个时区就代表哪个时区的墙上时间 —— 与生产口径同源，因此任何时区都成立。
- 验证：`TZ=UTC` / `TZ=Asia/Shanghai` / `TZ=America/Los_Angeles` / `TZ=Pacific/Kiritimati` 四种时区各跑一遍全绿；`TZ=UTC npm test` 全量 83 文件 / 1,664 用例、typecheck、privacy 全绿。
- 纯测试改动，不影响任何运行时行为。

**English**: CI went red on the first push of the 57 backlog commits: two `tests/api-usage.spec.ts` rollover cases failed on the UTC runners while passing locally (UTC+8). The counter keys day/month buckets by LOCAL date (the Feishu console reports local months), but the fixtures pinned a fixed offset (`…T23:59:00+08:00`): the same instant is 23:59 local in UTC+8 and 15:59 local in UTC, so advancing 2 minutes/2 hours never crossed local midnight / the month boundary on CI. Fixtures now use local-time constructors (`new Date(y, m-1, d, h, min)` via a new `local()` helper, and `clock()` takes milliseconds), the same convention the production code uses, so they hold in any timezone. Verified green under UTC, UTC+8, UTC−8 and UTC+14, plus `TZ=UTC npm test` (83 files / 1,664 tests), typecheck and the privacy gate. Test-only change.

### 文档：同步「极简模式」与这一批展示改动的现状口径（`docs/architecture.md` / `docs/display-modes-design.md` / `docs/README.md` / `README.md`，2026-11-25）

- `docs/architecture.md`：展示模型从「`compact` 一个模式 + 正交开关」更新为**三模式**（极简/紧凑/详细）；`/display` 卡按模式裁剪哪些行；回合过程卡章节改写成 `compact / minimal` 共用，补齐极简的懒开卡、`💬`/`✅❌⏳` 两类行、全文不截断、媒体走同一 hydrator、PTC 只渲染程序行、不按时钟刷新、结束标题「第 N 轮 · 总步数」、历史步骤的折叠/分页规则（含 16 KB 字节安全阀与换页前补写最终快照）；Turn Complete 改为「仅详细模式发」；后台任务面板任务列改为模型写的 description。
- `docs/display-modes-design.md`：状态行与模式表加入第三个模式，新增「二之二、极简模式」小节（卡上有什么、三条硬约束、省在哪、入口与开关裁剪），并在「不做的边界」与「决策记录」补 2026-11-25 的两条决策。
- `docs/README.md` 索引与 `README.md` 的「过程看得见」一条同步新口径。
- 纯文档改动；`npm run privacy` 通过。

**English**: Documentation catch-up for this batch: `docs/architecture.md` now describes three card modes (`minimal` / `compact` / `detailed`), the per-mode `/display` row pruning, the shared compact/minimal turn card (lazy open, `💬` reply + `✅/❌/⏳` description lines, untruncated reply, media hydrated through the same pipeline, PTC program line only, no timer repaint, round + total-step title, fold/page rules with the 16 KB byte safety valve and the page-final flush), "Turn Complete is detailed-only", and the job panel's description-based task column. `docs/display-modes-design.md` gains the third mode in its status/mode table plus a new "minimal" section and two 2026-11-25 decision-log entries; `docs/README.md` and `README.md` follow. Docs only; `npm run privacy` is clean.

### 修复：通道停止时不再补发回复卡（重启撞上回合收尾导致的重复「完成」卡）（`src/channel.ts`，2026-11-25）

- 使用者现场（17:01）：又收到**两张正文相同、只有 footer 不同**的完成卡片。
- **取证**（journal）：17:01:02 答案卡创建、17:01:04 发送并 `[update] seq=1`；同一秒 `channel down (socket closed, pipeline drained)`（5 秒重启到点）；随后 `flushed(...) delivered=0 failed=0 keepNote=false` → `[reply] no step card carried the text → posting 1 reply card(s)`。即答案卡已经上屏，但**送达确认被重启切断**，channel 的回复流程仍按「没上屏」补发了一张兜底回复卡（它的 footer 是兜底回复卡自己的那一套，所以两张卡只有 footer 不同）。
- **修法**：`channel.ts` 的回复收尾流程在 `stopped` 为真时（`stop()` 第一行就置位，早于 `disconnect()`）**不再发任何卡片**，并打一行 `[reply] channel is stopping → posting no cards for this turn`。被中断的回合仍由持久化的 pending-turn 记录交给下一个实例处理，不会丢消息。
- 与上一版 `e952f11`（流式模块 `stopped` 时不撤回送达标记）互补：一个管「别让 channel 补发」，一个管「别让 flushed 误判」。触发条件都是「重启落在回合收尾的 1～2 秒窗口内」。
- 测试：全量 83 文件 / 1,664 用例、typecheck、build、privacy 全绿（新增的是早退分支，不改变既有路径）。

**English**: The reply-tail flow in channel.ts now posts NOTHING when `stopped` is set (`stop()` sets it on its first line, before `disconnect()`): a restart that lands while a turn is finishing can otherwise duplicate an answer card that already reached the chat, because the shutdown cut the delivery confirmation and `flushed()` reported `delivered=0`. It logs `[reply] channel is stopping → posting no cards for this turn`; the persisted pending-turn record still hands the interrupted turn to the next instance. Complementary to e952f11 (streaming keeps its delivery note once disposed). Root trigger: a restart inside the 1–2 s turn-end window. 83 files / 1,664 tests, typecheck, build and privacy gate green.

### 变更：回合卡结束标题改显示「本轮总步数」，不再显示工具数（`src/i18n.ts` / `src/feishu-progress.ts`，2026-11-25）

- 使用者的要求：结束（动结）的回合卡标题不要写工具数，写本轮的**总步骤数**。
- 现在：`⚙️ 第 N 轮 · 12 步 · 12.3s`（原来 `· 12 个工具 ·`），失败态 `⚙️ 第 N 轮失败 · 12 步 · 12.3s`；有失败工具时仍附 `· M 个失败`。步数取这一轮 `facts.steps.length`（含被折叠/分页到别的卡上的步骤），所以任何一张分页卡都报同一轮的总步数。
- 没有回合号时仍是省略式（`⚙️ · 12 步 · …`），不写「第 0 轮」。
- 测试：更新 3 处标题断言（步数语义）；全量 83 文件 / 1,664 用例、typecheck、build、privacy 全绿。

**English**: The finished turn-card title now shows the turn's TOTAL STEP count instead of the tool count: `⚙️ 第 N 轮 · 12 步 · 12.3s` / `Turn 12 · 12 steps · 12.3s` (failed: `第 N 轮失败 · 12 步`), keeping the `· M 个失败` marker when calls failed. The count is `facts.steps.length` for the whole turn, so every paginated card reports the same total; a card that never learned the round number still omits it rather than printing "第 0 轮". Three title assertions updated; 83 files / 1,664 tests, typecheck, build and privacy gate green.

### 修复：重启打断回合收尾时，回复卡与兜底回复卡重复（`src/feishu-streaming.ts`，2026-11-25）

- 使用者现场（16:47）：一轮末尾收到**两张卡片，正文完全一样** —— 一张是答案卡，一张是 channel 的兜底回复卡。
- **取证**（journal）：16:47:19–20 答案卡已创建并发送、`[update] seq=1` 发出；16:47:21 `channel down (socket closed, pipeline drained)`（5 秒重启到点）；紧接着 `flushed(...) delivered=0 failed=0 keepNote=false` → `[reply] no step card carried the text → posting 1 reply card(s)`。即**重启在答案卡写入确认之前切断了通道**，送达记录读成 0，插件按「答案没上屏」补发了一张兜底回复卡，而答案卡其实已经到了。
- **修法**：流式模块新增 `stopped` 标志（`stop()` 第一行置位）。已销毁的模块不再参与送达判定：`flushed()` 直接返回、**保留乐观送达标记**（不调用 `clearIntermediateSent`），并打一行 `flushed(...) after stop → keeping the delivery note`——重启正在切断回合时，答案卡要么已经落地、要么进程都要没了，再补发第二份永远不是更好的结果。
- 顺带说明：这类重复的触发条件是「重启恰好落在回合收尾的 1～2 秒窗口内」，与极简/紧凑模式无关（两种拓扑都会走同一条送达判定）。
- 测试：+1（`stop()` 之后 `flushed()` 返回 undefined 且不撤回标记）；全量 83 文件 / 1,664 用例、typecheck、build、privacy 全绿。

**English**: The operator saw two cards with identical bodies at the end of one turn (16:47). The journal shows the answer card was created, sent and updated at 16:47:19–20; at 16:47:21 the channel went down (the 5-second restart landed) and `flushed()` reported `delivered=0 failed=0 keepNote=false`, so channel.ts posted its fallback reply card on top of a card that had already reached the chat. Fix: a `stopped` flag set at the top of `stop()`; a disposed module no longer takes part in the delivery verdict — `flushed()` returns early, KEEPS the optimistic delivery note (no `clearIntermediateSent`), and logs `flushed(...) after stop → keeping the delivery note`. A restart that cuts a turn-end either has the card on screen already or is killing the process; posting a second copy is never the better outcome. The trigger is a restart landing inside the 1–2 second turn-end window, independent of the minimal/compact topology. One test added; 83 files / 1,664 tests, typecheck, build and privacy gate green.

### 变更：极简模式不再发遗留的 Turn Complete 卡片，摘要折进答案卡（`src/display-level.ts` / `src/index.ts` / `src/feishu-streaming.ts`，2026-11-25）

- 使用者的观察：极简模式还在发一张和详细模式一样的 Turn Complete 卡，那是历史遗留；问有没有更好的做法。
- **更好的做法**就是紧凑模式早就在用的那套：`display-level.ts` 新增 `foldsSummaryIntoAnswerCard(mode)`（`minimal`/`compact` = true，`detailed` = false），通道与外部回合两处「要不要发 Turn Complete 卡」的判断都改走它。于是极简/紧凑一样：回合摘要（过滤后的统计行 + 模型/耗时/tok-s 等）**折进承载答案的那张卡**，不再多发一张 `✅ 第 N 轮完成` 卡片。
- 只有 `detailed` 保留独立的 Turn Complete 卡（那是它的档位形态）。纯回答回合、长答案分片、以及「streaming 没发出答案卡」的兜底路径都沿用同一套折页逻辑（后者本来就把摘要拼到最后一张 reply 卡上）。
- 测试：+2（`foldsSummaryIntoAnswerCard` 三档；streaming：极简纯回答回合的答案卡里带摘要标题、不另发卡）；全量 83 文件 / 1,663 用例、typecheck、build、privacy 全绿。

**English**: The minimal mode still posted the legacy Turn Complete card, exactly like detailed. It now uses what compact already did: a `foldsSummaryIntoAnswerCard(mode)` predicate (`minimal`/`compact` = true, `detailed` = false) drives both the channel footer decision and the mirrored-external-turn one, so minimal and compact fold the filtered turn summary into the card that carries the answer instead of posting an extra `✅ turn complete` card. Only `detailed` keeps the separate card. Pure-answer turns, split answers and the fallback path where streaming's answer card never made it all follow the same folding rule. Two tests added; 83 files / 1,663 tests, typecheck, build and privacy gate green.

### 修正：极简回复里的图片/视频走既有的媒体内联管线，而不是降级成文字（`src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-11-25）

- 使用者的指正：媒体（图片/视频/音频）内联早就做过了，不该因为补齐「不截断」又把它降级成文字。
- 现在进度卡写入前会走**和步骤卡/答案卡同一个** `cardImages.hydrate`：`ProgressCardsDeps` 新增 `hydrateCard`，`writeNow()` 与开卡路径都先 hydrate 再发/更新；没有 hydrator 的场合（测试、未接媒体的部署）才回退到 `neutralizeCardMarkdown`（关键坑 39 的保护网，不是取舍）。
- 效果：极简回复里模型写的 `![截图](/path/shot.png)` 会真的内联成图片；无法内联的媒体仍由 hydrator 自己的降级路径处理（超限/格式不支持 → 文字或按原文件发送，与步骤卡一致）。
- 开卡渲染改为异步（hydrate 之后再 create/send），相关测试断言相应补一次微任务推进；新增 2 条用例（有 hydrator：`img_v3_…` 出现在卡里、原始路径消失；无 hydrator：降级为 `🖼 …` 文本）。
- 全量 83 文件 / 1,661 用例、typecheck、build、privacy 全绿。

**English**: The progress card (minimal AND compact) now hydrates its media through the SAME `cardImages.hydrate` the step and answer cards use: `ProgressCardsDeps.hydrateCard` is awaited before every create/update, so a `![](…)` the model wrote inside a minimal reply becomes a real inline image instead of `🖼 path` text. Only when no hydrator is wired (tests, media-less deployments) does the reply fall back to `neutralizeCardMarkdown` — the 关键坑 39 safety net, not a preference. Card opening became async (hydrate then create/send), and two tests pin both paths. 83 files / 1,661 tests, typecheck, build and privacy gate green.

### 变更：极简模式的中间回复完整显示，不再截断（`src/feishu-progress.ts`，2026-11-25）

- 使用者的要求：极简模式里的中间回复不该截断，要完整展示。
- 实现：`ProgressStep` 新增 `reply`（这一步 assistant 的**全文**，保留换行）；`stepNote` 同时存两份 —— 紧凑卡用的 `note`（压成一行、80 字上限）与极简卡用的 `reply`（原文）。极简卡的 `💬` 行改为渲染 `reply`，多行原样保留、不再加省略号。
- 仍做**防护性中和**（`neutralizeCardMarkdown`，图片/链接语法改写成文本）：那不是截断，是避免一条模型写的图片引用让整张卡被拒（关键坑 39）。
- 卡片字节安全阀：极简**不按步数分页**，但长回复可能把卡撑过飞书上限，所以把现有的字节预算（16KB，`PROGRESS_PAGE_MAX_BYTES`）也用在极简上 —— 只在步边界检查/换页，一个步骤永远不被拆开。
- 测试：+2（极简回复全文 + 换行保留且无 `…`；4 步各 ~6KB 回复时按字节换页）；全量 83 文件 / 1,659 用例、typecheck、build、privacy 全绿。

**English**: A minimal card's reply line now shows the WHOLE narration: `ProgressStep.reply` keeps the untruncated assistant text (line breaks included) next to the condensed `note` the compact card uses, so the `💬` line loses its first-line-only + 80-char cap. Markdown is still neutralized (`neutralizeCardMarkdown`) as protection against a model-written image/link rejecting the whole card (关键坑 39) — that is not truncation. Minimal never pages on the step count, but since an untruncated reply can outgrow Feishu's card limit, the existing 16 KB byte budget now applies there too, checked at step boundaries only, so a step is never split. Two tests added; 83 files / 1,659 tests, typecheck, build and privacy gate green.

### 变更：极简模式定稿 —— 回复行用 💬 标注、工具行去掉 `↳` 箭头（`src/feishu-progress.ts`，2026-11-25）

- 使用者确认的形状：中间回复前面加 **`💬`**（与紧凑卡旁白同一个对话符号），工具行**去掉 `↳` 箭头**、只留 `✅`/`❌`/`⏳` + description，两者同级（极简卡不保留层级）。
- 每步一块：`💬 这一句模型说的话` 后面跟该步的工具行；没有叙述的步骤只显示工具行。
- **PTC（`run_code`）适配已确认**：程序自己派发的内层调用没有属于它自己的 `description`（它的“what”是参数推导出来的，不是模型写的话），所以极简只渲染**程序那一行**（`run_code` 的 description + 整个程序的状态），不渲染内层工具名——往这张“只为安静存在”的卡里塞机器噪音没有意义。已加回归用例（内层 `read` 不出现、无 `↳`）。
- 测试：极简渲染/控制器/streaming 断言全部改为 `💬 …` / `✅ …`，并 +1 条 PTC 极简用例；全量 83 文件 / 1,657 用例、typecheck、build、privacy 全绿。

**English**: Final shape of the minimal card: a reply line is marked with **`💬`** (the same bubble the compact card uses for narration), and a call line loses the `↳` arrow — just its `✅`/`❌`/`⏳` marker plus the description. No hierarchy is kept on this card. PTC support is confirmed by omission: a program's dispatched calls have no `description` of their own, so only the `run_code` line renders (its description and the program's overall status); inner tool names would be machine noise on the one card built to stay quiet. A regression test covers the PTC shape. 83 files / 1,657 tests, typecheck, build and privacy gate green.

### 修正：极简模式下 `/display` 隐藏「耗时刷新」等所有不起作用的项（`src/feishu-display.ts` / `src/commands.ts`，2026-11-25）

- 使用者的意见：极简模式既然不按固定间隔刷新，`/display` 卡上的「耗时刷新」就不该出现。
- 卡上：极简模式隐藏**耗时刷新**那一节（它驱动的是紧凑卡的运行时钟；极简没有时钟、没有占位 tick），连同先前已隐藏的思考、截断长度、工具行、回合卡步骤，极简的 `/display` 卡只剩模式行。
- 文本报告同样只列模式：极简下思考折叠、工具行、工具明细、输出截断、截断长度、耗时刷新这些行全部省略（它们在那里都没有作用）。
- 测试：+2（极简卡无任何 `tick` 按钮、其它模式仍有 4 个；`/display` 无参报告在极简下只有模式行）；全量 83 文件 / 1,656 用例、typecheck、build、privacy 全绿。

**English**: The minimal mode never repaints on a clock, so the `/display` card no longer offers the elapsed-refresh row there — together with the thinking, truncation-length, tool-row and step-fold rows it now shows only the mode row. The text report matches: in minimal it lists the mode alone, because every other row (thinking fold, tool row, tool detail, output truncation, preview lengths, refresh interval) would change nothing. Two tests added; 83 files / 1,656 tests, typecheck, build and privacy gate green.

### 修正：极简模式不再按固定间隔刷新，也不在没内容时开空卡（最省 API）（`src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-11-25）

- 使用者的判断：极简模式应该是最省 API 调用的模式，不该有固定间隔刷新 —— 确认之前**确实会**：卡片一打开就按 `elapsedRefreshSeconds`（默认 5 秒）自刷新，另外阶段变化、思考链、注入提示这些「只服务于紧凑卡」的事件也都会各触发一次写入。
- 现在极简模式：
  - **不装运行时钟**：`armRunningTick` 在极简下直接返回，定时回调里再判一次（中途切到极简会停下）；卡片内容只在 reply/description 事件时写。
  - **跳过只为紧凑卡存在的写入**：`stepPhase`（阶段变化）、`stepReasoning`（思考链）、`stepAttempt`（未执行标记）、`stepInjection`（注入行）在极简下不再推送 —— 极简根本不渲染它们，写了纯属浪费 API。
  - **懒开卡**：`step/start` 不再开卡（只开成一张只有标题的空白卡），第一次出现 reply 或 description 行时才建卡。因此一次「只有思考、还没说话」的极简回合一整张过程卡都不会发。
- 顺带说明那张**空白卡**的来源：它是 16:00 我做的「空 body 卡片能否被飞书接受」探针（直接用 tenant token 发的测试卡，`body.elements: []`），不是插件发的；插件日志里同一时段没有任何卡片失败/空卡记录。上面这条懒开卡正是从那探针学到的边界。
- 测试：+2（极简：`step/start`/`step/end` 都不开卡、第一行才开卡，且工具运行中 30 秒零重绘；streaming：只有思考的极简回合一整轮不开卡）；全量 83 文件 / 1,655 用例、typecheck、build、privacy 全绿。

**English**: The minimal mode was still paying for things it never shows: the running-elapsed tick (one write per `elapsedRefreshSeconds`, 5s by default) and the per-event writes for phase changes, thinking chains, unrun markers and injection rows. It now arms no tick (and the tick callback re-checks the mode, so switching mid-turn stops it), skips those four write-only-for-compact paths, and opens its card lazily — `step/start` no longer creates a header-only (blank) card; the card is created at the first reply or description line, so a thinking-only minimal turn posts no process card at all. Also recorded the source of the BLANK card seen on 2026-11-25: it was my own empty-body probe card sent via tenant token at 16:00 (testing whether Feishu accepts `elements: []`), not the plugin — the journal has no card failure around then. Two tests added; 83 files / 1,655 tests, typecheck, build and privacy gate green.

### 新增：第三种模式「极简」——过程卡只留 reply 和工具 description（`src/display-level.ts` / `src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/config.ts` / `src/commands.ts` / `src/feishu-display.ts` / `src/i18n.ts`，2026-11-25）

- 使用者在两版样板里选了 **B**：每步一块 —— reply 是正文行，每个工具调用的 `description` 用 `↳ ` 缩进，前面带 `✅` 成功 / `❌` 失败 / `⏳` 运行中。
- **极简模式**是第三种卡片模式（`minimal` / `compact` / `detailed`），拓扑与紧凑相同（一轮一张过程卡 + 答案卡），但过程卡**只有**这两类行：没有步头、阶段图标、分阶段耗时、工具名、参数、结果、PTC 子行、注入提示、思考块 —— 实时状态与总耗时由**卡片标题**承担（`🐳 深度求索中 · 12.3s` / `⚙️ 第 N 轮 · 5 个工具 · 12.3s`）。
- 细节：没有 `description` 的调用回退显示工具名（那行仍要说“跑了什么”）；reply 行内标记不成对时单独成元素（关键坑 60）；description 走紧凑行同一个 `progressRowText` 消毒。极简**不折叠、不分页**（卡本来就小，十几步也就几 KB），折叠/分页开关对它无效。
- 入口：`/display` 卡的「模式」行变成三档 **极简 / 紧凑 / 详细**，文本命令 `/display minimal`；存储仍是 `transcriptView`（新增 `minimal` 值，旧的 `standard`/`verbose` 等名字照旧折叠到 `detailed`）。极简下思考、截断长度、工具行、回合卡步骤这些行都不显示（在那里没有作用）。
- 测试：+10（极简渲染：reply+三种状态行、无描述回退、标题与轮次、不成对标记分元素；控制器：12 步仍一张卡、不折叠不分页；模式解析/策略；`/display` 卡三档与最小化后的空行、点选持久化；`/display minimal` 命令；streaming 接线一条）；全量 83 文件 / 1,653 用例、typecheck、build、privacy 全绿。

**English**: A third card mode, **minimal**: the process card carries only each step's reply line plus its calls' `description` lines, indented with `↳ ` and marked `✅` / `❌` / `⏳` (the operator picked layout B). Same one-turn-card topology as compact, minus every other element — no step headers, phase icons, per-phase durations, tool names, arguments, results, PTC child rows, injections or thinking; the card HEADER still carries live state and totals. A call without a description falls back to the tool name, unbalanced inline markup gets its own element (关键坑 60), and descriptions use the compact rows' sanitizer. Minimal never folds or pages (the card is small by construction), so the fold/page switch does not apply. Exposed as a third option in the `/display` mode row and as `/display minimal`; the stored field stays `transcriptView` with a new `minimal` value, and the retired level names still collapse onto `detailed`. Ten tests added; 83 files / 1,653 tests, typecheck, build and privacy gate green.

### 修复：分页回合卡最后一步停在未完成状态就换卡；分页条件改为「步数或字节」先到（`src/feishu-progress.ts`，2026-11-25）

- 使用者观察：每张分页卡**最后一个步骤显示不完整**，最后状态没更新就发了新卡片。
- **根因**：换页发生在下一步的 `step/start`，而它距上一步的 `step/end` 只有几毫秒 —— 携带该步结算状态（结束耗时、最后一个工具结果）的那次写入还**压在写节流里没发出**，`rotatePage()` 清掉定时器并冻结卡片，于是那张卡停在「运行中」形态。`finish()` 会重画已经关闭的页，但要等**整轮结束**，可能是几分钟后。
- **修法**：冻结前先**同步补写一次**该页的最终快照（绕过节流、只此一次，之后照旧不再增长），并停掉该页的运行时钟；`turn/end` 的收尾重画不变。
- **分页条件改为「先到先换」**：原来只看步数（10 步）。但每步的思考块上限 4 KB，10 步就是 ~40 KB，超过飞书 ~30 KB 的整卡上限，卡会被**整张拒收** —— 所以现在**步数满 10 或渲染字节超过 16 KB**（`PROGRESS_PAGE_MAX_BYTES`，按真实渲染的 JSON 算）就换页；两者都只在**步边界**判断，所以一个步骤不会被拆到两张卡上。
- 测试：+2（换页时补写最后状态：不推计时器、第 11 步触发换页后旧卡上第 10 步是 `900ms` 结算态，且 `finish` 后仍保留；字节预算：9 步各带 4 KB 思考时提前换页）；全量 83 文件 / 1,645 用例、typecheck、build、privacy 全绿。

**English**: Fixed the paginated turn card leaving its LAST step unfinished when the next page opened: the rotation happens at the next `step/start`, milliseconds after the previous `step/end`, so the throttled write carrying that step's settled state (elapsed time, last tool row) was still pending and got cancelled — the page froze mid-step until `turn/end` repainted it minutes later. `rotatePage()` now flushes the page's final snapshot once (throttle bypassed, then the card never grows again). The page trigger also changed from "10 steps" to **whichever comes first: 10 steps or a render over 24 KB** (`PROGRESS_PAGE_MAX_BYTES`) — ten steps each carrying the 4 KB thinking body are ~40 KB of card JSON, past Feishu's ~30 KB limit where the card is refused whole. Both checks run only at step boundaries, so a step is never split across cards. Two tests added; 83 files / 1,645 tests, typecheck, build and privacy gate green.

### 变更：回合卡标题不再写「本回合」，改成写第几轮（`src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-11-25）

- 使用者的意见：「本回合」含糊不清，卡片标题要写清是第几轮。
- **结束态**：`⚙️ 本回合 · 3 个工具 · 12.3s` → `⚙️ 第 12 轮 · 3 个工具 · 12.3s`；失败态 `⚙️ 本回合失败 · …` → `⚙️ 第 12 轮失败 · …`。英文 `⚙️ Turn 12 · …`。
- **回合号来源**：`turn/start` / `step/start` 的 `data.turn`。`beginTurn()` / `stepStarted()` 各新增可选回合号（懒开卡路径没有 turn 帧，由下一次 `step/start` 补上）；`ProgressFacts.turn` 记在 facts 上。**从来没拿到过回合号的卡省略那一节**（`⚙️ · 3 个工具 · …`），不写「第 0 轮」。
- 运行中的标题（`🐳 深度求索中 · 12.3s`）不变：它没有「本回合」，且是运行态措辞。
- 测试：新增「结束标题带回合号 / 没回合号时省略而不是第 0 轮」「懒开卡由 step/start 补回合号」两条，并修正 9 处断言的签名、`isTurnCardTitle` 测试助手与两条正则；全量 83 文件 / 1,643 用例、typecheck、build、privacy 全绿。

**English**: The finished turn-card title no longer says "this turn" — it names the round (`⚙️ 第 12 轮 · …` / `⚙️ Turn 12 · …`, failed: `第 12 轮失败`), because "本回合" did not say WHICH round. The number comes from `turn/start` / `step/start`'s `data.turn`; `beginTurn()` and `stepStarted()` take it optionally (a card opened lazily mid-turn learns it from the next `step/start`) and `ProgressFacts.turn` carries it. A card that never learned the number omits the segment entirely instead of printing "第 0 轮". The running title is unchanged (it never said "this turn"). Two tests added, nine assertion signatures fixed; 83 files / 1,643 tests, typecheck, build and privacy gate green.

### 修正：回合卡步骤开关的文案说清「折叠的是哪些步骤」（`src/i18n.ts` / `src/commands-i18n.ts`，2026-11-25）

- 使用者的反馈：「折叠之前的步骤」没写清楚 —— 到底折叠的是什么时候的步骤。
- 现在两个选项直接写结论：**「只展开最近 5 步」**（卡面平铺最近 5 步，更早的步骤收进卡片顶部的折叠块，点开看全文）与 **「每 10 步一张新卡」**（完全不折叠）。提示行同时说明折叠块在卡片**顶部**、以及数字对应的两个常量（`PROGRESS_MAX_STEPS` = 5、`COMPACT_PAGE_STEPS` = 10）。
- `/display steps` 的文本报告与用法行同步改口径。
- 只改文案，行为不变；全量 83 文件 / 1,641 用例、typecheck、build、privacy 全绿。

**English**: The switch used to read "fold earlier steps", which did not say WHICH steps fold. Both choices now state the outcome: **"only the newest 5 steps"** (those five stay flat on the card, every older step moves into a folded panel at the TOP of the card, tap to read) and **"new card every 10 steps"** (no folding at all). The hint names the panel's position and the two constants behind the numbers (`PROGRESS_MAX_STEPS` = 5, `COMPACT_PAGE_STEPS` = 10); the `/display steps` report and usage line were reworded to match. Copy only, no behavior change; 83 files / 1,641 tests, typecheck, build and privacy gate green.

### 新增：紧凑回合卡「之前的步骤」折叠开关，关掉就每 10 步一张新卡（`display-level.ts` / `config.ts` / `feishu-progress.ts` / `commands.ts` / `feishu-display.ts` / `i18n.ts` / `index.ts` / `feishu-streaming.ts`，2026-11-25）

- 使用者的要求：紧凑模式的回合卡加一个开关，控制「之前的步骤是否锁起来（折叠）」；**关掉时每 10 个步骤一张卡片，满 10 步就发新卡**。
- **开（默认）**：行为与之前一致 —— 只展开最近 5 步（`PROGRESS_MAX_STEPS`），更早的收进折叠面板，回合卡始终只有一张。
- **关**：卡片不折叠，一页最多 10 步（`COMPACT_PAGE_STEPS`）；第 11 步开始时把当前卡**冻结**（按 `endSegment` 同一套机制：快照 facts、不再增长、`turn/end` 时补上整轮结局），并在线程里新开一张卡接着写。同一回合因此可以有多张分页卡，每张只显示自己那 10 步。
- 设置项 `stepsFold`（默认 `true`），写进 profile 的 lark-channel 设置；`/display` 卡的「回合卡步骤」（仅紧凑模式显示）两个按钮，外加文本命令 `/display steps on|off`；`/display` 文本报告里也会列这一项（紧凑模式）。
- 分页模式下行的行数上限放宽到 60（`PROGRESS_PAGE_MAX_ROWS`），否则工具密集的一页会把刚要求「别折叠」的步骤又折回去；卡片字节仍远低于 30KB。
- 测试：+7（渲染 2：折叠关闭时 10 步全部可见且无面板 / 默认仍折叠；分页 1：第 11 步开新卡且两页内容不串；命令 1；`/display` 卡 2：仅紧凑出现、点一下写设置并原地重绘；策略 1）；全量 83 文件 / 1,641 用例、typecheck、build、privacy 全绿。

**English**: The compact turn card gains a switch for what happens to its earlier steps (operator's request): fold them away (default, unchanged behavior — newest 5 visible, older in a collapsed panel, one card per turn) or **do not fold** — a page carries up to 10 steps and the 11th opens a NEW card below. The new `stepsFold` setting drives it; the page is frozen exactly like an interleave-closed segment (facts snapshot, no further growth, the turn outcome written at `turn/end`), and each page renders only its own steps. Exposed on the `/display` card ("turn-card steps", compact only) and as `/display steps on|off`; the text report lists it too. In paginated mode the row budget widens to 60 so a tool-heavy page cannot fold back the very steps that were meant to stay visible. Seven tests added (render, pagination end-to-end, command, card, policy); 83 files / 1,641 tests, typecheck, build and privacy gate green.

### 变更：后台任务面板的「任务」列改显示模型写的说明，完整命令保持原规则（`src/feishu-jobs.ts` / `src/feishu-streaming.ts`，2026-11-25）

- 使用者从样板 A/B 里选了 B，并补一条约束：「完整命令还是保持原来的逻辑」。
- **任务列**不再印命令原文，改印模型创建该任务时写的 `description`（例如 `跑一遍插件单测`）；没有 description 的（`workflow` 这类 label 本来就是名字）回退到 label，空 label 仍是「未命名任务」。说明与命令一样按 48 字截断。
- **命令的详情块规则一点没动**：只有表格放不下（被截断 / 多行脚本）才在表格下面「📜 完整命令」里全文打印，且一个 job 只在首次出卡时带一次（`detailJobIds` 去重），短命令依旧不重复 —— 所以短命令在换了说明列之后不再出现在卡上（身份由编号 + 说明承担）。
- **数据来源**：description 属于「创建这次调用」，不在 job 记录里（宿主 `JobView` 只有 `label`，`bash`/`pwsh` 把 label 设成命令）。插件在 `tool/call` 时已存 `arguments`，`noteDetached` 时用同一套 `toolCallDescription()` 取出（PTC 内层调用走 dispatch 的 `arguments`），随 notice 传给 job 镜像；说明挂在 roster 行上，后续快照继续显示。
- `jobRosterSignature` 计入 description，说明变化会触发新快照。
- 测试：+6（渲染 4：说明替换命令 / 说明不额外开详情块 / 空说明回退命令 / 长说明按 48 字截断；签名 1；端到端 1：说明进入任务列并在后续快照保留）＋ 两条 streaming 断言补 `description`（含 PTC 内层）；全量 83 文件 / 1,634 用例、typecheck、build、privacy 全绿。

**English**: The background-job panel's task cell now shows the model's own one-line `description` of the creating call (the operator picked sample B, with the constraint that the full-command rule stays untouched) instead of the raw command; a job without one (a `workflow` already labels itself with its name) falls back to the label, and a blank label to the untitled mark. Both cells cap at 48 characters. The command's detail block is unchanged: it appears only when the table cannot carry the command (cut, or a multi-line script flattened), is printed below the table, and is delivered once per job (`detailJobIds`). The description lives on the CREATING CALL, not in the job record (the host `JobView` carries only `label`, which `bash`/`pwsh` set to the command), so it travels from the stored `tool/call` arguments through `noteDetached` into the roster row (PTC sub-calls read the dispatch arguments), and every later snapshot keeps showing it. `jobRosterSignature` now includes it. Six tests added, two streaming assertions extended; 83 files / 1,634 tests, typecheck, build and privacy gate green.

### 变更：步头的分阶段耗时按真实时间顺序排列（`📡 等待 → 🧠 思考 → ✍️ 回复 → 🔧 工具`）（`src/feishu-progress.ts`，2026-11-25）

- 使用者的意见：顺序应当按这一步真实发生的过程排，而不是按固定词表排。
- 实现：`ProgressStep` 新增 `phaseOrder`（各阶段**首次出现**的顺序，由阶段结算时记录），渲染按它输出；正在跑的阶段仍排最后。实际一步的顺序因此是 `📡 12.4s · 🧠 400ms · 🔧 2.1s` —— 一眼能看出「慢在等模型，不是慢在工具」。
- 没有历史顺序的 facts（手写/测试数据）回退到词表顺序，行为不变。
- 测试：新增「按真实时间线排序」用例并修正一条旧断言；全量 83 文件 / 1,628 用例、typecheck、build、privacy 全绿。

**English**: The per-phase step header now follows the step's REAL timeline instead of a fixed vocabulary order (operator's request, 2026-11-25). `ProgressStep` records `phaseOrder` (the first occurrence of each phase, appended when a phase is banked) and the renderer prints in that order, keeping the live phase last; a real step therefore reads `📡 12.4s · 🧠 400ms · 🔧 2.1s` — "slow waiting on the model, not on a tool" at a glance. Hand-built facts without history fall back to the vocabulary order. One test added, one assertion corrected; 83 files / 1,628 tests, typecheck, build and privacy gate green.

### 回退：上下文注入提示行恢复可读中文叫法（上一版照搬裸 `kind` 太生硬）（`src/injection-notice.ts` / `src/i18n.ts`，2026-11-25）

- 使用者的反馈：直接接官方行标题的「原生 kind」写法（`上下文注入 · plugin` / `skill-catalog` / `runtime-context` / `goal` / `user-approval`）很生硬，旧的可读叫法更好。
- **复查官方到底有哪些柔和说法**：`ui-chat` 的本地化里，注入相关的词只有两组——**行标题**「上下文注入 / 跨会话召回」，和**展开正文**里的 `message.context.*`：`已载入 / 已新增 / 已更新 / 已移除`（instructions）、`来自会话 {session}`（relay）、`替换目录` · `…还有 N 条`（catalog）、`取代先前的快照`（snapshot）、`保留 N 条 · 省略 M 条` · `已截断`（recall）。**`plugin` / `runtime-context` / `goal` / `user-approval` / `subagent-settled` 这些官方根本没有中文名，只有裸 `kind`。**
- 所以上一版的错误是「只照搬行标题 + 裸 kind 的规则」，把正文里的柔和词一起丢了。现回退到可读中文，并明确保留两处**官方柔和词**：指令动作（`（已载入/已新增/已更新/已移除）`）与 `来自会话 X`；行标题仍是官方的「上下文注入 / 跨会话召回」。
- 测试：回退后 `injection-notice` / 接线用例恢复全绿；全量 83 文件 / 1,627 用例、typecheck、build、privacy 全绿。

**English**: Reverted the previous "raw kind" wording — it read as stiff (`上下文注入 · plugin` / `skill-catalog` / `runtime-context` / `goal` / `user-approval`), and the operator preferred the readable Chinese names. Re-checking what the official UI actually localizes: `ui-chat` only has the **row title** (`上下文注入` / `跨会话召回`) and the **expanded body** phrases in `message.context.*` — `已载入 / 已新增 / 已更新 / 已移除` (instructions), `来自会话 {session}` (relay), `替换目录` / `…还有 N 条` (catalog), `取代先前的快照` (snapshot), `保留 N 条 · 省略 M 条` / `已截断` (recall). `plugin`, `runtime-context`, `goal`, `user-approval` and `subagent-settled` have NO localized name — only their kind. The previous change copied only the row-title + raw-kind rule and dropped the soft body words with it. The readable names are back, keeping the two official phrases (instruction actions and `来自会话 X`) and the official role titles. `injection-notice` and the wiring tests are green again; 83 files / 1,627 tests, typecheck, build and privacy gate green.

### 修复：紧凑模式下一堆空白「回复 · 第 N 步」步骤卡（`src/feishu-streaming.ts`，2026-11-25）

- **现场**：02:15 插件被热重载（我这边跑 `npm run build` 触发）后，聊天里出现一串**空白**的 `回复 · 第 504 轮 · 第 12/14/17/21 步` 卡片。
- **根因**：`stepHasVisibleContent()` 把「显示思考」算作步骤卡的可见内容。紧凑模式现在把思考放到**回合卡**的折叠面板里，而紧凑的步骤卡（`tight`）按设计**不渲染思考** ⇒ 每个只有思考、没文本的步骤都被判成「有内容可发」，发出去的却是一张空卡。
- **修法**：紧凑模式（`turnCard`）下思考**不再**计入步骤卡的可见内容；纯回答卡通过 `keepCompactReasoning` 保留思考不受影响。
- 测试：新增「紧凑模式只思考的步骤只发回合卡、且任何卡都不能空」回归用例；全量 83 文件 / 1,627 用例、typecheck、build、privacy 全绿。
- 另记：这次是**热重载**把半成品代码带上了线（02:15:38 `channel down` → 02:15:39 `apply() called` → 02:15:46 那一轮被打断并自动重发）。部署纪律仍是延迟重启，构建尽量放在回合结束后。

**English**: After a plugin hot-reload at 02:15 (triggered by `npm run build`), the chat filled with BLANK `回复 · turn N · step M` step cards. `stepHasVisibleContent()` counted "thinking is shown" as step-card content, but a compact (`tight`) step card deliberately renders no reasoning — the chain lives on the turn card's folded panel — so every thinking-only step qualified for a card and posted an empty one. Under `turnCard` the chain no longer counts as step-card content (the pure-answer card still keeps it through `keepCompactReasoning`). A regression test asserts that a thinking-only compact step posts only the turn card and that no card is left with an empty body. 83 files / 1,627 tests, typecheck, build and privacy gate green. Note: the live code was pulled in by the hot reload (02:15:38 `channel down` → 02:15:39 `apply()` → 02:15:46 the running turn was interrupted and auto-resent); deployment stays a delayed restart, and builds belong after a turn.

### 变更：紧凑卡步头保留「分阶段耗时」，深度思考与步骤摘要图标分开（`src/feishu-progress.ts` / `src/i18n.ts` / `src/feishu-streaming.ts`，2026-11-25）

- **分阶段耗时**（使用者在两版样板里选了 B）：步头不再是「一个总耗时」，而是**每个阶段各自的图标 + 耗时**，结束之后也保留：
  - 已结束：`▸ **[2]** · 🧠 900ms · ✍️ 2.1s · 🔧 300ms`
  - 运行中：`▸ **[3]** · 🧠 600ms · 🔧 工具调用中 · 2.4s…`（已结束阶段按 🧠→✍️→🔧→📡 顺序列出，正在跑的那个留在最后带自己的时钟）
  - 没有任何阶段数据的步（被中断在请求帧之前）退回旧形态（`▸ **[N]** · 5.4s`），不会印出 `0ms`。
- **实现**：`ProgressStep` 新增 `phaseMs`（各阶段累计毫秒）与 `phaseSince`（当前阶段起点），在阶段切换、工具开始/结束、`step/end`、`turn/end` 处以**事件时间**结算；渲染时把正在跑的阶段按 `now - phaseSince` 计入。步头格式改为单一入口 `turnCardStepDetail(step, detail)`（旧的三参数 `turnCardStep` 删除，避免两条路径漂移）。
- **图标区分**：深度思考（紧凑卡折叠面板、详细模式思考块、思考续卡）统一 **🐳**；步骤摘要（旁白）保持 **💬**。
- 测试：+2（分阶段步头、运行中的「已结算阶段 + 当前阶段时钟」）并同步 8 处旧断言；全量 83 文件 / 1,626 用例、typecheck、build、privacy 全绿。

**English**: The compact step header now prints **each phase's own duration** instead of one opaque total, and keeps it after the step finishes (the operator picked this shape from two samples): `▸ **[2]** · 🧠 900ms · ✍️ 2.1s · 🔧 300ms`; a running step shows its settled phases plus the live one with its own clock (`▸ **[3]** · 🧠 600ms · 🔧 工具调用中 · 2.4s…`). Settled phases print in run order (thinking → replying → tool → awaiting), the live one stays last. A step with no phase data at all (interrupted before any request frame) keeps the old total-only shape instead of printing `0ms`. Implementation: `ProgressStep.phaseMs` accumulates per-phase time and `phaseSince` marks the current phase's start; boundaries are banked with the EVENT's timestamp at phase changes, tool start/settle, `step/end` and `turn/end`, and the renderer counts the running phase as `now - phaseSince`. The header now has a single formatter, `turnCardStepDetail(step, detail)` (the old three-argument `turnCardStep` is gone so the two cannot drift). Icons are separated: the thinking chain (compact panel, detailed step card, continuation cards) uses **🐳**, the step summary keeps **💬**. Two tests added, eight old assertions updated; 83 files / 1,626 tests, typecheck, build and privacy gate green.

### 变更：紧凑卡的步头改成 `▸ **[N]**`（更短，且长回合不破相）（`src/i18n.ts`，2026-11-25）

- 使用者的选择：步号写成方括号形式。`▸ **第 3 步** · 8.6s` → `▸ **[3]** · 8.6s`（英文同样是 `**[3]**`），省两个字宽，30+ 步的回合也不会有圈号破相的问题；失败标记仍跟在后面（`▸ **[6]** · 22.3s · ❌ 失败`）。
- 测试：三条把步头写死的用例改为新形态；全量 83 文件 / 1,624 用例、typecheck、build、privacy 全绿。

**English**: The compact turn card's step header is now `▸ **[3]** · 8.6s` (was `▸ **第 3 步** · 8.6s`) — two characters shorter, and it does not break on turns with 30+ steps the way circled digits would; the failure suffix still follows (`▸ **[6]** · 22.3s · ❌ 失败`). Three tests that hard-coded the old header were updated; 83 files / 1,624 tests, typecheck, build and privacy gate green.

### 变更：紧凑卡的「深度思考」面板标题不再带步号（`src/i18n.ts` / `src/feishu-progress.ts`，2026-11-25）

- 使用者的判断：面板就贴在步头下面，再写一次「第 N 步」是重复信息、只占宽度。标题现在是固定的 `💬 **深度思考**`（英文 `💬 **Deep Thinking**`），每步一样。
- 测试：进度卡用例改为断言固定标题；全量 83 文件 / 1,624 用例、typecheck、build、privacy 全绿。

**English**: The folded panel that carries a step's thinking chain on the compact turn card no longer repeats the step number — it sits directly under the step's own header, so "第 N 步" was duplicate information that only cost width. The title is now the constant `💬 **深度思考**` (`💬 **Deep Thinking**`); the progress-card test asserts the fixed title. 83 files / 1,624 tests, typecheck, build and privacy gate green.

### 新增：紧凑回合卡里每步显示「深度思考」（折叠块，默认显示、可关）（`src/display-level.ts` / `src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/feishu-display.ts` / `src/commands*.ts` / `src/i18n.ts`，2026-11-25）

- **需求**：`compact` 模式下也能看到模型的思考内容，**默认折叠**，并且有开关（使用者 2026-11-25 提，样板确认后实施）。
- **位置按真实执行顺序**：一步之内先思考、后工具调用 ⇒ 折叠块放在**步头之后、该步工具行之前**（第一版样板把面板放在工具行后面，被使用者当场指出）。
- **开关**：`/display` 的「思考内容展示」在紧凑模式下也生效，只有**显示 / 隐藏**一档（显示即折叠，不提供平铺——紧凑卡没有独立步骤卡给它摊开）；隐藏时整卡与之前逐字一致、不多一个元素。`resolveDisplayPolicy` 不再在 compact 强制 `reasoning: 'off'`，只强制 `reasoningFold: true`。
- **数据流**：`assistant/message`（该步的思考已完整）→ `progressCards.stepReasoning()` 记到该步 facts → 渲染成真实 `collapsible_panel`（复用 `foldedPanel`：边框 + 底色 + 「▸ 点击展开」）。
- **两处防止重复/丢失**：① 紧凑模式的**答案卡不再渲染思考**（回合卡已经承载）；② 例外是**纯回答回合**——那张卡本身就是回合卡，所以 `turn/end` 重绘成答案时保留折叠块，否则读者刚看到的思考会在答案落地时消失。
- **长度与安全**：单步思考体 **≤ 4 KB UTF-8**（约 1300 汉字；卡片 JSON 约 30KB 上限、可见窗口最多 5 步），超出部分在面板尾部写「……其余 N 字已省略；切到「详细」模式可看完整思考」；正文先过 `neutralizeCardMarkdown`（关键坑 39：一个 `![alt](路径)` 会让整卡被拒）。详细模式的「思考续卡」**不再**在紧凑模式触发。
- **`/display` 文本报告**：紧凑模式下多一行说明「紧凑模式的思考块固定折叠」，`/display fold` 查询也会提示同一件事。
- 测试：+9 条（policy：compact 跟随开关且强制折叠；渲染：面板位于步头与工具行之间、开关关闭时不出现、4KB 截断与尾部提示、模型文本中和；接线：紧凑回合卡带面板、关闭时不带、答案卡不重复、纯回答卡保留面板）；全量 83 文件 / 1,624 用例、typecheck、build、privacy 全绿。

**English**: Under `compact` the turn card now shows each step's thinking chain in a **folded panel**, placed where it really happens — **between the step header and that step's tool rows** (the first sample had it after the rows; the operator corrected it). The panel is shown by default and the existing `/display` → "thinking" switch now applies to compact too, as a plain **show / hide** choice (no flat form: compact has no step card to unfold it on); hiding it leaves the card byte-for-byte as before. `resolveDisplayPolicy` stops forcing `reasoning: 'off'` in compact and forces `reasoningFold: true` instead. Data flow: `assistant/message` (the step's chain is complete) → `progressCards.stepReasoning()` → a real `collapsible_panel` via `foldedPanel()`. Two guards: the compact ANSWER card does not repeat the chain, except on a pure-answer turn where that card IS the turn card — it keeps the panel so the chain does not vanish when the answer lands. Size/safety: one step's body is capped at 4 KB UTF-8 (~1,300 CJK characters; the card JSON limit is ~30KB and up to five steps are visible) with a tail line pointing at the `detailed` level, and the text is neutralized (`neutralizeCardMarkdown`, 关键坑 39); the detailed mode's "thinking continued" overflow cards no longer fire in compact. `/display` also reports that compact always folds. Nine tests added; 83 files / 1,624 tests, typecheck, build and privacy gate green.

### 变更：`/status` 的飞书 API 计数不再显示额度分母（只统计本插件自己的调用）（`src/i18n.ts` / `src/index.ts` / `src/commands-i18n.ts` / `src/config.ts`，2026-11-24）

- 使用者的判断：这个计数器只统计**本插件**发出的调用，而应用的月度额度是**多个用途共用**的 —— 印成 `350.9K / 1M (35%)` 会被读成「预算已用掉 35%」，而真实占比我们并不知道。
- 改法：`/status` 那行改成 `**飞书 API（本插件计数）:** 本月 350.9K 次 · 今天 235.8K 次 · <按调用点拆分>`，**不出现分母和百分比**；命令运行时那条同文案（`formatApiUsageLine`）一并改掉，避免以后又冒出来。
- `apiQuotaPerMonth` 设置项**保留但不再参与任何渲染**，说明文字改为「仅留档，不再显示」。已在 profile 里配过 100 万也不会报错。
- 测试：`tests/status-card.spec.ts` 断言计数行存在、且卡片里不出现 `1M` 或 `(N%)`；全量 83 文件 / 1,615 用例、typecheck、build、privacy 全绿。

**English**: The `/status` API counter now renders `**Feishu API (this plugin):** 350.9K this month · 235.8K today · <breakdown>` with **no quota denominator and no percentage** — the counter only sees calls THIS plugin makes, while the app's monthly quota is shared with every other consumer, so "350.9K / 1M (35%)" read as a budget gauge it cannot know (operator's call, 2026-11-24). The same wording in `formatApiUsageLine` (the command-runtime path) was changed too so it cannot reappear. `apiQuotaPerMonth` is kept in the config schema but is no longer rendered anywhere ("kept for reference only"), so an existing value of 1,000,000 in the profile keeps validating. `tests/status-card.spec.ts` asserts the counter line exists and that neither `1M` nor a `(N%)` appears; 83 files / 1,615 tests, typecheck, build and privacy gate green.

### 修复：`/status` 卡片没有 API 用量计数（走的是另一条渲染路径）（`src/index.ts` / `src/i18n.ts`，2026-11-24）

- **现场**：使用者按我上一轮说的去 `/status` 看今日调用数，卡片里没有这一行。
- **根因**：`/status` 在 `executeSlashCommand` 里就被**直接接管**并渲染成卡片（`renderStatusCard`，带权限/繁忙模式/智能体状态这些更丰富的信息），命令运行时那条带 `apiUsage` 的 `handleStatusCommand`（`src/commands.ts` → `t.statusOutput(meta, apiUsage)`）**永远走不到**。所以计数只在「另一条死路径」里有。
- **修法**：`renderStatusCard` 增加一个可选的用量参数，在卡片末尾输出 `**飞书 API:** 本月 350.9K / 1M (35%) 次 · 今天 235.8K 次 · <按调用点拆分>`；数据由一个模块级单元（`setActiveApiUsage`，与 `setActiveCommandTranslations` 同款模式）从 `apply` 的计数器喂入，避免往 `executeSlashCommand` 已经 26 个的位置参数里再加一个。
- 测试：新增 `tests/status-card.spec.ts`（有用量时输出该行、无用量时不输出）；全量 83 文件 / 1,615 用例、typecheck、build、privacy 全绿。

**English**: `/status` never showed the Feishu call counter I had quoted. It is answered by `executeSlashCommand`, which repaints a richer card (`renderStatusCard`: permission, busy mode, agent state) and therefore never reaches the command-runtime `handleStatusCommand` that builds the counter line from `t.statusOutput(meta, apiUsage)`. `renderStatusCard` now takes an optional usage snapshot and appends `**Feishu API:** <month> / <quota> (<pct>) this month · <today> today · <per-call-site breakdown>`; the snapshot is fed through a module-level cell (`setActiveApiUsage`, the same pattern as `setActiveCommandTranslations`) so `executeSlashCommand`'s 26 positional parameters stay as they are. `tests/status-card.spec.ts` covers the line with and without usage; 83 files / 1,615 tests, typecheck, build and privacy gate green.

### 修复：被丢弃的卡片还在每 5 秒自我重绘（今天 API 用量暴涨的根因之一）（`src/feishu-progress.ts`，2026-11-24）

- **现象**：2026-11-24 12:40 启动日志 `feishu API calls this month: 350892 (today 235743)` —— 半天用掉 23.5 万次，而此前 20 天累计才约 6 万次。
- **取证**：插件自计数文件里 `update card instance` 占本月 **348,734 / 350,911（99.4%）**，而本月只创建过 **736 张卡**——平均一张卡被改写 474 次，这不可能是真实交互。原因是耗时刷新是一个**自我重排的 `setTimeout`**（每个 `elapsedRefreshSeconds` 一次），它自己持有卡片 entry 的引用；只要 entry 被从 `cards`/`closedSegments` 里「忘掉」而没有清计时器，这张卡就会在进程余下的**整个生命周期里持续自我重绘**（每 5 秒一次真正的飞书 API 调用），而屏幕上它看起来是一张静止的旧卡。
- **两条丢弃路径**（都不清计时器）：① `beginTurn()` 在上一回合没有收到 `turn/end`（回合被打断、自动重发）时直接 `cards.delete`/`closedSegments.delete`；② 回退步号自愈与 `finish()` 里 `turn === undefined` 的早退分支同样丢弃 entry。加上昨天已修的「打断分段被懒开卡清掉」那条（`9add12f`），三条路径共同造成孤儿计时器累积：按 18 万次 / 每孤儿每小时 720 次估算，旧进程里平均有 **~20 张卡**在空转。
- **修法**：新增 `dropEntry()`（清两个计时器 + `superseded` + 清 dirty），三处丢弃路径都先冻结再删表。
- **实测**（修好后同一进程内）：活跃回合约 **36 次/分**（一张实时卡 + 工具事件的正常刷新），空闲约 **1.6 次/分**；事故期的日均是 **~300 次/分**。
- 测试：新增两条回归用例（下一回合丢弃上一回合的卡后、十次刷新窗口内旧卡不再被写；回退步号丢弃的卡同样不再被写）；全量 82 文件 / 1,613 用例、typecheck、build、privacy 全绿。

**English**: The month's 350,911 Feishu calls were 99.4% `update card instance` (348,734) against only 736 cards created — 474 rewrites per card, which cannot be real interaction. The elapsed-time refresh is a self-rearming `setTimeout` that holds its own reference to the card entry, so forgetting an entry (dropping it from `cards`/`closedSegments` WITHOUT clearing the timer) leaves that card repainting itself every `elapsedRefreshSeconds` for the rest of the process — one real API call each time, while the card looks静止 to the operator. Three drop paths did exactly that: `beginTurn()` when the previous turn never got its `turn/end` (interrupted / auto-resent), the backwards-step self-heal, and `finish()`'s `turn === undefined` early return; together with yesterday's `9add12f` (closed segments dropped by the lazy opener) they accumulated orphaned tickers — roughly 20 cards spinning on average in the old process at 720 calls per orphan-hour. A new `dropEntry()` (both timers off, `superseded`, dirty cleared) is now used by all three paths. Measured in the fixed process: ~36 calls/min during an active turn, ~1.6/min idle, against ~300/min for the day's average. Two regression tests added; 82 files / 1,613 tests, typecheck, build and privacy gate green.

### 修复：问题卡超时/等待结束时不再刷成看不懂的灰色「已失效」卡（`src/feishu-questions.ts` / `src/i18n.ts`，2026-11-24）

- **现场**：2026-11-24 11:21:54 发到群里的问题卡（从 `run_code` 程序里调起的 `ask_user_question`），使用者没有作答；11:31:54 请求被中止，卡片被就地刷成通用灰色卡「⬆️ 此卡片已失效 / 请使用**最新的卡片**继续」——**下面根本没有新卡**，也一个字没提「超时」，使用者读成了故障而不是「你的作答窗口关了」。
- **取证**：会话日志 11:21:54 发卡；11:31:54 一条 `tool/ptc-dispatch` 里内层 `ask_user_question` 以 `UserQuestionError / ASK_ABORTED` 结束，**正好 600 秒**（外层程序 10 分钟执行预算到点 → 中止整段执行 → 连带中止这次提问）。所以中止原因可能是超时（工具/计时模式会带 `ASK_TIMED_OUT` / `TOOL_TIMEOUT`），也可能只是「这一轮结束了」——插件必须区分，不能一律写「超时」，也不能一律写「已失效」。
- **修法**：为「还在等作答、结果等待结束了」这一种卡片做专用形态（保留题干与全部选项、全部未选中、零按钮、说清发生了什么）：
  1. 中止原因带**超时分类**（`ASK_TIMED_OUT` / `TOOL_TIMEOUT` / `ETIMEDOUT`，沿 `cause` 链查找）→ 标题 `⏰ 问题已超时`（橙色），正文写明「等待作答的时间已到（已等了约 N 分钟），模型不再等了」；
  2. 不含超时分类的普通中止 → 标题 `⌛ 问题卡已失效`（灰色），正文写明「没有收到作答就结束了（时间到或这一轮已经结束）」；
  3. 两者都写明「**如果模型仍需要你的答案，它会再发一张新的问题卡**」，不再复用「请使用下方最新卡片」那句（中止后通常没有新卡）。
- **顺带修掉一处同源误导**：已作答的问题卡不再被中止流程刷成「未收到作答」的样子（那会抹掉操作者真的做过的决定）；只有**网页端赢下这次请求**时才把该卡覆盖成「✅ 已在网页端处理」，与原来的双面竞速语义一致。
- 测试：新增 4 个用例（超时分类 → `⏰ 问题已超时` 且保留题干/选项/无按钮；普通中止 → `⌛ 问题卡已失效` 且不出现旧文案；等待时长写成「约 10 分钟」；已作答的卡在普通中止时不被覆盖）；全量 82 文件 / 1,611 用例、typecheck、build、privacy 全绿。

**English**: A question card that timed out (or whose wait otherwise ended) used to be rewritten with the generic grey "⬆️ this card is stale / use the **newest card** below" notice — after an abort there usually IS no newer card, and nothing said the window had closed, so the operator read it as a fault. On 2026-11-24 11:21:54 a question card posted from inside a `run_code` program went unanswered; at 11:31:54 the request was aborted and the card turned grey. The session log shows the inner `ask_user_question` ending with `UserQuestionError / ASK_ABORTED` exactly 600 s after the card went out — the PTC program's 10-minute execution budget expired and took the question with it. A timeout can therefore be provable (`ASK_TIMED_OUT` from the timed wait, `TOOL_TIMEOUT` from the tool-call timeout guard) or not (a plain turn/request abort), and the plugin must not claim either one blindly. The card that was still WAITING when the wait ended now gets its own shape, keeping the question and all its options (unmarked) with no buttons: `⏰ Question timed out` (orange) when the abort carries a timeout classification along its `cause` chain, otherwise `⌛ Question card expired` (grey); both say how long it waited and that the model will post a new card if the answer is still needed. Answered question cards are no longer repainted as "no answer arrived" by an abort — only a Web-UI win overwrites them with `✅ Handled in the Web UI`, matching the existing two-surface race semantics. Four tests added; 82 files / 1,611 tests, typecheck, build and privacy gate green.

### 修复：排查上一轮修复时发现的三个隐藏问题（被「打断」的旧卡永远停在「进行中」/ 看门狗可能被永久静音 / 空闲时误判半开）（`src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/runtime.ts`，2026-11-23）

- **① 被「打断」分段的旧卡永远停在「进行中」**（真机可复现，回归用例先红后绿）：`compact` 回合里只要有别的消息插进来（问题卡、待办卡、steer 通知……），该段卡片就被冻结，下一件真事要开新卡；而「懒开卡」钩子问的是 `isOpen()`——打断后它同样是 `false`，于是**下一个事件会把 `beginTurn()` 再跑一次**：`closedSegments` 被清空（冻结的卡再也拿不到回合结局，标题一直是运行态，而且它的耗时刷新定时器还在每 5 秒重写这张卡）、`turns.facts` 被清空（`endSegment` 特意保留的「仍在跑的那一步」从新卡里消失）。
  修法：进度模块新增 `hasTurn()`（这一回合**是否开始过**），懒开卡改问它，`isOpen()` 只留给真正判「卡还能不能写」的地方。
- **② 半开看门狗可能被永久静音**：`turnSeen` 原来在 `turn/end` 分支**末尾**才清零，该分支里任何一行抛出（建卡、切分正文）都会被外层 catch 吞掉，于是这个会话的 `turnSeen` 永远是 `true`，`hasActiveTurn()` 恒真 ⇒ 半开自愈对这个进程彻底失效。修法：进入 `turn/end` 分支**第一件事**就清零；并给否决权加有效期 `TURN_ACTIVE_STALE_MS`（30 分钟无任何会话事件即视为「这一回合其实已经不在跑」，把 `turn/end` 丢失/宿主卡死的极端情况也覆盖）。
- **③ 空闲时误判半开并重建通道**：2026-11-23 20:47:05 日志 `inbound silent for 306s while outbound was active; rebuilding the channel` —— 但当时只是「回完话后没人再说话」（最后一次出站在用户消息后 48 秒，之后静默 5 分钟），通道完全健康。修法：出站活动必须**落在静默区间内部**（最后一次出站距静默起点 ≥ 静默窗口的一半）才算半开签名——真半开时机器人会连续几分钟继续外发（卡片更新、耗时刷新）而收不到任何回执；「回完就安静」不再触发。
- 测试：新增 5 个回归用例（打断后旧卡必须拿到结局且新段保留在跑步；`hasTurn` 与 `isOpen` 在打断后的差异；30 分钟无事件后 `hasActiveTurn` 转假；「回完就安静」不重建、「静默期内持续外发」重建）；全量 82 文件 / 1,607 用例、typecheck、build、privacy 全绿。

**English**: Three hidden defects found while verifying the previous fixes. (1) A segment closed by an interruption never got the turn's outcome: the "open the turn card lazily" hook asked `isOpen()`, which is also false right after an interruption closed the segment, so the next event ran `beginTurn()` again mid-turn — dropping the closed card's outcome (it kept a running title and its 5 s refresh timer, so it kept rewriting itself) and wiping the facts `endSegment` deliberately keeps, so the new segment lost the step that was still running. The progress module now exposes `hasTurn()` ("did this turn begin?"), which is what the lazy opener asks; `isOpen()` stays where "can this card still be written?" is the real question. (2) The half-open watchdog could be silenced forever: `turnSeen` was cleared only at the END of the `turn/end` branch, so anything throwing in between (card building, text splitting) hit the handler's outer catch and left `turnSeen` true for the rest of the process, making `hasActiveTurn()` permanently true. It is now cleared first thing in the branch, and the veto expires after `TURN_ACTIVE_STALE_MS` (30 minutes without any session event) so a lost `turn/end` or a host-side hang cannot hide a dead inbound socket. (3) The detector rebuilt a healthy channel at 2026-11-23 20:47:05 (`inbound silent for 306s while outbound was active`) when the bot had simply answered and been left alone: the last card went out 48 s after the user's message and the chat was quiet for five minutes. Outbound activity must now fall INSIDE the silence (last outbound at least halfway into it) to count as the half-open signature — a real half-open keeps writing cards for minutes while nothing comes back, while "replied, then idle" no longer fires. Five regression cases added; 82 files / 1,607 tests, typecheck, build and privacy gate green.

### 修复：半开自愈不能在回合运行中重建（否则回合被当成中断并自动重发，卡片分裂/编号跳变）（`src/feishu-streaming.ts` / `src/index.ts`，2026-11-23）

- **现场**（2026-11-23 20:02:52）：`inbound silent for 321s while outbound was active; rebuilding the channel` —— 半开检测在一个**正在跑的回合**里触发。回合运行期间用户当然不会发消息，"入站静默"是常态而不是故障。
- **后果链**：重建通道 → 该回合被记为「插件卸载打断」→ 留下 pending turn → 重连后**自动重发**同一条用户消息 → 同一回合出现第二、第三张过程卡（19:58、20:03、20:06 三张），步骤编号看起来「第 1 步之后跳到第 25 步」（使用者截图 2026-11-23 20:12：35 步的回合，卡片却从第 1 步接到第 25 步）。
- **修法**：streaming 模块暴露 `hasActiveTurn()`（有 `turn/start` 未 `turn/end` 即真）；半开检测器在**有活跃回合时直接跳过**，等回合结束、真正空闲 5 分钟后再判断。配合前两条修复（`turn/start` 无条件重置进度事实、回退步号视为新回合），卡片不会再跨回合混写。
- 测试：新增 `hasActiveTurn` 的 turn/start→true、turn/end→false 用例；全量 82 文件 / 1,602 用例、typecheck、build、privacy 全绿。

**English**: The half-open watchdog fired at 2026-11-23 20:02:52 inside a RUNNING turn (`inbound silent for 321s while outbound was active`). Inbound silence during a turn is normal — the user is waiting — and rebuilding the channel then tears the turn down: it is recorded as "interrupted by the plugin unloading", a pending turn is left behind, and the next start auto-resends the same message. That turn then grew three cards (19:58, 20:03, 20:06) and the numbers read as "step 1" followed by "step 25" on one compact card (operator's screenshot at 20:12 of a 35-step turn). The streaming module now exposes `hasActiveTurn()` (a `turn/start` without its `turn/end`), and the watchdog skips the rebuild entirely while a turn is active, only judging after the turn ends and the channel has genuinely been idle for five minutes. Together with the two earlier fixes (unconditional progress reset at `turn/start`; a backwards step number treated as a new turn) a compact card can no longer mix two turns. A `hasActiveTurn` case was added; 82 files / 1,602 tests, typecheck, build and privacy gate green.

### 修复：紧凑卡把「上一回合的步骤」与「新回合第 1 步」混在同一张卡（`src/feishu-streaming.ts` / `src/feishu-progress.ts`，2026-11-23）

- **现象**：紧凑模式下，卡片上「第 11 步」之后出现了「第 1 步」——两回合的步骤编号进了同一张卡。
- **根因**：回合进度事实（`progressCards.beginTurn`）只在 `turn/start` 时且**当前模式为紧凑**才重置。若某回合以「详细」开始（`turnCard=false`，不重置），之后在回合中途切回「紧凑」，该回合的 `step/start` 就会拿**上一个紧凑回合残留的 facts 和卡片**继续写：上一回合的 11 步 + 本回合第 1 步 → 同卡混号。会话日志证实 `step/start` 的编号本身是**回合内**的（两个会话共 517 个回合的首步全部为 1），所以问题在事实残留，不在编号来源。
- **两处修复**：
  1. `turn/start` **无条件**重置回合进度事实（不再依赖当时的显示模式）——显示模式是实时读的，回合中途切换不能继承上一回合的步骤；
  2. 渲染层兜底：`stepStarted` 收到**回退**的步号（≤ 上一步）即视为新回合，清空 facts、丢弃旧卡并开新卡，同时打日志 `[progress] step went backwards in one card: N -> M …` 留证。
- 测试：新增「同卡出现回退步号时只保留新回合步骤」的回归用例；全量 82 文件 / 1,601 用例、typecheck、build、privacy 全绿。

**English**: On the compact card, "step 11" was followed by "step 1": two turns' numbering ended up in one card. Root cause: the turn-progress facts were reset at `turn/start` only while the mode was compact. A turn that STARTED in detailed mode (no reset) and switched back to compact mid-flight appended its own `step/start` events to the previous compact turn's facts and card — eleven steps plus the new turn's first one. Session logs confirm `step/start` numbers are per-turn (all 517 turns across both sessions start at step 1), so the numbering source is fine and the defect is the stale state. Two fixes: `turn/start` now resets the progress facts unconditionally (the display mode is read live, so a mid-turn switch must never inherit the previous turn's steps), and the renderer guards itself — a step number that does not move forward is treated as a new turn: stale facts are cleared, the old card is dropped and a fresh one opened, with `[progress] step went backwards in one card: N -> M …` in the journal as evidence. A regression case covers the mixed-numbering shape; 82 files / 1,601 tests, typecheck, build and privacy gate green.

### 修复：半开自愈重建时把消息处理器顶掉（活性信号改为单订阅者喂）+ 启动后误判（`src/channel.ts` / `src/index.ts` / `src/runtime.ts`，2026-11-20）

- **根因**：SDK 的 channel 每个事件只保留**一个** handler，后注册的 `channel.on('message')` 是**替换**而不是追加。半开自愈在 19:26:29 重建通道后，`onChannelChange` 里为喂活性时间戳又订阅了一次，把 `handleInbound` 顶掉——通道 `channel up` 但消息再也没人处理；日志留下两条 `[sdk warn] handler for "message" is being overwritten`。
- **修法**：不再新增订阅。活性信号改由**已有单订阅者**喂：`bridge.noteInboundActivity?.()` 在 `handleInbound` 开头调用，卡片点击在已有的 `onCardAction` 处理器里更新时间戳；`onChannelChange` 里那两行订阅删除，并留注释写明"SAM 只保留一个 handler，二次订阅=替换"以防再犯。产物里 `on('message')` 从 2 处降到 1 处。
- **顺带修一个我引入的误判**：新进程 19:26:35 `channel up` 后，19:27:34 就触发了重建——因为「本进程从未收到入站」被当成"静默 5 分钟"。判定现在以 `max(最后入站, 连接建立时刻)` 为静默起点：刚连上的 socket 不会被判半开，连接超过 5 分钟仍无入站才判定。
- **正面确认**：自愈本身有效——旧进程 19:26:29 打印 `inbound silent for 338s while outbound was active; rebuilding the channel (half-open socket)`，确实识别出了 5.6 分钟无入站并主动重建。
- 测试：新增「刚连上不得重建 / 连接超过静默窗口则可重建」用例；全量 82 文件 / 1,600 用例、typecheck、build、privacy 全绿。

**English**: The SDK's channel keeps exactly ONE handler per event, and a later `channel.on('message')` REPLACES the earlier one instead of adding to it. The half-open self-heal rebuilt the channel at 19:26:29 and then `onChannelChange` subscribed again just to feed the liveness timestamp — displacing `handleInbound`, so the channel said `channel up` while no message was ever processed again (two `[sdk warn] handler for "message" is being overwritten` lines). Liveness is now fed from the EXISTING single subscribers: `bridge.noteInboundActivity?.()` at the top of `handleInbound`, and the timestamp update inside the existing `onCardAction` handler; the extra subscriptions were removed with a comment explaining the replacement semantics, so the built artifact carries one `on('message')` instead of two. A mis-judgement of mine was fixed in the same change: the fresh process came up at 19:26:35 and the detector fired at 19:27:34 because "never received anything yet" was read as "silent for five minutes" — the silence clock now starts at the latest of the last inbound event and the connection's own start, so a socket seconds old is never judged half-open, while one older than the silence window with no inbound still is. The self-heal itself was confirmed working: the old process logged `inbound silent for 338s while outbound was active`, realising 5.6 minutes without inbound. Tests: fresh-connection and old-connection cases added; 82 files / 1,600 tests, typecheck, build and privacy gate green.

### 修复：半开连接（连接假活）导致飞书入站静默，插件现在自愈（`src/runtime.ts` / `src/index.ts`，2026-11-20）

- **现场**（2026-11-20 18:28:45 `channel up` 之后）：`ss -tnp` 三条 ESTABLISHED、进程正常、`curl open.feishu.cn` 410ms 可达、journal **零输出**——TCP 没断、SDK 没察觉，但飞书不再投递任何事件。典型半开（half-open）socket：只代理 TCP 的 fake-ip 透明代理静默掐流、不发 FIN/RST。
- **为什么 SDK 看门狗不管用**：`wsConfig.pingTimeout` 的看门狗只在我们**发出 ping 之后**才武装，而半开时正是服务端不再推帧；它还会被任何入站帧（含 pong）清掉。⇒ 必须由插件自己判定。
- **自愈判据**（`halfOpenRebuildDue`，纯函数、可单测）：最近 **10 分钟内有出站活动**（有人在用）**且**入站已静默 **≥ 5 分钟** **且**距上次重建 **≥ 15 分钟**（冷却）⇒ 判定半开。这样空闲的夜晚不会被误判成故障。
- **动作**：`LarkRuntime.restartChannel(reason)` 丢弃当前 channel（`reconcile()` 会因配置指纹不变而短路，这里刻意绕过），重新走完整握手，journal 打 `dsh-feishu: rebuilding the channel: …`。检测器每 60 秒检查一次，入站时间戳由 `channel.on('message' | 'cardAction')` 维护，出站时间戳由 `withLinkTimeout` 的统一观察者维护。
- 另：启动握手超时 **15s → 8s**、重试退避首两档 **5s/10s → 2s/5s**（同一起因的启动期抖动，最坏恢复 ~50s → ~20s）。
- 测试：新增 `halfOpenRebuildDue` 五条判定与 `restartChannel` 强制重建用例；全量 82 文件 / 1,599 用例、typecheck、build、privacy 全绿。

**English**: The plugin now heals a half-open socket by itself. On 2026-11-20, after `channel up` at 18:28:45, `ss` showed three ESTABLISHED sockets, the process and `curl` were fine, and the journal was silent — the TCP connection had not dropped and the SDK saw nothing, yet Feishu stopped delivering events (the classic shape when a TCP-only transparent proxy silently cuts the stream without FIN/RST). The SDK's `pingTimeout` watchdog cannot help: it only arms after WE send a ping (the quiet side is the server) and any inbound frame clears it. The plugin therefore judges for itself: outbound activity within the last 10 minutes (someone is engaged) AND inbound silent for at least 5 minutes AND no rebuild in the last 15 minutes (cooldown) — a pure function, `halfOpenRebuildDue`, so an idle night is never mistaken for a fault. When due, `LarkRuntime.restartChannel(reason)` drops the current channel (deliberately bypassing `reconcile()`'s unchanged-fingerprint short-circuit) and runs a fresh handshake, logging `rebuilding the channel: …`; a 60 s timer checks, with inbound stamps from `channel.on('message' | 'cardAction')` and outbound stamps from the shared `withLinkTimeout` observer. The boot-time handshake timeout also went 15 s → 8 s and the first two backoff slots 5 s/10 s → 2 s/5 s (worst-case recovery ~50 s → ~20 s). Five `halfOpenRebuildDue` cases plus a forced-rebuild case were added; 82 files / 1,599 tests, typecheck, build and privacy gate green.

### 修复：启动时飞书长连接握手超时导致的「无响应窗口」被拉长（`src/channel.ts` / `src/runtime.ts`，2026-11-20）

- **现场**（2026-11-20 18:27 重启）：插件 `apply()` 正常，但 WebSocket 握手超时 `WebSocket handshake did not complete within 15000ms`，退避重试 5s / 10s，第三次才成功——`18:28:45 channel up`，`channel start recovered after 2 failed attempt(s)`。这段时间里飞书完全无响应，使用者感知为「插件没起来」。
- **两处收紧**：握手超时 **15s → 8s**（一次失败的等待直接减半），重试退避首两档 **5s/10s → 2s/5s**（启动期的抖动通常一两秒就过去）；最坏恢复时间从约 50 秒降到约 20 秒内。后续档位保持指数增长（10/20/40/80/160/300s），真断网时仍是稳定退避。
- 测试：`runtime.spec` 全部通过（用常量推导时序，不硬编码毫秒）；全量 82 文件 / 1,593 用例、typecheck、build、privacy 全绿。

**English**: On the 2026-11-20 18:27 restart the plugin applied fine but its Feishu WebSocket handshake timed out (`handshake did not complete within 15000ms`); the 5 s / 10 s backoff meant the third attempt only connected at 18:28:45 (`channel start recovered after 2 failed attempt(s)`), and Feishu stayed silent in between — which reads as "the plugin never came up". The handshake timeout is now 8 s instead of 15 s, and the first two backoff slots are 2 s / 5 s instead of 5 s / 10 s, cutting the worst-case recovery from ~50 s to under ~20 s while keeping the exponential shape (10/20/40/80/160/300 s) for real outages. `runtime.spec` passes unchanged (it derives timings from the constants); 82 files / 1,593 tests, typecheck, build and privacy gate green.

### 变更：`/display` 卡片重排可读性 +「工具明细」改名 + 去掉「只报计数」（`src/feishu-display.ts` / `src/i18n.ts` / `src/display-level.ts` / `src/config.ts` / `src/commands.ts` / `src/client/*`，2026-11-20）

- **原问题**：小节标题只有一两个词（「思考」「工具明细」），看不出它控制什么；选中态用灰色 `disabled` 又难判读。
- **新卡片**：每个小节都是「标题 + 一行说明」，选项统一为「按钮组 + `✓` 标记当前值 + 蓝色高亮（可点、重复点无操作）」：
  - **模式**：紧凑 / 详细（说明两种卡片拓扑）；
  - **思考内容展示**：显示 / 隐藏，折叠 / 平铺（说明默认折叠、点开为全文）；
  - **工具调用展示**（原「工具明细」）：关 / 一行摘要 / 完整；
  - **工具输出**：截断 / 不截断；
  - **参数与结果**：四个按钮（`参数·显示/隐藏`、`结果·显示/隐藏`），仅在「完整」时可改；
  - **截断长度（字）**、**工具行（紧凑模式）**、**耗时刷新（秒）**同样带说明。
- **删掉「只报计数」**：`ToolDetail` 由四值改为 `off | summary | full`——「只报数量」对读者没有意义（看不到是哪个工具、做了什么）。配置值 `count` 若已写入会按「未知值」回退到默认；命令改为 `/display tools off|summary|full`，Web GUI 设置页同步为三选项。
- 测试：卡片用例按「显示/隐藏双按钮 + `✓` 标记」重写，客户端/命令用例同步三选项；全量 82 文件 / 1,593 用例、typecheck、build、privacy 全绿。

**English**: The `/display` card was re-laid-out for readability: every section now has a heading plus one line explaining what it controls, and each choice is a button group where the current value carries a `✓` and the blue highlight (clickable; re-clicking it is a no-op). Sections: mode (compact / detailed), thinking content (show/hide, folded/flat), **tool calls** (renamed from "tool detail": off / one line / full), tool output (truncated / untruncated), arguments and results, truncation lengths, the compact tool row, and the refresh interval. The "counts only" choice was removed — `ToolDetail` is now `off | summary | full` because a bare call count tells the reader nothing about which tool ran or what it did; a stored `count` falls back to the default, `/display tools off|summary|full` and the Web GUI settings page follow. Card tests were rewritten for the show/hide pairs and the `✓` marker; 82 files / 1,593 tests, typecheck, build and privacy gate green.

### 修复：`/display` 卡选中态改回蓝色高亮；切不动选项的 HMR 事务问题（`src/feishu-display.ts` / `src/index.ts`，2026-11-20）

- **选中态**：去掉所有选中按钮的 `disabled`（那层灰是使用者明确否掉的），恢复成「选中 = `primary` 蓝色高亮、仍然可点」；点自己变成**幂等无操作**（每个选项都先与当前设置比较，相同就直接返回，不写设置也不重绘）。
- **切不动的根因**：设置写入走 config editor，而它把自己包在 `hmr.runExclusive` 里（写 settings.yaml 后要 reconcile profile，插件会热重载）。卡片点击如果落在那次 reconcile 还没结束的窗口里，就会被拒：`HMR transactions cannot be nested`。日志取证（2026-11-20 14:23）：`summary` 成功、8 秒后 `full` 连续两次失败，错误文本一致。
- **修法**：`/display` 的所有设置写入统一走 `writeDisplaySetting()`——对这条错误做退避重试（300 / 600 / 1200 / 2400ms，每次重试都重新读 `currentRevision()`），事务结束后写入照常成功；其它错误照旧上抛并记录。
- 测试：卡片用例改为断言「选中 = primary 且未禁用」，点击幂等由选项比较覆盖；全量 82 文件 / 1,594 用例、typecheck、build、privacy 全绿。

**English**: The `/display` card's selected state is blue (`primary`) again and no longer greyed out with `disabled` — that grey layer is exactly what the operator rejected. Clicking the already-selected choice is a no-op: every option compares with the current setting first and returns without writing or repainting. The "cannot switch to full" bug had a concrete cause: setting writes go through the config editor, which wraps itself in `hmr.runExclusive` (it reconciles the profile after writing settings.yaml, hot-reloading the plugin). A card tap landing inside that reconciliation window is rejected with `HMR transactions cannot be nested`; the journal shows `summary` succeeding and `full` failing twice, eight seconds apart, with that exact message. Every `/display` write now goes through `writeDisplaySetting()`, which retries that specific error with backoff (300 / 600 / 1200 / 2400 ms, re-reading `currentRevision()` each time) so the write lands once the transaction finishes; other errors still propagate and are logged. Card tests assert primary-and-not-disabled; 82 files / 1,594 tests, typecheck, build and privacy gate green.

### 移除：流式推送（思考预览整块拿掉，改为整卡呈现）（`src/feishu-streaming.ts` / `src/index.ts` / `src/display-level.ts` / `src/config.ts` / `src/feishu-display.ts` / `src/commands.ts` / `src/i18n.ts` / `src/client/*`，2026-11-20）

- **结论**：飞书卡片这条链路对读者是伪流式（整段替换 + 客户端打字动画），且卡片一更新客户端就把会话滚到底部、读者只能看到末尾；10ms/字 与直出的观感差别很小，20ms 才有逐字感但 945 字要 19 秒。**不值得**，全部改回整卡。
- **删除**：`reasoningPreview` 设置与 `/display preview` 命令、`streamCardElement` / `closeCardStreaming` 通道方法、思考期状态行与元素级推送、结算等待、`reasoningPreviewChars`（思考块不是截断的，不再有「预览长度」）；
- **保留**：思考块「全文 + 折叠面板（超 20 KB 走续卡）」、最终回答整卡直出、`/display` 的「模式 / 思考内容 / 折叠 / 工具明细 / 工具输出 / 参数与结果 / 两个截断长度 / 紧凑工具行 / 刷新间隔」；
- **记录**：新增 [docs/feishu-streaming-experiments.md](./docs/feishu-streaming-experiments.md)，完整记下平台语义（前缀规则、无追加接口）、参数边界（`print_frequency_ms ≥ 1`、`print_step ≥ 1`、二者必须同给、策略只有 `fast|delay`、违规 `11311`）、五组节奏试验与回答卡单次推送试验的实测结果，以及「以后还想做先回答三个问题」；
- 测试：删除预览相关用例与断言，全量 82 文件 / 1,594 用例、typecheck、build、privacy 全绿。

**English**: Streaming was removed entirely. Feishu cards are pseudo-streaming for the reader (full-content replacement plus a client-side typewriter animation), every update scrolls the chat to the card's bottom so the reader only sees the tail, 10 ms/char is barely distinguishable from a direct render, and 20 ms/char needs 19 s for 945 characters. The `reasoningPreview` setting, `/display preview`, the `streamCardElement` / `closeCardStreaming` channel methods, the thinking-preview status line and element pushes, the settle wait and `reasoningPreviewChars` were all deleted. The folded full-text thinking block, the whole-card answer and the rest of the `/display` card stay. A new `docs/feishu-streaming-experiments.md` records the platform semantics (prefix rule, no append API), the measured parameter bounds (`print_frequency_ms >= 1`, `print_step >= 1`, both required, `fast|delay`, `11311` on violations), the five pacing experiments and the answer-card single-push runs, plus the three questions to answer before trying again. 82 files / 1,594 tests, typecheck, build and privacy gate green.

### 修复：快模型下预览「没流完就被刷掉」（`src/feishu-streaming.ts`，2026-11-20）

- **现象**：模型思考很快（1–2 秒）时，预览的打字机动画还没播完，卡片就被结算内容替换掉了，观感像闪一下消失。
- **三个改动**：
  1. **首次推送提前到 800ms**（稳态仍是 1.5 秒/次）：快模型也能看到一段完整的动画，而不是等到结算都没推过一次；
  2. **太短不推**：正文不足 60 字不推送——四个字的闪现不如不闪，直接进结算状态；
  3. **结算等动画播完**：`assistant/message` / `step/end` 到达时，按「上次推送字数 × 30ms/字」估算剩余播放时间（上限 1.2 秒）再关流式并重写卡片，不再把正在播放的动画打断。
- 结算等待是**每步一次**（`previewSettle` 记忆化），消息分支与空步分支共用同一个 promise，不会重复等待或重复重写。
- 测试：预览用例改为断言首次推送的门槛、追加语义与「等动画播完再关闭」；全量 82 文件 / 1,595 用例、typecheck、build、privacy 全绿。

**English**: With a fast model the thinking preview could be replaced before its typewriter animation finished, reading as a flash that disappears. Three changes: (1) the FIRST push now goes out after 800 ms instead of the steady 1.5 s cadence, so a quick think still shows one complete animation; (2) very short reasoning is not pushed at all (under 60 characters) — a four-character flash is worse than none; (3) settling waits for the last animation out (estimated as pushed characters × 30 ms/char, capped at 1.2 s) before closing streaming mode and rewriting the card, so a playing animation is never cut off. The wait is memoized per step (`previewSettle`) and shared by the message branch and the empty-step branch, so nothing waits or rewrites twice. Covered by an updated preview test (first-push threshold, append semantics, close-after-animation); 82 files / 1,595 tests, typecheck, build and privacy gate green.

### 修复：思考期预览不再闪烁（状态行上移 + 只追加 + 结束折叠）（`src/feishu-streaming.ts`，2026-11-20）

- **现象**：预览每 1.5 秒推送一次，卡片高度会跳；而且「🧠 正在思考中…」跟在正文末尾，文字一长它就往下跑，观感很粗糙（使用者 2026-11-20 反馈）。
- **三个原因分别修掉**：
  1. **状态行**改成独立元素、固定放在正文**上方**，且**只渲染不推送**——正文增长时它不动；
  2. 预览正文由「滑动尾部窗口」改为**只追加**（附录式），高度只增不减；超过 **3,000 字**后冻结（最终折叠面板里是全文，继续推只是白花额度）；
  3. 思考结束（`assistant/message` / `step/end`）→ 停推、`card.settings` 关流式、整卡重写为**折叠面板 + 全文**（超 20 KB 走思考续卡）——只有这一次明显的收起，而不是每次推送都变高度。
- 预览从此**不取尾巴、不截断**：显示的是从头累积的完整思考（前 3,000 字），不再是「最后 200 字」的片段。
- 关掉仍然零成本：`/display preview off` 后不再有任何流式请求，只留状态行。
- 测试：预览用例改为断言「内容只含追加文本、状态行在卡上、第二次增量把文本接在后面」；全量 82 文件 / 1,595 用例、typecheck、build、privacy 全绿。

**English**: The live thinking preview no longer makes the card jump every 1.5 s. Three causes, fixed separately: (1) the "🧠 正在思考中…" status is now its own element ABOVE the body and is never pushed, so it does not slide down as the text grows; (2) the preview body switched from a sliding tail window to APPEND-ONLY accumulation, so the card only ever grows; it freezes at 3,000 characters (the settled panel carries the whole chain, so more pushes would only spend quota); (3) when thinking ends (`assistant/message` / `step/end`) the pushes stop, streaming mode closes and the card is rewritten as the folded panel with the full chain (20 KB continuation cards beyond that) — one visible collapse instead of a height change on every push. The preview no longer shows a truncated tail: it shows the thinking from the start, up to the freeze point, and the folded block has everything. Turning it off (`/display preview off`) still costs zero streaming calls and leaves only the status line. Covered by an updated preview test (append-only content, status line on the card, second delta appended); 82 files / 1,595 tests, typecheck, build and privacy gate green.

### 变更：模式改名「紧凑 / 详细」，设置页换成模式 + 工具两项（`i18n` / `client`，2026-11-20）

- **改名**：`compact` 的中文名由「简洁」改为**「紧凑」**——它描述的是「步骤合并成一张过程卡」，不是「内容更少」；`detailed` 仍是「详细」（每步一张步骤卡）。命令、`/display` 卡、Web GUI 设置页三处口径统一。
- **Web GUI 设置页对齐新模型**：原来那个「四档」下拉换成**模式**（紧凑 / 详细）+ **工具明细**（关 / 只报计数 / 一行摘要 / 完整）+ **工具输出不截断**开关；深度思考、工具调用、参数、结果四个开关与三个长度设置保持不变。旧档位名（`standard` / `verbose` / `expanded`）在页面上显示为对应的模式。
- 提示文案同步：长度上限的说明不再引用已删除的档位，改说「不截断时最多 4 倍」。
- 测试：客户端设置页用例改为断言两模式 + 工具明细 + 不截断开关；全量 82 文件 / 1,595 用例、typecheck、build（含 `client/client.js`）、privacy 全绿。

**English**: The `compact` mode is now called "紧凑" (tight) in Chinese instead of "简洁" (simple) — it describes merging the turn's steps onto ONE progress card, not showing less. `detailed` keeps its name (one card per step). The plugin command, the `/display` card and the Web GUI settings page now agree. The settings page replaced its old four-level dropdown with **mode** (compact / detailed) + **tool detail** (off / counts / one line / full) + an **untruncated tool output** switch; the thinking, tool-call, argument, result switches and the three length settings are unchanged, and legacy level names render as the mode they map onto. Length hints no longer mention the retired levels ("up to 4x when untruncated"). Covered by updated client-page tests; 82 files / 1,595 tests, typecheck, build (including `client/client.js`) and privacy gate green.

### 变更：去掉预设，新增截断长度设置（`display-level` / `config` / `commands` / `feishu-display` / `i18n`，2026-11-20）

- **预设整个移除**：它和模式行重复（卡上会出现两个「详细」），比直接摆开关更乱。现在卡上只有：**模式**（简洁 / 详细，决定卡片拓扑）、**思考**（内容 / 折叠 / 预览）、**工具明细**（关 / 只报计数 / 一行摘要 / 完整）、**工具输出**（截断 / 不截断）、参数与结果的开关（工具明细为「完整」时才出现）、以及下面三类长度。
- **旧档位名只作为迁移读法**：`standard` 曾被读成「一行摘要」、`verbose` 曾被读成「不截断」；升级时若对应开关从未存过就沿用该历史默认，不写回、不再出现在任何界面。`/display standard|verbose` 会明确报「旧档位已移除」并指向新命令。
- **新增截断长度设置**：`/display length reasoning|args|result <字数>`（越界按 `PREVIEW_CHARS` 夹取），卡上三行离散选项（思考 200/500/1000/2000、参数 500/1000/2000/4000、结果 500/1000/1500/3000），底层仍是 `reasoningPreviewChars` / `argsPreviewChars` / `resultPreviewChars`。
- **`/display` 无参报告**：模式、思考折叠/预览、工具行样式、工具明细、工具输出、三类长度、刷新间隔。
- **`DisplayControl` 接口**：`getPreset` / `applyPreset` / `getOutputChoice` / `setOutputChoice` 移除，新增 `getOutputFull` / `setOutputFull` / `getPreviewChars` / `setPreviewChars`；`toolDetail` 不再有 `auto` 取值。
- 测试：display-level 设置解析、命令（模式 / 工具明细 / 输出 / 长度 / 旧预设报错）与卡片布局用例全部按新模型重写；全量 82 文件 / 1,595 用例、typecheck、build、privacy 全绿。

**English**: The presets are gone — they duplicated the mode row (the card showed two "detailed" entries) and read as more confusing than the switches themselves. The card now carries only: mode (compact / detailed, which decides the card topology), thinking (content / fold / preview), tool detail (off / counts / one line / full), tool output (truncated / untruncated), the argument and result switches (only when the tool detail is full), and the three truncation lengths. The retired level names are now READ-ONLY migration hints: an upgrade keeps the look it had ("standard" meant one summary line, "verbose" untruncated), nothing is written back, and `/display standard|verbose` explains that the presets were removed and points at the new commands. Truncation lengths became configurable: `/display length reasoning|args|result <chars>` (clamped by `PREVIEW_CHARS`) plus three discrete rows on the card (thinking 200/500/1000/2000, args 500/1000/2000/4000, result 500/1000/1500/3000), backed by the existing `reasoningPreviewChars` / `argsPreviewChars` / `resultPreviewChars` settings. A bare `/display` reports the mode, fold/preview, tool-row style, tool detail, tool output, the three lengths and the refresh interval. `DisplayControl` dropped `getPreset` / `applyPreset` / `getOutputChoice` / `setOutputChoice` in favour of `getOutputFull` / `setOutputFull` / `getPreviewChars` / `setPreviewChars`, and `toolDetail` no longer has an `auto` value. Tests: the settings resolver, command cases (mode / tool detail / output / length / retired presets) and card layout tests were rewritten for the new model; 82 files / 1,595 tests, typecheck, build and privacy gate green.

### 修复：重启后「session already owned by an active write handle」（`src/harness.ts`，2026-11-20）

- **现象**：重启后自动重发的那一轮，聊天里收到 `处理这条消息时出错：session "…" is already owned by an active write handle`（两次重启各出现一次；轮次随后仍能跑起来，但用户先看到一条错误）。
- **根因**：`agents.resume` 在**读日志之前**先抢单写所有权（agent-loop `resumeWith`）。启动瞬间有两个面上同时认领同一个会话——插件的「中断回合自动重发」和 Web GUI 恢复上次打开的标签页——谁后到谁拿到 `SessionAlreadyOwnedError`，旧代码直接把它抛给入站处理器，于是变成一条错误文本。
- **修法**：`resumeAgent()` 对这类错误做**有界重试**（100/200/400/800ms，共 4 次）；每次重试前先看 `agents.get(sessionId)`——如果对方已经把它挂起来了，就直接复用那个 live agent，不再重复 resume。其余错误照旧上抛。
- 测试：新增「重试后成功」与「对方先完成、直接复用」两个用例；全量 82 文件 / 1,592 用例、typecheck、build、privacy 全绿。

**English**: After a restart the auto-resend could surface `处理这条消息时出错：session "…" is already owned by an active write handle` in the chat (observed on two restarts; the turn still ran afterwards, so the operator merely got an error first). Root cause: `agents.resume` claims single-writer ownership *before* reading the log (agent-loop `resumeWith`), and two surfaces can claim the same session at boot — the plugin's interrupted-turn auto-resend and the Web GUI restoring its tab. The loser rejects with `SessionAlreadyOwnedError`, which the inbound handler used to render as an error. `resumeAgent()` now retries that specific failure a bounded number of times (100/200/400/800 ms) and, before each retry, reuses `agents.get(sessionId)` when the other surface has already registered the agent. Other errors are still thrown. Covered by two new cases (retry succeeds; competing resume finished first so the live agent is reused); 82 files / 1,592 tests, typecheck, build and privacy gate green.

### 变更：展示档位合并为「两模式 + 正交开关」（`display-level` / `config` / `commands` / `feishu-display` / `index`，2026-11-20）

- **模式与预设分离**：`compact` 是唯一的模式（它改的是**卡片拓扑**：一回合一张过程卡 + 答案卡），`standard` / `detailed` / `verbose` 降级为**一键预设**（同一批开关的命名组合）。`presetOf()` 按当前组合反查预设名，匹配不上显示「自定义」。
- **开关正交**：新增 `toolDetail`（`auto` 跟随预设；`off` / `count` / `summary` / `full` 直接指定）与 `toolOutputFull`（`auto` / `cut` / `full`）两个覆盖项；`showReasoning` / `reasoningFold` / `reasoningPreview` / `showToolArgs` / `showToolResults` 仍可独立设置。于是「标准的思考块 + 完整工具明细」这种组合第一次可达。
- **旧值兼容**：已有的 `transcriptView` 与四个 `show*` 开关照旧读取（开关只能做减法）；未设置新覆盖项时一律跟随预设，不需要迁移。
- **`/display` 卡重排**：模式行（2）、预设行（3）、思考（内容 / 折叠 / 预览）、工具明细（4 选一）、工具输出（随预设 / 截断 / 不截断）、参数与结果开关（仅工具明细为「完整」时出现）、紧凑模式专属的工具行样式、刷新间隔。简洁模式不再显示对它无效的开关（思考被强制关闭、工具行由过程卡承载）。
- **命令**：`/display standard|detailed|verbose` 现在是「应用预设」（写入整包并清零覆盖项）；`/display tools auto|off|count|summary|full`、`/display output auto|cut|full` 新增；无参 `/display` 报告模式、预设、思考三态、工具明细与工具输出。
- 测试：新增设置解析（预设 + 覆盖 + 反查预设名 + 未知值回退）与命令用例；`/display` 卡用例按新布局重写。全量 82 文件 / 1,590 用例、typecheck、build、privacy 全绿。
- 尚未暴露在 Web GUI 设置页：新开关目前只能通过 `/display` 命令或卡片修改（TODO O30 的后续项）。

**English**: The four display levels became two modes plus orthogonal switches. `compact` is the only MODE (it changes the card topology: one turn progress card and one answer card); `standard` / `detailed` / `verbose` are now one-tap PRESETS over the same switch values, and `presetOf()` reports which preset the current combination equals ("custom" otherwise). Two overrides are new: `toolDetail` (`auto` follows the preset, or `off` / `count` / `summary` / `full`) and `toolOutputFull` (`auto` / `cut` / `full`); `showReasoning`, `reasoningFold`, `reasoningPreview`, `showToolArgs` and `showToolResults` remain independent, so combinations like "standard reasoning block + the full tool section" are finally reachable. Existing `transcriptView` and `show*` values are still read (the switches only subtract), and unset overrides follow the preset, so no migration is needed. The `/display` card was re-laid out: mode row, preset row, thinking (content / fold / preview), tool detail, tool output, argument and result switches (only when the tool detail is `full`), the compact-only tool-row style, and the refresh interval; the compact mode no longer offers switches that cannot change anything. `/display standard|detailed|verbose` now applies a preset bundle and clears the overrides; `/display tools auto|off|count|summary|full` and `/display output auto|cut|full` are new; a bare `/display` reports mode, preset, the three thinking aspects and both overrides. Covered by new settings/command tests and rewritten card tests: 82 files / 1,590 tests, typecheck, build and privacy gate green. The Web GUI settings page does not expose the new switches yet (the `/display` command and card do).

### 新增：思考期实时预览（打字机，默认开、默认 200 字）（`src/feishu-streaming.ts` / `src/index.ts` / `src/display-level.ts` / `src/config.ts`，2026-11-20）

- **数据源**：`agent/assistant-stream` 的 `reasoning-delta`（插件早在 O20 就在订阅这个事件，此前只用来推进相位灯、把文本丢掉了）。尾部累积约 2× 预览长度，不存全文——全文仍来自 `assistant/message`。
- **原生打字机**：带预览的占位卡在**建卡时就开** `config.streaming_mode` + `streaming_config`（`print_frequency_ms: 30`、`print_strategy: delay`），预览文本由一个带 `element_id` 的专用 markdown 元素承载，每 **1.5 秒**用 `cardkit.v1.cardElement.content` 推一次「最后 N 字 + 🧠 正在思考中…」。节奏按实测定：往返 200–400ms 且飞书每次元素更新都会重启动画，1.5 秒是肉眼最连续的组合。
- **收尾**：`assistant/message`（或 `step/end`）一到达就停推送、`card.settings` 关流式，再整卡重写为「折叠面板 + 全文」；关闭后元素通道会拒写（`300309`），这正是预期。
- **失败回退**：推送被拒/抛错即把该步标为「预览失败」，本步剩余时间回到整卡刷新（即今天的行为），不重试、不打断回合；`streamCardElement`/`closeCardStreaming` 是可选通道，宿主/测试没提供时自然退化。
- **开关**：`reasoningPreview`（默认 `true`），`/display preview on|off`、`/display` 卡新增一行开关、`/display` 无参报告；预览长度沿用 `reasoningPreviewChars`（默认 200）。关掉后**不产生任何流式请求**，也就是零额外 API 消耗。
- 测试：新增「推送尾部到流式元素后关闭流式」端到端用例；全量 82 文件 / 1,582 用例、typecheck、build、privacy 全绿。

**English**: The thinking block now shows a live preview while the model is thinking, on by default and 200 characters long. It is fed by the `agent/assistant-stream` reasoning deltas the plugin already subscribed to for its phase light (it had been discarding the text). The placeholder card is created **in streaming mode** (`config.streaming_mode` plus `streaming_config` with `print_frequency_ms: 30` and `print_strategy: delay`), the preview text lives in a dedicated markdown element with an `element_id`, and every **1.5 s** the tail plus `🧠 正在思考中…` is pushed through `cardkit.v1.cardElement.content` so the client animates it as a typewriter. The cadence comes from measurement: round trips are 200-400 ms and Feishu restarts the animation on every element update, so 1.5 s is what reads as continuous. On `assistant/message` (or `step/end`) the pushes stop, `card.settings` closes streaming mode and the card is rewritten whole as the folded panel with the full chain; after closing, element writes are refused with `300309`, which is expected. A refused or failed push marks the step as preview-failed and falls back to whole-card refreshes for the rest of that step, without retrying or disturbing the turn; both channel methods are optional, so hosts and tests without them degrade naturally. The `reasoningPreview` setting (default on) is switchable from `/display preview on|off`, from a new row on the `/display` card and is reported by `/display`; the length reuses `reasoningPreviewChars` (default 200). Turning it off sends no streaming requests at all, so it also costs no extra API calls. Covered by a new end-to-end test (push the tail, then close streaming); 82 files / 1,582 tests, typecheck, build and privacy gate green.

### 调整：思考块改为全文不截断，默认折叠、可切平铺，超长发续卡（`src/display-level.ts` / `src/feishu-streaming.ts` / `src/text-chunk.ts` / `src/commands.ts` / `src/feishu-display.ts`，2026-11-20）

- **去掉截断**：删掉「详细档只留前 200 字 + `…(truncated)`」和「标准档只给首行」两条裁剪。思考块的正文现在**永远是整条链**——这是操作者的明确要求：`/reasoning` 调整的是 effort，不是内容长度，卡上不该只剩开头。
- **折叠 / 平铺**：新设置 `reasoningFold`（默认 `true` = 收进折叠面板）；`false` 时整条链直接铺在步骤卡上。命令 `/display fold on|off`，`/display` 卡多一组「折叠 / 平铺」按钮，`/display` 无参时也会报当前值。
- **20 KB 单卡预算 + 思考续卡**：新增 `chunkTextByBytes()`（UTF-8 字节预算，复用原有的块感知分片，代码块闭合重开、表格重复表头）。正文超过 20 KB（中文约 6,800 字）时第一片进面板，其余在 `step/end` 之后发**思考续卡**：标题 `💬 深度思考（第 N 步 · 续 2/3）`，等这一步的步骤卡 message 落地再发，所以顺序紧跟该步、不会跑到后续步骤后面；每张续卡也走媒体 hydrate。
- **显示策略**：`DisplayPolicy.reasoning` 从 `off|preview|head|full` 收成 `off|on`，新增 `reasoningFold`；四个档位的思考轴统一为「显示 + 折叠」，`previewLimits.reasoningHead` 不再参与裁剪（保留给下一步的实时预览长度）。
- 测试：全量 82 文件 / 1,581 用例（新增：整条链不截断、平铺直出、20 KB 分批且每片超限检查、`/display fold` 三种写法与非法值、`/display` 无参列出折叠状态）；typecheck、build、privacy 全绿。

**English**: The thinking block no longer truncates: the 200-character head cap and the "first line only" preview are gone, so the card always carries the WHOLE chain (`/reasoning` changes model effort, not content length — the card should not show only its opening). A new `reasoningFold` setting (default `true`) keeps the chain collapsed in a panel; setting it false shows the whole chain flat on the step card. It is switchable from `/display fold on|off`, from a new fold/flat button row on the `/display` card, and reported by `/display` with no arguments. To stay inside Feishu's card limit the chain is split by `chunkTextByBytes()` (a UTF-8 byte budget: 20 KB, roughly 6,800 Chinese characters, reusing the existing block-aware splitter so code fences close/reopen and tables repeat their header): the first slice rides the step card, the rest go out as thinking continuation cards (`💬 深度思考（第 N 步 · 续 2/3）`) right after that step's card at `step/end`, waiting for the step card's message to land so they can never be created above it. `DisplayPolicy.reasoning` collapses from `off|preview|head|full` to `off|on` plus `reasoningFold`; `previewLimits.reasoningHead` no longer truncates anything (kept for the live preview length). Covered by new tests (whole chain kept, flat rendering, 20 KB chunking with a per-slice byte check, the fold command's spellings, and the status listing); 82 files / 1,581 tests, typecheck, build and the privacy gate green.

### 新增：飞书 API 调用计数（`/status` 可见，按天/按月累计）（`src/api-usage.ts` / `src/outbound-timeout.ts` / `src/commands.ts` / `src/config.ts`，2026-11-20）

- **背景**：开放平台对**每个应用**的 API 调用量有月度额度，卡片发送、卡片更新、附件上传、文档读写全都计入；操作者在后台看到本月已用 **6 万次**，而插件此前没有任何自计数——一个"每秒推一次流式预览"的新功能可能在几天内吃掉整月额度。
- **做法**：在 `withLinkTimeout` 挂一个**出站调用观察者**（这是所有真实飞书请求的唯一汇聚点，43 个调用点全部经过），每次请求开始计一次，**不需要在每个调用点埋点**。计数按本地日/本地月分桶，并按调用标签分类（`send message` / `cardkit.card.create` / `cardkit.card.update` / `upload card image` …）。落盘 `$DSH_HOME/feishu-api-usage.json`：原子写（tmp+rename）、2 秒防抖、dispose 时同步落盘（防抖定时器在停机时不会触发）、坏文件改名隔离后从零计、最多保留 40 天。
- **展示**：`/status` 增加一行：`📈 飞书 API：本月 N 次（/ 配额 P%）· 今天 M 次 · send message 123 · …`。配额来自新设置项 `apiQuotaPerMonth`（默认 `0` = 未知，只用于显示百分比；**不做强制、不拦请求**）。
- **口径说明**：这是**插件自己**的计数，控制台统计的是该应用的全部调用（含本版本之前的），两者不会完全相等；它的用途是看趋势与"哪类调用在花钱"。
- 测试：12 例——日翻转保留月、月翻转重置标签、持久化往返、dispose 不丢计数、坏文件隔离、40 天裁剪、快照只取前三类；观察者对每个 `withLinkTimeout` 恰好报一次、不把"等自家管线"算进去、抛错不影响请求完成。全量 82 文件 / 1579 用例、typecheck、build、privacy 全绿。

**English**: The open platform bills a **monthly API-call quota per app** (the operator saw 60k calls used this month), and every card send, card update, upload and document read spends from it — but the plugin had no counter of its own, so a feature that multiplies calls could exhaust a month's quota unnoticed. Every real Feishu request passes through one chokepoint (`withLinkTimeout`, 43 call sites), so the plugin now hangs an **outbound-call observer** there: one increment per request, bucketed by local day and month and labelled by call site (`send message`, `cardkit.card.update`, `upload card image`, …). Counts persist to `$DSH_HOME/feishu-api-usage.json` with an atomic tmp+rename write, a 2-second debounce, a synchronous flush on dispose (a debounce timer would never fire during shutdown), quarantine-and-restart for a corrupt file, and 40 days of history. `/status` gains one line (`this month N (/ quota P%) · today M · busiest labels`); the quota comes from the new `apiQuotaPerMonth` setting (default `0` = unknown) and is display-only — nothing is enforced or blocked. The number is the plugin's own view: the console counts every call the app ever made, so the two differ, but the trend and the per-kind breakdown are what make the spending visible. Covered by 12 tests (day/month rollover, persistence round-trip, dispose without losing counts, corrupt-file isolation, 40-day pruning, observer fires exactly once per link call and does not treat waits on our own pipeline as calls). 82 files / 1579 tests, typecheck, build and privacy gate green.

### 调整：折叠面板标题去掉「已折叠」，只留「点击展开」（`src/i18n.ts`，2026-11-20）

- **改动**：所有 `collapsible_panel` 的 header 标题结尾从 `（▸ 已折叠 · 点击展开）` 改成 `（▸ 点击展开）`（英文 `(▸ Click to expand)`）。共用一个 `cardFoldTitle()`，所以思考内容、压缩摘要、回合过程卡的「更早的 N 步」三处折叠一起生效。
- **为什么**：`▸` 和「点击展开」已经表达了「这里收起来了」；再加「已折叠」是同一件事说两遍，把标题挤长。收起态的可见性靠的是 chrome（边框 + 底色）与这句话本身，两者都没动。
- **测试**：`card-fold` / `feishu-compaction` / `feishu-streaming` 里四处文案断言同步（折叠 chrome 的断言不变）。

**English**: Every `collapsible_panel` header now ends with `（▸ 点击展开）` — English `(▸ Click to expand)` — instead of `（▸ 已折叠 · 点击展开）` / `(▸ Collapsed · click to expand)`. The `▸` glyph plus "click to expand" already says the panel is collapsed, so the extra "collapsed" only lengthened the title. All three folds (thinking, compaction summary, and the compact turn card's "earlier steps") share `cardFoldTitle()`, so they change together; the panel chrome (border + header tint) that makes a closed panel visible is untouched. Four copy assertions updated across the card-fold, compaction and streaming tests.

### 调整：步骤卡的「推理」块改名「深度思考」，折叠面板正文改为直接 markdown（`src/feishu-streaming.ts` / `src/i18n.ts` / `src/commands-i18n.ts` / `src/client/index.ts`，2026-11-20）

- **改名**：standard / detailed / verbose 三档步骤卡上的思考内容块，头部从 `💬 推理` 改成 `💬 深度思考`（英文 `Deep thinking`）。同一套说法同步到 `/display` 卡的四档说明、「思考过程」开关与 Web GUI 插件设置页的显示项（「推理预览长度」→「深度思考预览长度」）。`/reasoning` 命令里的「推理等级」**不动**——那说的是模型的 reasoning effort，不是这个块。
- **不再用代码块**：折叠面板正文以前是一个 5 反引号围栏块；代码块不软换行，手机上长链只能横向滚（2026-11-20 使用者反馈）。现在正文是**普通 markdown 元素**，按客户端宽度自动换行。卡片书写路径原有的保护照旧生效（图片/链接语法中和，关键坑 39；粘连围栏修复，关键坑 68），折叠面板仍是收起态、「已折叠 · 点击展开」的提示不变。代价是思考内容接受 markdown 排版（`#` 行变标题、列表变列表、模型自己写的围栏照常渲染成代码块）——这是有意取舍，换来的是行宽不溢出。
- **测试**：`tests/feishu-streaming.spec.ts` 断言折叠面板正文与模型原文逐字一致、不带围栏（模型自己写了围栏也不额外包一层）；`tests/feishu-display.spec.ts` 的开关名断言同步。

**English**: On the standard / detailed / verbose step cards the thinking block is now called `💬 **深度思考**` (`Deep thinking`) instead of 推理, the same wording replacing 推理 in the `/display` card's four level hints, its thinking switch and the Web GUI plugin settings labels; the `/reasoning` command keeps saying 推理等级 because that is the model's reasoning *effort*, not this block. The folded panel's body is no longer a five-backtick fence — a code block never soft-wraps, so a long chain had to be scrolled sideways on a phone (reported 2026-11-20) — but a plain markdown element that wraps to the client width, still behind the same collapsed header; the card write path's existing guards (image/link neutralization, key pitfall 39, and glued-fence repair, key pitfall 68) still apply. The trade-off is that the chain now inherits markdown typography (`#` lines become headings, lists become lists, a fence the model wrote renders as a code block), accepted for a body that never overflows.

### 新增：失败回合一键「继续生成」、内容审查拒绝的本地化说明、`/subagents` 用上 rc.5 的具名多层信息（`src/turn-failure.ts` / `src/channel.ts` / `src/harness.ts` / `src/feishu-subagents.ts`，2026-11-19）

- **一键继续（对齐 DSH 0.2.2 Web UI 的「继续生成」）**：宿主把「这个失败回合还能不能续」发布为 `conversationContinuation` 投影（可续错误码固定为 `RATE_LIMIT / SERVER / TIMEOUT / TRANSPORT / EMPTY_RESPONSE / STREAM_CLOSED`，且期间不能有新输入）。插件的失败卡现在会在**可续**时多一个 `🔁 继续生成` 按钮：点击后走宿主的空 prompt 通道（`sessionController.prompt` + `content: []`），与 Web UI 的按钮同一条路径；点击时**重新校验**（回合已结算 / 有新输入 → 回一句「已不可继续」，不会悄悄排队一条消息）。按钮值只带 action kind + session id，不落盘、不跨卡复用（卡只发一次，天然避开就地更新 2–3 次后回调失效的坑）。
- **内容审查拒绝的说明**：`CONTENT_REFUSED`（rc.4 起把 `stop_reason: "refusal"` 映射成它；rc.1 上是 `MALFORMED_RESPONSE` + `unsupported stop reason refusal`，回滚后同样识别）在保留原始 message + code 的前提下，多一行本地化说明：是模型提供方的内容安全审查、不是网络/插件问题，换说法或新会话通常可以绕开。文本兜底同样带这行。
- **`/subagents` 的 rc.5 身份信息**：catalog v3 的 `name`（同级唯一的 agent 名）与 descendants 的 `path`（`reviewer/checker`）现在显示在 agent 列——`path` 只在比名字多信息时追加（直接子代理不会重复自己）；行状态优先用 catalog 自己给出的 `activity`（仅限**这个进程没观测过**的 catalog-only 行：它是那次读取的采样，重启前的子代理也能诚实显示状态），**观测过的行仍以 lifecycle 边为准**（`activity` 只是 residency 读数，驻留中的空闲子代理会误报 running）。诊断行保持本地化原因、树连接符与 i18n 文案不变。
- **测试**：`turn-failure`（拒绝提示 + 按钮/无按钮 + 文本兜底）、`harness`（投影可续/不可续/读取抛错、空 prompt 的请求形状、无 prompt 入口）、`plugin`（失败卡带/不带按钮）、`feishu-subagents`（rc.5 字段解析、名字/路径渲染、activity 优先级与回退、rc.1 形状逐字回归）；全量 81 文件 / 1566 用例、typecheck、build、privacy 全绿。

**English**: A failed turn can now be continued from the chat with one tap, matching the DSH 0.2.2 Web UI's "continue generation": the Host publishes whether a failed turn is continuable as the `conversationContinuation` projection (retryable codes only: `RATE_LIMIT`/`SERVER`/`TIMEOUT`/`TRANSPORT`/`EMPTY_RESPONSE`/`STREAM_CLOSED`, and only before new input arrives), and the failure card gains a `🔁 Continue` button when it says yes. A tap goes through the same native path the Web UI uses (`sessionController.prompt` with empty `content`), re-checks eligibility first and answers "can no longer continue" instead of queueing a surprise message; the button value carries only the action kind and the session id, and the card is sent once so the callback limit (关键坑 11) never applies. A `CONTENT_REFUSED` failure (the rc.4 mapping of the Anthropic `refusal` stop reason; the older `MALFORMED_RESPONSE … unsupported stop reason refusal` shape is recognised too, for rollbacks) now carries one localized line explaining that the provider's content-safety review declined — not a network or plugin problem — while keeping the original message and code untouched; the text fallback carries it as well. `/subagents` now shows the rc.5 catalog identity: the unique agent `name` and the descendants' slash `path` (`reviewer/checker`, appended only when it adds information) in the agent cell, with the row's own catalog `activity` used for rows this process never observed (so a child from before a restart renders an honest state) while observed rows keep the roster's precise lifecycle edge — `activity` is only a residency reading and would report a resident idle child as running. Covered by new turn-failure, harness, channel and subagent-panel tests (81 files / 1566 tests), typecheck, build and the privacy gate.

### 兼容：适配 DSH 0.2.2-rc.5（Agent Teams 名册迁移到 `subagentCatalog`）（`src/feishu-team.ts` / `package.json`，2026-11-19）

- **背景**：本机 DSH 从 `0.2.2-rc.1` 升到 `0.2.2-rc.5`。rc.2 的 AgentTeam 改版把实验性的 `dsh-experimental-agent-team` 换成了 `dsh-agent-team`，并**把成员名册从 `agentTeam` 投影里移走**：新投影只有 `{ enabled, tasks, failure? }`，名册改由父会话的 `subagentCatalog` 投影提供（上游注释：current subagents are supplied separately by the existing `subagentCatalog` projection）。
- **名册**：`parseTeamProjection()` 现在接受两种线形——带 `members` 的旧形状（回滚到 rc.1 仍可渲染）与不带 `members` 的新形状；新形状用被投影会话的 id 合成 Lead 行，队友取 `subagentCatalog` 里 `mode: 'continuable'` 的子项（v3 条目的 `name`，旧版本回退 `label`，再回退 id），活动状态仍读 live Agent registry。两步都从**同一个 snapshot** 读，看板不会混两个时刻的名册。
- **门控**：rc.5 的 `agentTeam` 投影对**每个**会话都存在（`agent-team` 在 base bundle 里），所以新形状必须按 `enabled === true` 门控；否则每个飞书会话都会冒出一张空看板。
- **触发**：新增 `team/mode`（rc.5 的团队开关事件）与 `subagent/catalog`（新队友出现；该事件追加在 Lead 会话上）；`team/member` 在 rc.5 已只作历史记录、不再追加，保留兼容。
- **`/subagents` 默认范围**：rc.5 把 `listChildren` 从 subagent 服务上移除了（只剩服务方法 `listDescendants`，children 版本降为包内函数）。插件把该读取改成**可选**：运行时还有就直接读（rc.1），没有就用 `listDescendants` 的 **depth = 1** 行过滤出直接子代理——两者语义相同。此前这条靠 try/catch 静默降级成「只用进程内名册」，`/subagents` 会漏掉重启前就存在的子代理。
- **依赖**：`devDependencies` 的 19 个 `@deepseek-ai/dsh-*` 对齐 `^0.2.2-rc.5`（`peerDependencies` 保持 `^0.2.0-rc.1`，同时覆盖 rc.5 与回滚目标 rc.1；锁文件随之解析到 rc.5）。
- **验证**：`npm run typecheck`、`npm test`（81 文件 / 1545 用例，新增 9 例覆盖新形状/门控/触发/子代理目录回退）、`npm run build`（`client/client.js` 逐字节未变）全绿；隔离 `DSH_HOME` 用 rc.5 构建 + 真实 profile 补丁（假 appId）冷启动：`apply() called` 1、`disabling profile plugin` 0、`patch: entry … not found` 0、未知配置键 0、`dsh web:` banner 在，唯一错误是预期内的 `reconcile failed: appSecret is required`。
- **升级笔记（本机，不入库）**：会话格式仍是 v4、无前向迁移，但 rc.5 会写入 rc.1 不认识的两种事件（`subagent/catalog` v3、`team/mode`），所以**回滚必须连 `sessions` / `storages` 一起从升级备份恢复**；回滚脚本已按此实现，并把 rc.5 时期的目录另存为 `*.rc5-kept-<ts>` 而不是删除。

**English**: The local DSH moves from `0.2.2-rc.1` to `0.2.2-rc.5`. The rc.2 AgentTeam rework replaced the experimental `dsh-experimental-agent-team` with `dsh-agent-team` and **removed the member roster from the `agentTeam` projection**: the new view is `{ enabled, tasks, failure? }` only, and the roster is supplied by the parent session's `subagentCatalog` projection. `parseTeamProjection()` now accepts both wire shapes — the old one WITH `members` (so a rollback to rc.1 keeps rendering) and the new one without them, which synthesizes the Lead row from the projected session id and takes teammates from the catalog's `mode: 'continuable'` entries (v3 `name`, falling back to `label` and then the id), with live activity still read from the Agent registry; both values come from ONE snapshot so a board cannot mix two moments of the roster. The new shape is gated on `enabled === true` because the rc.5 projection exists for every session (the `agent-team` row sits in the base bundle) and would otherwise post an empty board everywhere. Triggers now include `team/mode` (the rc.5 toggle) and `subagent/catalog` (a newly spawned teammate; appended to the Lead session); `team/member` is a historical record on rc.5 and is kept for compatibility. rc.5 also removed `listChildren` from the subagent service, so the `/subagents` direct-children read became optional in this plugin and falls back to filtering the `listDescendants` listing at depth 1 (same rows, same edge) instead of silently degrading to the in-process roster. The 19 `@deepseek-ai/dsh-*` devDependencies move to `^0.2.2-rc.5` while `peerDependencies` stay `^0.2.0-rc.1` (covering both rc.5 and the rc.1 rollback target). Verified by typecheck, 1545 tests (9 new for the new shape, gating, triggers and the catalog fallback), build (byte-identical `client/client.js`) and an isolated-`DSH_HOME` cold boot of the rc.5 build with the real profile patch (fake appId): 1 `apply() called`, 0 compat denials, 0 missing patch entries, 0 unknown config keys, the `dsh web:` banner, and only the expected `reconcile failed: appSecret is required`. Sessions still use format v4, but rc.5 writes two event shapes rc.1 rejects (`subagent/catalog` v3 and `team/mode`), so the local rollback script restores `sessions` / `storages` from the upgrade backup and keeps the rc.5-era trees aside.

### 修复：PTC 模式下 compact 工具行把 `run_code` 描述印两遍（`src/feishu-progress.ts`，2026-11-18）

- **现象**：PTC 回合的过程卡上，一个步骤行读成 `✅ 核对工作目录、项目状态及可用技能 · \`run_code\` · 核对工作目录、项目状态及可用技能 · 1.4s` —— 同一句话出现在工具名前后各一次。
- **根因**：这是两处各自正确的适配叠在一起。2026-10-28 为了让 PTC 行「不只写工具名」，派生摘要对 `run_code` 取的是它必填的 `description`（程序的代码不像文件/命令那样能缩成名字）；2026-11-11 新增的 `compactToolRow = tool-description`（默认档）又把这句描述放在工具行**前面**。两者都印同一句，行自然重复。
- **修法**：只在「显示描述」的行样式里丢掉与描述**逐字相同**的派生项 —— `tool-description` 得到 `<描述> · \`run_code\` · 1.4s`；`tool` 样式没有描述可显示，仍保留派生摘要；`description` 样式本来就不渲染派生项。对 `bash` / `read` 等派生项是程序名、裸文件名，与描述不同，不受影响。
- **测试**：`tests/feishu-progress.spec.ts` 新增 1 例，三种样式分别断言（重复只此一次、`tool` 仍保留摘要、`description` 不含工具名）。
- **文档**：[docs/ptc-mode.md](docs/ptc-mode.md) 的事实源对照与「已修复」段同步。

**English**: On a PTC turn's compact process card a step row read `✅ <description> · \`run_code\` · <description> · 1.4s` — the same sentence on both sides of the tool name. Two separately-correct adaptations overlapped: the derived "what" added on 2026-10-28 so a PTC row says more than the tool name uses `run_code`'s mandatory `description` (a program's code cannot be shortened to a file name or a shell program the way other rows can), and the `tool-description` row style added on 2026-11-11 (the default) prints that same description BEFORE the tool row. The renderer now drops a derived "what" that is identical to the description being shown, so the row reads `<description> · \`run_code\` · 1.4s`; the `tool` style keeps the derived summary (it has no description to show) and the `description` style is unchanged. Other tools are unaffected because their derived "what" is a program name or a bare file name. Covered by a new progress-card test that pins all three styles.

### 修复：PTC 模式下的后台任务面板与产出文件（`src/feishu-streaming.ts` / `src/harness.ts`，2026-11-17）

全面审计了插件对工具事件的依赖（记录在新增的 [docs/ptc-mode.md](docs/ptc-mode.md)）：PTC 只让模型看到 `run_code`，所有内层工具变成 `tool/ptc-dispatch-start` / `tool/ptc-dispatch` 事件。凡是只从 `tool/call` / `tool/result` 推导的事实，在 PTC 下都会丢失。本次修掉两处：

- **后台任务面板**：`tool/ptc-dispatch` 结算时把 `content` 文本按**内层工具名**交给 `noteDetachedJob`，复用 job 镜像已有的 registry 核对、owner 校验与去重。PTC 程序里 `bash run_in_background`（以及前台超时转后台的 `[still running …]` 通知）产生的 job 现在会出现在面板里。
- **产出文件**：同一个结算点用内层的 `name` + `arguments` + `isError` 走 `pendingProducedCall()` → `settleProducedCall()`，把结果推入 `turnStats.produced`。Turn Complete 的「本轮产出」、`produceCard = delivery` 的自动交付、外部（WebUI/桌面）回合同步随之恢复。
- **`/status` 工具次数**：`harness.deriveSessionStats()` 把 `tool/ptc-dispatch` 也计为一次工具调用；此前一个跑了 20 个内层工具的 PTC 回合会显示成 1～2 次。
- **文档**：新增 [docs/ptc-mode.md](docs/ptc-mode.md)，列出事实源对照、已适配项、本次修复、以及仍待设计的两个缺口（非 compact 档的步骤卡、PTC 内层结果文本的展示）；`docs/README.md` 增加索引行。
- **测试**：PTC 子调用触发 job 通知、PTC 内层写文件计入 produced（成功 / 失败两例）、`getSessionMeta` 统计内层调用。

**English**: An audit of every plugin fact derived from tool events (recorded in the new `docs/ptc-mode.md`) found that PTC exposes only `run_code` to the model and turns all inner tool calls into `tool/ptc-dispatch-start` / `tool/ptc-dispatch` events, so anything derived from `tool/call` / `tool/result` alone is lost under PTC. This change fixes two such losses: the background-job panel now receives each settled PTC sub-call's `content` under the INNER tool name (so `bash run_in_background` jobs started inside a program — including foreground-to-background promotions — appear again, reusing the job mirror's registry check, owner validation and dedupe), and produced files are collected from the settled sub-call's `name` + `arguments` + `isError` via `pendingProducedCall()`/`settleProducedCall()`, restoring the Turn Complete produced count, `produceCard = delivery` auto-delivery and external-turn mirrors. `/status` now counts `tool/ptc-dispatch` as a tool call (a PTC turn with twenty inner calls used to report one or two). The new `docs/ptc-mode.md` documents the fact-source table, what is adapted, what this fixed and the two remaining design gaps (non-compact step cards and displaying inner result text); `docs/README.md` links it. Covered by new streaming and session-meta tests.

### 修复：入站图片/文件下载遇瞬时网络错误会重试，并明确告知「本条没有进入 agent」（`src/feishu-resource.ts` / `src/error-text.ts` / `src/channel.ts`，2026-11-16）

- **背景**：`getaddrinfo ENOTFOUND open.feishu.cn`（本机 DNS / 代理 / VPN 抖动）被包成一句「图片处理出错」，既看不出是网络问题，也没说这条消息被丢弃了。这不是并发问题——每张图在**自己那条消息**的 admission 里下载，转成 durable ref 后不会再下载；快速连发时飞书 SDK 会批处理（资源取并集、message id 用最后一条），额外的 owner 查找只是放大了对不稳定网络的暴露。
- **A（重试）**：`downloadInboundResource` 对**网络类**瞬时错误（`ENOTFOUND` / `EAI_AGAIN` / `ETIMEDOUT` / `ECONNRESET` / `ECONNREFUSED` / `ECONNABORTED` / `EPROTO` / `EHOSTUNREACH` / `ENETUNREACH` / `ENETDOWN` / `ERR_NETWORK`，同时匹配 `cause` 链与 message）最多重试 **2 次**（500ms、1.5s，计时器 `unref`，不拖住进程）；234003 的 owner 查找与 `im.v1.file.get` 兜底仍在**每一次尝试内**；业务错误（400 / 权限 / 大小）不重试，直接报可行动的错。每次重试打一行 `warn`。
- **B（文案）**：新增 `isTransientNetworkError()` 与 `admissionFailureText()`：
  - 网络类 → 「**图片下载失败**：这台机器暂时解析不了或连不上 `open.feishu.cn`（网络 / DNS / 代理问题）。
**本条消息没有进入 agent**；请检查网络后重新发送。
诊断：…」；
  - 其它失败保留「图片处理出错：…」并追加「本条消息没有进入 agent。」；
  - **文件**消息走同一套文案。
- **测试**：`feishu-resource.spec.ts` 新增 3 例（瞬时错误重试后成功、重试耗尽后抛原错、业务错误不重试），`error-text.spec.ts` 新增 4 例分类（code / message / cause 链 / 非网络错误），新增 `inbound-admission.spec.ts` 3 例文案；`plugin.spec.ts` 的旧断言同步。全量 81 文件 / 1523 测试、typecheck、build 全绿。

**English**: `getaddrinfo ENOTFOUND open.feishu.cn` (a host DNS/proxy/VPN hiccup) used to surface as one opaque "image processing failed" line that neither named the network cause nor said the message was dropped. This is not a concurrency bug — each image is downloaded inside its own message's admission and then becomes a durable ref that is never downloaded again; when messages arrive in a burst the Feishu SDK batches them (union of resources, last message's id), and the extra owner lookup only widens the exposure to an unstable network. Inbound downloads now retry network-class failures (`ENOTFOUND`/`EAI_AGAIN`/`ETIMEDOUT`/`ECONNRESET`/`ECONNREFUSED`/`ECONNABORTED`/`EPROTO`/`EHOSTUNREACH`/`ENETUNREACH`/`ENETDOWN`/`ERR_NETWORK`, matched on code, message and the `cause` chain) at most twice (500 ms then 1.5 s, timers `unref`ed), with the 234003 owner recovery and the file fallback still inside every attempt; business rejections are not retried. The failure text now distinguishes the network case ("image download failed: this machine cannot resolve/reach open.feishu.cn — check the network/DNS/proxy; **this message did not reach the agent**; resend after fixing it", with the diagnostic appended) from other admission failures (same no-dispatch note), for files as well as images. Covered by new retry, classifier and message tests.

### 修复：桌面版回合不再被标成「Web GUI」（`src/feishu-turn-origin.ts` / `src/feishu-external-turns.ts` / `src/i18n.ts` / `src/feishu-surface.ts`，2026-11-12）

- **根因**：DSH 的 prompt 请求**没有客户端身份字段**（`SessionPromptRequest` 只有 `requestId` / `mode` / `content` / 可选 `clientTimeZone`），而桌面壳把请求转发给宿主时会把自己的 `origin` 改写成宿主 origin 并附上宿主的 cookie（`apps/desktop/src/web-document.ts`）⇒ 消息层面**浏览器与桌面窗口无法区分**。插件原先只凭「有没有 `clientTimeZone`」判断，而桌面版同样会带时区，于是两者都被标成「Web GUI」。
- **修法**：改用**宿主级**信号——DSH 桌面启动宿主时注入 `DSH_CLIENT_VERSION`（`apps/desktop/src/main.ts`）。新增 `runsInDesktopHost()` 读进程环境：桌面宿主 ⇒ 外部回合标「**桌面版**」，否则标「Web GUI」；两者都没有 `clientTimeZone` ⇒「其它入口」。镜像消息前缀（`💬 桌面版：` / `💬 Desktop: `）与 Turn Complete 的来源行同步；系统提示词的 surface 声明也从 "not the Web GUI" 改为 "not the DSH GUI (the Web UI or the desktop app)"。
- **边界**：这是**宿主级**判断，不是逐请求判断——若有人拿桌面宿主自己的认证 URL 用浏览器打开，会被标成桌面版（很少见）；要做到逐请求区分，需要 DSH 在 prompt 请求里加客户端标识，属于上游改动。
- **测试**：`feishu-turn-origin.spec.ts` 新增 2 例（`DSH_CLIENT_VERSION` 存在 ⇒ `desktop`；为空 ⇒ `web`），`feishu-external-turns.spec.ts` 新增 1 例（三种来源前缀与桌面标签）。

**English**: Turns started from the DSH desktop app were labelled "Web GUI". The prompt request carries no client identity (`SessionPromptRequest` has only `requestId`, `mode`, `content` and an optional `clientTimeZone`), and the desktop shell rewrites `origin` to the Host's own origin and attaches its cookie when forwarding, so a browser tab and the desktop window are indistinguishable message by message — while both send a time zone, which is all the old heuristic looked at. The label now comes from a HOST-level signal: the desktop shell spawns its Host with `DSH_CLIENT_VERSION`, so `runsInDesktopHost()` labels external turns "Desktop" when that marker is present and "Web GUI" otherwise (no time zone at all remains "another surface"). The mirrored-message prefix and the Turn Complete attribution follow the same label, and the surface prompt now says "not the DSH GUI (the Web UI or the desktop app)". This is a Host-level rather than per-request distinction: opening the desktop Host's authenticated URL in a browser would be labelled Desktop (rare); a per-request answer needs an upstream client-identity field. Covered by new turn-origin and external-turn tests.

### 变更：媒体能力统一预检，内联不了就按原文件发送（`src/media-binaries.ts` / `src/card-images.ts` / `src/index.ts`，2026-11-12）

- **统一预检**：新增 `src/media-binaries.ts`，用一次 `ffmpeg -version` / `ffprobe -version` 探测工具是否在 `PATH`（成功结果进程内永久缓存，失败结果 5 分钟后重试，装好不必重启）。所有默认调用点（图片缩放、时长探测、MOV→MP4 重封装、非 Opus 转码、封面抽帧）都先过这道预检，**缺工具时只提示一次**，不再对每个文件 spawn 一次失败进程。
- **按文件降级**：卡片媒体无法内联时，把**原文件**当原生文件消息发出去，而不是只留路径文字——
  - 超出内联大小上限（`cardImageMaxMb` / `cardVideoMaxMb` / `cardAudioMaxMb`）；
  - 格式内联不了（MOV 没有 ffmpeg、非 Opus 音频、识别不了的静图）；
  - 内联上传失败（分辨率超飞书图片上限、链路抖动等）。
  - 超过飞书 **30 MB** 文件上限的只能留路径；`cardImages = text`（从不上传）时完全不发。
  - 去重与 `present` / `feishu_send_file` 共用同一张 10 分钟「已发文件」表：同一文件不会再发一次，卡片重绘也不会重复触发；流式预热（`warm`）不发送，等真正的卡片写入决定。
- **测试**：`tests/media-binaries.spec.ts`（缓存、重试窗口、一次性提示、两个二进制独立）、`tests/card-images.spec.ts` 新增 7 例（超限发文件、未知静图发文件、上传失败发文件、纯链接不发、超 30MB 不发、预热不发、text 模式不发）、`tests/media-gating.spec.ts`（缺 ffmpeg 时图片缩放直接跳过、已合适的图不探测）。

**English**: Media tooling is now probed once and degraded explicitly. A new `src/media-binaries.ts` caches whether `ffmpeg`/`ffprobe` exist (a positive answer for the process lifetime, a negative one retried after five minutes, so installing them needs no restart), and every default call site — image downscaling, duration probe, MOV→MP4 remux, non-Opus transcode, cover frame — asks first instead of spawning a failing process per file; the notice is logged once. When card media cannot be inlined (over the size ceiling, a format the card cannot render such as MOV without ffmpeg or non-Opus audio, or an inline upload failure) the **original is now sent as a native file message** instead of leaving only a path; files over Feishu's 30 MB ceiling still stay text, and the text-only media mode sends nothing. Delivery shares the ten-minute delivered-file registry with `present`/`feishu_send_file`, so neither a repainted card nor the model can duplicate it, and warm-up passes never send. Covered by new `media-binaries` and `media-gating` suites plus seven card-media fallback cases.

### 文档：记录 Windows 桌面版真机验证状态（`README.md` / `docs/feishu-setup.md`，2026-11-12）

- 使用者在 Windows 的 **DSH 桌面版**里安装 `0.4.2` 并实际使用，扫码授权、卡片、飞书收发均正常（2026-11-12 反馈「测试良好」）。`README.md` 的平台说明与 `TODO.md` 的 H5 据此更新：Windows 从「只有 CI 单测腿」升级为「**桌面版真机跑通**」，同时保留边界——依赖外部 `ffmpeg` / `ffprobe` 的转码与封面、以及 macOS，仍未单独验证。
- `docs/feishu-setup.md` 补两条：在桌面版里扫码的说明（页面运行在 `dsh-app://app`，桌面壳转发请求会去掉 `Origin`；`0.4.1` 及更早会报 `untrusted origin`，**`0.4.2`+ 已修复**），以及常见问题表里的对应排查行。
- 纯文档改动，无代码与产物变化。

**English**: The operator installed `0.4.2` on Windows inside the **DSH desktop app** and used it normally — scan-to-configure, cards and Feishu send/receive all work (reported 2026-11-12). `README.md`'s platform section and `TODO.md`'s H5 now say "desktop app verified on a real machine" instead of "CI unit tests only", while keeping the boundary explicit: media transcoding/covers that need external `ffmpeg`/`ffprobe`, and macOS, are still unverified. `docs/feishu-setup.md` gained a note about scanning from the desktop shell (the app runs on `dsh-app://app` and its forwarded requests carry no `Origin`; `0.4.1` and earlier answered `untrusted origin`, fixed in `0.4.2`) plus a matching troubleshooting row. Documentation only — no code or artifact changes.

### 变更：工作步骤展示的默认档位从「详细」改为「简洁」（`src/display-level.ts` / `src/config.ts` / `/display` 文案，2026-11-12）

- **为什么**：这个插件的卡片是聊天消息，不是可以往下滚的页面；WebUI 的 `detailed` 默认适合屏幕，但在飞书里会把一轮拆成多张步骤卡。插件侧默认改为 `compact`：**一轮一张过程卡**（工具调用计数与状态）+ 一张答案卡，展开细节仍是一步（`/display` 或 `level` 文本命令）。
- **影响面**：只改**未显式设置**档位的部署——升级后卡片变短；`settings.yaml` / `/display` 里明确选过的档位照旧。`detailed` 仍是「开关全开、行为与加档位之前逐字一致」的那一档，老用户想要旧观感显式选它即可。
- **文案同步**：`/display` 卡的「默认」标记移到「简洁」，Web Settings 的四档标签同样；config schema 的 `transcriptView` 描述改为 `compact (default, shorter chat cards)`。`DETAILED_POLICY` 常量之前借默认值算出，已改为显式 `detailed`，避免默认一改它跟着变。
- **测试**：`display-level.spec.ts` 断言新默认并为 `DETAILED_POLICY` 加独立用例；`config.spec.ts` 的默认值与「未知值回落」改为 `compact`；`feishu-streaming.spec.ts` 的 harness 显式钉 `detailed`（它测逐 step 渲染，不是默认值），默认档位由 `display-level` / `feishu-progress` 覆盖。全量 78 文件 / 1505 测试、typecheck、build 全绿。
- **本机部署**不受影响：profile patch 早就显式写了 `transcriptView: compact`。

**English**: The step-card detail level now defaults to `compact` instead of `detailed`. These cards are chat messages, not a scrollable page: one turn card (tool counts and status) plus one answer card is the shape that reads well in Feishu, even though `detailed` is the right default on the Web UI's screen. Only deployments that never set a level are affected — an explicit `settings.yaml` value or `/display` choice wins. `detailed` stays the level that reproduces the pre-level behaviour exactly for anyone who wants the old cards. The "default" markers moved to Compact in both the `/display` card and the Web Settings copy, and the config description says so; `DETAILED_POLICY` used to be derived from the default and is now pinned to `detailed` explicitly. Tests updated accordingly (default-value cases moved to `compact`, the streaming harness keeps an explicit `detailed` baseline because it exercises the per-step renderer). 1505 tests, typecheck and build pass; the local deployment is unaffected because its profile patch already pins `compact`.

## 0.4.2 (2026-11-11)

> 自 `0.4.1` 以来的**修补版本**：无破坏性变更，仍要求 DSH `0.2.x`（peer `^0.2.0-rc.1`）。两处 Windows 修复（DSH 桌面版扫码报 `untrusted origin`、盘符路径被当成 URL），以及 Windows 单测腿从「信号」升级为**必过门**。
>
> Patch release since `0.4.1`: **no breaking change**; still requires DSH `0.2.x` (peer `^0.2.0-rc.1`). Two Windows fixes — the desktop shell's scan request was refused as `untrusted origin`, and drive paths were misread as URLs — plus the Windows unit-test leg is now a required check.

### 修复：DSH 桌面版点「扫码配置」报 `untrusted origin`（`src/web.ts`，2026-11-11）

- **现象**：Windows 上装了 `0.4.1`，点「扫码配置」后「连接与扫码」区块显示 `untrusted origin`（这是插件唯一自建路由 `POST /dsh-feishu/provision` 的 403 回执）。
- **根因**：**DSH 桌面壳**把应用源（`dsh-app://app`）的请求转发给宿主时会**剥掉 `origin` / `host` / `cookie` / `sec-fetch-*`**（`apps/desktop/src/web-document.ts`），而我们的同源检查把「没有 Origin」直接判成不可信 ⇒ 桌面版必失败，浏览器版（127.0.0.1 正常同源）不受影响。
- **修法**：`isSameOrigin` 现在接受三种**同机**形态——① 浏览器同源（`Origin` 与 `Host` 指向同一个 loopback 权威）；② **`Origin` 缺失**（桌面壳转发的 POST；浏览器对 POST 必带 Origin，所以「缺失」可识别为壳而不是网页）；③ 桌面应用源 `dsh-app://app`（防御将来不剥头的壳）。安全边界不变：socket 仍必须是 loopback；`Host` 必须仍是 loopback 权威（挡住 DNS-rebinding 形态）；浏览器 `Sec-Fetch-Site: cross-site` 一律拒绝。403 文案会回显 `origin=` / `host=`，下次出问题能直接报数值。
- **测试**：`tests/web.spec.ts` 新增 4 例（无 Origin 放行、桌面源放行、无 Origin + 外部 Host 拒、same-origin + `Sec-Fetch-Site: cross-site` 拒）。

**English**: With `0.4.1` on Windows, pressing **Scan to configure** made the connection section show `untrusted origin` — a 403 from the plugin's only self-owned route, `POST /dsh-feishu/provision`. The **DSH desktop shell** proxies the application origin's (`dsh-app://app`) requests to the Host and strips `origin`/`host`/`cookie`/`sec-fetch-*` (`apps/desktop/src/web-document.ts`), and the same-origin check treated a missing `Origin` as untrusted, so the desktop build always failed while the browser at `127.0.0.1` was fine. `isSameOrigin` now accepts three same-machine shapes: a browser same-origin request, an **absent `Origin`** (the forwarded shell request — browsers always send one for POST, so absence identifies the shell), and the desktop application origin `dsh-app://app` (defensive). The security boundary is unchanged: the socket must stay loopback, the `Host` must still be a loopback authority (a DNS-rebinding shape is refused), and a browser request marked `Sec-Fetch-Site: cross-site` is always rejected. The 403 body now echoes `origin=`/`host=` so a future report carries the values.

### 修复：Windows 盘符路径被当成 URL，卡片里的图和链接不内联、不变可读（`src/local-path.ts` / `src/card-images.ts` / `src/card-markdown.ts` / `src/feishu-doc.ts`，2026-11-11）

来源：Windows CI 腿的首跑（`0.4.1` 引入）除夹具问题外，还暴露了一个**真实产品问题**——`C:\shots\a.png` 命中 `^[A-Za-z][A-Za-z0-9+.-]*:` 这种「URL scheme」形态：

1. 卡片媒体收集器（`card-images.ts`）把它当 URL 跳过 ⇒ 卡片正文里用绝对盘符路径引用的图片 / 视频 / 音频**永远不会内联**，只剩路径文字；
2. 卡片 markdown 中和器（`card-markdown.ts`）把它当「飞书能打开的链接」⇒ 保留一条**点不动的死链**，而不是像其它本地路径那样降级成可读的路径文字。

修法：新增 `src/local-path.ts`：

- `isWindowsAbsolutePath()`——认盘符（`C:\` / `C:/`）、UNC 共享（`\\server\share\…`，含 `\\?\` 长路径前缀）；`C:foo` 与 `path.win32.isAbsolute` 一致视为相对，不误判；
- `isLocalAbsolutePath()`——平台 `isAbsolute` ∪ 上面那条，给「Markdown 里的本地绝对路径」一个唯一口径。

`card-images` 的「是不是本地候选」先认盘符路径再判 URL scheme；`card-markdown` 的「飞书可打开」判定对盘符路径返回 false；`feishu-doc` 的图片引用判定改用同一个 helper（删掉它自己的本地副本）。

测试：新增 `tests/local-path.spec.ts`（3 例：盘符/UNC/长路径前缀、盘符相对与 URL 反例、两平台并集），`card-markdown.spec.ts` 增加「盘符路径按本地路径降级」的两条断言；`card-images` 的绝对路径 hydrate 由 Windows CI 腿覆盖真实文件。**该腿在同日第三跑 78 文件 / 1500 测试全绿，`continue-on-error` 已去掉——Windows 单测从「信号」升级为必过门。**

**English**: Beyond the fixture problems, the first `windows-latest` run also exposed a real defect: `C:\shots\a.png` matches the URI-scheme shape (`^[A-Za-z][A-Za-z0-9+.-]*:`), so the card media collector treated it as a URL and never inlined an image/video/audio referenced by drive path, and the card markdown neutralizer kept it as a dead "openable" link instead of downgrading it to readable path text like any other local path. The new `src/local-path.ts` owns the rule: `isWindowsAbsolutePath()` accepts drive paths (`C:\`, `C:/`) and UNC shares (including `\\?\`), deliberately not `C:foo` (matching `path.win32.isAbsolute`), and `isLocalAbsolutePath()` is the platform `isAbsolute` union. `card-images` checks it before the URL-scheme rule, `card-markdown` returns "not openable" for it, and `feishu-doc` now shares the helper instead of keeping a copy. Covered by `tests/local-path.spec.ts` and two new card-markdown assertions; real drive-path hydration is exercised by the Windows CI leg.

### 测试/CI：Windows 信号腿的临时目录夹具改用真实路径（`tests/stubs/temp-dir.ts` 等，2026-11-11）

`windows-latest` 腿（0.4.1 新增，非阻塞）首跑 **11 失败 / 1484 通过**：全是路径字符串对不上——Windows 的 `os.tmpdir()` 给的是 8.3 短名（`C:\Users\RUNNER~1\AppData\Local\Temp`），而源码用 `realpath` 得到长名（`C:\Users\runneradmin\...`），夹具却用短名拼期望值。修法：新增 `tests/stubs/temp-dir.ts` 的 `tempDir()`（`realpath(mkdtemp(...))`），`card-images` / `feishu-deliver` / `feishu-send-file` / `onboarding` 四个 spec 的 19 处临时目录改用它；这一批只动夹具（同一条 CI 腿暴露的产品问题见上一节）。Linux 上全量测试、`typecheck` 复跑绿。判读：这 11 条不是产品在 Windows 上坏，而是夹具没按平台归一化路径。

**English**: The new (non-blocking) `windows-latest` leg failed 11 of 1495 tests on its first run, every one a path-string mismatch: Windows hands back `os.tmpdir()` as an 8.3 short name (`C:\Users\RUNNER~1\AppData\Local\Temp`) while the code under test resolves with `realpath` to the long name, and the fixtures built expectations from the short one. `tests/stubs/temp-dir.ts` now exposes `tempDir()` (`realpath(mkdtemp(...))`), used by 19 fixtures across the `card-images`, `feishu-deliver`, `feishu-send-file` and `onboarding` specs; no product code changed. The suite and type-check stay green on Linux. Read it as fixture normalisation, not as Windows behaviour being broken.

## 0.4.1 (2026-11-11)

> 自 `0.4.0`（2026-11-11）以来的**修补版本**：无破坏性变更，仍要求 DSH `0.2.x`（peer `^0.2.0-rc.1`，在 `0.2.2-rc.1` 上构建）。四项：文档图片下载补齐云盘权限并让失败可诊断、Windows 路径兼容修复、扫码配置超时可诊断、仓库隐私门禁进 CI。
>
> Patch release since `0.4.0` (2026-11-11): **no breaking change**; still requires DSH `0.2.x` (peer `^0.2.0-rc.1`, built on `0.2.2-rc.1`). Four things: the document-image download path now asks for the drive scope and reports failures, Windows path handling is fixed, the scan-to-configure flow times out with a real message instead of a blank panel, and CI gained a privacy gate.

### 修复：扫码配置拿不到二维码时静默空白（`src/provision-manager.ts` / `src/provision.ts` / `src/client/`，2026-11-11）

起因：使用者在 **Windows** 上装 `0.3.0`，点「扫码配置」后**二维码窗口出不来**。核查结论：从 `0.3.0` 到现在，扫码流程的代码只变过 scope 列表（`git diff 0.3.0..HEAD -- src/provision.ts src/provision-manager.ts src/web.ts src/client` 只有权限数组 +16 行），所以这是行为问题而不是版本回归——而且这条链路里确实存在一处**完全静默的失败**。

- **根因**：`registerApp` 的第一步是在 `open.feishu.cn` 上取授权链接（`begin`）。那个请求**不带超时**，也不吃我们传入的 `AbortSignal`（信号只接到轮询半边），所以这台机器到 `open.feishu.cn` 不通（代理 / VPN / 防火墙 / 半开连接）时 promise 永不 settle：状态停在 `waiting` 且没有 `qrUrl`，而面板只在「有 `qrUrl`」时画二维码、别的分支什么都不画 ⇒ 没有二维码、没有转圈、没有报错，看起来就是「窗口打不开」。
- **修复**：① `ProvisionManager` 增加 **30 秒启动截止**（`PROVISION_START_TIMEOUT_MS`）：超时即 abort、置 `error` + **`errorCode: 'start-timeout'`**，并作废该次尝试（SDK 迟到 settle 时不会把状态改回 `done`、也不会写凭据）；二维码一到立即撤销计时。② 面板在 `waiting` 但还没有 `qrUrl` 时显示「**正在向飞书申请二维码……（需要这台机器能访问 open.feishu.cn）**」——把「静默空白」变成「有进度 + 有方向」。③ 失败文案按 `errorCode` **本地化**（中/英），不再把英文诊断原文贴到中文界面；`message` 仍保留给日志与 API 消费者做诊断。
- **测试**：新增 `tests/provision-manager.spec.ts` 4 例（超时报错并 abort、二维码到达撤销截止、超时后迟到的 settle 被忽略、dispose 撤销截止）；`tests/client.spec.ts` 2 例（等待中的提示、超时错误本地化）。全量测试 / `typecheck` / `build` 全绿。
- **边界（重要）**：这两条改动把「坏成静默」变成「坏得可诊断」，**不等于**已证明 Windows 扫码可用。真机上的下一步判据：30 秒后出现超时提示 ⇒ 基本可断定是该机器到 `open.feishu.cn` 的网络问题；若面板依旧**完全无反应**（连「正在申请」都不出现），则问题在 DSH Web UI 侧（插件 bundle 未加载 / 详情页槽位未渲染），需要另查。另：扫码开始时宿主的 journal 里本来就有一份 **ASCII 二维码 + 授权链接**（`renderTerminalQr`），面板不可用时可以直接用它。

**English**: The user could not get the scan-to-configure QR code to appear on Windows with `0.3.0`. Diffing `0.3.0..HEAD` for the provisioning path shows only the scope array changed, so this is behaviour, not a regression — and the flow contains one fully silent failure. `registerApp`'s first request (`begin`) fetches the authorization URL from `open.feishu.cn` with **no timeout and no abort support** (our signal only reaches the polling half), so on a machine that cannot reach that host (proxy, VPN, firewall, half-open link) the promise never settles: the state stays `waiting` without a `qrUrl`, and the panel only draws anything when a `qrUrl` exists — no QR, no spinner, no error, which reads exactly like "the scan window won't open". `ProvisionManager` now enforces a 30 s start deadline that aborts, reports `error` with `errorCode: 'start-timeout'`, and retires that attempt (a late SDK settle cannot flip the state to `done` or write credentials); the deadline is cancelled as soon as the QR URL arrives. The panel shows "requesting a QR code from Feishu… (needs access to open.feishu.cn)" while the request is pending, and the failure line is localized from `errorCode` instead of pasting the English diagnostic into a Chinese UI. New `tests/provision-manager.spec.ts` (4 cases) and two client cases cover it; tests, typecheck and build pass. This makes the failure diagnosable — it does not prove Windows scanning works: a timeout notice after 30 s points at network access to `open.feishu.cn`, while a panel that stays completely blank points at the DSH Web UI side. The Host's journal also carries an ASCII QR code plus the authorization link (`renderTerminalQr`) as a fallback.

### 跨平台复核：修掉四个 Windows 才会暴露的问题（`src/dsh-home.ts` / `src/feishu-doc.ts` / `src/index.ts` / `src/channel.ts`，2026-11-11）

起因：使用者问「插件对 Windows 兼容吗」。2026-10-05 做过一次只读审计（结论：构造上跨平台、只有 Linux 端到端验证过）；此后插件长了几千行新代码（文档工具、交付、媒体、发布登记），这次按同一口径**重扫一遍并修掉新增的真问题**。

- **会话绑定表的家目录改问宿主**（`src/dsh-home.ts` 新增，`src/index.ts` 改用它）：原来是 `` `${homedir()}/.dsh` `` 手拼、文件名也用 `/` 拼，Windows 上会得到混斜杠路径；更要紧的是上游一旦改口径就会**静默分叉**（关键坑 51）。现在走 `ctx.get('dshHomePath')`（宿主 `app-boot` 的正式来源）+ `node:path` 拼接，`DSH_HOME` / `~/.dsh` 只作兜底，`feishu_doc_write` 的发布登记与它共用同一个函数。**收口 TODO O23**。
- **文档内联图片的「绝对路径」判定**（`src/feishu-doc.ts`）：原来只认 `startsWith('/')`，Windows 的 `C:\shots\a.png` 会被当成相对路径拒掉（内联 Markdown 没有 base 目录时直接丢弃），表现为「Windows 上 inline 写文档，图片全丢」。新增 `isLocalAbsolutePath()`：平台 `isAbsolute` + 盘符路径 + UNC 共享，三个任一命中即本地绝对路径（文件在不在由后续读取决定）。
- **Markdown 图片引用支持尖括号目标**（同一文件）：旧正则 `[^)\s]+` 在第一个空格处截断，而尖括号 `(<…>)` 恰恰是 **CommonMark 唯一允许空格的写法**——Windows 用户目录（`C:\Users\<user>\…`）必带空格。截断不只是漏一张图：`imageRefsIn` 的条目与转换后的 image block 是**按顺序对齐**的，少一条会让后面每张图的 keep 标记整体错位。现在带空格目标能正确解析。
- **卡片元信息里的工作区短名**（`src/channel.ts`）：原来用 `split('/').pop()` 取末级目录，Windows 的 `C:\Users\me\proj` 没有 `/` ⇒ 卡片上直接显示整条绝对路径。改用 `basename()`（同时认两种分隔符），空值回退原文。
- **CI 增加 Windows 信号腿**（`.github/workflows/ci.yml`）：`windows-latest` 上跑 `npm ci` + `typecheck` + 单元测试（纯 Node，不需要飞书凭据，也不需要 DSH 宿主），把「装得上、测得过」从推断变成可观测；首次全绿前标 `continue-on-error`，避免一条尚未验证的腿卡住发布。
- **测试**：`imageRefsIn` 新增两条回归（Windows 盘符 / UNC / 盘符相对路径的判定；尖括号 + 空格目标），`doc-registry.spec.ts` 里对 `list()` 返回路径的断言改成 `resolve()` 生成（`/tmp/...` 在 Windows runner 上会解析到当前盘符，原断言会假红）。
- **复核结论（未变的部分）**：`src/` 仍无 `process.platform` 分支、无 POSIX-only 调用（`chmod` / `/proc` / `systemctl` 等 0 处）、无硬编码平台路径字面量；`ffmpeg` / `ffprobe` 一律 `execFile` 裸名 + `windowsHide`，缺失自动降级（无封面、不转码）；所有临时文件都用 `tmpdir()` + `pid/日期/随机` 命名，不构造带用户输入的非法文件名；浏览器端 `qrcode.react` 不受平台影响。**仍未验证**：卡片渲染、真实飞书收发、媒体转码在 Windows/macOS 上的真机表现——README 的「已知限制」据此更新，不写成「三平台已支持」。

**English**: Prompted by "does this plugin work on Windows", the 2026-10-05 read-only audit was repeated against the code that has grown since (doc tools, delivery, media, publish registry), and the real gaps it found are fixed. The chat→session state file no longer hand-builds `` `${homedir()}/.dsh` ``: a new `src/dsh-home.ts` asks the Host for `dshHomePath` (the `app-boot` source of truth), joins with `node:path`, and keeps `DSH_HOME`/`~/.dsh` only as fallbacks — `feishu_doc_write`'s publish registry shares it (closes TODO O23 and the silent-divergence risk of key pitfall 51). Inline document images now classify absolute paths as POSIX absolute **or** a Windows drive path **or** a UNC share (`isLocalAbsolutePath`), instead of `startsWith('/')` which silently dropped `C:\shots\a.png` whenever the Markdown had no base directory. Markdown image references now accept angle-wrapped targets, the only spec spelling that allows spaces — every Windows profile path has them — and the old capture stopped at the first space, which also shifted every later image's keep flag out of step with the converted blocks. The card footer's workspace short name uses `basename()` instead of splitting on `/`, so Windows shows the folder rather than the whole `C:\Users\<user>` path. CI gained a `windows-latest` leg (npm ci + type-check + unit tests, no Feishu credentials and no DSH host) marked `continue-on-error` until its first green run; tests gained two regressions for the Windows path rules and the registry spec now builds its expected keys with `resolve()` so a Windows runner does not fail spuriously. The rest of the audit is unchanged: no `process.platform` branches, no POSIX-only calls, no hardcoded platform paths, ffmpeg/ffprobe optional with quiet degradation, temp files always via `tmpdir()` with generated names. Still unverified and documented as such: card rendering, live Feishu traffic and media transcoding on Windows/macOS.

### 仓库加固：隐私门禁进 CI，源码映射退出 git 跟踪（`scripts/privacy-scan.mjs` / `.github/workflows/ci.yml` / `package.json` / `.gitignore`，2026-11-11）

起因：硬规则 1 的「提交前 grep 0 命中」全靠人记得跑，而且只扫手头那几个文件——**没人扫已发布面**（npm 包里有 gitignored 的 `lib/`）和**历史**（公开的是每一个曾推送的 commit）。

- **新增 `scripts/privacy-scan.mjs`**：一次扫三个公开面——`git ls-files`（GitHub 渲染的内容）、`npm pack --dry-run --json` 给出的发布文件清单（含生成的 `lib/`）、以及 `--history` 时 `git log --all -p` 的全部 commit diff。规则覆盖本机绝对路径（`/home` `/Users` `/root`、`C:\Users`）、私网与运营商级 NAT IP、tailnet 主机名、私钥块、GitHub / npm / API key / Slack / AWS 令牌、飞书 `t-`/`u-` 令牌与 `oc_`/`ou_`/`on_`/`om_`/`cli_` 租户标识、赋值形态的密钥、真实邮箱。
- **占位符默认放行、夹具走精确白名单**：`/home/me`、`/Users/you`、`example.com`、`xxxx…`、`noreply@`、RFC 5737 地址这些文档/测试占位不误报；真有「故意长成泄露形状」的夹具，只按**文件 + 值**精确加入 `FIXTURE_ALLOWLIST`（当前仅一条：`tests/outbound-safety.spec.ts` 里那个 `t-` 前缀的测试夹具）。
- **门禁自身可证伪**：每次运行先跑内建 self-test——每条规则必须命中一条虚构样本、且不得误报对应占位样本，模式一失效就 `exit 2`，不会「静默变绿」；命中值**打码后**才打印（公开仓库的 CI 日志同样公开），绝不把抓到的内容再发一遍。本机可 `PRIVACY_HOSTNAME=$(hostname) npm run privacy` 额外纳入自己的主机名（CI 不可能知道它）。
- **CI**：`verify` job 的 `locked` 支在 build 之后跑 `node scripts/privacy-scan.mjs --history`（checkout 改 `fetch-depth: 0` 才能扫历史），发布面因此包含刚构建出的 `lib/`；提交前本地跑 `npm run privacy`。
- **`client/client.js.map` 退出 git 跟踪**（`git rm --cached`，工作树文件保留）：`.gitignore` 里早就写着「不 commit」，但它一直被跟踪、每次 build 都给 diff 添噪音。`package.json` 的 `files` 仍包含它 ⇒ `npm pack --dry-run` 复核确认**发布物照旧携带**，只是仓库不再跟踪。
- **验证**：`npm run privacy`（354 个文件 = 200 跟踪 / 168 发布）与 `npm run privacy -- --history`（379 个 commit）全绿；人为植入本机路径、私网地址、GitHub 令牌形状、`app_secret=<真值>` 四类样本 → 4 条命中且全部打码，`PRIVACY_HOSTNAME=<样本>` 亦命中，还原后复绿。改动不碰 `src/`，全量测试与 `typecheck` 不受影响。

**English**: Hard rule 1 ("grep must be clean before committing") depended on remembering to run it, and it only looked at the files at hand — nobody scanned the **published surface** (the npm tarball contains the gitignored `lib/`) or the **history** (every pushed commit is public). `scripts/privacy-scan.mjs` now checks three public surfaces in one run: `git ls-files`, the `npm pack --dry-run --json` file list, and — with `--history` — every `git log --all -p` diff, against rules for absolute local paths, private/CGNAT addresses, tailnet hostnames, private-key blocks, GitHub/npm/API/Slack/AWS tokens, Feishu `t-`/`u-` tokens and `oc_`/`ou_`/`on_`/`om_`/`cli_` tenant ids, assigned secret literals and real e-mail addresses. Documentation placeholders (`/home/me`, `example.com`, `xxxx…`, `noreply@`, RFC 5737 addresses) are allowed by value; a deliberate leak-shaped fixture needs an exact **file + value** entry in `FIXTURE_ALLOWLIST`. The gate proves itself: an embedded self-test asserts every rule still fires on a fabricated sample and stays quiet on the placeholder, exiting non-zero if a pattern breaks; matches are **redacted** before printing because CI logs of a public repository are public too. CI runs it in the `locked` leg after the build (checkout now uses `fetch-depth: 0`) and `npm run privacy` runs it locally. `client/client.js.map` is no longer tracked (`git rm --cached`, file kept): `.gitignore` always said not to commit it, but it was tracked and added build noise to every diff; `package.json`'s `files` still lists it, so the npm tarball keeps shipping it. Verified clean on 354 files (200 tracked / 168 published) and 379 commits, plus planted-leak negative tests that fired and redacted as intended.

### 修复：文档图片下载——扫码建应用补上云盘下载权限，下载失败不再静默（`src/provision.ts` / `src/feishu-doc.ts` / `docs/feishu-setup.md`，2026-11-11）

起因：用 `feishu_doc_read` 的 `download_images` 读一篇 wiki 文档，93 张图片全部没有落盘，工具结果里也看不出原因。

- **权限**：`docs:document.media:download` 只覆盖临时下载 URL（`media.batchGetTmpDownloadUrl`），**真正下载字节**的 `drive.v1.media.download` 还需要云盘权限，否则 `99991672`/403。扫码建应用的 `FEISHU_DOC_SCOPES` 现在一并申请 **`drive:file:download`**（错误里列出的最小够用那档；需要访问未显式协作的文档时用更宽的 `drive:drive:readonly`）。文档层面仍有要求：应用被加为**可阅读**时正文能读、图片字节会被拒，需要所有者把应用改为**可编辑**或允许下载/导出。
- **可诊断性**：图片下载失败不再静默丢 `path`——结果里给出 `images_download_failed` 计数与 `images_note`，区分「应用缺 drive 权限」和「该文档没给应用下载权限」。
- **文档**：`docs/feishu-setup.md` 的权限表补上 `drive:file:download` 与「下载还要求文档权限」的说明；新增一段为什么 tmp URL 为空。
- **测试**：扫码 scope 列表断言新增 drive scope；文档读取失败路径断言 `images_download_failed`/`images_note`。全量测试、`typecheck`、`build` 全绿。

**English**: `feishu_doc_read` with `download_images` silently left every image without a local path. `docs:document.media:download` only covers the temporary-URL list; the bytes come from `drive.v1.media.download`, which needs a drive scope (`99991672`/403 otherwise). The scan-to-create app now requests `drive:file:download` (the narrowest scope the error names; `drive:drive:readonly` when the app must reach documents it is not a collaborator on), and the read result reports `images_download_failed` + `images_note` instead of dropping paths silently. Note the document-level requirement remains: a read-only collaborator can read the body but not the image bytes; the owner must grant edit (or allow download/export). Docs and tests updated.

## 0.4.0 (2026-11-11)

> 自 `0.3.0`（2026-11-05）以来的累积改动：**全部是展示与可靠性改进，没有破坏性变更**，仍然要求 DSH `0.2.x`（peer `^0.2.0-rc.1`；在 `0.2.2-rc.1` 上构建与真机验证）。两处**默认行为**发生变化（都可在 `/display` 卡或配置里改回）：`compact` 回合在 `step/start` 就发过程卡、纯回答回合复用同一张卡做答案卡；`compactToolRow` 默认改为「描述 + 工具」。现行使用说明见 [项目首页](<./README.md>)，文档入口见 [文档导航](<./docs/README.md>)。
>
> The accumulated changes since `0.3.0` (2026-11-05): **display and reliability work only, no breaking change**; still requires DSH `0.2.x` (peer `^0.2.0-rc.1`, built and Feishu-verified on `0.2.2-rc.1`). Two **default behaviours** changed (both switchable from the `/display` card or settings): under `compact` the turn card opens at `step/start` and a pure-answer turn reuses that same card as the answer; `compactToolRow` now defaults to "description + tool".

### 修复：工具回合的收尾把过程卡吞掉（`src/feishu-streaming.ts`，2026-11-11）

起因：`compact` 下跑过工具的回合，收尾时**前面那张过程卡（步骤 + 工具行）被重画成答案**，看起来像「最后回复把步骤卡吞了」。

根因：`turnStats.toolCallCount` 一直在 `assistant/message` 里累加 `state.toolCalls.length`——而 `resetStep` 在 `step/start` 就把那个列表清空了，所以这个数**永远是 0**；纯回答判定 `toolCallCount === 0` 于是对**所有**回合都成立，`turn/end` 把过程卡当成「纯回答卡」重画成答案。

修法：工具计数改在 `tool/call` 里 +1（唯一能证明调用存在的事件），删掉 `assistant/message` 里那行无效累加；纯回答判定与回合摘要都读这个计数。回归测试钉住「有工具的回合：过程卡保留工具行、答案另发卡」，纯回答回合的单卡行为不变。全量 **1483 测试 / 75 文件**、`typecheck`、`build` 全绿。

**English**: On `compact`, a turn that ran tools had its process card (steps + tool rows) repainted as the answer at `turn/end`, so the final reply appeared to swallow the step cards. The turn-level tool counter was incremented on `assistant/message` from a per-step list that `resetStep` had already cleared, so it stayed 0 and every turn looked like a "pure answer"; the counter now advances on `tool/call` (the only event that proves a call exists) and both the pure-answer decision and the summary read it. A regression test pins "a tool turn keeps its process card and posts a separate answer card". 1483 tests / 75 files, typecheck and build pass.

### 改进：`/display` 卡压成按钮行、折叠区标题改数「步」（`src/feishu-display.ts` / `src/feishu-progress.ts` / `src/i18n.ts`，2026-11-11）

- **控制卡布局压缩**：档位四选一改成 2×2 两行（`column_set` 一行两枚按钮，沿用工作区浏览器/交付卡验证过的 `flex_mode: stretch` + `width: auto` 形状，窄屏飞书会自动摊成竖排而不是截字），工具行三选一排成一行，开关两枚一行，耗时刷新四枚一行；标题与说明合并进同一个 markdown 元素。顶层元素：简洁档 24 → **14**，详细档 20 → **11**。
- **折叠区标题改数「步」**：简洁过程卡的折叠面板原来写「更早的 N 行」，与「可见窗口按步计数」不一致；现在写「**更早的 N 步**」（`turnCardOlderSteps`），一个超长步骤即便折叠了几十行也只算 1 步。
- **测试**：控制卡测试改为递归收集按钮/markdown（按钮现在嵌在 `column_set` 里）；新增「折叠区按步计数」用例；全量 **1482 测试 / 75 文件**、`typecheck`、`build` 全绿。

**English**: The `/display` card is now compact: the four levels sit in a 2×2 button grid (`column_set` rows with the same `flex_mode: stretch` + `width: auto` shape the workspace browser and the delivery card already use, which Feishu stacks vertically on narrow screens instead of clipping), the tool-row choice is one row of three, switches two per row and the refresh intervals one row of four; titles and their explanations share one markdown element. Top-level elements: 24 → 14 at `compact`, 20 → 11 at `detailed`. The compact progress card's folded panel now says "N earlier **steps**" (matching the step-counted visible window) instead of "N earlier rows", and a single oversized step counts as one. Tests updated (recursive button/markdown collection, new step-count case); 1482 tests / 75 files, typecheck and build pass.

### 改进：简洁档的工具行可选 description，`/display` 卡按档位裁剪（`src/display-level.ts` / `src/feishu-progress.ts` / `src/feishu-display.ts` / `src/commands.ts` / `src/config.ts` / `src/i18n.ts`，2026-11-11）

起因：`compact` 的过程卡工具行只显示「碰了什么」（裸文件名 / 程序名），而标准及以上档位的步骤卡会显示模型写的 `description`；`/display` 卡上却只有四个布尔开关——其中参数/结果在简洁与标准档本来就不渲染、思考在简洁档被强制关闭，等于摆了几个按了没反应的按钮，也没有地方选工具行的内容。

- **新增 `compactToolRow`（三选一，默认 `tool-description`）**：`tool-description` = 模型写的 description 在前、工具行在后（默认）；`tool` = 原来的工具名 + 碰了什么；`description` = 只显示 description，没写就只留工具名（**不回退**到派生的「碰了什么」）。只影响简洁档过程卡；其它档位有自己的摘要行。
- **description 的安全处理**：只取工具 arguments 里的 `description`（`bash`/`subagent` 等有，读/写/编辑通常没有）；压成一行、截断 80 字、去掉反引号、`* _ ~ [ ] <>` 转义成实体，避免破坏卡片 markdown（与 narration 行同口径）。
- **`/display` 卡按档位裁剪**：新增 `levelUsesSwitch()`——简洁档只保留「工具调用」开关，标准档保留「思考 + 工具调用」，详细/完全展开四个都在；被隐藏的开关**存储值不动**，切回高档位自动恢复；卡面有一行说明为什么少了几个。简洁档同时多出「工具行」三选一一段，其它档位不渲染这一段。
- **文本路径**：`/display toolrow [tool|both|description]` 查询/设置；不带参数的 `/display` 列表也带上工具行当前值。
- **测试**：新增行文三种（含无回退、转义、合并行取首个描述）、控制卡（仅简洁档出现工具行段、按档位裁剪开关与说明、点击后原地重绘且选中项置灰）、`/display toolrow` 文本路径、`resolveDisplayPolicy` 辅助函数；全量 **1481 测试 / 75 文件**、`typecheck`、`build` 全绿。

**English**: Under `compact`, the turn card's tool rows showed only what a call touched (bare file names / shell programs) while the standard-and-above step cards show the model's `description`; the `/display` card only had four boolean switches, two of which do nothing at compact/standard and one (reasoning) that compact forces off — buttons that cannot change anything, and no way to pick the row content. A new three-valued `compactToolRow` setting (default `tool`) fixes that: `tool` keeps the old row, `tool-description` puts the model's one-line description first and then the tool row, `description` shows the description alone with no fallback for calls that wrote none. Descriptions are condensed to one line, truncated to 80 characters and markdown-escaped. The display card now hides switches the active level cannot use (stored values preserved and restored when the level changes), explains why, and offers the row-style section only at `compact`; the text path is `/display toolrow [tool|both|description]`. Tests: 1481 across 75 files, typecheck and build pass.

### 改进：`compact` 从 `step/start` 就发过程卡，纯回答的回合把同一张卡改成答案卡（`src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-11-11）

起因：`compact` 下过程卡原先要等**第一次工具调用**才建，模型思考久、首个工具来得慢时聊天里会有 10–25 秒完全没反馈（实测 15:41:34 那条消息 +23.8s 才出现第一张卡），等到的又只是答案卡。

- **开卡提前到 `step/start`**：`step/start` 在请求发出之前 append，所以这是最早能诚实地画「现在在做什么」的时刻。卡一出现就带当前步骤、live 阶段（📡 已发出请求 / 🧠 思考中 / 🔧 工具调用中）与每 N 秒刷新的耗时；后续首个工具调用、narration、注入提示都在这张卡上就地更新，**不新开一张**。
- **纯回合同一张卡收尾**：一个回合若**一次工具调用都没有**，`assistant/message` 里的文本就是答案，`turn/end` 时把这张卡重画成答案卡（绿色标题 `✅ 完成 · 耗时`、`compact` 摘要 footer 都在），**一个回合一张卡**，不再另发答案卡。
- **有工具的回合不变**：过程记在过程卡上（`compact` 的既有语义），答案仍由步骤卡承载。
- **不重复答复**：答案写进过程卡时按步骤卡同一套交付记账处理（乐观 `markIntermediateSent` + `stampTextCard` → 确认写成功才 `noteTextDelivered`）；写被拒时撤回标记，channel 照旧补发 fallback 回复卡，不会让答案只停在「思考中」的卡上。
- **顺手修两处**：`state.chat` 现在在 `step/start` 就记下（原先只有步骤卡发送时才记，纯回答回合的 overflow 卡会因此丢坐标）；`progress.finish()` 返回「最后一次写是否落地」，让上面那个撤回有据可依。
- **测试**：按新契约更新过程卡/流式卡 20 余例（开卡时机、纯回答回合一张卡、交付记账与写被拒的撤回、overflow 顺序）；新增 2 例；全量 **1471 测试 / 75 文件**、`typecheck`、`build` 全绿。

**English**: Under `compact`, the turn-progress card used to open only on the FIRST tool call, so a model that thought for 10–25 seconds left the chat silent until the answer card appeared. The card now opens at `step/start` (the last event before the request is sent) with the live phase and a ticking clock, and the first tool call / narration / injection notices update that same card. A turn that makes NO tool call repaints that card as the answer at `turn/end` — green completion title, compact summary footer, one card for the whole turn — while a turn with tool activity keeps the process card and a separate answer card as before. The answer paint uses the step-card delivery bookkeeping (optimistic note, confirmed write before recording delivery), so a refused write withdraws the note and the channel still posts its fallback reply. Also: `state.chat` is recorded at `step/start` (the old code only recorded it when a step card was sent, which lost the coordinates of a pure-answer turn's overflow cards), and `progress.finish()` now reports whether its last write landed. Tests updated to the new contract plus 2 new cases; 1471 tests / 75 files, typecheck and build pass.

### 新增：被重载/重启打断的那一轮会自动重发（`src/harness.ts` / `src/channel.ts` / `src/feishu-startup-notice.ts` / `src/i18n.ts`，2026-11-06）

起因：插件热重载会在进程内把正在跑的一轮拆掉，会话写句柄被关闭，在飞的回复撞上 `session "…": flush on a closed handle`。过去的结果是**用户收到一行内部错误、那条消息静默丢失、只能手动重发**。现在新实例会自己把它补上。

- **dispatch 前落一条「未完成」记录**：`bridge.reply()` 之前写入 `pendingTurns`（会话键、会话 id、聊天/话题/根消息坐标、原文、是否带附件、时间、重发次数），随会话状态文件原子落盘；回复 promise 结算时清掉。**卸载中不清**（`bridge.dispose()` 本来就拒写），所以磁盘上的那条记录留给下一个实例。
- **新实例连上后自动重发**：等 2s（热重载时旧实例的句柄还在关）→ `claimPendingTurns()` → 先在该话题发一条「↻ 上一轮被插件重载/重启打断，正在自动重发」→ 把消息**送进同一条入站管线**（同一个会话绑定、同一套卡片、同一个 `replyTo`），不是另写一条简化路径。
- **只重发一次，不循环**：每条消息至多一次自动重发（`PENDING_TURN_MAX_ATTEMPTS = 1`），第二次被打断就发「自动重发也没能完成，请手动重发」。
- **几个不重发的判据**：超过 15 分钟（`PENDING_TURN_MAX_AGE_MS`）视为陈旧，静默丢弃（启动通知已经说过）；会话的 `turn/end` 已落盘（中断标记已清）说明那一轮其实跑完了，重发会重做已完成的活，所以丢弃——唯一例外是 `turn/start` 还没写下的 2 分钟宽限窗（冷会话 resume 期间被卸载）；带图片/附件的消息无法用纯文本重建，不重发并提示手动重发（附件 ref 重建不在本次范围）。
- **卸载时不再把原始错误发给用户**：`stopped` 为真的失败分支只记日志、保留记录，让下一个实例接手；正常失败（模型报错、Feishu API 报错）照旧走错误卡。
- **启动通知去重**：有待重发记录的会话不再发「上一轮可能被中断」那句，避免同一个话题里两条通知说同一件事。
- **测试**：新增 13 例（`tests/pending-turns.spec.ts` 9 例覆盖 claim 的每条判据与跨实例持久化；`tests/auto-resend.spec.ts` 4 例覆盖延时重发、附件不重发、过期静默、卸载时不发原始错误），全量 **1469 测试 / 75 文件**、`typecheck`、`build` 全绿。

**English**: A plugin hot reload tears down the running turn in-process, and the in-flight reply used to die with `session "…": flush on a closed handle` — the user got a raw internal error and the message silently vanished. The channel now writes a durable "dispatched but unfinished" record (`pendingTurns`) right before `bridge.reply`, clears it when the reply promise settles, and deliberately keeps it when the instance is unloaded. The next instance, after connecting and a 2 s settle delay, claims it, posts a short "the previous turn was interrupted — resending" notice into the same topic, and replays the message through the ordinary inbound pipeline (same binding, same cards, same `replyTo`). Each message is resent at most once: a second interruption produces "the automatic resend did not finish either, please send it again". Records older than 15 minutes are dropped silently (the startup notice already covers them), a record whose session no longer carries the interrupted marker is dropped because that turn actually finished (except inside the 2-minute pre-`turn/start` grace window), and messages with images/attachments are not replayed because a text-only resend cannot rebuild them. Failures caused by the unload itself send no error card at all, and the startup notice stays quiet for sessions that are about to be resent. New tests: 13 (claim decisions plus cross-instance persistence, delayed replay, attachment/expiry/unload paths); full suite 1469 tests / 75 files, typecheck and build pass.

### 构建：修好发布链路，`0.3.0` 完成首次 trusted publishing 发布（`.github/workflows/publish.yml`，2026-11-05）

`0.3.0` 是第一个真正走 OIDC trusted publishing 发布的版本（`0.2.0` 当年是 granular token 手动发的）。首发连踩三个坑，现在都已修好并留了守卫：

- **setup-node v6 会把 OIDC 挡掉**：只要传 `registry-url`，v6 就导出 dummy `NODE_AUTH_TOKEN` 并把 `_authToken=${NODE_AUTH_TOKEN}` 写进 `.npmrc`，npm 优先用这个假 token、不再交换 OIDC ⇒ `E404 Not Found - PUT`。改用 `actions/setup-node@v7` 并且不再传 `registry-url`，`.npmrc` 里不留任何 token。
- **新增发布前置探测**：先断言没有 `NODE_AUTH_TOKEN` / `_authToken`，再断言 `ACTIONS_ID_TOKEN_REQUEST_URL` / `_TOKEN` 存在（即 `id-token: write` 生效），最后真做一次 OIDC → npm token 交换并打印状态（npm 成功回 201）。失败时打印 npm 的返回 body——比 npm 自己的 `ENEEDAUTH` / `E404` 说得多得多（例如 `OIDC token exchange error - package not found` 表示包上没有 Trusted Publisher 条目）。`workflow_dispatch` 干跑也会过这一步，所以「干跑绿」不再被误读成「发布链路可用」。
- **npm 侧的两个前置**：包的 Trusted Publisher 条目要在 **Allowed actions** 里勾上 `npm publish`（新建条目默认只有 `npm stage publish`，直接发布会 `E403 OIDC permission denied for this action`）；OIDC 交换成功返回的是 201 而不是 200。
- **发布后校验改成轮询**：npm 先回 `+ pkg@version` 再异步处理版本，紧接着 `npm view` 可能 404；现在最多等 5 分钟再判失败，之后仍校验 `dist.attestations`。
- **首发结果**：`@starxer/chatterbox4dsh@0.3.0`，`latest` 指向 0.3.0，SLSA v1 provenance 齐全，npm 上的 tarball 与 Release 资产 sha256 一致。

**English**: `0.3.0` is the first release published through OIDC trusted publishing. Three first-run failures were fixed and guarded: setup-node v6 wrote a dummy `NODE_AUTH_TOKEN` into `.npmrc` whenever `registry-url` was set, so npm never exchanged the OIDC token (`E404 PUT`); the publish job now uses setup-node v7 without `registry-url` and asserts that no token can shadow OIDC; a new prerequisite step checks `id-token: write` and performs the same OIDC-to-npm token exchange npm does, printing npm's own body on failure (a 404 body like `OIDC token exchange error - package not found` means no Trusted Publisher entry). The npm side also requires the publisher's Allowed actions to include `npm publish` (new entries default to staged publishing only, which rejects direct publishes with `E403 OIDC permission denied`), and a successful exchange returns 201. Verification now polls `npm view` for up to five minutes because npm acknowledges a publish before the version is readable. Result: `@starxer/chatterbox4dsh@0.3.0` on npm with `latest`, SLSA v1 provenance, and a tarball byte-identical to the release asset.

## 0.3.0 (2026-11-05)

> 自 `0.2.0`（2026-09-08）以来累积的全部改动，**要求 DSH `0.2.x`**（peer `^0.2.0-rc.1`；在 `0.2.2-rc.1` 上构建、加载并完成飞书收发验证）。`0.2.0` 要求 DSH `0.1.3-alpha.x`，本版不再支持 0.1.x——这是本次唯一的破坏性变更。本机最后一次完整回归基线为 DSH `0.2.1-rc.2`，`0.2.2-rc.1` 的适配见下文「兼容」条。现行使用说明见 [项目首页](<./README.md>)，文档入口见 [文档导航](<./docs/README.md>)。
>
> The complete set of changes accumulated since `0.2.0` (2026-09-08). **Requires DSH `0.2.x`** (peer `^0.2.0-rc.1`; built, loaded and Feishu-verified on `0.2.2-rc.1`). `0.2.0` required DSH `0.1.3-alpha.x`, so 0.1.x is no longer supported — the only breaking change in this release. The last full regression baseline was DSH `0.2.1-rc.2`; the `0.2.2-rc.1` adaptation is the "兼容" entry below.

### 新增：权限卡接入 Auto review、智能体团队看板（`src/feishu-permission.ts` / `src/feishu-team.ts` / `src/index.ts` / `src/i18n.ts` / `docs/architecture.md`，2026-11-05）

两个能力都来自 DSH 官方实验插件，**是否启用由使用者决定**：插件只对接宿主已经广告出来的能力，没启用时不改变任何现有行为。

- **权限卡读宿主目录，而不是硬编码三个预设**：`/permission` 卡与 `permissionPresets.catalog()` 对齐（与 DSH Web UI 同一个读面）——配置预设按宿主顺序在前，`auto` 只在 auto-review 集成 live 时出现。**没装 auto-review 时卡片逐字不变**（三个按钮、无额外提示）；装上后多一个「🧪 自动审查 EXP」按钮与一行实验说明。
- **Auto 先确认再写**：对齐 Web UI 的风险确认对话框。点 Auto 只把卡片就地重画成确认卡（说明无沙箱运行、逐次审查、拒绝的调用仍会走审批、仍属实验性、会多耗 token），点「我已了解风险」才真正 `permissionPresets.set(session, 'auto')`；取消不写任何东西。集成已被卸载时 DSH 会拒绝，拒绝理由照旧显示在卡上而不是抛出。
- **Auto 与「完全权限」同色**：Auto 的固定组合就是无沙箱（完全权限），所以按钮改用与「完全权限」相同的红色 danger 提示；仅可查看 / 工作区内修改仍是蓝色 primary。
- **`/permission` 文本路径同步**：`/permission`（无参卡不可用时的文本列表）、`/permission <mode>` 的校验与回执都改为读目录，因此 `auto` 可用时 `auto` 也可直接命令切换；当前模式的读法改成优先 `permissionPresets.current()`（`auto` 与 `danger-full-access` 共享沙箱值，只读沙箱会把 Auto 会话显示成「完全权限」）。
- **智能体团队看板（新模块 `src/feishu-team.ts`）**：Agent Teams 只在宿主启用实验包并由 Agent 自动组队时产生 `team/member` / `team/task` 会话事件。模块把这些事件**只当触发**，在 flush 时读 lead 会话的 `agentTeam` 投影（版本化、派生视图 `ownerName`/`ready`/写入范围告警、坏记录 `failure` 都由宿主保证），因此不新增 peer 依赖、也不重写团队状态机。
- **更新逻辑与子代理看板一致**：复用 `feishu-panel` 的发送器——同名册变化**发新卡**（不就地改），同一突发合并、指纹去重、按聊天串行；看板内容 = 摘要 + 成员（Lead 只显示角色，队友显示运行/未运行/准备中/失败）+ 共享任务表（任务/状态/负责人/依赖，>12 行折叠成计数）+ 告警/坏记录行。成员活动读 live Agent registry，队友 `turn/start` / `turn/end` 走**非紧急**刷新（30s 地板），否则可续谈队友每轮都会把整张看板重发一遍；Lead 的回合是聊天自己的回合，永不触发看板。
- **没启用 / 读不到就不存在**：没有 Agent Teams 插件时根本不会有团队事件，看板不出现；投影服务缺失或读失败只记一次 info/warn 后静默降级（不阻塞 boot，关键坑 2）。
- **文档**：README 的能力列表、常用命令与配置说明补上这两项（并写明「实验插件未启用时行为不变」）；[文档导航](<./docs/README.md>) 的「当前行为速查」与 [架构](<./docs/architecture.md>) 的模块表/卡片表同步权限卡与团队看板的口径（Auto 与完全权限同色、切换前先确认、看板只发新卡）。
- **测试**：新增权限 Auto 10 例、团队看板 23 例（投影解析、指纹去重、`replyTo` 话题坐标、未绑定会话不出卡、任务变化发新卡、队友/Lead 回合差异、投影异常降级、dispose 后不再发）；全量 **1456 测试 / 73 文件**、`typecheck`、`build` 全绿。

**English**: Two optional DSH experimental plugins are now bridged without hard dependencies. The `/permission` card renders `permissionPresets.catalog()` instead of a hardcoded preset table, so the `auto` (Auto review) entry appears exactly when that integration is live — and stays byte-for-byte identical to the previous three-button card when it is not. Selecting Auto first repaints the card as the risk confirmation the Web UI shows, and only the confirm button writes the preset; a refusal (for example after the integration unloaded) is shown on the card instead of thrown. `/permission`'s text path lists and validates the same catalog, and the current mode now prefers `permissionPresets.current()` because `auto` and `danger-full-access` share the sandbox value. A new `src/feishu-team.ts` posts an Agent Teams board when the experimental team packages append `team/member` / `team/task` events to a Feishu-bound Lead session: the events are only triggers, the board reads the `agentTeam` projection at flush time, and updates reuse the send-only panel sender (coalescing, fingerprint de-duplication, in-order sends). Members, shared tasks, write-scope warnings and invalid-record failures are rendered from the projection; teammate activity comes from the live Agent registry and its turn edges refresh non-urgently, while the Lead's own turns never repost. Without the plugins nothing is posted and nothing changes. 1456 tests / 73 files, typecheck and build pass.

### 兼容：适配 DSH 0.2.2-rc.1（`src/harness.ts` / `src/index.ts` / `package.json`，2026-11-05）

上游 0.2.2-rc.1（0.2.1 → 0.2.2 跨 tuple，15638 commits、30 个新增包）改了两处插件用到的契约：

- **`agent/request` 不再允许改路由**：0.2.2 在提示词组装与 pre-step 之前固定本步的 provider/model/推理等级，`agent/request` 里再改会直接抛错（新代码提示改用 `agent.model.select()`）。插件的主路径一直走宿主自己的 `sessionController.selectModel`，这条 hook 只是「宿主没有 `selectModel` 时」的兜底；兜底保留但不会再被触发。同时把它依赖的 `AgentLike.ctx.on` 放宽成 `(...args: any[])`——Cordis 4.1.0 把事件名收窄为 `keyof Events`，原来的 `(event: string)` 结构性签名不再接受真实 `Agent`（`tsc` 3 处报错即此，非 API 被删）。
- **Session projection 的 `stateOf(session, key)` 已废弃**且每次调用打一条 warning：会话列表改用新的按 key 读面 `snapshot(session, ['sessionListMetadata', 'title', 'agentPreset'])`（0.2.2 只计算传入的单元，语义等价且一次读齐）。
- **依赖**：`devDependencies` 对齐到 `^0.2.2-rc.1`、`@deepseek-ai/cordis ^4.1.0`（`package-lock.json` 重新解析）；**`peerDependencies` 保持在 `^0.2.0-rc.1`**——运行时兼容闸按 `includePrerelease` 判定，这个范围同时覆盖 0.2.2-rc.1 与回滚目标 0.2.1-rc.5。
- **升级前彩排**：宿主 0.2.2-rc.1 在隔离 clone 里构建全绿（`--version` = 0.2.2-rc.1、residue 0、30 个新增包与改动包产物齐、102 个 client bundle）；插件对 0.2.2 类型 `typecheck` 通过、全量 **1423 测试 / 72 文件**（1 例 `feishu-deliver` 并发用例首次超时、单跑通过，属既有的负载 flaky）、`build` 通过；真实 profile 在隔离 `DSH_HOME` 冷启动：`apply() called`、0 兼容闸拦截、0 条 `patch: entry … not found`、0 个未知配置键、0 条废弃告警。
- **部署侧**：0.2.2 默认把 `fs-observation-policy` 行下发为 `disabled: true`（先读后写不再强制）。本机在 profile patch 里显式写回 `disabled: false`，保持升级前的行为不变（升级指南给的正规做法）；`apply_patch` 工具随 `standard` preset 默认关闭，本部署无新增工具。

**English**: DSH 0.2.2-rc.1 fixes the per-step model at prompt-assembly time, so `agent/request` can no longer change the route (plugins must call `agent.model.select()` before step preparation). The plugin already switches models through the host's `sessionController.selectModel`, so the only change needed was loosening the legacy fallback's structural `ctx.on` type (Cordis 4.1.0 narrowed event names to `keyof Events`). The deprecated per-key projection reader `stateOf(session, key)` was replaced with `snapshot(session, [...])` for the session list, dev dependencies moved to `^0.2.2-rc.1` / `cordis ^4.1.0` while peer ranges stay `^0.2.0-rc.1` (still covers both the new runtime and an rc.5 rollback), and the read-before-write policy row is re-enabled in the deployment's profile patch because 0.2.2 ships it disabled. Rehearsed against an isolated 0.2.2-rc.1 build (all gates, plugin typecheck, 1423 tests / 72 files, build, and a real-profile cold boot with zero compat denials) before switching.

### 新增：LaTeX 公式写成飞书原生可编辑公式（`src/doc-formula.ts` / `src/inline-markdown.ts` / `src/feishu-doc.ts`，2026-11-04）

起因：另一个 agent 在复习笔记里写 `$d = 0.61\lambda/NA$` 时踩到**静默吞内容**——飞书的 Markdown→块转换器不认公式：`$…$` 整段消失、`$$…$$` 变空文本块、`\[…\]` 反斜杠被吃掉。而飞书 docx API 其实**支持**公式（行内 `equation` 文本元素），只是转换器没实现。

- **写工具支持公式**：`feishu_doc_write` 在 `document.convert` 之前把公式换成分级占位符（行内 `DSHMFI…`、独占一行 `DSHMFB…`），转换后把占位符还原成 `equation` 文本元素。行内 `$…$` / `\(…\)` 留在原段落；独占一行的 `$$…$$` / `\[…\]` 变成居中、只含公式的文本段（读起来就是展示公式）。结果里的 `formulas` 报出写入了几个公式，`content_chars` 仍是源文件字符数。
- **不会误伤**：代码围栏与行内代码里的 `$` 原样保留；`$5` / `$10` 这类货币金额、`\$` 转义不当作公式；多行 `$$` 用 LaTeX `\\` 连接；某个占位符万一没被还原会打日志，不再静默丢内容。
- **块更新同样支持**：`feishu_doc_blocks update` 的 `text` 里 `$…$` 也解析成 `equation` 元素，与粗体/代码/链接并存。
- **读回**：`docs.v1.content.get` 把公式读成 `$…$`，所以读 → 改 → 写可以完整往返。
- **平台限制（已写进文档）**：docx **没有可创建的公式块**（`block_type` 选项列表不含 16），所以展示公式是「居中、只含 equation 的文本段」；上下标仍无行内样式，用公式代替。
- **真机验证（2026-11-04）**：创建含行内公式 + `\frac` 展示公式的文档（`formulas=2`）→ 读回 `$x^2 + y^2$` 与独占一行的 `$d = \frac{0.61\lambda}{n\sin\alpha}$`；行内代码里的 `$not a formula$` 保持代码；块更新写入 `前 $a+b$ 后 **粗体**` 后读回一致；探测文档已删除。
- 测试：新增公式提取/还原 10 例、行内解析公式 2 例、写工具端到端 1 例；全量 **1423 测试 / 72 文件**、`typecheck`、`build` 全绿。

**English**: Feishu's Markdown→blocks converter silently drops formulas (`$…$` vanishes, `$$…$$` becomes an empty paragraph, `\[…\]` loses its backslashes) even though the docx API supports formulas as an inline `equation` text element. `feishu_doc_write` now swaps formulas for typed placeholders before conversion and splices them back as equations: inline ones stay in their paragraph, a formula on its own line becomes a centred equation-only paragraph, code fences and inline code stay literal, currency amounts like `$5` are not mistaken for math, and an unresolved placeholder is logged instead of losing content. `feishu_doc_blocks update` understands `$…$` too, and reads come back as `$…$` so a read → edit → write round-trip works. Platform limits: docx has no creatable equation block type (so display formulas are centred text paragraphs) and no superscript/subscript style. Live-verified on the real tenant. 1423 tests / 72 files, typecheck and build pass.

### 新增：文档工具的发布登记、行内格式与大文档分批（`src/doc-registry.ts` / `src/inline-markdown.ts` / `src/feishu-doc.ts` / `src/feishu-doc-collab.ts`，2026-11-04）

起因：另一个 agent 用这批工具真实发布了两篇文档后给了实测评价（一次写入 313 块成功，但「改一段要重写整篇」「块更新把行内格式重置」「超长文档没底」）。逐条吸收后：

- **`feishu_doc_write` 新增 `publish` 模式**：把 `.md` 文件的**绝对路径**当键，第一次发布 `create`，之后再发 `replace` **同一篇**——「Markdown 当源文件、改完重跑一次」不再堆出重复文档。登记持久化在 `$DSH_HOME/lark-doc-registry.json`（路径问宿主 `dshHomePath`、原子 tmp+rename、最多 300 条、坏文件当空表），记 `documentId` + 上次自己写入后的 `revision`；登记里的文档被删或失去权限时自动回到新建。**防误覆盖**：若文档被人在飞书改过（当前 revision ≠ 登记值），发布拒绝并提示先 `feishu_doc_read` 拿新 revision，或显式 `allow_foreign_edits: true`。`create` 遇到已登记的同一文件会报错并指向 `publish`，避免悄悄建第二篇。`publish` 第一次发布也可以传 `target` 收养一篇已有文档。
- **块更新的行内格式**：`feishu_doc_blocks update` 的新文本现在按行内 Markdown 解析成多个 `text_run`（`bold` / `italic` / `strikethrough` / `inline_code` / `link`），不再整块压成纯文本；`src/inline-markdown.ts` 处理转义、嵌套、链接标签内的格式与 `snake_case` 不误判。整块结构（标题/列表/表格）仍归写工具。
- **大文档分批插入**：`documentBlockDescendant.create` 的 ~1000 块上限改为自动分批——按**顶层块**切、子树不拆、每批 ≤800，批间 `index` 递增。
- **标题去重**：显式 `title` 与正文首个 H1 相同时剥掉那行 H1（此前只在省略 title 时剥），不再出现两个一级标题。
- **路径错误**：相对 `path` 报错会直说「本工具不解析相对路径，请传绝对路径」，不再是裸 ENOENT。
- **真机验证（2026-11-04，真实租户）**：同文件连发两次 → 同一 `document_id`、第二次 `created=false`、读回只有新版本；手动改文档后再发布 → 拒绝；`allow_foreign_edits` 后成功；900 段正文 → **2 次**插入请求；两篇探测文档用 `drive.v1.file.delete`（维护 scope）删净。
- **文档**：README / 能力参考 / 架构补上 `publish`、登记文件、分批、行内格式与**已确认的平台限制**（docx 无上下标样式、不抓远程图片、评论不能回复线程、工具不删文档）。
- 测试：新增 registry 6 例、行内解析 8 例，写工具新增 publish/标题/分批/路径 10 例；全量 **1410 测试 / 71 文件**、`typecheck`、`build` 全绿。

**English**: `feishu_doc_write` gained a `publish` mode keyed by a Markdown file's absolute path — the first run creates the document, later runs replace that same document (registry in `$DSH_HOME/lark-doc-registry.json`, host-provided home, atomic write, 300-entry cap) and refuse to overwrite edits made in Feishu unless a fresh revision or `allow_foreign_edits` is supplied. `feishu_doc_blocks update` now parses inline Markdown into styled `text_run` elements instead of flattening to plain text, oversized bodies insert in batches of at most 800 top-level blocks, a body H1 duplicating an explicit title is dropped, and a relative `path` fails with the absolute-path rule stated. Live-verified against a real tenant (same document on re-publish, foreign-edit refusal, 900 blocks in 2 insert requests, probe documents deleted). 1410 tests / 71 files, typecheck and build pass.

### 改进：全量校对用户可见文案与 DSH Web UI 的术语（`src/i18n.ts` / `src/commands-i18n.ts` / `src/index.ts` / `src/feishu-streaming.ts`，2026-11-04）

对照本机 DSH `0.2.1-rc.5` 的客户端语言包（`packages/client/*/src/client/locale*.ts`）逐项核对插件文案，凡 Web UI 已有同一概念的一律采用它的中英文命名：

- **子智能体**（原「子代理」）：面板标题/列名/未命名项/`/subagents` 说明/归档确认里的活动类型/注入提示；模式 `可继续`（原「可续谈」）、`模式未知`（原「未知」）；文档同步。
- **推理等级**（原「思考强度」「推理强度」）：模型选择卡当前行、档位选择器、`/reasoning` 卡片与切换回执、`/status` 的推理一行、新会话默认模型行。选项文案里的 `关闭思考` 保留——Web UI 自己的帮助文本就是这么说。
- **提供商**（原「Provider」）：模型选择卡的 Provider 行/占位符/返回按钮/无模型提示；`provider 默认` → `提供商默认`。
- **权限**：卡片标题 `Permission` → `权限`；当前行改为 `访问模式：`（Web UI 的说法）；说明改为「权限预设（沙箱模式与审批策略）」；`/permission` 与 `/help` 同步。三个预设名（仅可查看/工作区内修改/完全权限）本来就与 Web UI 逐字一致。
- **会话操作**：`改名` → `重命名`（含结果卡与失败提示），`Detach` → `释放`，`归档`/`置顶` 补成 Web UI 的 `归档会话`/`置顶会话`；归档确认里的活动类型改为「进行中的回合 / 运行中的子智能体 / 后台任务 / 定时提醒」。
- **后台任务**：`已停止` → `已取消`、`失败` → `已失败`（对齐 Web UI 任务状态）。
- **注入 / 压缩 / 交付 / 待办**：`注入上下文` → `上下文注入`（Web UI 原文），`已折叠 N 条历史记录` → `已压缩 N 条历史记录`，`交付物 / 文件投递` → `交付文件`（Web UI `row.title`），待办摘要改为 `任务清单 · 进行中 / 待处理 / 已完成`（Web UI 的任务状态用词）。
- **去掉面向用户的内部术语**：`sessionController.fork 缺失`、`这个宿主的 agent 不支持…`、`当前 turn`、`工作区 WebUI` 等改为「当前部署…」「本轮…」「Web UI」；`/status` 卡里原本中英混排的 `**Activity:** / **Tokens:** / **Context:**` 改为本地化标签（`活动` / `Token 用量` / `上下文`，数字行采用 Web UI 的 `N 轮 · N 步 · N 次工具调用`）；`Agent 模板` → `Agent 预设`，`模板` → `预设`。
- 核对后确认**已经一致**的部分：权限预设名、交付文件标题、工作步骤四档（简洁/标准/详细/完全展开）、压缩卡三态、`本轮运行失败` / `API 密钥无效`、审批 `允许一次`/`拒绝`、自动回合触发原因、`深度求索中`、`上下文注入` 的行动词（已载入/已新增/已更新/已移除）、`第 N 轮` 等。
- 测试：更新受影响的断言（会话面板按钮、归档确认活动、权限卡当前行、注入行前缀、待办摘要、`/help` 停止说明、交付卡标题不复述）；全量 **1384 测试 / 69 文件**、`typecheck`、`build` 全绿。

**English**: Audited every user-visible string against the local DSH `0.2.1-rc.5` client locales and adopted the Web UI's own wording wherever it already names the concept: subagents (子智能体), reasoning effort (推理等级), provider (提供商), permission title/current row (权限 / 访问模式), session actions (重命名 / 释放 / 归档会话 / 置顶会话), background-job states (已取消 / 已失败), context injection (上下文注入), compaction count (已压缩), deliverables (交付文件) and the todo status words (进行中 / 待处理 / 已完成). Developer jargon was removed from end-user copy (`sessionController.fork`, `this host's agent`, `current turn`, `workspace WebUI`), and the `/status` card no longer mixes English labels into Chinese output. 1384 tests / 69 files, typecheck and build pass.

### 改进：`/busy` 与状态卡改用 WebUI 的正式说法（`src/i18n.ts` / `src/feishu-busy.ts` / `src/index.ts` / `src/channel.ts`，2026-11-04）

- **术语纠正**：`Enter while busy` / `忙碌时进入` 是对 WebUI 设置名的生硬直译，而飞书里根本没有 Enter 键。现在统一采用 DSH WebUI 自己的中英文命名：**繁忙时的发送行为**（`Send behavior while busy`），两个选项译为 **排队发送** / **插话发送**（English 仍为 `Queue` / `Steer`）。
- 覆盖三处用户可见位置：`/busy` 交互卡片（标题、当前模式、提示、按钮）、Turn Complete footer、`/status` 的同一行；`/busy` 的文本回退路径与 `/help` 里的命令说明同步改写。
- 卡片标题不再硬编码英文，改走 i18n（新增 `busyCardTitle`）；顺带删掉五个从未被引用的旧 busy i18n 键（`busyTitle` / `busyIntro` / `busyQueueLabel` / `busySteerLabel` / `busyCurrentOption`），避免以后再被误用。
- 测试：更新 busy 卡片与 footer 的断言，新增英文 locale 卡片一例；全量 **1384 测试 / 69 文件**、`typecheck`、`build` 全绿。

**English**: `Enter while busy` / `忙碌时进入` was a literal translation of the WebUI setting name, and a Feishu chat has no Enter key at all. The busy picker card, the Turn Complete footer and `/status` now use the WebUI's own wording: **Send behavior while busy** (zh 繁忙时的发送行为) with the options **Queue** / **Steer** (zh 排队发送 / 插话发送). The card title is localised instead of hard-coded, five unused busy i18n keys were removed, and `/help`'s `/busy` description was reworded. 1384 tests / 69 files, typecheck and build pass.

### 新增：启动/重启后自动通知最后活跃会话（`src/feishu-startup-notice.ts` / `src/harness.ts` / `src/index.ts`，2026-11-04）

- 插件在**进程启动后第一次连上飞书**时，向**最后活跃的会话**发一条文本（不调用模型）：`DeepSeek Harness 已恢复在线，可以继续对话。`
- 若那个会话的上一回合没有正常结束（DSH 停止/重启把它打断），追加：`上次对话在服务重启时中断，未完成的内容可能需要重新发起；发送任意消息即可继续。`
- 文案以终端用户可读为准：使用产品全称 `DeepSeek Harness`，不出现 `turn/回合`、连接状态码等内部术语，也不重复说明「飞书已连接」（用户能收到消息本身就是证明）；只说明「现在可用」与「怎么继续」；中英文一致。
- 实现：bridge 在 `turn/start` / `turn/end` 持久化「session 最后活动时间」与「回合未结束」标记（写进 `lark-session-map.json`，原子写）；**入站消息也算活跃**（`noteSessionActivity`），即使进程在第一个回合完成前就重启，下一条通知仍找得到聊天。通知选最近活跃且能解析到飞书 chat 的 session，话题内回复带 `replyInThread`/`replyTo`，送达后才清标记；`dispose()` 不清这两张表，保证重启后提示不丢；`globalThis` 按 pid 去重，热重载不重复发；未发送时也打一行 `startup notice skipped: <reason>`，不静默。
- 测试：bridge 持久化（含「入站消息只算活跃、不算中断」）+ 通知模块 7 例；全量 **1383 测试 / 69 文件**、`typecheck`、`build` 全绿。

**English**: On the first channel connection after a process start the plugin posts one model-free text into the last active chat ("DSH started; Feishu is connected"), adding an "this turn may have been interrupted — send a message to continue" line when the bridge's persisted `turn/start` marker was never cleared by `turn/end`. The session activity and interrupted markers are persisted in the bridge state file (atomic write), `dispose()` deliberately keeps them, and a pid-keyed flag prevents repeats on hot reload.

### 改进：文档图片可下载到本地、写入对限流重试（2026-11-04）

- **图片可真正查看**：`feishu_doc_read` 新增 `download_images`，通过 `drive.v1.media.download`（scope `docs:document.media:download`）把文档里的图片下载到临时目录，`images[].path` 可直接用文件工具打开/读图。此前只给临时 URL，agent 实际看不到图。
- **限流重试**：块插入、清空正文、图片上传、图片挂载四个写调用遇到飞书限流（业务码 `99991400` 或 HTTP 429）会自动退避重试两次（600ms / 1500ms）；限流拒绝发生在写入生效前，重试安全。图片较多的写入不再一撞 3 次/秒就整体失败。
- **测试**：新增「图片保存到本地」「限流后重试成功」两例；全量 **1375 测试 / 68 文件**、`typecheck`、`build` 全绿。

**English**: `feishu_doc_read` can now save a document's images to local files (SDK media download, returned as `images[].path`) so the agent can actually open them, and the four write calls retry twice with backoff when Feishu answers with its rate-limit codes (`99991400` / HTTP 429). 1375 tests / 68 files, typecheck and build pass.

### 改进：文档工具可用性（`.md` 文件输入、格式守卫、评论作者、图片链接、版本强制，2026-11-04）

1. **`feishu_doc_write` 支持 `path`**：直接从工作区 `.md` 文件读正文（长文档不必再塞进工具参数），相对图片按该文件目录解析；`create` 的标题默认取首个 `# 标题` 或文件名。
2. **读取保真**：`docs.v1.content.get` 返回的 HTML 表格在读取层重写成 Markdown 表格；文档里的图片通过 `drive.v1.media.batchGetTmpDownloadUrl`（新增 scope `docs:document.media:download`）返回**临时下载链接**，读取结果里 `images[].url` 可直接取用（会过期）。
3. **`replace` 增加格式守卫**：写前扫块，发现 Markdown 表达不了的块（callout、grid、file、sheet 嵌入等）直接拒绝，并列出类型；确认要放弃这些结构时传 `allow_format_loss: true`。
4. **`append` 也强制 `revision`**：所有改已有文档的写入都必须带 `feishu_doc_read` 返回的 `revision_id`（`create` 除外），彻底去掉「不传就无保护」的路径。
5. **评论带作者**：`feishu_doc_comments` 的评论与回复现在返回 `user_id` + 解析后的 `user_name`（contact 查询，按调用上限 10 个、带缓存）。

**补丁 2**：`create` 从正文首个 H1 推导标题时，会把那一行 H1 从正文里去掉（否则标题在文档里出现两次）。

**补丁**：读取结果的渲染行现在会把图片的临时下载链接打印出来（此前 URL 只在结构化输出里，模型看不到）。

**平台限制（未做，已确认原因）**：

- **自动把应用加成文档协作者不可能**：`permissionMember.create` 要求调用方已有该文档权限（鸡生蛋）；用户必须先自己把应用加为协作者。
- **按标题搜索不可用**：`search.v2.docWiki.search` 语义是「当前用户可见的文档」，应用身份（tenant token）实测 0 结果（`search_cold`），即使开通 `search:docs:read` 也一样；要用需 user_access_token 或本地索引。

**验证**：`tests/feishu-doc.spec.ts` 23 例（新增：`.md` 文件输入+相对图片、append 缺 revision、replace 格式守卫、HTML 表格转 Markdown、图片链接）、collab 6 例（作者名）；全量 **1372 测试 / 68 文件**、`typecheck`、`build` 全绿。

**English**: `feishu_doc_write` can take a Markdown file through `path` (relative images resolve against its directory, title defaults to the first H1 or the file name); reads rewrite Feishu's HTML tables back to Markdown and return temporary download URLs for embedded images (new `docs:document.media:download` scope); `replace` refuses documents containing blocks Markdown cannot reproduce unless `allow_format_loss: true`; `append` now also requires the revision id; comments include author ids and resolved names. Two gaps are platform-limited: an app cannot grant itself collaborator access, and tenant-token document search returns no results (it is user-visible search). 1372 tests / 68 files, typecheck and build pass.

### 修复：replace 强制版本守卫、发起人共享跨重启、维护权限独立成项（2026-11-04）

**`replace` 现在必须带 `revision`**：它会删掉整篇正文，所以不接受「没有证据证明副本是最新的」调用；缺失时直接报错并提示先 `feishu_doc_read`（`append` 仍可选）。彻底消除「模型忘了传 revision 就静默覆盖」的路径。

**发起人身份落盘**：`chatToSender`（chat → 最后发言者 open_id）并入 bridge 的会话状态文件，加载时只接受 `ou_` 前缀、写入仅在值变化时触发；重启后由飞书发起的 `create` 仍能把文档共享给发起人，不再因为内存清空而 `shared=false`。

**维护权限独立成项**：`space:document:retrieve` / `space:document:delete` 单列为 `FEISHU_DOC_MAINTENANCE_SCOPES`，**不进扫码默认权限**（删除权不该默认授予，文档工具本身不删除任何文档）；需要清理时用 `applicationConfig.patch` 的 `scope.add_scopes` 显式开通。本部署已开通（应用权限 42→44），并用它清掉了 5 篇探测文档，只保留 1 篇演示文档。

**验证**：新增 2 例（`replace` 缺 revision 被拒、发起人跨重启恢复）；全量 **1368 测试 / 68 文件**、`typecheck`、`build` 全绿。

**English**: `replace` now requires the `revision_id` from `feishu_doc_read` (append keeps it optional), the chat→last-sender open id is persisted with the session map (loaded only for `ou_` values, saved on change) so a created document stays shareable after a restart, and the two maintenance scopes (`space:document:retrieve`, `space:document:delete`) live in their own exported constant and are deliberately absent from the scan defaults. The deployment granted them explicitly and used them to delete five probe documents. 1368 tests / 68 files, typecheck and build pass.

### 新增：文档协作工具——版本守卫、评论、块级编辑、图片读回（`src/feishu-doc.ts` / `src/feishu-doc-collab.ts`，2026-11-04）

**版本守卫**：`feishu_doc_read` 现在返回 `revision_id`；`feishu_doc_write` 新增 `revision` 参数，写前比对当前版本，不一致直接失败并提示重新读取。**依据**：飞书的 `document_revision_id` 参数**不会拒绝过期版本**——用旧 revision 调 `documentBlockDescendant.create` 实测仍然 `code=0` 并写入，所以乐观锁只能放在应用层（剩余竞争窗口毫秒级）。

**评论**：新增 `feishu_doc_comments`。`list` 返回评论线程（id、是否全文评论、是否已解决、锚定引用、回复）；`create` 发一条**全文评论**。飞书的创建接口只支持全文评论，且**回复全文评论会被拒**（`1069302 The comment section does not allow replies`，实测），因此不提供回复动作，工具描述里写明。

**块级编辑**：新增 `feishu_doc_blocks`。`list` 返回块 id / 类型 / 文本预览 / 图片素材 token；`update` 用 `documentBlock.patch` 的 `update_text_elements` 就地改一个块的文本——不动其他块，也不动 Markdown 转换覆盖不到的人工结构（callout、折叠、分栏等）。代价是该块的**行内样式重置为纯文本**。

**图片读回**：Markdown 读取永远不含图片（`docs.v1.content.get` 的口径），所以读取工具额外做一次块扫描，返回 `images: [{ block_id, token }]`，并在元数据行标注图片数量。

**权限**：不需要新 scope——评论用平台模板自带的 `docs:document.comment:*`，块级接口用已有的 docx 块权限。

**验证**：新增 `tests/feishu-doc-collab.spec.ts`（6 例：评论列取/创建/必填、块列取/更新/必填），`tests/feishu-doc.spec.ts` 增至 18 例（版本 + 图片读回 + 版本冲突拒绝）；全量 **1366 测试 / 68 文件**、`typecheck`、`build` 全绿。真机侧已实测评论创建/列表、块 patch、revision 递增与「过期 revision 不被拒」。

**English**: Adds a collaboration layer on top of the document tools: `feishu_doc_read` now returns the revision id and the image blocks the Markdown body omits, `feishu_doc_write` accepts a `revision` and refuses to write when the document moved (the platform's `document_revision_id` does not reject stale revisions — verified), `feishu_doc_comments` lists/creates whole-document comments (replying to them is rejected with `1069302`, so no reply action), and `feishu_doc_blocks` lists blocks with ids/types/text/image tokens and rewrites one block in place via `update_text_elements` (inline formatting becomes plain text). No new scopes were needed. 1366 tests / 68 files, typecheck and build pass.

### 新增：文档图片自动上传 + 新建文档自动共享给对话用户（`src/feishu-doc.ts` / `src/harness.ts` / `src/channel.ts` / `src/provision.ts`，2026-11-04）

**背景**：应用身份（tenant token）建出的 docx 归**机器人自己**所有（owner = bot 的 open_id，实测），用户拿到链接打不开；同时 Markdown 里的图片此前会被整块丢弃。

**图片**：解析 Markdown 里的 `![alt](target)`，只接受**绝对路径的本地文件**（png/jpeg/webp/gif、≤10 MB；远端 URL 不抓、相对路径无可靠基准），按出现顺序保留对应的 image 块。插入块后用 `drive.v1.media.uploadAll`（`parent_type: docx_image`、`parent_node` = image 块的 `block_id`）上传素材，再 `documentBlock.patch` 的 `replace_image: { token }` 挂上去。每张图独立失败、只记跳过，不中断整篇。

**共享**：bridge 在每条入站消息上记住该 chat 最后一个发言用户的 open_id（**仅内存**，重启丢失即跳过共享）；`create` 成功后调 `drive.v1.permissionMember.create`（`member_type: openid`、`perm: edit`、`need_notification: true`）把文档共享给该用户。`append` / `replace` 不共享（文档已有归属）。

**权限**：扫码流程的 `FEISHU_DOC_SCOPES` 增加 `docs:document.media:upload`、`docs:permission.member:create`；当前应用已通过 `applicationConfig.patch` 补到 42 项（均 `grant_status=1`）。

**验证**：`tests/feishu-doc.spec.ts` 增至 16 例（新增：图片引用分类、上传+`replace_image` 调用形状、远端图片跳过、`create` 共享、`append` 不共享）；全量 **1358 测试 / 67 文件**、`typecheck`、`build` 全绿。真机 API 侧已实测 `uploadAll` / `patch` / `permissionMember.create` 均 `code=0`；工具路径待重启后复验。

**已知边界**：`docs.v1.content.get` 读回的 Markdown **不含图片引用**（实测），所以读回不能用来判断图片是否嵌入；被跳过的图片会在文档里留下空图片占位。

**English**: Local images in the Markdown are now uploaded and embedded (absolute paths only, png/jpeg/webp/gif up to 10 MB; remote URLs are never fetched) via `media.uploadAll(parent_type: docx_image)` plus `documentBlock.patch` → `replace_image`. A newly created document is shared with the user who asked for it through `permissionMember.create` (the chat's last sender open id is kept in memory by the bridge; when it is unknown the share step is skipped and reported). The scan flow now also requests `docs:document.media:upload` and `docs:permission.member:create`; the existing app was topped up to 42 granted scopes. 16 document tests (5 new), 1358 tests / 67 files, typecheck and build pass; the live API calls were verified individually. Reading a document back as Markdown does not include image references.

### 变更：扫码建应用补齐在线文档权限；当前应用已在线补齐并完成端到端验证（`src/provision.ts` / `src/feishu-doc.ts`，2026-11-04）

**权限**：平台模板本就带 `docx:document:readonly`、`docx:document:write_only`、`docx:document.block:convert`、`wiki:node:read`、`drive:drive.metadata:readonly`，缺的只有两项——`docx:document:create`（新建文档）与 `docs:document.content:read`（Markdown 读取）。扫码流程新增 `FEISHU_DOC_SCOPES` 把这两项预填给以后创建的应用。

**当前这个应用**：用自身凭证调 `application.v7.applicationConfig.patch` 的 `data.scope.add_scopes` 补齐（`code=0`，`application.scope.list` 从 38 项变 40 项、两项均 `grant_status=1`，免审权限立即生效），`document.create` 从 `99991672` 变为成功。

**端到端**：`feishu_doc_write`（create）→ `document.convert` 27 块 / 18 个一级块 → `documentBlockDescendant.create` → `feishu_doc_read` 读回，全部成功。回读与写入的差异如实记录在 [能力调研](<./docs/feishu-capabilities.md>) 第八节：标题是正文首个 H1 块（`docs.v1.content.get` 一并返回）、表格回读为 HTML `<table>`、代码块语言被规范化（`js`→`JavaScript`）、已完成待办回读带删除线、行内样式与 H1–H6 完整保留。

**顺带修正**：`feishu_doc_read` 的渲染不再在正文前重复输出一次标题（文档正文首块就是标题），标题改放元数据行。

**仍需注意**：删除文档需要 `drive:drive` 或 `space:document:delete`（未申请），因此 API 建出的探测文档无法自行删除；应用自建文档对普通用户默认不可见，要分享需另加协作者。

**验证**：`tests/provision.spec.ts` 断言新权限已进 `addons.scopes.tenant`；全量测试 / `typecheck` / `build` 全绿；真机建文档、写块、读回均通过。

**English**: The scan flow now pre-fills `docx:document:create` and `docs:document.content:read` (the platform template already covers readonly/write_only/convert/wiki read). For the existing app both scopes were added through `applicationConfig.patch` → `scope.add_scopes` (`code=0`, 38→40 scopes, both `grant_status=1`, effective immediately), turning `document.create` from `99991672` into success. Verified end to end: create a document, convert 27 blocks, insert, then read it back as Markdown; the read-back differences (title as the first H1 block, tables as HTML, normalized code language, strikethrough on completed todos) are documented. The read tool no longer repeats the title above the body.

### 新增：飞书在线文档读写工具 `feishu_doc_read` / `feishu_doc_write`（`src/feishu-doc.ts`，2026-11-03）

**动机**：在此之前，飞书通道只把「聊天」翻译成卡片；用户的真实工作却常常在飞书在线文档里，agent 拿不到也写不进。这两把工具让模型直接以 **Markdown** 读写 docx 文档，而不是把文档内容复制进聊天。

**读**（`feishu_doc_read`）：接受 `…/docx/<token>`、`…/wiki/<token>` 链接或裸 token。wiki 链接先经 `wiki.v2.space.getNode` 解析成底层 docx；正文优先用 `docs.v1.content.get`（`content_type: markdown`，唯一返回 Markdown 的接口），该权限缺失时降级到 `docx.v1.document.rawContent` 纯文本并在结果里标 `format: text`。长文按 `max_chars`（默认 20,000，上限 60,000）截断并给出 `next_offset`，可以续读。

**写**（`feishu_doc_write`）：三种模式——`create`（`docx.v1.document.create` + 插入块）、`append`（插到正文末尾）、`replace`（`documentBlockChildren.batchDelete` 清空后重写）。Markdown 先经 `docx.v1.document.convert` 转成原生块，再用 `documentBlockDescendant.create` 一次插入（`children_id` 取 `first_level_block_ids`）。写回前递归剥掉只读字段（表格 `merge_info`、`comment_ids`、`parent_id`）；**图片块跳过**（转换产物没有素材 token，插入会让整次请求失败），结果里报 `skipped_images`。只支持新版文档（docx），旧版 `doc`/`sheets`/`bitable` 明确报错。

**权限（2026-11-03 真机探针，应用身份）**：本租户当前**缺两个 scope**，工具上线前需在开发者后台开通——`docx:document`（或仅新建时 `docx:document:create`）与 `docs:document.content:read`；两者未开通时分别返回 `99991672` 并给出申请链接。其余链路（文档/块读写、convert、wiki 解析、drive 元数据）已过权限闸门。另外应用身份只能操作**已把应用加为协作者**的文档。

**验证**：新增 `tests/feishu-doc.spec.ts`（11 例：目标解析、wiki 解析、截断续读、纯文本回退、图片剔除、append/replace/create 的调用形状、缺 target 报错）；全量测试、`typecheck`、`build` 全绿。真机端到端待 scope 开通后补测。

**English**: Adds `feishu_doc_read` / `feishu_doc_write` model tools so the agent can read docx documents (and resolve wiki links) as Markdown and write them back as native blocks through `convert` + `documentBlockDescendant.create`, in `create` / `append` / `replace` modes. Reads fall back from the Markdown endpoint to `document.rawContent` when the Markdown scope is missing; long bodies truncate with a `next_offset`. Image blocks are skipped (converter output carries no media token), read-only fields are stripped before insert, and only docx is supported. Live probing on 2026-11-03 shows this tenant still needs `docx:document` (or `docx:document:create`) and `docs:document.content:read`; every other call in the chain passes the permission gate. 11 new tests; full suite, typecheck and build pass.

### 修复：同一轮出现两张一模一样的「✅ 完成」卡（`src/feishu-streaming.ts` / `src/channel.ts`，2026-10-30）

**现象**：`compact` 档的一轮结束后，话题里出现两张标题与正文都相同的卡（`✅ 完成 · 2m39s`，正文逐字一致）：一张是承载答案的紧凑过程卡收尾，另一张是 `channel.ts` 的兜底回答卡。

**取证**：日志顺序 `[send] … via card=…` → `[update] … seq=1` → `[reply] no step card carried the text → posting 1 reply card(s)`，且期间**没有**任何 `[update] failed`。也就是说收尾写入是成功的，但 `flushed()` 判定「本轮没有任何带正文的卡确认落地」（`delivered === 0` 或 `failed > delivered`），于是撤回「正文已上屏」标记、由 `channel.ts` 补发一张同样的卡。

**修法**（两层，都不放宽坑 45 的保护）：
1. **收尾写不再误判**：`feishu-streaming` 记住最后一次**确认落地**的正文；之后若一次写入被拒、而它的正文与已落地的一致（说明只改了表头/指标），不再记失败——答案已经在屏幕上，缺的只是 chrome。
2. **兜底前比对内容**：`channel.ts` 准备补发回答卡前，先问流式侧「最新渲染的那张卡是否已经显示这段正文」；是则跳过补发（仍照常发交付卡与自动投递），从根本上避免同内容双卡。
3. 诊断：`flushed()` 现在打一行 `delivered=… failed=… keepNote=…`，判定依据不再隐身。

**验证**：新增 2 例（流式侧「只改表头的写入被拒不动标记」；`startChannel` 侧「卡已渲染同一答案时不补发」），全量 **1342 测试 / 66 文件**、`typecheck`、`build` 全绿。

### 修复：通道停机不再「静默半关」，生命周期有可见日志（`src/channel.ts`，2026-10-29）

**背景**：同日一次插件热重载后飞书**出站正常、入站全丢**，排查时发现两件事都不可见：① 连接建立/断开只走 Host logger 的 `info`，而本部署该级别被过滤 ⇒ 日志里从没有过这两行；② `stop()` 里 `withTimeout(channel.disconnect())` 超时后只是「不再等」，既不说明也不再尝试关闭。

**实现**：连接建立/断开同时写 stdout（`channel up (inbound live)` / `channel down (socket closed, pipeline drained)`）；`channel.disconnect()` 内部分两步——先关 socket，再排空 SDK 发送管线——所以排空失败/超时时明确打印 `channel down with an un-drained pipeline (...)`，说明 socket 关闭已发出，并**照常 dispose bridge**，不再让卡住的排空把整个停机拖成 rejection，也不让它伪装成「什么都没发生」。

**验证**：`tests/plugin.spec.ts` 的「disconnect 失败」用例改为断言新契约（不 reject、如实上报、仍 dispose bridge）；全量 1340 测试 / 66 文件、`typecheck`、`build` 全绿；重启后日志确认 `channel up (inbound live)`，入站恢复。

**English**: After a hot reload the bridge could keep sending while receiving nothing, and neither the connect/disconnect lines nor the abandoned pipeline drain were visible (the Host logger's `info` level is filtered in this deployment, and a timed-out `disconnect()` was swallowed). Connect/disconnect now also go to stdout, and a drain that does not settle is reported as `channel down with an un-drained pipeline (...)` — the socket close was already requested — while the bridge is still disposed. The disconnect-failure test now asserts that contract. 1340 tests / 66 files, typecheck and build pass; the restart log shows `channel up (inbound live)` and inbound works again.

### 修复：快捷切换模型「卡说成功、实际没换」（`src/harness.ts` / `src/feishu-model-select.ts` / `src/commands.ts`，2026-10-29）

**现象**：在飞书里 `/model` 卡选过模型后，再用「🕘 最近使用 / ↺ 切回上次使用 / `/model last` / 推理档位」切换，卡片显示「✅ 已切换」，但下一轮请求仍用旧模型。真机取证（会话日志）：17:55 用确认卡切到 `cpa-codex/gpt-6.1-terra`（生效，17:57 起所有 `request/header` 都是 terra）；20:04 点「切回 `gpt-6.1-sol`」，卡读回是绿色「✅ 已切换 \`cpa-codex/gpt-6.1-sol\`」，而 20:16–21:16 的每一次请求**都还是 terra**，且没有任何新的 `model/selection` 事件。

**根因**：两条路线抢同一个 waterfall。宿主的 `sessionController.selectModel` → `agents.selectForNextRequest` 会给该 agent 装 `installModelSelection`（`system-prompt/assemble` + `agent/request` 两个监听器）；插件的 `harness.switchRoute` 自己另装一对同样的监听器。Cordis waterfall 是「**先注册的在外层、返回值最终生效**」（`dispatch` 按注册顺序 `shift`，外层拿到内层结果再覆盖），所以 17:55 那次（宿主先装）永远把 20:04（插件后装）的覆盖改回去 —— 而 `switchRoute` 只看「agent 存不存在」，照样返回 `ok:true`，卡片就诚实地（但不正确地）报了成功。

**修法**：`switchRoute` 主路径改为调用宿主的 `sessionController.selectModel` —— 与 WebUI 选择器、飞书 `/model` 确认卡**完全同一个入口**（`agents.selectForNextRequest` + `model/selection` 事件），只有在宿主没有 `selectModel` 时才退回原来的本地钩子。新增失败原因 `rejected`（带宿主原始理由），卡片与命令都显示真实原因，不再伪装成功。

**语义变化（如实记录）**：所有切换现在都会同步**全局默认**（`selectModel` 的固有行为）。它只作为**以后新建会话**的种子；已有会话的路线按「本会话 pending → 自己日志里的 `request/header` → 默认」解析（`packages/api/session-controller/src/agent.ts:290`），所以**别的会话不会被改**。相关文案（模型卡两条成功脚注、`/model last`、`/reasoning`）已同步改为「只影响本会话；全局默认同步为它，只作用于以后新建的会话」，不再声称「没有改全局默认」。`README.md` 同步。

**验证**：`tests/harness.spec.ts` 新增 3 例（走 controller 且断言入参 sessionId/effort；controller 拒绝时返回 `rejected` + 原始理由；无 controller 时退回本地钩子并区分 no-agent / ok）；`typecheck` / 全量测试 / build 全绿。**真机确认（2026-10-29 22:57）**：点「🕘 最近使用 → `cpa-codex/gpt-6.1-sol`」后会话日志新增 `model/selection = cpa-codex/gpt-6.1-sol`，下一轮 `request/header` 同步变为它 —— 卡面与真实路线终于一致。

### 改进：可配置的 5 秒耗时刷新与附件等待文字（2026-10-29）

- 运行中耗时刷新默认由 30 秒改为 **5 秒**，与步骤占位计时共用 `elapsedRefreshSeconds`（3／5／10／30 秒）。`/display` 卡片增加间隔按钮，文本命令支持 `/display tick [3|5|10|30]`；持久化后重绘同一张卡，不重建通道。已排定的定时器不取消，下次排程读取新值；慢写期间只保留最新一版刷新。
- 图片／文件／视频／语音没有用户文字时先存入 DSH 附件库，**不启动回合**。最后一个附件成功接收后静默 3 秒发累计数量提示；新成功附件重置倒计时，失败添加不重复提示。文字先到就取消未发提示、将暂存与本条消息一次提交；查询命令不消费暂存。
- 按聊天／话题隔离。禁用 SDK 的聊天级批次合并、保留串行队列，避免资源被归到最后一条消息的话题或吞掉后续斜杠命令。成功换绑清旧暂存，首次 onboarding 可认领初次绑定；在途上传核对绑定代际，避免跨会话。原生接受前的失败恢复附件、不重复提交文字；清理取消提示，不触发回合。暂存关联为内存态，重载不恢复，已落库对象不删除。
- 图片上限动态读取 `attachments.imageLimits`，累计**原始编码字节**、图片数与最大单图大小，提交前重新校验；本次新增超限不清掉此前暂存。图片保存改走原生 `saveImages()` 批次入口；通用文件无插件自设数量／大小配额。飞书传输约束与宿主准入政策分开。通道断开与 bridge 清理等待均有界。

**English:** Running elapsed clocks now default to five seconds, configurable through the same-message `/display` card or `/display tick` (3/5/10/30). Image/file/video/voice-only messages stage durable attachment references without starting a turn; after three quiet seconds a cumulative receipt asks for text. Further successful uploads debounce again, text consumes the draft, and commands leave it untouched. Chat/topic isolation, binding generations, native-admission rollback and original-image-byte accounting prevent cross-session delivery and silent loss. Image budgets follow the host's live policy; generic files gain no invented quota. Staging associations are memory-only and are not restored after reload.

**验证 / Validation:** 66 个测试文件、1337 项测试通过；host/client typecheck 与插件 build 通过。新增防抖、限额、话题隔离、绑定变化、接受前回滚和跨代 reservation 回归。代码已构建，尚未重启部署；真实飞书点击／上传验收待部署后进行。

### 改进：`/display` 卡片改成 `/busy` 那样**同一张卡就地更新**（`src/feishu-display.ts`，2026-10-28）

**反馈**：点选 `display` 卡片的按钮后，旧卡「内容原样保留 + 表头转灰 + 底部一句『此卡片已失效』」，并要求「改成 Busy 卡片那样的」。

**取证（先比对了仓库里所有交互卡的旧卡处理）**：`/new` 是「整卡改写为绿色结算卡（`mode: 'replace'`）」；`/new` 的目录翻页是「收成灰色失效提示」；问题卡是「就地改写成结算卡」；交付确认卡是「发新卡 + 旧卡去按钮」；而 `/busy`、`/permission`、`/model`、`/session` 都是**同一张卡就地重绘**。`/display` 当时是唯一还在「保留内容 + 失效脚注」的决策卡。

**实现**：翻回设计文档的方案 C，与 `/busy` 统一——`open()` 用内嵌卡发送（`channel.send`），点击后用 `channel.updateCard(messageId, card)`（`im.v1.message.patch`）重绘**同一条消息**；`DisplayCardChannel` 收敛为 `send` / `updateCard` / `onCardAction`；去掉 `card-supersede` 接线与 messageId→chat 记忆表（点击按 payload 处理、重绘按来源 messageId 定点，**插件重启前发出的卡重启后仍可用**）；已选中档位按钮加 `disabled: true`（状态而非动作，同 `/busy`）；重绘失败只 `warn`（设置已落库，卡面保留上一版）。

**已知取舍**：就地更新在飞书侧「改 2–3 次后可能停止投递按钮回调」（关键坑 11）。接受而不绕开的理由：`/busy`、`/permission`、`/model` 已长期依赖就地更新；本卡每次写入都由人手点击触发；若真失效，重新 `/display` 即得新卡。没有做「N 次后换新卡」的自适应——那正是本次要消除的多卡/失效卡。

**验证**：`tests/feishu-display.spec.ts` 重写为就地更新契约（15 例：发一张卡、点击同一 messageId 重绘、档位点击同样就地重绘且选中项 disabled、异步写未落库前不重绘、首次发送落在原话题、重启前旧卡点击可用、非法 payload 不写不绘、`stop()` 后连在途点击也忽略、重绘失败只 warn）。`docs/display-card-design.md` 追加第十节记录改版理由与差异。`typecheck`（含 client）/ 全量测试 / build 全绿。**未重启**。

**English**: The operator asked for the `/display` card to behave like the `/busy` card. A survey of every interactive card showed three retirement shapes in the repo — `/new` rewrites the clicked card into a green settlement card, the folder-browser pages collapse to a grey stale notice, and `/busy` / `/permission` / `/model` / `/session` simply repaint the SAME message — while `/display` was the last decision card still doing "keep the content, append a stale footnote". It now follows `/busy`: `open()` sends one embedded card, and every tap writes the setting and repaints that same message via `im.v1.message.patch`. `DisplayCardChannel` shrinks to `send` / `updateCard` / `onCardAction`; the supersede wiring and the messageId→chat map are gone (a click is handled by its payload and repaints its own message, so a card posted before a plugin restart keeps working); the selected level button is `disabled` (state, not action); a failed repaint only warns. The known in-place risk (关键坑 11: callbacks may stop after ~2-3 edits) is accepted rather than designed around — `/busy`, `/permission` and `/model` already live on in-place updates, every write here is a human tap, and a fresh `/display` restores a working card. `tests/feishu-display.spec.ts` was rewritten to that contract (15 tests) and `docs/display-card-design.md` gained section 10. Typecheck (incl. client), full suite and build pass. Not restarted yet.

### 改进：PTC 模式下 compact 回合卡显示「这段程序真正调用了什么」（`src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-10-28）

**反馈**：「PTC 模式的 run code 工具在紧凑显示模式没有任何摘要」。

**取证**：真机读回 PTC 话题里的回合卡，行就是 `✅ \`run_code\` · 506ms`。紧凑卡工具行的「是什么」由 `progressToolDetails()` 推导，它只认 read/write/edit/bash/pwsh，`run_code` 落到 undefined；而 `run_code` 的 schema 里 `description` 是**必填**、说明里写明「shown in the UI」，非紧凑的步骤卡本来就会显示它。更大的缺口是：PTC 模式下模型只调 `run_code`，程序内部真正执行的工具只出现在会话事件 `tool/ptc-dispatch-start` / `tool/ptc-dispatch`（Web UI 据此渲染嵌套子调用），插件此前完全没订阅——实测一轮真实 PTC 回合 = 12 次 `run_code` + 47 次子调用（`web_fetch` 17、`read` 10、`bash` 7、`glob` 3、`todo_write` 3、`grep` 2、`web_search` 2 …），卡片上全都看不见。

**实现**：① `progressToolDetails` 增加 `run_code` 分支，取其 `description`（压成一行、丢反引号、转义 markdown 活动字符、截断 80 字）；② 新增 `progressSubtoolDetails`：文件/程序沿用原规则，网页取 **host**、搜索取 **query/pattern**（子行截断 40 字）；③ 进度卡模型新增 `ProgressTool.children` 与 `subtoolStarted` / `subtoolFinished`，子行渲染为 `> ↳ ✅ \`read\` ×3 · AGENTS.md · 160ms`——箭头在状态图标**前**、工具名反引号**外**，同类按名合并、随父行一起结算；④ streaming 订阅两个 `tool/ptc-dispatch-*` 事件并转进回合卡（父行不在卡上就丢弃，避免凭空多出一行「模型没调过的工具」）；⑤ 父调用结算 / `step/end` / `turn/end` 时把仍在跑的子行按实际耗时收尾，被中止的程序不会留一个永远转不完的行；失败子行标 ❌ 但**不计入标题的工具数**（标题数的是模型发起的调用）。

**否决的方案（有据）**：① 用多一级 markdown 引用（`> > `）表示缩进——飞书卡片渲染器**静默丢弃**嵌套引用（探针 ①⑤⑥⑦⑧ 六种写法全丢，两次样板卡真机可见，官方文档也只文档化单级 `>`），已记为关键坑 70；② 子行用全角空格缩进（能显示但不是真实布局缩进，读起来仍靠假空格）。

**验证**：新增 11 例（渲染 5：箭头位置/同名合并/运行中/失败不影响标题计数/仍只占一个元素；活动卡 6：挂载到父行、未知父丢弃、重放去重、父结算收尾、`turn/end` 收尾、只余子行时仍保持 tick；详情派生 6 例并入既有 describe），`typecheck`（含 client）/ **1298 测试 / 64 文件** / build 全绿；定稿样板卡由真实渲染器渲出、经使用者确认「效果不错」。**未重启**，等授权。

**English**: Reported as “PTC mode's run_code tool has no summary at all in compact display”. The compact row's “what” came from `progressToolDetails()`, which only knows read/write/edit/bash/pwsh, so `run_code` fell through to undefined — even though that tool's schema REQUIRES a `description` described as “shown in the UI”, and the non-compact step card already rendered it. The bigger gap: in PTC mode the model only calls `run_code`, and the tools its program actually runs reach the session stream as `tool/ptc-dispatch-start` / `tool/ptc-dispatch` (what the Web UI renders as nested sub-calls), which the plugin never subscribed to — one real turn was 12 `run_code` calls plus 47 sub-calls (web_fetch 17, read 10, bash 7 …), none visible. Now the parent row carries the description and each dispatched call renders as `> ↳ ✅ \`read\` ×3 · AGENTS.md · 160ms`: the arrow sits BEFORE the status icon and OUTSIDE the tool-name code span, same-named runs merge, and rows settle with their parent (a parent that settles, or a step/turn that ends, closes any sub-call still running; a failed sub-call shows ❌ without inflating the title's call count, which counts the model's own calls). Two alternatives were rejected with evidence: nested markdown quotes (`> > `) — the card renderer silently drops nested blockquotes (six probe shapes, two live sample cards, and the official docs only document single-level `>`; recorded as pitfall 70) — and full-width-space indentation (visible, but a fake indent). 11 new tests; typecheck (with client), 1298 tests / 64 files and build pass; the final sample card was rendered by the real renderer and approved by the operator. Not restarted yet.

### 恢复：compact 回合卡的标题回到原措辞 `🐳 深度求索中 · 12.3s`（`src/feishu-progress.ts`，2026-10-27）

**背景**：同日为解决「工具调用期间步骤显示思考中」，先把卡片**标题**改成了相位文案（`🔧 工具调用中 · …` / `✍️ 回复中 · …`）。使用者指出方向错了：**要修的是步骤行反映的事实，不是卡片标题**（「步骤卡片的标题，你没有给我恢复」）。

**实现**：撤回标题改动——运行中始终是原来的 `🐳 深度求索中 · <已用时>`，纯文本兜底标题同样；**保留**步骤行小灯的相位修复（`tool-call-delta → 🔧 工具调用中` 等）。`runningTitle()` / `turnLivePhase()` 删除；`stepLivePhase()` 保留（步骤行与工具行的判据）。

**验证**：progress 测试改为钉住原措辞（工具运行 / tool / 回复 / 思考 / 等待五种相位下标题都必须是 `turnCardTitleRunning`，回合结束后仍是终态标题），`typecheck`（含 client）/ 全量测试 / build 全绿。**未重启**。

**English**: Same day, the running TITLE of the compact turn card had been made phase-aware while fixing 「工具调用期间显示思考中」. The operator corrected the direction: what matters is the STEP line's facts, not the header — “the step card's title, you did not restore it”. The title is back to the original constant `🐳 深度求索中 · <elapsed>` (plain-text fallback too), and the step-light fix (a live `tool-call-delta` names the tool phase) stays. `runningTitle()`/`turnLivePhase()` are deleted; `stepLivePhase()` remains as the shared judge for the step light. Progress tests now pin the original wording across every phase. Not restarted yet.

### 修复：模型**正在生成工具调用**时，步骤仍显示「思考中」——现在有独立的 `工具调用中` 相位（`src/feishu-streaming.ts` / `src/feishu-progress.ts` / `src/i18n.ts`，2026-10-27）

**反馈更正**：使用者澄清——不是标题的问题，是**步骤行反映的事实不准**：Agent 正在做工具调用时，步骤仍显示「思考中」，直到工具跑完才直接跳到「✅ + 耗时」。

**根因**：插件订阅的实时信号 `agent/assistant-stream` 只映射了两种 chunk——`reasoning-delta → thinking`、`text-delta → replying`；**`tool-call-delta` 被直接丢掉**（`wanted === undefined` 即 return）。而 tool-call 的流式增量正是「模型正在把工具调用写出来」这段窗口的唯一信号（DSH 侧两种路由 `llm-deepseek` / `llm-pi-ai` 都发 `tool-call-delta`）。于是这段窗口里卡片保留上一个相位 = `🧠 思考中`；等 `tool/call` 落地、工具真的开始执行时行里才有 `🔧`，而工具常常几百毫秒就结束（`read_image` 217ms、`sed` 150ms）⇒ 肉眼看到的就是「一直思考中 → 直接工具完成 + 耗时」。长参数的工具（例如写一大段 `bash` 脚本）这个窗口长达几十秒，问题最明显。

**实现**：① 新增相位 `tool`（`StepLivePhase` / `ProgressPhase` 都加），`tool-call-delta`（以及 `tool-call`）→ `tool`；② 同一 attempt 内相位**只能前进**（`awaiting < thinking < replying < tool`），迟到的 reasoning/text delta 不会把 `工具调用中` 打回旧相位；③ compact 回合卡：标题与步骤行小灯都显示 `🔧 工具调用中 · 12.3s`；④ 非 compact 档的占位步骤卡也认得这个相位（新 key `stepToolTitle` / `stepToolBody`，蓝底），不再退回「⏳ 正在分析请求」；⑤ `end(abandoned)` 仍回退到 `none`（DSH 要重试，重试会发自己的 `start`）。

**验证**：新增 3 例（compact：`reasoning-delta` → 思考中、随后 `tool-call-delta` → 工具调用中、再迟到 reasoning delta **不回退**；进度卡：`phase: 'tool'` 的标题与步骤行；步骤卡占位：`tool` 相位的标题与正文），`typecheck`（含 client）/ **1279 测试 / 63 文件** / build 全绿。**未重启**。

**English**: Correction from the operator: the complaint was not the title but the STEP line's facts — while the agent is doing a tool call the step still reads 「思考中」, and only when the tool finishes does it jump to `✅` + duration. Root cause: the plugin's live `agent/assistant-stream` handler mapped only `reasoning-delta → thinking` and `text-delta → replying`; **`tool-call-delta` was dropped** (`wanted === undefined → return`), yet those deltas are the only signal for the window in which the model is writing the tool call (both DSH routes, llm-deepseek and llm-pi-ai, emit them). So that window kept the previous phase (思考中); by the time `tool/call` lands the tool is often already finished (read_image 217 ms, sed 150 ms), which is exactly the reported "thinking → finished + duration" jump. New `tool` phase: `tool-call-delta`/`tool-call` map to it, phases inside one attempt may only move FORWARD (`awaiting < thinking < replying < tool`, so a late reasoning delta cannot undo 工具调用中), the compact card shows `🔧 工具调用中 · …` in both the title and the step light, and the placeholder step card at the other levels names it too (`stepToolTitle` / `stepToolBody`). 3 new tests; typecheck (with client), 1279 tests / 63 files and build pass. Not restarted yet.

### 改进（**已撤回**）：compact 回合卡的运行标题改为跟随相位（`src/feishu-progress.ts`，2026-10-27；同日按使用者要求恢复原样，见下一条）

**反馈**（使用者）：「模型在执行工具调用的时候，步骤仍显示思考中，直到工具完成，直接显示工具完成和耗时，没有反应真正的状态。」

**取证**（真机读回服务端渲染态，2026-10-27 02:48–02:49）：回合卡（`compact` 档，标题 `🐳 深度求索中 · N`）在一条 30 s `bash` 运行期间，**步骤行**是如实更新的：

```
▸ 第 40 步 · 🔧 工具调用中 · 30.0s…
> ⏳ `bash` · sleep / echo / python3 · 25.8s…
```

但**卡片标题**从第一个 token 到工具结束一直是常量 `🐳 深度求索中 · N`（`turnCardTitleRunning`），工具跑几分钟它就"思考"几分钟——卡片上最大的一行字始终在说一件这件事没在做的事；工具一结束标题才变成终态（`⚙️ 本回合 …`），正好对上"直到工具完成，直接显示工具完成和耗时"。

**实现**：`runningTitle()` 取「最新一个仍打开的步骤」的实时相位（新增 `stepLivePhase()`，与步骤行的小灯共用一份判据）：工具未结算 → `🔧 工具调用中 · 12.3s`；模型在出字 → `✍️ 回复中 · …`；等首 token → `📡 等待输出 · …`；**真在思考**（或还没收到相位）→ 保留 `🐳 深度求索中 · …`（丢失帧不臆造相位）。纯文本兜底标题同步。

**验证**：更新/新增 5 例（运行中工具 → 工具标题、回复中 → 回复标题、思考中保留原措辞、无相位不臆造、回合结束后仍是终态），并修正 4 个既有用例的标题断言（它们原本断言"工具运行期间标题恒为深度求索中"——正是被本次改掉的旧行为）；`typecheck`（含 client）/ **1277 测试 / 63 文件** / build 全绿。**未重启**。

**English**: The operator reported that while a tool runs the card still says "thinking" and only flips to the finished tool + duration at the end. Live evidence (reading the server-side card render at 02:48–02:49) showed the step ROW is honest — `▸ 第 40 步 · 🔧 工具调用中 · 30.0s…` with `⏳ bash … 执行中…` — but the card's TITLE was the constant `🐳 深度求索中 · N` from the first token until the tool finished, i.e. the largest text on the card kept claiming the model was thinking while a 30 s tool ran, and only became the settled title at the end. The running title now follows the live phase of the newest open step (new `stepLivePhase()` shared with the step light): a running tool → `🔧 工具调用中 · …`, emitting text → `✍️ 回复中 · …`, awaiting the first token → `📡 等待输出 · …`, and the product wording `🐳 深度求索中 · …` is kept only for genuine thinking or when no phase was reported (a lost frame must not invent one). 5 new/updated tests plus 4 fixed title assertions (they encoded the old constant-title behaviour); typecheck (with client), 1277 tests / 63 files and build pass. Not restarted yet.

### 修复：长图/超大图被附件存储拒收（`IMAGE_DIMENSION_TOO_LARGE`）——入站图片先按上限缩放，原图另存为文件（`src/image-fit.ts` / `src/channel.ts`，2026-10-27）

**现象**：上一条（批处理配对）修好后，同一批长图变成「图片处理出错：Image exceeds the configured per-side pixel limit. (code: IMAGE_DIMENSION_TOO_LARGE)」。真机图尺寸 **600×8745**，而附件存储的默认单边上限是 **8192px**（`maxImageDimension`，另 6400 万像素总量），超 6.7% 就被整条消息拒收。

**实现**：新增 `src/image-fit.ts`——纯 TS 读容器头拿尺寸（PNG/GIF/JPEG SOF/WebP 三种头；不引第三方解析器，猜错会误缩放）、按「单边 + 总量」算等比目标（边长取偶，给 mjpeg 用）、超限才调一次 `ffmpeg`（`scale=lanczos`，输出 JPEG，20s 超时，无 ffmpeg/失败一律回退原始字节）。`channel.ts` 的图片 admission 在 `saveImage` 前先 fit：缩放后的字节进 attachment store，**原图同时以文件形式落盘**（`saveFileStream` + `hostPath`）并作为 file block 交给会话，任务说明里追加一行 `[image adjusted: 600x8745 → 562x8192 …; full-resolution original: <path>]`——长图降到 8192 之后细节有限，真正要「截某格」时 agent 仍能从全分辨率原图裁。单张竖条/表情包等不超限的图完全不受影响（零额外开销，不 spawn 进程）。

**验证**：新增 11 例（容器头解析 4；等比/双边上限 3，含 8192² 撞 6400 万像素时退到像素预算；fit 行为 4，其中有**真实 ffmpeg** 一条：600×9000 → 546×8192 且产物能被读回同尺寸），并用**真机那张 600×8745 图**跑了一遍：输出 562×8192 / 1.55 MB（远低于 20 MB 单图上限）。`typecheck`（含 client）/ **1276 测试 / 63 文件** / build 全绿。**未重启**，等确认。

**English**: After the batched-pair fix landed, the same comic strips failed one step later with `IMAGE_DIMENSION_TOO_LARGE` — the real image is 600×8745 while the attachment store caps a side at 8192 px (and 64 M pixels total), so 6.7 % over was enough to reject the whole message. New `src/image-fit.ts` reads the intrinsic size from the container header (PNG/GIF/JPEG SOF/WebP VP8X-VP8-VP8L; no third-party parser, because a wrong guess would resize untouched images), computes an aspect-preserving target that satisfies both the per-side cap and the pixel budget (sides rounded to even for mjpeg), and only then runs one bounded ffmpeg pass (Lanczos, JPEG output, 20 s timeout; a missing binary falls back to the original bytes). The image admission path fits before `saveImage` and — because a 8192-px-tall preview cannot answer “crop panel 4” — also stores the untouched original as a FILE (`saveFileStream` + `hostPath`) and adds a `[image adjusted: …]` line to the turn. Images already within the limits take the old path with zero extra work. 11 new tests, including one against the real ffmpeg (600×9000 → 546×8192, read back at the same size), plus a live check of the actual 600×8745 strip (562×8192, 1.55 MB). Typecheck (with client), 1276 tests / 63 files and build pass. Not restarted yet.

### 修复：一次发多张图必「图片处理出错」——SDK 消息批处理让 (message_id, image_key) 配错对（`src/feishu-resource.ts` / `src/channel.ts` / `src/error-text.ts` / `src/log-redact.ts`，2026-10-27）

**现象**（使用者报）：agent 运行时发图片，聊天里回「图片处理出错：Request failed with status code 400 (code: ERR_BAD_REQUEST)」，图片进不了会话。

**根因**：SDK 1.74.0 有**按聊天的消息批处理**（600ms 防抖、最多 8 条/4000 字）：同一聊天里连着发的多条消息会被合并成**一个** dispatch，其中 `messageId` 取**最后一条**、`resources` 取**并集**（`mergeBatch`：`Object.assign({}, last, { content, resources })`）。用户一次发两张图 = 两条消息 → 合并后插件拿「最后一条的 `message_id`」去下「第一条的 `image_key`」，飞书答 `400 {"code":234003,"msg":"File not in msg."}` ⇒ admission 失败。真机取证：02:08:45 两条 image 消息只产生一次 `[msg]` 日志；直接实验「正确配对 200 / 交叉配对两种都 400·234003」；02:10:44 那批同样复现。因此「单张图」「先文字后图片」通常没事，而**多图、或图片后紧跟文字**必中招。

**实现**：① `feishu-resource.ts` 新增 `downloadInboundResource()`：先按消息 id 试；命中 `234003`/400 时用**一次**有界列表（话题用 `thread`、主时间线用 `chat` 容器，最近 30 条）按 `body.content` 里的 file_key 找回**真正持有它的 message_id** 再下载；文件/视频/音频仍保留 `im.v1.file.get` 兜底，全部失败时抛**原始**错误。图片与文件两条 admission 路径都改走它（真实 API 上验证过列表能找回批内首条消息）；② `error-text.ts` 改为**飞书业务码优先**于 axios 的 `ERR_BAD_REQUEST`，并解析被流式下载藏起来的 JSON 响应体（string/Buffer）⇒ 用户会看到「Request failed… — File not in msg. (code: 234003)」；③ `log-redact.ts` 的 SDK 日志改为**循环安全**渲染：数组逐项、axios 形错误只投影 `message`/`code`/`config.method+url`/`response.status`/`response.data.{code,msg}`，**永不打印 `config.data`/`request`**（app_secret 边界不变）——旧实现遇循环引用退化成 `[object Object],[object Object]`，正是这次查不到 234003 的原因。

**验证**：新增 14 例（资源归属解析 10：直连成功不查列表、按 thread/chat 容器找回 owner 并重试、找不到时抛原始错误、非 400 不查、file 兜底、列表失败不影响原始错误、`isResourceNotInMessage` 判定；错误文本 3：业务码优先、string/Buffer 响应体解析；日志 1：**带自引用的 axios 错误数组**渲染出 `234003`/`File not in msg.`/url 且不含 secret 与 `app_secret`），`typecheck`（含 client）/ 全量测试 / build 全绿。**重启后生效**（已授权 5s 重启）。

**English**: Sending several images at once always failed with 「图片处理出错: Request failed with status code 400」. The Feishu SDK batches inbound messages per chat (600 ms debounce, up to 8 messages): a batch is merged into ONE dispatch whose `messageId` is the LAST message's while `resources` is the union of all of them. Two images = two messages → the plugin asked for `(message_id_of_last, image_key_of_first)` → `400 {"code":234003,"msg":"File not in msg."}` → image admission failed. Evidence: one `[msg]` line for two image messages, and direct API experiments (correct pair 200, both cross pairs 400/234003). `downloadInboundResource()` now recovers the owning message: on a 400 it makes ONE bounded listing of the same thread (or chat) and finds the message whose body still contains the file key, then retries there; files/videos/audio keep the `im.v1.file.get` fallback and the original error is rethrown when nothing works. `errorText()` now prefers Feishu's business code over axios's `ERR_BAD_REQUEST` and parses the streamed JSON body (string/Buffer), so the chat says “File not in msg. (code: 234003)”. The SDK logger renders arrays element by element and projects axios errors to message/code/method+url/status/`response.data.{code,msg}` — never `config.data`/`request` — which is why the old line was `[object Object],[object Object]` and hid the business code. 14 new tests; typecheck (with client), the full suite and build pass.

### 修复：飞书通道启动失败不再静默——按退避自动重试（`src/runtime.ts`，2026-10-23）

**现场**（2026-10-23）：14:29 服务被停，15:03:32 又启动，但当时主机 **DNS 断了**——插件 `apply()` 正常，`channel.connect()` 却失败：`getaddrinfo ENOTFOUND open.feishu.cn`（取 tenant token 的请求连域名都解析不了）→ 拿不到 bot identity（`/open-apis/bot/v3/info`）→ `WebSocket connection failed` → `reconcile failed`。系统日志同期的 DNS 转发一直报 `server failure` / `network is unreachable`，最晚到 15:12:17 还在失败。设置页里那句「启动失败」就是它。

**根因不是网络本身，而是「失败后没有下一次」**：`LarkRuntime.reconcile()` 失败只把快照置成 `error`，**不重试**；再试只有三条路——插件重新 apply（重启）、凭据引用更新、任意设置写入。网络恢复不触发任何一条 ⇒ **15:04–17:58 插件日志零行**，通道静默离线 2 小时 55 分，直到人工重启（注意这与「长连接掉了 SDK 自己重连」是两件事：那次连通道都没建起来）。

**实现**：`reconcile()` 的失败分支改为**有界自动重试**——退避 `5s → 10s → 20s → 40s → 80s → 160s → 300s`（之后固定 300s，一直重试：这类故障靠时间自己好），单飞（同一时刻只有一个待触发 timer，不叠加），成功或 `dispose()` 立即取消并重置计数，每次安排重试 log 一行、恢复后 log 一次失败次数；**`unconfigured`（配置缺失/无效）不重试**，那种情况等不来结果、只会刷日志。timer 一律 `unref()`，不阻止进程（或测试 worker）退出。

**验证**：新增 4 例（按退避重试直到成功且成功后停止、退避封顶在 300s、配置无效不重试、dispose 取消待触发重试），并把三个既有的失败态用例补上 `dispose()`（不留真实 timer）；`typecheck`（含 client）/ **1252 测试 / 62 文件** / build 全绿。**未重启**，下次重启生效。

**English**: A channel START failure no longer leaves the bot silently offline. On 2026-10-23 the host lost DNS: the 15:03:32 startup had a healthy plugin `apply()` but `channel.connect()` failed with `getaddrinfo ENOTFOUND open.feishu.cn` (the tenant-token request could not even resolve), so no bot identity, no WebSocket, `reconcile failed`. The real defect was that `LarkRuntime.reconcile()` only records the `error` snapshot and never tries again — the only triggers for another attempt were a plugin re-apply (restart), a credential-reference update or a settings write, so the network coming back did nothing: the plugin logged zero lines between 15:04 and 17:58 and the bot stayed offline for 2 h 55 m until a manual restart. (This is distinct from a dropped WebSocket, which the SDK reconnects by itself: here no channel was ever created.) The failure path now schedules a bounded retry with backoff 5s → 10s → 20s → 40s → 80s → 160s → 300s, then every 300s — retrying indefinitely is deliberate because this class of failure is fixed by time — single-flight (never more than one pending timer), cancelled and reset on success or `dispose()`, one log line per scheduled retry and one when it recovers. An `unconfigured` configuration is NOT retried (waiting cannot fix it, only log noise). All timers are `unref`ed so a pending retry never keeps the process alive. 4 new tests (backoff until success then stop, capped interval, no retry for an invalid configuration, dispose cancels) plus `dispose()` added to the three existing error-state cases; typecheck (with client), 1252 tests / 62 files and build pass. Not restarted yet.

### 修复：`/new` 模型卡上「默认模型」只是一行死文字，点不了；模型卡返回时还会丢流程标记（`src/feishu-model-select.ts` / `src/i18n.ts`，2026-10-23）

**反馈**（使用者）：「模型选择器还是没法点击选择默认模型」。真机取证（`~/.dsh/read-card.py` 读回 + journal）：`/new` 的模型步骤上「最近使用」只有一条 `✅ 当前：deepseek-official/deepseek-flash`，是 markdown **死行**——而这张卡上「默认模型」恰恰是新会话要继承的那个路线，于是唯一想选的东西点不动，只能绕 provider/model 两级下拉。

同时发现一个连带 bug：**模型卡的「← 返回选择 Provider」按钮不带 `flow` 标记**。点它之后 provider 卡按「独立 `/model` 流程」重画（标题/措辞都变回 `/model`），再点上面的行会去**切当前会话**而不是选新会话的路线——真机日志里 `{"action":"select-provider","flow":"new-session"}` 之后紧跟着 `{"action":"go-back"}`（无 flow）就是这个。

**实现**：① `/new` 的卡片把「默认模型」从死行改成**可点行**（`⭐ 默认模型 \`p/m\` · 🧭 强度` + 「点这一行就直接用它（新会话将继承这个默认模型）」），动作走 `switch-recent`（带 `flow: 'new-session'`）⇒ 直接进最终确认卡，**不切当前会话、不写全局默认**；即使全局记忆和会话日志都为空也总是出现（这正是最容易卡住的首次状态）；该路线不再在「最近使用」里重复出现；② 模型卡的返回按钮补上 `flow` 标记，返回后仍是「新建会话」卡片、行仍按新会话语义生效；③ `/model` 卡片行为不变（当前路线仍是 `✅ 当前` 标记，因为它已经在生效）。

**验证**：新增 3 例（无任何历史时默认行仍可点且带 flow 标记、点它只进确认卡且断言 `switchRoute`/`selectModel` 均未调用、返回按钮带 `flow` 且返回后卡片仍是新建会话样式），`typecheck`（含 client）/ **1248 测试 / 62 文件** / build 全绿。**未重启**。

**English**: Reported: “the model selector still cannot click to select the default model”. Evidence from the live card and journal: on the `/new` model step the "recently used" section held only `✅ 当前: deepseek-official/deepseek-flash` as a dead markdown line — yet on that card the default route is exactly what the new session would inherit, so the one route worth choosing could not be tapped, forcing the operator through the provider and model dropdowns. A second bug surfaced: the model card's "back to provider" button did not carry the `flow` marker, so going back re-rendered the provider card as the standalone `/model` one and its rows would switch the RUNNING session instead of choosing the new session's route (the journal shows `select-provider` with `flow: "new-session"` followed by a `go-back` without it). Fix: the `/new` card renders the default route as a TAPPABLE row (“⭐ default model … tap to use it for the new session”, action `switch-recent` + `flow: 'new-session'`) that goes straight to the final confirmation card without switching anything or touching the global default, and it is always present even when there is no history at all; the route is no longer repeated in the recent list; the back button now carries `flow`, so going back keeps the `/new` card and its rows keep the new-session semantics. `/model` is unchanged (its current route is already in effect). 3 new tests; typecheck (with client), 1248 tests / 62 files and build pass. Not restarted yet.

### 修复：`/new` 每步「选了没反应」——决策卡就地改写成结算卡；模型步骤与 `/model` 对齐（`src/card-supersede.ts` / `src/new-session-card.ts` / `src/feishu-onboarding.ts` / `src/feishu-model-select.ts` / `src/index.ts`，2026-10-23）

**反馈**（使用者，两点）：① 选完目录和模式后「卡片只是注释」，没有像问题卡那样直接变更、固化卡片内容，卡片变化不明显 ⇒ 以为没反馈；② 到模型选择环节，没有对齐 `/model`。

**根因**：① 流程每步发新卡，并把上一步的卡「保留原文 + 灰表头 + 底部追加一行 ✅ 已选择…」——工作区卡本身是一长串目录行，那行注释落在整张卡最底部，肉眼等于没变；② `/new` 的模型卡由 `index.ts` 自己渲染，而 `renderProviderSelectCard` 把「↺ 切回上次使用」与「🕘 最近使用（全局）」两段都按 `flow === undefined` 门控掉 ⇒ `/new` 只剩一个 provider 下拉。

**实现**：① `card-supersede` 新增 `mode: 'replace'`（带 `card` 载荷）：决策卡**整卡**就地重画成结算卡，并递归剥掉 `behaviors`（被就地编辑过的卡不会再投递回调，结算卡也不该有点击）；② `new-session-card` 新增三种结算卡——工作区 / 预设 / 模型：绿色表头「✅ …已选定」+ 决策值（工作区附「该目录会在创建会话时一并创建」）+ 脚注「这张卡片已锁定 · 继续请用下方最新的卡片」；工作区选择卡、目录浏览器页、「这个目录不存在，要创建吗」确认卡、预设卡、模型卡五处都在决定发生时改写；③ `/new` 模型步骤改由 model-select 的 `sendNewSessionProviderCard()` 发送 ⇒ 与 `/model` 同一套三段（当前路线 / 「↺ 用上次的模型」/ 🕘 最近使用最多 3 行）与同一份卡号登记；`/new` 用**不同文案**（「作为新会话的模型」），动作值带 `flow: 'new-session'`；④ 点最近行 / 快捷按钮在 `/new` 里的语义是**选定新会话的路线**：直接进最终确认卡（`onNewSessionConfirm`），**不调 `switchRoute`、不调 `selectModel`、不写全局默认**；provider 已下架时给红卡说明而不是静默；⑤ 「当前」口径分流：`/new` 读全局默认（新会话将继承的路线），`/model` 仍读本会话（`resolveCurrent(chatMessage, flow)`）；⑥ 最终确认卡发出后模型卡也改写为「✅ 模型已选定」，不再是裸的「卡片已失效」。

**验证**：新增/改写 11 例（`replace` 模式整卡改写且剥回调；三种结算卡渲染且无回调；工作区卡与浏览器页就地改写成结算卡；缺口路径确认卡带「将创建」；`/new` 模型卡三段 + flow 标记；点最近行/上次模型只进确认卡且断言 `switchRoute` 与 `selectModel` 均未调用；下架 provider 红卡），`typecheck`（含 client）/ **1245 测试 / 62 文件** / build 全绿。**未重启**，线上要下次重启才生效。

**English**: Two `/new` complaints fixed. (1) “Choosing a directory and a preset only annotates the card” — every step posted a new card and retired the previous one by keeping its content, greying the header and appending one notice line at the very bottom, which on a long workspace list reads as nothing happening. `card-supersede` now has a `replace` mode: the card where the decision was made is rewritten IN PLACE into a settlement card (green “✅ … chosen” header, the chosen value, a “locked · continue with the newest card below” footnote) and painted inert — the workspace picker, the folder browser page, the “create this missing path?” card, the preset picker and the model card all settle this way. (2) The `/new` model step did not match `/model`: it was rendered by the plugin entry (not by the model-select module) and `renderProviderSelectCard` gated the “back to last used” action and the global recently-used rows on `flow === undefined`, so only the provider dropdown showed. The step is now sent by `model-select`'s `sendNewSessionProviderCard()` — same three sections and the same card bookkeeping as `/model`, with `/new`-specific wording and a `flow: 'new-session'` marker on every action. In `/new` a tap CHOOSES the route of the session about to be created: it goes straight to the final confirmation card and never calls `switchRoute`, `selectModel` or writes the global default; a row naming a provider that no longer exists paints a red explanation instead of doing nothing. “Current” is flow-scoped: the global default for `/new` (what the new session would inherit), this session's own route for `/model`. The model card now settles into “✅ model chosen” instead of the bare stale notice. 11 new/updated tests (including explicit assertions that a `/new` quick pick calls neither `switchRoute` nor `selectModel`); typecheck (with client), 1245 tests / 62 files and build pass. Not restarted yet.

### 新增：推理 / 工具预览长度可配置（O8，`src/config.ts` / `src/feishu-streaming.ts` / `src/client/*`，2026-10-22）

**诉求**（TODO O8）：详细档的推理是固定 200 字预览、verbose 才给全文；顺便把同族的「一次长块显示多少」一起做成可配置。

**实现**：新增三个同族设置（设置页可改、`.volatile()` 热生效、不动思考 token 估算）：
- `reasoningPreviewChars`（80–4000，默认 200）：详细档折叠面板里推理保留的字符数；完全展开档仍显示整条推理链，不受此限；
- `resultPreviewChars`（200–6000，默认 1500）：单个工具结果预览的字符上限；
- `argsPreviewChars`（200–6000，默认 2000）：单个工具调用参数块的字符上限；
- 后两者在完全展开档按 **4×** 展开，但**封顶 6000**：卡片 JSON 接近 30KB 会被飞书**整卡拒收**（关键坑 42），「不截断」在这里只能是「4 倍但仍留在预算内」；
- 越界/不可读的值按各自默认值回落（不是最小值），与既有数字设置同一套 clamp 口径；三处上限集中在 `PREVIEW_CHARS`（Host 侧）与同构的客户端常量，避免设置页与运行值漂移。

**验证**：新增 3 例（默认值 + 越界 clamp + NaN 回落；渲染器按配置裁推理头；渲染器按配置裁结果/参数块），`typecheck`（含 client）/ **1235 测试 / 62 文件** / build 全绿。

**English**: Old O8 made configurable what was hardcoded: the detailed level's reasoning head (200 chars), plus the two sibling preview caps (tool result 1500, tool arguments 2000). Three live settings (`reasoningPreviewChars` 80-4000, `resultPreviewChars` 200-6000, `argsPreviewChars` 200-6000) are clamped with the same default-fallback rule as the other numeric settings and are read per render, so a save applies to the next card without a remount. The verbose level still expands them 4× but hard-caps at 6000, because a card near 30 KB is refused whole (关键坑 42) — "untruncated" can only mean "4×, still inside the budget". Three new tests; typecheck (including client), 1235 tests / 62 files and build pass.

### 改进：`/reasoning` 无参发「推理强度」一键切换卡；切档位改为只在当前会话生效（`src/feishu-model-select.ts` / `src/commands.ts` / `src/index.ts`，2026-10-21）

**背景**（使用者问「有没有快速切换推理强度的开关」）：原来只有 `/reasoning <level>` 文本命令（无参只回一段说明），且它读的是**全局默认**、切换时先 `agentDefaultModel.saveSelection()` 再 `sessionController.selectModel()`——和其他会话共享，属于「一次快捷切换变成全局改动」的老问题。

**实现**：① `/reasoning` 无参改为发一张卡：一行一个该模型**声明**的档位（`llm.resolveModelInfo` 动态取，不硬编码），当前档位标 `✅ 当前`，其余行点一下直接切；provider 默认的模型也能看到「provider 默认」提示；② 点行与 `/reasoning <level>` 都改走 `harness.switchRoute()`（只覆盖**本会话下一次请求**的 route，不写 session 事件、不写全局默认、不调 `selectModel`），与 `/model last`、最近使用一致；③ 当前路线优先读本会话（`sessionCurrentSelection`），全局默认仅作兜底；④ 失败有明确提示：会话未加载 / 宿主无钩子 / 档位不被该模型支持；`show on|off` 行为不变。

**验证**：新增 4 例（卡片按档位渲染并标当前、点行切档位且**断言未调 `selectModel`**；命令切档位同样**断言 `saveSelection` 与 `selectModel` 都没被调用**、未加载会话报错、未知档位报错），`typecheck` / **1232 测试 / 62 文件** / build 全绿。

**English**: `/reasoning` with no argument now opens a one-tap effort card (one row per effort the model actually declares, via `llm.resolveModelInfo`, current marked `✅ current`), and both the card and `/reasoning <level>` go through `harness.switchRoute()` — they override only THIS session's next request and never write the global default or call `selectModel` (the old path saved the effort globally and rebuilt other sessions from it). The current route is read from the session first, the global default is only a fallback; unloaded sessions, hosts without request hooks and unsupported efforts all get explicit messages. `show on|off` is unchanged. Four new tests (card rendering/current marker, local switch asserting no `selectModel`; command path asserting neither `saveSelection` nor `selectModel`, unloaded-session and unknown-level errors); typecheck, 1232 tests / 62 files and build pass.

### 新增：模型卡的「最近使用（全局）」三行（`src/recent-models.ts` / `src/harness.ts` / `src/feishu-model-select.ts`，2026-10-21）

**背景**：`/model last` 与「↺ 切回上次使用」取的是**本会话自己的日志**（最后一条 `model/selection` / `request/header`），本来就是会话内的；这次按使用者要求再加一份**全局**（跨飞书会话）的最近使用列表。

**实现**：① 插件自维护全局列表（最多 12 条，卡片只用前 3）：来源是插件每次真正应用的路线（`/model` 切换、卡片确认、`/new` 创建、快捷切回）＋每个飞书会话日志里观察到的 `request/header`；持久化沿用 `lark-session-map.json`（同一状态文件、原子写、损坏隔离、disposed/空表拒写），重启后仍在。② 去重口径是 **`provider/model`**：effort 只是「最近一次使用带的参数」，随记录更新而不占名额 ⇒ 3 个名额 = 3 个不同模型（否则同一模型的 low/high 会把短名单占满）。③ 卡片在「↺ 切回上次使用」下方加 `🕘 最近使用（全局）` + 最多 3 行（`provider/model · 💡 effort`）：**当前会话正在跑的路线也显示**（标 `✅ 当前`、不可点），其余行点一下直接切；短名单 = 全局记忆 ∪ 本会话日志里的最近路线（首次打开空栏的根因：全局记忆只有「插件自己应用过的路线」，重启后只剩当前这一条，再排除当前就全空了），打开时把仅存在于会话日志的路线回填进全局记忆。点行仍走 `switchRoute`（**只改本会话**，不写全局默认、不调 `selectModel`），成功卡明说这一点；`/new` 流程不显示。④ 边界：**「全局」= 跨飞书会话**；纯 WebUI、从未在飞书会话里跑过的模型不会进列表（不为此扫描全部会话日志）；依旧**绝不读写 DSH 的全局默认**。

**验证**：新增 13 例（`recent-models` 9：置顶/按 provider+model 去重/上限、top3 与 merge 去重/limit/保留当前、持久化值校验；模型卡 3：三行渲染与 `/new` 不显示、**单条记忆时当前行仍显示为 `✅ 当前`**、点行本地切换且**断言未调 `selectModel`**；harness 2：重启后恢复全局列表并去重、短名单保留当前并回填），`typecheck` / **1228 测试 / 62 文件** 全绿。

**English**: The `/model last` route is read from THIS session's own log (last `model/selection` / `request/header`), so it was already session-scoped; this adds the GLOBAL (cross-Feishu-session) recent list the user asked for. The plugin keeps at most 12 entries (the card shows the top 3), fed by every route it really applies (`/model`, card confirm, `/new`, quick switch-back) plus the `request/header` observed in each Feishu session, persisted in the same atomically-written state file as the chat→session map. De-duplication is by **provider+model**: the effort is just the parameter of the most recent use, so three slots mean three different models. The picker card shows up to three rows under “↺ Back to last used”; the session's current route is shown as `✅ current` rather than dropped, and the shortlist merges the global memory with this session's own log so the first open after a restart is not empty (session-only routes are backfilled into the global memory). A tap still goes through `switchRoute` — this session only, never the global default, never `selectModel`; the `/new` flow does not show them. Scope: “global” means across Feishu sessions; a model used only in the Web UI and never in a Feishu session does not enter the list (scanning every session log is not worth it). 10 new tests; typecheck and 1224 tests / 62 files pass. Deployed by hot reload (build + HMR partialReload, no restart).

### 新增：`/model last` 一键切回本会话上次使用的模型（`src/route-history.ts` / `src/harness.ts` / `src/commands.ts`，2026-10-21）

**诉求**（使用者）：「快速选择上次使用的模型」；并明确警告不要重犯老毛病——一次快捷选择变成全局默认、导致所有 session 的模型都被改。

**为什么以前会全局改**：DSH 的 `sessionController.selectModel` 是「会话内选择 + `agentDefaultModel.saveSelection()` 持久化成全局默认」的原子接口。插件若用它做快捷切换，重启后按默认值重建会话就会把所有会话切过去（关键坑 59 的旧事故）。所以本功能**完全不调用 `selectModel`，也不写全局默认**。

**实现**：① `src/route-history.ts`（纯函数）从会话日志取最近的模型路线——`request/header` 证明「用过」、`model/selection` 表示「刚选还没跑」，连续重复折叠，最新在前；② `harness.recentRoutes()` 复用带窗口的 `snapshotEvents` 读取（冷会话退回持久化）；③ `harness.switchRoute()` 在**活着的 agent** 上安装两个请求装配钩子（`system-prompt/assemble` + `agent/request`），只覆盖**下一次请求**的 provider/model/effort——不追加会话事件、不写全局默认；钩子由插件自己实现而不是 import 宿主 `installModelSelection`，避免关键坑 28 的模块二次求值；④ `/model last` 与**模型卡顶部的「↺ 切回上次使用」按钮**（无参 `/model` 的 provider 卡；仅当存在不同的历史路线时出现，`/new` 流程不显示；**按钮文字保持简短，目标路线写在卡片正文里**——飞书会截断按钮文字）共用同一条 `switchRoute` 路径；成功卡会明说「只改本会话」，失败（会话未加载/宿主无钩子/无历史路线）都有明确提示。

**验证**：新增 10 例（route-history 4：解析/折叠/limit+effort/忽略无效事件；`/model last` 3：成功切换且**断言 `saveSelection` 与 `selectModel` 都没被调用**、无可回退路线、未加载/不支持两种失败；模型卡 3：快捷按钮只在有不同历史时出现、点击走 `switchRoute` 且**不调 `selectModel`**、未加载时报错卡），`typecheck` / **1214 测试 / 61 文件** / build 全绿。**未重启**，线上要下次重启才生效。

**English**: New `/model last` quickly switches back to the previous model route of THIS session. The old failure mode it must never repeat is a quick pick becoming the global default and every rebuilt session inheriting it. DSH's `sessionController.selectModel` persists a global default, so this feature calls neither it nor `saveSelection`: `src/route-history.ts` reduces the session log to recent routes (`request/header` = used, `model/selection` = just picked; consecutive duplicates collapse), `harness.recentRoutes()` reads a bounded event window (persistence fallback for cold sessions), and `harness.switchRoute()` installs two request-assembly hooks on the live agent (`system-prompt/assemble` + `agent/request`) that override only the next request's provider/model/effort — no session event, no global write. The plugin spells those hooks out rather than importing the host's `installModelSelection`, avoiding a second evaluation of a host module (关键坑 28). `/model last` — and the same "↺ Back to last used" one-tap action on the picker card opened by `/model` (shown only when a different earlier route exists; not in the `/new` flow) — picks the newest route that differs from the current one and reports explicit errors for no history, an unloaded session, an unsupported host, or a removed provider. The success card states plainly that only this session changed. Ten new tests (4 route-history, 3 command, 3 card — including explicit assertions that neither `saveSelection` nor `selectModel` runs); typecheck, 1214 tests / 61 files and build pass. Not restarted yet.

### 优化：后台任务面板的「完整命令」只在新任务首次出现时给出（`src/feishu-jobs.ts` / `src/feishu-panel.ts`，2026-10-21）

**判断**（使用者问「只显示新增任务的命令，这样是否合理」）：**合理**。面板卡是**只发不更新**的快照日志，名册每次变化都会重发整张卡；之前每张卡都重复所有被截断命令的详情块，卡越滚越长，且信息在任务首次出现时已经给过。改成「只给本次新出现、且尚未给过详情的任务」后，卡片回到紧凑表格；完整命令仍留在**它第一次出现的那张卡**上，可回看。

**实现**：① `renderJobPanelCard(rows, t, now, { detailJobIds })`——`detailJobIds` 由调用方点名要带详情的行，省略时保持旧形状（全部截断行）供单测/独立使用；② `startFeishuJobs` 维护 per-chat「已交付详情的 job id 集合」，构建快照时只挑未交付过的新行；③ `createPanelSender` 新增 `onSent(key)` 钩子——**发送成功后才提交**这份记忆，发送失败会在下次快照重试，命令不会静默丢掉；④ 集合上限 256（job id 不复用，超限丢最旧 ⇒ 至多多显示一次），roster 清空/清理时一并忘记；⑤ 判定抽成 `jobNeedsDetail(view)`，渲染器与模块共用一份。

**验证**：新增 2 例（渲染器按 id 子集出详情；模块级：同一 job 的 progress/settle 快照不再重复命令、新 job 只带自己的命令），`npm run typecheck` / `npm test`（**1204 通过 / 60 文件**）/ `npm run build` 全绿。**未重启**，线上要下次重启才生效。

**English**: The background-task panel is a send-only snapshot log, so every roster change re-sends the whole card. Repeating every truncated row's full-command block on every card made the cards grow while adding nothing (the command was already delivered when the job first appeared). Now only jobs that are NEW in this snapshot AND have not had their command delivered yet get a detail block; later progress/settle snapshots keep just the table. `renderJobPanelCard` takes an optional `detailJobIds` set (omitted keeps the old render-everything shape for standalone use), and `createPanelSender` gained an `onSent(key)` hook so the per-chat memory of delivered job ids is committed only after the card really landed — a failed send retries on the next snapshot instead of silently dropping the command. The set is bounded (256 ids, oldest forgotten; a job id never returns, so the cost is at most one repeated block) and cleared with the roster. `jobNeedsDetail()` is shared by the renderer and the module. Two new tests; typecheck, 1204 tests / 60 files and build pass. Not restarted yet — ships with the next restart.

### 新增：`/fork [轮次]` 分叉命令 + 带预览的轮次选择卡片（`src/feishu-fork.ts` / `src/turn-history.ts` / `src/harness.ts`，2026-10-20）

**诉求**（使用者）：「实现个 `/fork <turn idx>` 命令吧，也支持卡片，选择 fork 的 turn，可以看见 turn 的前一定数量内容的预览」。

**背景**：DSH 没有「撤回上一轮」——会话日志是 append-only；它支持的机制是 `sessionController.fork({sessionId, atSeq})`：把某个事件前缀复制到一个**新会话**，原会话完全不动。所以 `/fork` = 以某一轮**结束**为界分叉，用来「回到上一轮之前重来」。

**实现**：
- `src/turn-history.ts`（纯函数）：把一段事件窗口归约成**已完成轮次**——只认 `turn/start`…`turn/end` 成对的轮次（末尾进行中的轮次永不出现），每项带 `endSeq`（fork 切点，inclusive）和**预览**（该轮第一条用户文本；没有就用第一条 assistant 文本；压成一行、截到 80 字符）。
- `src/harness.ts` `listTurns(chat, limit)`：实时会话用 `snapshotEvents(from, to)` **带窗口**读取（从 2000 条起按需 ×4、上限 20 万；无参快照会缓存整份日志，关键坑 8）；会话不在内存（重启后首条消息/冷绑定）时退回 `sessionPersistence` 冷读。
- `src/feishu-fork.ts`：`/fork`（无参）发一张选择卡——每行一个轮次（`第 N 轮` + 预览），只列最近 12 轮、更早的用一行汇总；点行即在该轮结束处分叉（一行一次，关键坑 55），随后发结果卡（新会话 id，绿/红）。`/fork <n>` 直接分叉并回文本。无 fork 能力、未绑定会话、轮次不存在都有明确提示。
- `src/index.ts`：`/fork` 在 `executeSlashCommand` 里拦截（与 `/session`、`/busy` 等既有卡片命令同型），并登记进 `FEISHU_INTERCEPTED_COMMANDS`，所以 `/help` 能看到。

**验证**：新增 14 例（turn 归约 6 例：完成轮/进行中排除/assistant 兜底/折叠截断/limit/错配 end；fork 模块 8 例：卡片行与顺序与省略汇总、点行分叉的 `atSeq`、直接 `/fork <n>`、未知轮不 fork、无 fork 能力降级、无绑定会话提示、非本模块卡片点击忽略），`npm run typecheck` / `npm test`（**1202 通过 / 60 文件**）/ `npm run build` 全绿。**未重启**：线上要重启后才出现该命令（同一次重启也会让挂起的 MiniMax 512K/256K 限额生效——热载观测不到 `apply()`）。

**English**: New `/fork [turn]` command and a picker card. DSH has no "undo last turn" (the log is append-only); the supported mechanism is `sessionController.fork({sessionId, atSeq})`, which copies an event prefix into a NEW session and leaves the original untouched — so `/fork` forks at the END of a completed turn, which is the "go back to before that turn" workflow. `src/turn-history.ts` reduces an event window to completed turns only (paired `turn/start`/`turn/end`; the in-progress tail never appears), each with its inclusive `endSeq` and an 80-char single-line preview (first user text, else first assistant text). `HarnessConversationService.listTurns()` reads a live session through bounded `snapshotEvents(from, to)` windows (2k, ×4, capped at 200k — an unbounded snapshot caches the whole log) and falls back to persistence for cold sessions. The picker card lists the newest 12 completed turns (older ones summarised in one line); tapping a row forks at that turn's end and posts the new session id, and `/fork <n>` does the same directly. No fork capability, no bound session, or an unknown turn each get an explicit message. 14 new tests; typecheck, 1202 tests / 60 files and build pass. Not restarted yet — the command ships with the next restart, which is also what will apply the pending MiniMax 512K/256K limits (hot reload is currently not firing).

### 改进：后台任务面板在表格下方给出完整命令（`src/feishu-jobs.ts` / `src/i18n.ts`，2026-10-19）

**诉求**（使用者）：「后台任务表看不见完整命令，查一下看看能不能改」。

**根因**：面板的「任务」列是**卡片表格单元格**，`tableCell(..., { max: 48 })` 把命令截到 47 字符 + `…`；表格本身又只有一列宽，长命令/多行脚本在格子里必然读不全。**数据侧是完整的**：DSH 的 job label 就是 `args.command` 原文（`packages/shell/tool-bash/src/index.ts` 直接 `label: args.command`），插件这里只是在展示时截断。

**改法**：表格保持紧凑（仍 48 字符）作索引；对**被截断或含换行**的行，在表格下方新增 `📜 完整命令` 段：每个任务的完整命令放进**围栏代码块**（换行原样保留），块头是 `状态图标 + 编号 + 状态词`。围栏长度按命令里最长的反引号串动态加长（≥3），保证命令自己关不掉代码块（坑 68 的反向失败）；单条超过 2000 字符时截断并在块后注明「完整命令共 N 字符，单卡放不下，已截断」（卡片 ~30KB 上限）；短命令（表格已完整显示且无换行）**不重复**。多行命令即使折叠后短于 48 也算「表格显示不全」，同样进详情块。

**验证**：单测 +6（完整命令出现、多行原样、短命令不重复、含 ` ``` ` 的命令用 4 反引号围栏、超长截断注明），`npm run typecheck` / `npm test`（**1188 通过 / 58 文件**）/ `npm run build` 全绿。另把**真实渲染产物**（两个任务：长单行命令 + heredoc 多行脚本）发到一次性测试群做结构探针：`im.v1.message.create` **code=0** 接受、随即撤回（视觉观感——代码块里长行怎么换行——只能真机看）。**尚未重启**（使用者要求），线上仍是旧面板。

**English**: The background-jobs panel could not show a task's full command: its task cell is a card TABLE cell capped at 48 characters, so long commands and multi-line scripts were cut to `…`. The data was never truncated — DSH's job label is the raw `args.command`; only the rendering was. The table stays compact as an index and a `📜 Full commands` section is now appended for rows whose cell was cut or whose command has line breaks: each command verbatim in a fenced code block (line breaks preserved), headed by status icon + job id + status word. The fence is lengthened past the longest backtick run inside the command so the command cannot close its own block (the reverse of 关键坑 68); a command over 2000 chars is cut with an explicit "N characters, truncated to fit one card" note; short single-line commands are not repeated. Six new tests, typecheck / 1188 tests / build green, and the real rendered card (long single-line + heredoc) was accepted by `im.v1.message.create` with `code=0` in a throwaway group and then deleted — visual line-wrapping still needs a real screen. Not restarted yet, per the operator.

### 变更：紧凑过程卡的「分段」触发从「别的卡片」扩到「别的消息」（`src/channel.ts` / `src/index.ts` / `src/card-interleave.ts`，2026-10-19）

**诉求**（使用者）：「当 steer 插入一条消息后，紧凑模式的步骤卡片会在原卡片上更新，导致不方便看到新的进度」⇒ 以后「凡是出现了别的消息，就重新发新的步骤卡片」（旧规则是「凡是出现了别的卡片」）。

**根因**：分段广播（`src/card-interleave.ts`）只有在「别的模块发了一张卡」时触发。steer 的确认是一条**纯文本**通知（`channel.ts` 的 `sendOutbound`，不经 `cardChannel.send`），所以不触发——过程卡继续就地更新，新进度被写在 steer 通知的**上方**，看起来像没在动。

**改法**：① `startChannel` 新增可选参数 `noteMessagePosted(target)`，在所有经 `sendOutbound` 发出的消息成功后回调——回复卡/续卡/Turn Complete、busy（steer/queue）通知、命令结果、错误行都走这个唯一漏斗；② `index.ts` 的 `cardChannel.send` 改为**任何消息**（卡片或文本）都广播（原来只对卡片）；③ 注释与文档统一成「任何别的消息」，模块名 `card-interleave` 作为历史名保留并在文档里说明。

**行为**：steer（以及 `/steer`、busy 文本、命令输出、错误行）之后，过程卡当前分段冻结；下一次真实进展（新 `tool/call`、新 step）在**下方新开一张卡**，只带这段新增内容。分段作用域是**会话**（chat + 话题根，见下一节），不是整个群。

**验证**：新增 2 例（busy steer 文本 ⇒ 回调触发；回复卡也触发），`npm run typecheck` / `npm test`（**1174 通过 / 58 文件**）/ `npm run build` 全绿。真机观感待使用者 steer 一次确认（改的是消息触发条件，单测能钉住回调，观感只有真机能看）。

**English**: The compact turn card stops growing at a *segment* boundary whenever another message lands in the conversation. That boundary used to be triggered by CARDS only, so a steer — whose acknowledgement is a plain TEXT notice (`sendOutbound`, not `cardChannel.send`) — did not end the segment: the running card kept updating in place, above the steer notice, which made new progress look stalled (user report, 2026-10-19). The rule is now "any other message": `startChannel` takes a `noteMessagePosted` callback fired by the single `sendOutbound` funnel (reply cards, overflow continuations, Turn Complete, busy notices, command results, error lines), and `cardChannel.send` announces text as well as cards. The next real progress row opens a NEW card below the interruption. The scope is the CONVERSATION (chat + topic root, see the next entry), not the whole group. Two new tests pin the callbacks; typecheck, 1174 tests and build pass, and the visual result awaits one real steer.

### 变更：分段作用域从「群」收紧到「会话」——一个话题不切另一个话题的卡（`src/card-interleave.ts` / `src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-10-19）

**诉求**（使用者）：「每个话题应该互不干扰才行，一个话题对应一个 session」。

**改法**：分段通知从 `chatId` 换成 `InterleaveTarget = { chatId, rootId? }`。话题内的发送本来就 reply 到该话题的**根消息**（`replyTo` = root id，关键坑 25），所以 root id 就是会话身份；没有 root 的消息属于主时间线。三个纯函数是唯一口径：`interleaveTargetOfSend()` 从发送 opts（`replyInThread`/`replyTo`）推目标、`interleaveTargetOfChat()` 从长寿命卡的会话推自身、`interleaveHits()` 只允许**同一会话**命中。话题 root id 未知时（连接后 `recoverTopicRoots()` 会补齐）不猜也不误伤：那张卡不参与分段，而「有 replyInThread 却没有 root」的 topic 发送本来会落到顶层，也不广播。

**行为**：A 话题里的 steer 通知/任务卡/问题卡不再切 B 话题的过程卡；主时间线的消息也不切任何话题卡。

**验证**：新增 8 例（target 透传、send/chat 推导、A 话题不动 B 话题、同一话题才切、root 未知不切），`npm run typecheck` / `npm test`（**1183 通过 / 58 文件**）/ `npm run build` 全绿。

**English**: Segmentation is now scoped to one conversation instead of the whole group chat. A send into a Feishu topic replies to that topic's root message, so the root id is used as the conversation identity; a message without one belongs to the main timeline. The three helpers `interleaveTargetOfSend` / `interleaveTargetOfChat` / `interleaveHits` are the single source of truth: a notice only ends a card's segment when both resolve to the same chat AND the same topic root. When a topic's root id is unknown (recovered on connect by `recoverTopicRoots`) nothing is guessed: that card is never segmented, and a topic send without a root id — which the channel routes to the top level anyway — is not announced. Eight new tests cover the derivation and both cross-topic directions; typecheck, 1183 tests and build pass.

### 兼容：DSH `0.2.1-rc.1` 把后台 job id 换成短 UUID，插件两种格式都认（`src/feishu-jobs.ts`，2026-10-17）

**背景**（例行升级 DSH `0.2.0-rc.2 → 0.2.1-rc.1`）：新版本把 job 注册表的 id 从 `<kind>-<n>` 改成 `<kind>-<short-uuid>`——`packages/jobs/jobs-local/src/index.ts` 现在是 `` `${kind}-${randomUUID().replaceAll('-', '').slice(0, 16)}` ``，上游自己的断言是 `^started background job bash-[0-9a-f]{16}$`。插件此前把「模型真的拿到了 job 句柄」这件事钉在工具结果的**字面句**上（`ANNOUNCEMENT_AT_TOP` / `PROMOTED_ANYWHERE` / `WORKFLOW_ANNOUNCEMENT`，每个都写着 `-\d+`），于是升级后**所有后台任务都不会再上「后台任务」面板**——句子其余部分没变，只有 id 形状变了，所以失败是静默的：没有报错、没有空行，只是卡片不再出现。

**修法**：把 id 形状抽成一个常量 `JOB_ID = [a-z][a-z0-9-]*(?:-[0-9a-f]{16}|-\d+)`，四条句子的正则都由它拼出。两种格式都接受是有意的：0.2.1 发短 UUID，0.2.0-rc.2（回滚目标）发数字后缀，回滚后同一份插件仍要能列任务。`tool-subagent` 的后台句在 0.2.1 已不再产生（后台子代理被 activation 取代），条目保留并注明原因——回滚时它仍然正确。

**验证**：新增 2 组断言（短 UUID 的 bash/terminal/workflow；短 UUID 的「超时转后台」括号行），原数字格式断言全部保留；`npm run typecheck` / `npm test`（**1172 通过 / 58 文件**）/ `npm run build` 全绿。升级前另在隔离环境对目标版本做了三轮彩排：A 轨 tag 构建 9/9 gates、`--version` = 0.2.1-rc.1；B 轨把插件 dev 依赖临时抬到 `^0.2.1-rc.1` 后 typecheck + 1171 例测试 + 构建全绿（插件自身范围**不升**，理由见下）；B+ 轨真实 profile 冷启动 `apply() called`、无兼容闸拦截、无 `patch: entry not found`。

**为什么插件依赖范围仍是 `^0.2.0-rc.1`**：0.2.1 的兼容闸（`packages/boot/app-boot/src/plugin-compatibility.ts`）用 `semver.satisfies(..., { includePrerelease: true })` 判定 ⇒ 该范围覆盖 0.2.1-rc.1；同时保留它才能让「回滚到 0.2.0-rc.2」也过闸。升到 `^0.2.1-rc.1` 会把回滚路径关死。

**English**: DSH 0.2.1 replaced numeric job ids (`bash-7`) with short UUIDs (`bash-0123456789abcdef`). The background-task panel only lists jobs whose id it recovers from the producer's tool-result sentence, and those literals required `-\d+`, so after the upgrade every background job would have silently vanished from the panel. The id shape is now one constant that accepts both spellings — the old one on purpose, so a rollback to 0.2.0-rc.2 keeps working. Two new assertion groups pin the new format; all old ones stay. Typecheck, 1172 tests and build pass, and the target version was rehearsed three ways (tag build with 9/9 gates, plugin tests against 0.2.1-rc.1 packages, cold boot of the real profile in an isolated home). The plugin's peer ranges stay `^0.2.0-rc.1`: the new compatibility gate evaluates them with `includePrerelease`, which admits 0.2.1-rc.1 *and* keeps a rollback inside the gate.

### 修复：插件热重载把进行中的一轮拆给两个实例，同一张答复发了两遍（`src/feishu-streaming.ts`，2026-10-15）

**现象**（使用者问「为什么刚刚你发了两条一样的完成卡片」）：同一秒（01:19:50）聊天里出现两张**内容逐字相同**的收尾卡；journal 只记录了其中一张（流式路径的 `[send] message=`），另一张来自回复兜底路径。

**根因：热重载把「一轮」拆给了两个插件实例。** 01:19:16 我在**这一轮进行中**跑了 `npm run build`，HMR 立刻重挂插件（本批之前刚把模块热重载打开）。此后：**新实例**收到了这一轮的尾巴——剩余几个 `tool/call`/`tool/result`，以及最后的 `assistant/message`——于是照常渲染出一张带答案与完成 footer 的步骤卡；**旧实例**的回复 promise 仍在闭包里活着，走到 `.then()` 时它在**已被 dispose 的**实例上读送达记录：`flushed()` 没有统计、`intermediateSent` 为假，便判定「没有步骤卡承载正文」，又发了一张兜底回复卡。两张卡都自报完成。

**修复：一轮的渲染权归「看见它 `turn/start`」的那个实例。** 新增 `state.turnSeen`（`turn/start` 置真、`turn/end` 置假）与 `TURN_SCOPED_EVENTS` 名单（`assistant/*`、`tool/*`、`step/*`、`turn/end`、`deliverables/presented`、`user/message`）：**没看见这一轮开头，就整轮不渲染**，交给仍在回答它的那个实例的回复路径。刻意不设闸的是 `request/header` / `request/context`（会话级路线，对后续回合仍有用）与 `compaction/*`（自有写入器，且压缩发生在轮与轮之间）。顺带改善：以前重挂后新实例只会渲染出**尾巴片段**（前半段它没看见），现在干脆交给兜底路径发完整答复。

**操作教训**：`npm run build` 现在自己就会热重载，**在有回合进行时构建等于把那一轮劈成两半**。有了这道闸不会再有重复卡，但重挂前已上屏的半张卡会停在那里（它的实例已经没了），兜底卡给出完整答复——所以「构建放到回复之后」仍是更好的习惯。

**验证**：新增 2 例（本轮无 `turn/start` ⇒ 步骤卡/续卡/过程卡一张都不发，且随后自己开的下一轮照常渲染；`request/header` 仍被采纳，随后的收尾 footer 带 `💡 xhigh`）。测试 harness 同时改成**忠实于宿主**——宿主必然在轮内事件前发 `turn/start`，harness 于是自动补一条，`noTurnStart` 可关掉以专门测这道闸；此前 17 个既有用例因为缺 `turn/start` 而变红，正说明它们过去在断言「模块容忍缺少开头」这一非宿主行为。`npm run typecheck` / `npm test`（**1171 通过 / 58 文件**）/ `npm run build` 全绿。

**English**: A plugin hot reload used to split ONE turn across two instances, so the same answer went out twice (the user asked why two identical completion cards appeared in the same second). The reload disposed the instance that opened the turn while its reply promise kept running: the freshly mounted instance rendered the turn's tail as a step card, and the old promise, reading its delivery record on a disposed instance, concluded no card had carried the text and posted a fallback reply card too. The module now records whether THIS instance saw the current turn's `turn/start` and ignores that turn's own events otherwise (`TURN_SCOPED_EVENTS`); `request/header` / `request/context` and `compaction/*` stay ungated on purpose. The test harness now mirrors the host by opening a turn for the first turn-scoped event (`noTurnStart` opts out), which is what the 17 previously-failing cases were really missing. Typecheck, 1171 tests and build pass.

### 修复：紧凑档 footer 的「模型 · 推理强度」行在插件热重载后会消失（`src/feishu-streaming.ts`，2026-10-15）

**现象**（使用者报「footer 还是加上模型名称和推理强度，另起一行」）：紧凑档收尾卡的 footer 只剩 `📦 N tokens · ♻️ x%` 与 `🚀 tok/s · 📊 上下文`，**本该自成一行的那对模型/推理强度不见了**。真机读回可复核：`~/.dsh/read-card.py <message_id>`（本批新增的只读工具）读出 22:17 热重载之后 00:56 那张卡正是这样。

**根因：这行只有一个来源 `request/header`，而它在重载场景下不会再来。** `state.requestRoute` / `state.requestEffort` 只由 `request/header` 填充，而 DSH **只在 initial / resume / change / new series** 时追加该事件；插件是 HMR 重挂的，宿主 agent 并没有重启 ⇒ 本会话最后一次 `request/header` 停在重载之前，新实例永远等不到填充，这行便静默消失，直到下一次路线变化（本次本会话停在 19:41:48）。**「插件热重载」这个新能力恰好打穿了这条老假设**——重启路径不受影响，因为重启会把会话 resume 一次、补发 header。

**修复**：`turn/start` 本来就会调 `bridge.getSessionMeta()` 取上下文窗口，顺手把它的 `model` / `reasoningEffort` 记为 `state.sessionRoute`（该函数**优先读会话日志里最后一条 `request/header`**，正是这里需要的权威值）；`turn/end` 组装摘要时**本回合自己的请求头优先、取不到才退回会话记录**。footer 的排布未动：模型与推理强度本来就在独立一行（`🧠 deepseek-flash · 💡 high`），这次只是让它不再缺席。

**验证**：新增 2 例流式——「没有 `request/header` 但会话记录有路线 ⇒ footer 仍带 `🧠 … · 💡 …` 且自成一行」与「两者都有时以本回合请求头为准（会话记录是 stale 值也不采用）」；两条断言在修复前都失败（先红后绿）。`npm run typecheck` / `npm test`（**1169 通过 / 58 文件**）/ `npm run build` 全绿。

**English**: At `compact`, the footer line naming the model and reasoning effort silently disappeared after a plugin hot reload. It was sourced only from the turn's `request/header`, an event DSH appends on initial / resume / change / new series — a reloaded plugin inside a live host agent never sees another one, so the fresh instance knew no route while the session's own record still did (found on a real card with the new read-back tool). `turn/start` now also captures `bridge.getSessionMeta()`'s `model` / `reasoningEffort` (which prefers the session log's latest `request/header`) as a session-scoped fallback, and the completion footer prefers the turn's own header and falls back to that record. The layout is unchanged — model and effort already had their own line; they just no longer go missing. Two streaming tests pin the fallback and the precedence.

### 变更：紧凑档收尾卡的标题、分隔线与 footer 简化（`src/turn-summary.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-10-14）

**诉求**（使用者）：紧凑模式最后一张卡片的标题要一眼看出「完成」；footer 与正文之间加一道分隔线；footer 再简化，尤其是输入输出 token 那部分；**标题不要再显示第几轮第几步，只显示「完成」加时间**。

**改法**：① **标题自报完成**：承载答案的那张卡就是收尾卡，`turn/end` 写摘要时标题变成 `✅ 完成 · 总时长`（`compactCompletionTitle`）、表头转绿，**不再拼 `· 第 N 轮 · 第 M 步`**（其余卡片仍带坐标）；总时长因此只在标题出现一次。② **正文与 footer 之间加 `hr`**：紧凑档从引入 footer 起就故意不加横线（省一次元素间距，关键坑 58 / 63），这次按使用者要求加回，且只在正文确实存在时加。③ **footer 只剩两个数**：`📦 443K tokens · ♻️ 78%`——去掉的正是 `📦 总数`（等于 `📥+📤`）与 `📥 in → 📤 out` 拆分。理由写进了代码注释：同一张卡上当时有**三种说法讲一件事**，而 footer 里的 `📥` 与下一行 `📥` 含义不同（一个含缓存读、一个只算新输入）。第二行（`🧠 模型 · 💡 推理强度 · 📦 新生成 N 个文件`）与卡片原有的 `🚀 tok/s · 📊 上下文` 行不变。④ **续卡标题顺带修正**：`renderOverflowCard` 的标题一直是硬编码英文 `Reply (continued n/m)`（中文聊天里也照印），现在走 i18n `📄 续 n/m`；**最后一张续卡**换成完成标题 `✅ 完成 · 续 n/n · 总时长`，且只有真的分成多片时才写 `n/n`（单片续卡只是答案的尾巴）。⑤ `appendCompletionFooter` 现在**自己**给卡片换标题、转绿、加 `hr` 再追加摘要行——「载着摘要的卡必须自报完成」这条规则因此不靠调用方记得做。

**边界**：摘要行在**没有统计**时返回空数组（原来是必然输出一行 `✅ 完成`）。此时收尾卡仍会被改标题（标题是唯一保证存活的那句话），footer 回退到该步自己的耗时行；最小收尾卡（镜像回合没有正文卡）在没有摘要又没有来源说明时，正文里补一句标题文本，避免发出空 body 的卡片。`standard` / `detailed` / `verbose` 三档仍是原来的 Turn Complete 卡与步骤卡。

**验证**：`tests/turn-summary.spec.ts` 重写并扩到 21 例（标题=完成+时间且**不含** `第 N 轮/第 N 步`、分片后缀、无统计时退化为裸标记、命中率行、入/出拆分确实不在、空摘要返回 `undefined`、`appendCompletionFooter` 的标题/绿头/`hr`/追加顺序与原卡不被修改、最小收尾卡非空 body）；`tests/feishu-streaming.spec.ts` 新增或改写 3 例（收尾卡标题+绿头+`hr`+不重复时钟、两片续卡时 `📄 续 1/2` 与 `✅ 完成 · 续 2/2 · 时间`、单片续卡不写 `1/1`）；`tests/plugin.spec.ts` / `tests/feishu-external-turns.spec.ts` 同步断言。另外把渲染结果**逐元素**打出来核对过（正文 / `hr` / 摘要行 / 原有速度-上下文行），用于核对的临时脚本未入库。`npm run typecheck` / `npm test`（**1167 通过 / 58 文件**）/ `npm run build` 全绿。

**English**: The `compact` card that ends a turn now announces it in its own header — `✅ Done · wall clock`, green, **with no turn/step position** — and the wall clock lives there only, so the footer no longer repeats it. A rule separates the answer body from the footer, and the footer is down to `📦 443K tokens · ♻️ 78%`: the redundant total (exactly `in + out`) and the whole `📥 in → 📤 out` split are gone, because one card used to say one thing three ways while printing `📥` with two different meanings one line apart. The second footer line (model, effort, produced-file count) and the card's existing tok/s + context line are unchanged. Continuation cards also lost their hardcoded English title (`Reply (continued n/m)`, shown even in a zh chat) in favour of `📄 续 n/m`, and the LAST fragment carries `✅ Done · continued n/n · wall clock` — with `n/n` only when the reply really was split. `appendCompletionFooter` now retitles, turns the header green, rules off the body and appends the summary itself, so "the card carrying the summary announces completion" cannot be forgotten by a caller. A turn whose stats never arrived gets the bare marker in the title and no footer lines (it falls back to the step's own timing line); the minimal fallback card keeps a non-empty body. Other levels are untouched — 21 rewritten/added summary tests, 3 streaming cases and the plugin/mirrored-turn assertions updated; typecheck, 1167 tests and build pass.

### 修复：紧凑档回合失败时，死在其中的那一步看不到工具情况（`src/feishu-streaming.ts` / `src/feishu-progress.ts` / `src/i18n.ts`，2026-10-14）

**现象**（使用者报「如果某个步骤失败导致回合结束，步骤卡看不见那个步骤的工具情况」）：紧凑档的回合过程卡在回合失败时，**死在其中的那一步只剩一个光秃秃的步头**——`▸ 第 6 步 · 22.3s`，下面什么都没有，而卡片标题是红色的「本回合失败」。真实会话日志（2026-10-14）里三个失败回合一模一样：模型已经在流式生成工具调用，然后连接断了，DSH 判定回合失败；那一步自然也没有任何工具行。

**根因：`assistant/attempt` 从未被消费**。DSH 把一次模型尝试的**未提交**结果追加成 `assistant/attempt`（提交成功才是 `assistant/message`），被杀掉的工具调用**只存在于这个事件的 `stream` 里**——因为尝试没有提交，loop 从没真正执行它，所以**永远不会有对应的 `tool/call`**。插件的 `session/event` 分发没有这个分支，于是那一步在卡上没有任何可渲染的事实。取证（会话日志，失败回合的 `assistant/attempt`）：`step 6` 记录里是 `tool-call-chunks name="edit"`、`step 24` 是 `name="todo_write"`，而六次重试那种（`step 9`）全程没有工具名——所以标记与“在调什么”是两件事，都要能各自出现。

**修复**：(1) 新增 `assistant/attempt` 分支，用 `uncommittedToolNames(stream)` 从打包的 `tool-call-chunks`（并兼容旧的裸 `tool-call-delta`）取出工具名，去重、最多 3 个，交给过程卡的新方法 `stepAttempt()` 记为 `ProgressStep.unrun`；只改已经存在的步骤小节（与状态灯同一规则，不为一个没见过的步骤凭空造一节）。(2) `assistant/message` 提交或真出现 `tool/call` 时**清掉**这组名字——重试成功的一步不能继续宣称自己什么都没跑。(3) `finish(…, failedTurn)` 给**最新一步**打 `failed`：DSH 在 `turn/end` 之前就用 `step/end` 关掉了那一步，所以“还开着”不是判据；渲染成步头后缀 `❌ 失败`。(4) 未执行的调用渲染为 `⚠️ \`edit\` · 未执行`：它**不是工具行**——没有状态、没有耗时，也**不计入标题的工具数**（那里只数真正跑过的调用）。仅紧凑档（`turnCard`）新增这些行；`showToolCalls: false` 时一如既往没有过程卡。

**验证**：新增 10 例——`tests/feishu-progress.spec.ts` 4 例（失败步标记 + 未执行行 + 不计入工具数、死后重试清标记、卡片尚未创建时先记后渲染、给没见过的步骤不造节）、`tests/feishu-streaming.spec.ts` 6 例（`assistant/attempt` 的真实记录形状端到端、重试提交后不留残标记、`uncommittedToolNames` 的打包/裸分片/去重/上限/空集）。另外把**真实失败回合的完整事件流**（`step/start … assistant/attempt … step/end … turn/end error`）回放进流式模块逐张渲染核对，三个失败回合分别得到 `❌ 失败` + `⚠️ \`edit\`` / `⚠️ \`todo_write\`` / 仅标记；用于核对的临时回放脚本**未入库**。`npm run typecheck` / `npm test`（**1154 通过 / 58 文件**）/ `npm run build` 全绿。

**这一批明确没做**（记录在案）：① 只覆盖紧凑档的过程卡——`standard` / `detailed` / `verbose` 的步骤卡**不投影** `assistant/attempt`，所以那三档里一次没提交的尝试仍然什么都不显示（那一步的残缺正文/推理同样丢弃，属既有行为，本次不动）；② `unrun` 只取工具**名字**，不显示它的参数（紧凑档不带参数是这条档位的定义）；③ 只看**最后一次**尝试的名字——若某次重试自己没流式出工具名，就不显示更早尝试的名字（真机上三种失败尾部各只对应一种情况，见上）。

**English**: At `compact`, a step that killed the turn used to render as a bare heading — `▸ Step 6 · 22.3s` with nothing under it beside a red title — so the reader could not see which tool that step was calling. Cause: DSH appends `assistant/attempt` (not `assistant/message`) exactly when a model attempt did **not** commit, and a call the attempt had started streaming only exists inside that event; because the loop never ran it, no `tool/call` ever follows, and the plugin never consumed the event at all. The plugin now reads those uncommitted call names (packed `tool-call-chunks`, plus the legacy raw `tool-call-delta`), keeps at most three as `ProgressStep.unrun`, clears them when the step commits or really calls a tool, marks the newest step `❌ failed` at `turn/end`, and renders each never-ran call as `⚠️ \`edit\` · not run` — deliberately not a tool row (no status, no clock) and not counted in the title's tool total. Compact only: the other levels do not project the event, so a step whose attempt never committed still shows nothing there, and only the LAST attempt's names are kept (never the arguments). Verified with 10 new tests plus a replay of three real failed turns taken from the session log; typecheck, 1154 tests and build pass.

### 变更：紧凑档不再发 Turn Complete 卡，摘要并入回复卡 footer + 独立「交付物」卡（`src/turn-summary.ts`（新）/ `src/feishu-streaming.ts` / `src/channel.ts` / `src/feishu-external-turns.ts`，2026-10-14）

**诉求**（使用者）：紧凑档不要 Turn Complete 卡片，把其中一部分内容融进最后那张回复卡的 footer，并且筛选显示的内容；交付物要有自己的卡片和标题；只动紧凑档。

**保留 vs 丢弃**（判据是「别处是否已经能看到」）：保留 `✅ 完成 · ⏱ 总时长 · 📦 回合 tokens · 📥 in (♻️x%) → 📤 out`、`🧠 模型 · 💡 推理强度`、`📦 本回合新生成 N 个文件`（`produceCard` 打开且 >0 时）；`📊 上下文占用`与 `🚀 tok/s` 沿用答案卡 footer 原有那一行，不重复。丢弃：`🧠 LLM / 🔧 Tools` 拆分与 `🔄 N 步`（过程卡就是逐步时间线）、`⚡ TTFT`、`📂 workspace`、`Enter-while-busy` 回显、外部回合的来源行（答案卡的 `⚡ 本回合由…自动触发` 已经在说同一件事）。完整取舍表写在 `src/turn-summary.ts` 的模块注释里。

**实现**：新模块 `src/turn-summary.ts` 负责这套筛选后的行、独立交付卡与回退收尾卡。`feishu-streaming.ts` 在 `turn/end` 把摘要写进承载答案的那张卡：首次发送在防抖窗口内就直接带上（`state.completionLines` 在 `flushPendingSend` 之前设好），已经在屏上则补一次写入；答案被切成续卡时挂在**最后一张续卡**上。这次写入 `hasText: false`，不会碰 `flushed()` 用来判定「正文是否上屏」的送达记录。`channel.ts` 在紧凑档不再发 footer：正文已上屏时只发交付卡；回退正文卡时把摘要追加到最后一张（于是「正文没上屏」的兜底也有回合结束标记）。`feishu-external-turns.ts` 同样不再发 Turn Complete 卡，交付卡走与回复路径相同的 hydrator（新 `hydrateCard`），并在**没有任何卡承载正文**时发一张最小收尾卡（标题 `✅ Turn 已完成`，只有来源、摘要、模型/上下文）。

**为什么交付物单独一张卡**：载着可点行的卡片在被就地更新 2–3 次后**不再投递回调**（关键坑 11 / 55），而答案卡整轮都在就地更新 ⇒ 交付卡只发一次、永不更新，点击发送/确认流程因此保持可靠；卡片标题为「📦 交付物」，正文不再重复标题行。

**验证**：新增 9 例 `tests/turn-summary.spec.ts`（保留/丢弃项、产出行、上下文行、无统计兜底、单元素 footer、本地化、交付卡、回退卡）、2 例流式（摘要写进答案卡且不新增卡片；超长答案时挂在最后一张续卡且只发一张）、2 例通道（紧凑档回退正文卡带摘要且无 Turn Complete；交付行进独立标题卡）、3 例镜像（紧凑档不发 Turn Complete、无正文卡时发最小收尾卡、交付卡先过 hydrator）；`npm run typecheck` / `npm test`（**1144 通过 / 58 文件**）/ `npm run build` 全绿。**顺带修掉两处既有的时序脆弱断言**（同一文件：过程卡收尾渲染没等到绿色态就断言、步骤行耗时钉死成 `0ms` 而实际会读到 1ms）——它们与本批功能无关，但会让全量验证约 1/3 概率假红。`standard` / `detailed` / `verbose` 三档行为**未改动**。

**English**: At `compact` there is no Turn Complete card any more. A filtered summary is folded into the last answer card's footer (the streaming step card, or the fallback reply card; the last "continued" card when the answer overflows), keeping only completion + wall clock, turn tokens, model + effort, produced-file count and the existing context meter, and dropping the LLM/tool split, step count, TTFT, workspace and busy-mode echo that the process card or `/status` already shows. Delivered rows move to their own `📦 Deliverables` card, sent once so its tap-to-send rows keep delivering callbacks (key pitfalls 11 / 55). Mirrored (auto-triggered) turns do the same and fall back to a minimal completion card when no card carried the answer; that delivery card goes through the same media hydrator the reply path uses. Other levels are untouched.

### 修复：自动触发回合的 Turn Complete 卡片整块统计缺失（`src/index.ts` / `src/feishu-external-turns.ts`，2026-10-14）

**现象**（使用者报「自动触发的轮 turn complete 卡片内容显示不完整」）：定时提醒、后台任务唤醒、Web GUI 等**不是飞书消息触发的回合**，收尾卡只有首行来源说明和底部的会话元信息，**中间整块统计全没有**——没有 `⏱ 总时长 · 🧠 LLM · 🔧 Tools`，没有 `⚡ TTFT · 🚀 tok/s · 🔄 steps`，也没有 `📦 tokens · 📥 in · 📤 out`；同一回合里 `present` 声明的交付物也不进清单。飞书消息触发的回合一切正常，所以两张卡长得明显不一样。

**根因：接线顺序 + 按值捕获**。`apply()` 里 `startFeishuExternalTurns({ …, flushed, … })` 在**第 985 行**求值，而真正的 `flushed = streamingResult.flushed` 在**第 994 行**才赋值 ⇒ 外部回合模块拿到的是第 217 行的初始占位函数 `() => Promise.resolve(undefined)`，**永远是它**。于是每次收尾都是 `turnStats === undefined`：`renderFooterCard` 无统计可渲染；`deliver.plan({ files: turnStats?.deliverables ?? [] })` 也恒为空表。飞书消息触发的回合走的是 `runtime.start` 回调里的参数（连接时才求值），那时变量已是真函数，因此不受影响——这正是「只有自动触发的卡片不一样」的原因。附带影响：`flushed()` 同时是**收尾卡排序**的手段（等最后一张步骤卡的消息真正创建），拿到占位函数后这道等待也失效，收尾卡可能抢在步骤卡前面。

**修复**：(1) 把 `let flushed` 改成**延迟读取的 holder** `flushRef.current`——streaming 启动后写 `flushRef.current = streamingResult.flushed`，两处使用方（回复路径与外部回合模块）都在**调用时**读取，顺序不再影响正确性；(2) 外部回合接上与回复路径**同一套** `produceCard` 逻辑（`producedArtifacts` + `mergeProducedArtifacts` + `turnProducedLine` 计数行），不再丢掉「本回合新生成 N 个文件」。

**验证**：`tests/feishu-external-turns.spec.ts` 新增 3 例——自动触发回合的卡片必须带上三行统计、`flushed` 必须在**收尾时**读取（holder 后替换成真函数仍生效）、产出文件按 `delivery` 并入计划且只收 artifact 类；`npm run typecheck` / `npm test`（1128 通过）/ `npm run build` 全绿。

**English**: Auto-triggered turns (schedule reminders, background-job wake-ups, Web GUI) posted a Turn Complete card with **no statistics at all** and an empty deliverable list. `src/index.ts` passed streaming's `flushed()` **by value before it existed**: the deps object was built at line 985 while the real function was only assigned at line 994, so the module permanently held the initial no-op, `turnStats` was always `undefined`, and the ordering wait that keeps the footer below the final step card was gone too. Feishu-started turns capture the parameter inside `runtime.start` (evaluated after the assignment), which is why only auto-triggered cards looked wrong. Fixed by reading through a late-bound holder plus wiring `produceCard` into the mirrored completion path exactly like the reply path. Three regression tests added; typecheck, 1128 tests and build pass.

### 文档：区分当前指南、待办与历史设计（2026-10-13）

- 新增文档总索引与媒体隐私说明；首页合并中英对照、命令与配置表，说明仓库主线不等于旧 npm 包。
- 架构从超长职责表改成模块导航 + 会话/事件/卡片/可靠性/交付章节；修正旧“一任务一卡”、占位标题、无限 verbose 与 200 字压缩摘要等现状误述。
- 待办保留 O/B/X/H/P6 编号，将当前缺口、条件性验证与完成索引分开；旧审计全文已保留为本地非发布快照，不把本机清理目录和部署配置混入公共功能手册。
- 能力参考移除第二份优先级表，更新问答终态、权限声明与组件证据；历史设计/迁移加明确状态，不再把旧计划指令当当前实施要求。
- 配置指南补入站/出站独立排查；隐私说明区分媒体自动内联、计划交付与显式文件工具的不同围栏，保留资源探针的验证范围，不承诺未测的跨租户/跨应用隔离。
- npm 文档清单补索引、隐私和能力参考；本批不改运行代码/依赖范围，不安装、不发布、不重启，也不修改网关或宿主配置。
- 验证：typecheck / build 通过，**57 个测试文件、1125 个用例全绿**；117 个本地链接与 80 个仓库链接目标/章节锚点核对通过（未请求远端页面）；`npm pack --dry-run` 确认包内文档局部链接均可落地、内部笔记不入包；隐私扫描仅豁免声明字段/引用名。首次测试发现首页 `Settings` 加粗范围改变使字面断言失败，修正文档后全量重跑，未修改测试。

**English:** Reorganize current usage, architecture, platform evidence, the active backlog and historical decisions. Add a navigation index and media/privacy boundaries, align bilingual behavior, document the main-versus-published-package gap, clarify segmented compact cards, bounded verbose output, the 22,000-byte compaction budget and batch-confirmed questions. Keep stable backlog identifiers and preserve the old operational audit privately. Add inbound/outbound troubleshooting without turning network hypotheses into facts. Include the navigation/privacy/capability references in npm's document allowlist. No runtime code, dependency-range, deployment or network change; no installation, release or restart.

### 历史兼容演进摘要（版本均为当时快照）

> 对齐 DSH `0.1.5-alpha.1`。插件**无需改代码**：typecheck / tests / build 全绿，全部 `@deepseek-ai/dsh-*` 依赖的公开 API 逐项 diff 无变化。
>
> Aligned with DSH `0.1.5-alpha.1`. **No plugin code changes needed**: typecheck / tests / build all green, and the public API of every `@deepseek-ai/dsh-*` dependency is unchanged.
>
> 另已评估 **并已升级到** DSH `0.1.5-rc.1`（279 commits，见 `docs/migration-0.1.5-alpha.1-to-rc.1.md`）：运行时代码与依赖范围**都无需修改**；下面新增的「交付物清单」正是 rc.1 新 `present` 工具带来的对齐项。
>
> 也已评估 **并已升级到** DSH `0.1.5-rc.2`（距 rc.1 仅 4 commits）：只改动 Web 客户端包（反馈弹窗、产物卡片排版、`CodeFileIcon` 重构），**17 个被插件 import 的宿主包零变化**，`SESSION_FORMAT_VERSION` 仍为 3——插件零改动、依赖范围不变，B1 测试替身继续有效。记录见 `TODO.md`。
>
> 另已评估 **并已升级到** DSH **`0.1.6-alpha.2`**（887 commits / 2622 改动文件）：插件运行时代码**零必改**（四个被消费的 `sessionController` 方法逐字节未变、client slot 契约零差异、依赖范围因同属 `0.1.6` tuple 也无需改）。部署侧前置项：默认模型目录删除两个 id（已改 settings 路由）、Creator preset 工具集由 `cordis_define/run` 换成 `plugin_manager`、解析模式默认值 `link`→`runtime`、web profile 默认开 HMR、`dsh.profile.patchReload` 字段被删除（已复核无动作）。完整评估、升级/回滚步骤与**事故记录**见 [`docs/migration-0.1.6-alpha.1-to-alpha.2.md`](<https://github.com/Starxer/chatterbox4dsh/blob/main/docs/migration-0.1.6-alpha.1-to-alpha.2.md>)。
>
> ⚠️ **升级当天触发上游 alpha.2 回归，会话坏过一次**：源码入口下 `@deepseek-ai/dsh-tools` 被求值两次 → 每次工具调用报 `Cannot read properties of undefined (reading 'prepare')`。已用**服务入口改走构建产物**规避，**未改动 DSH 源码**；上游修复前不改 DSH 源码（详见 migration 文档 §6）。
>
> 同批次修掉：超阈值分卡把表格/代码块切成两半——切分改为块感知（见下条）。
>
> 同批次修掉：**一次永不返回的出站请求会永久冻结整个聊天的卡片投递**（Agent 答完、WebUI 能看见、飞书什么都没有）；同一次挂起还会让**卡片排序屏障静默失效**，于是「老问题重新出现」——问题卡片又抢在步骤卡片前面。两条见下。
>
> 同批次修掉：**在群里新建话题建会话时，创建流程的卡片被发到另一个话题**——卡片所属话题不能按「群」推断（一个群只有一个 `chatId`、却有很多话题），改成按**被点击卡片的 message id** 精确回查。见下。
>
> 已升级到 DSH **`0.1.7-alpha.1`**（1299 commits）：这一版**换掉了设置服务**，插件侧有 4 处必改（见下节）。会话控制 / 流式 / 工具 / 附件 / 客户端 UI / 会话日志格式**均未破坏**。完整评估、升级/回滚步骤与**两次构建失败的根因**见 [`docs/migration-0.1.6-alpha.2-to-0.1.7-alpha.1.md`](<https://github.com/Starxer/chatterbox4dsh/blob/main/docs/migration-0.1.6-alpha.2-to-0.1.7-alpha.1.md>)。
>
> Upgraded to DSH **`0.1.7-alpha.1`** (1299 commits). This release **replaced the settings service**, so the plugin needed four changes (see the first entry below). Session control, streaming, tools, attachments, the client slot contract, and the session-log format are unaffected.
>
> 也已评估 **并已升级到** DSH **`0.1.7-alpha.2`**（162 commits）：**插件零改动**——逐符号核过 `settings.section` / `sessionProjections` / `configForms` / `remote.credentials` / `sessionController.prompt`、`selectModel` / `archiveSession` / `whileServed` 全部 0 差异；18 个 peer 包里 16 个源码 0 变更，其余两个只有**纯新增可选字段**（`ToolDefinition.projectContent?`、`SessionPageRequest.turnWindow?`）；持久化 schema 无变化。升级前后 `lib/index.js` 与 `client/client.js` **逐字节一致**，typecheck 0 error、458 tests 全绿。这一版有两条对本项目有用的上游修复：**后台任务完成唤醒默认不再有上限**（此前默认 3 次后降级为注入，用户离开时会话会静默卡住）、**Web 服务重启后原页面能恢复连接**。一处破坏性配置变更（`spill-policy` 的 `maxInlineBytes` → `maxInlineTokens`）只影响自定义过该策略的部署，本仓库未设置。
>
> Also evaluated **and upgraded to** DSH **`0.1.7-alpha.2`** (162 commits): **no plugin changes**. Symbol-by-symbol diffs of `settings.section`, `sessionProjections`, `configForms`, `remote.credentials`, `sessionController.prompt`/`selectModel`, `archiveSession`, and `whileServed` are empty; 16 of the 18 peer packages have no source change, and the other two only add optional fields (`ToolDefinition.projectContent?`, `SessionPageRequest.turnWindow?`); the persistence schema is unchanged. `lib/index.js` and `client/client.js` are **byte-identical** before and after, with typecheck clean and 458 tests green. Two upstream fixes matter here: background-job completion wakes are now unbounded by default (a cap of three used to park notices invisibly while the user was away), and a Web client recovers its connection after a server restart. The one breaking config change (`spill-policy`'s `maxInlineBytes` → `maxInlineTokens`) affects only deployments that customised that policy; this one does not.
>
> 也已评估 **并已升级到** DSH **`0.1.7-rc.1`**（相对本仓库基线 **156 commits / 933 个文件**）：**插件零代码改动**。这一版的发行说明是**从 `0.1.5-rc.3` 累计**写的，其中绝大多数内容此前已随 `0.1.7-alpha.1` / `alpha.2` 纳入；相对 alpha.2 的真实增量集中在 Web 展示层与插件安装链路。**唯一的新闸门**是插件 / 组合包 / preset 行的 **DSH peer 兼容性检查**（`includePrerelease: true`，豁免走 profile 的 `compatibility.json` 或 `dsh plugin allow-version`）——本插件声明的 18 个 peer 范围全部满足 `0.1.7-rc.1`，启动时 **0 条拒绝**。其余与本插件相关：**工作过程展示改为 4 档**（`compact`/`standard`/`detailed`/`verbose`，默认从 `compact` 变为 `standard`，旧值 `expanded` 读作 `detailed`）；工具行新增 `preparing → start → result` 三阶段（**纯客户端**：不改模型请求、不改工具派发时机、不改 Session 事件、不改持久化格式）；聊天内本地图片预览；pnpm 运行**有界**（进程退出即完成 + 静默超时 + 回收进程树），装上或卸下插件不再可能长期占住 profile 锁；新增 `agentPresetRegistry.readDocument()`（只读查看 preset 组成）；Office 引擎改用随应用安装的 `libreoffice-kit` 0.1.0。会话日志仍是 **V4**（无迁移）；跨重启实测「聊天 → 会话」绑定表**完好**、真实工具调用正常、`typecheck` 0 error、**650 tests / 41 files** 全绿。本次**未重建插件产物**（升级前后哈希一致），插件 dev 依赖有意保持在 `0.1.7-alpha.2`。
>
> Also evaluated **and upgraded to** DSH **`0.1.7-rc.1`** (**156 commits / 933 files** against this repository's baseline): **no plugin changes needed**. This release's notes are written cumulatively from `0.1.5-rc.3`, and most of that had already been taken up with `0.1.7-alpha.1`/`alpha.2`; the real delta since alpha.2 concentrates on the Web presentation layer and the plugin install path. The one genuinely new gate is the **DSH peer compatibility check** for plugin, bundle, and agent-preset rows (`includePrerelease: true`; exemptions live in the profile's `compatibility.json` or `dsh plugin allow-version`). All 18 peers this plugin declares satisfy `0.1.7-rc.1`, and startup reported **zero refusals**. Other relevant changes: work details now have **four modes** (`compact`/`standard`/`detailed`/`verbose`, default moved from `compact` to `standard`, saved `expanded` read as `detailed`); tool rows gained `preparing → start → result` stages (**client-only**: no change to model requests, dispatch timing, Session events, or the persisted format); local images preview inside chat; pnpm runs are now **bounded** (process exit rather than pipe EOF, an idle timeout, and whole-tree reaping), so an install or removal can no longer hold the profile lock indefinitely; `agentPresetRegistry.readDocument()` was added for read-only preset composition viewing; and Office tasks now use the bundled `libreoffice-kit` 0.1.0. Session logs remain **V4** (no migration); across the restart the chat→session binding table stayed intact, real tool calls worked, `typecheck` was clean, and **650 tests across 41 files** passed. The plugin artifacts were **not rebuilt** (hashes unchanged before and after), and the plugin's dev dependencies were deliberately left at `0.1.7-alpha.2`.

### 修复：`compact` 过程卡**折叠区**的引用块从第 2 行一路连到最后一行（`src/feishu-progress.ts`，关键坑 65，2026-10-12）

使用者报「折叠起来的内容里，那个 quote 标志除了第一行以外，从第二行一直延伸到最后一行」。

**根因**：折叠区（「更早的 N 行」）把**所有**折叠行拼成了**一个** markdown 元素，而步头不带 `>`。飞书的卡片 markdown 是 CommonMark，**引用块会被随后一行未标记的普通段落文本延续**（惰性延续，关键坑 65）——于是一个元素里第 1 行是步头（块外），从第 2 行起是 `> ` 内容行，**框就一直画到元素的最后一行**，把中间每一个后续步头都框了进去。真机渲染的字符串长这样：

```
▸ **第 1 步** · 2.0s          ← 第 1 行：步头，无 >
> 💬 第 1 步的叙述行            ← 框从这里开始
> ✅ `read` · file1.ts · 40ms
▸ **第 2 步** · 2.0s          ← 无 >，但被惰性延续并进上面的框
> 💬 第 2 步的叙述行
▸ **第 3 步** · 2.0s
> 📥 注入上下文 · AGENTS.md（已更新）
```

**为什么上面的可见区没事**：可见部分是**每步一个元素**，元素边界正好是框的边界，跨不过去；折叠区图省事拼成了一个元素，边界就消失了。另外两个折叠面板（步骤卡的推理折叠、压缩卡摘要）里没有 `>` 行，**不受影响**。

**修法**：把「按步分组产出元素」抽成 `groupByStep()`，可见区与折叠区**共用同一份**——折叠区现在也是**每步一个 markdown 元素**（步头在框外，框到本步最后一行就结束），截断时的 `…` 仍挂在第一个元素开头，`PROGRESS_MAX_FOLDED` 上限不变。两边共用一份实现，是为了这个形状以后不会再各自漂移。

**观感决定按规矩先发样板**（关键坑 63/65）：A 现状（对照）/ B 空行分隔 / C 每步一个元素 / D 每步一个元素 + 步间 `hr` 四张真实渲染卡（面板展开）发到聊天，使用者选 **C**；四张都被 `im.v1.message.create` 收下（`code=0`，顺带确认「面板里放多个元素」「面板里放 `hr`」都是合法结构）。

**验证**：`npm run typecheck` 0 error；**1125 tests / 57 files 全绿**（本批 +1：折叠区逐步产元素、且每个元素的第 1 行是步头、其余行全部带 `>`——即框不会跨过步边界）；`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**English**: A user reported that inside the compact progress card's folded panel the quote frame started on the second line and ran to the very last line. The folded body was built as ONE markdown element holding every older row, and step headings carry no `>`: Feishu's card markdown is CommonMark, so a blockquote continues through a following unmarked paragraph line (lazy continuation, pitfall 65) — the frame opened on the first content row and swallowed every later step heading. The visible rows were unaffected because they are already one element per step, and an element boundary is the only thing that closes a blockquote. The fix extracts `groupByStep()` and shares it between the visible rows and the folded body, so the folded panel is now one markdown element per step as well; the `…` truncation marker still prefixes the first element and `PROGRESS_MAX_FOLDED` is unchanged. Per the visual-change rule the four candidate shapes (A current, B blank-line separated, C one element per step, D one element per step plus `hr`) were rendered with the real renderer and sent for a human pick — C was chosen, and all four were accepted by `im.v1.message.create` (`code=0`). typecheck clean, **1125 tests across 57 files** green (1 new: the folded panel holds one element per step, each element's first line is its heading and every other line is quoted), artifacts rebuilt (`client/client.js` unchanged, host-only). The other two folded panels (the step card's reasoning fold and the compaction summary) carry no `>` rows and were never affected.

### 新增：`compact` 过程卡上「正在跑的那一步」带状态灯（`src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-10-12）

`compact` 的回合过程卡此前只能告诉你「这一步跑了多久」，看不出**现在在干什么**——一步刚开始、还没调工具时，表头只有一个往上走的 `4.8s…`。现在**正在跑的那一步**在这条表头里带一个灯，插在**步号与耗时之间**：

```
▸ **第 2 步** · 🧠 思考中 · 4.8s…
> ⏳ `bash` · npm · 1.2s…
```

**为什么挂在表头**：这张卡上只有表头是「描述现在」的，它下面的行全是已经发生过的事。

**四种状态**（信号来自插件本来就在消费的**瞬时** `agent/assistant-stream` 帧——`compact` 的步骤卡不发出来，这是这条链路上唯一的实时信号）：

| 灯 | 判据 |
|---|---|
| 📡 等待输出 | 请求已发出、还没吐第一个 token |
| 🧠 思考中 | 推理在流 |
| ✍️ 回复中 | 正文在流 |
| 🔧 工具调用中 | **该步还有工具行没结算**（优先于上面三个） |

前三个正是步骤卡占位标题用的那三个相位（同一个相位在同一个聊天里只有一个名字）。**「等待输出」单列**是因为 `step/start` 之后到第一个 token 之间说「思考中」没有证据（与步骤卡占位卡的判据一致）。**工具优先**是因为带着 tool-call 的那几帧报的是 `replying`——不这么判，整段工具调用期间表头都会在说一个这一步已经离开的相位。

**代价与边界**：帧按 token 到，但只有**相位变化**才写（`stepPhase()` 内部再去重一次），仍走既有的 900ms 合并窗口；30 秒一次的时钟重绘判据从「有工具在跑」扩成「这一步还活着（有工具没结算 **或** 有相位）」，所以思考期间表头时钟也是活的，最多 30 秒一次写。灯**只在步骤还没结束时渲染**（`endedAt === undefined`）：`step/end` 一落地就消失，晚到的帧也被丢掉，已结算的表头不会被重新点亮。`compact` 之外的档位不受影响（那些档的过程卡不存在，相位仍只出现在步骤卡占位上）。

**形状是选出来的**：按坑 63/65 的老规矩，先用真实渲染器 `renderProgressCard` 渲染了 5 张样板（A 文字后缀 / A2 灯在时钟前 / B 工具态 / D 三灯条 / E 仅图标）发给人眼选，**使用者选定 A2**（灯在时钟前）。

**验证**：`npm run typecheck` 0 error；**1117 tests / 57 files 全绿**（本批新增 10 例：渲染侧 5 例——灯的位置与相位措辞、三相位逐个、步骤结束即消失、工具优先于相位、无帧时无灯；控制器侧 3 例——相位先于卡片到达仍进首次渲染、**相位变化才写**且 `step/end` 清灯、已结束的步与没见过的步号一律忽略；流式接线 2 例——`compact` 下相位落到过程卡、其他档位零影响；另有 3 条既有断言改为带灯的表头）；`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**English**: The `compact` turn progress card used to say how long the running step had been going and nothing about what it was doing. The step that is still running now carries a light in its header, between the step number and the clock (`▸ **Step 2** · 🧠 thinking · 4.8s…`), because the header is the only line of that card that describes the present. Four states come from the transient `agent/assistant-stream` frames the plugin already consumes (the only live signal on this path, since `compact` posts no step card for tool work): 📡 awaiting output (request out, no token yet), 🧠 thinking, ✍️ replying, and 🔧 calling tools, which outranks the phase while one of that step's calls has not returned — the frames carrying a tool call report `replying`, so without that rule the header would name a phase the step has already left for the whole tool run. `awaiting output` is its own state because claiming "thinking" between `step/start` and the first token has no evidence (the same rule as the step card's placeholder). Frames arrive per token but only a phase CHANGE writes (deduplicated again inside `stepPhase`), still inside the existing 900ms coalescing window, and the 30-second clock repaint now treats a step as live while it has a phase, not only while a tool runs. The light renders only while the step is open (`endedAt === undefined`), so it is gone the moment `step/end` lands and a late frame cannot relight a settled header. The other levels are untouched. The shape was picked by eye from five real-renderer samples (pitfalls 63/65); the user chose A2 (the light before the clock). typecheck clean, **1117 tests across 57 files** green (10 new), artifacts rebuilt.

### 改动：`compact` 过程卡**运行中**的标题改为「深度求索中 · 耗时」（`src/i18n.ts` / `src/feishu-progress.ts`，2026-10-12）

运行中的标题从 `⚙️ 本回合进行中 · N 个工具 · 12.3s` 改成 `深度求索中 · 12.3s`（en：`DeepSeeking · 12.3s`，同一个双关——深度求索就是 DeepSeek）：**这张卡是运行中扫一眼用的**，「现在在干什么」已经由**正在跑那一步的表头状态灯**承载（上一条），工具数在下面的行里数得出来，所以标题只需要回答两件事——**还在跑**、**跑了多久**。图标与计数一起去掉，是因为它们都不是这两个问题的一部分（`turnCardTitleRunning` 的签名随之从 `(calls, elapsed)` 收成 `(elapsed)`）。

**结束/失败的标题一个都没动**（`⚙️ 本回合 · N 个工具 · 耗时` / `⚙️ 本回合失败 · …`）：那时不再有活动行在变，工具计数正是这张卡的意义所在。

**验证**：`npm run typecheck` 0 error；**1118 tests / 57 files 全绿**（新增 1 例钉住运行中标题的字面文案与「不含工具计数」；4 条既有断言随签名调整）。**顺带修掉 5 条会变成永真的断言**：流式用例一直用标题里有没有「本回合」来区分「这是过程卡还是步骤卡」，运行中标题不再含这三个字 ⇒ 不换判据的话，「其他档位没有过程卡」那几条会**恒为真**（测试还在跑，但已经什么都不测了）。现在统一走 `isTurnCardTitle()`（运行中前缀 **或** 结算后的「本回合」）。`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**English**: The running title changed from `⚙️ 本回合进行中 · N 个工具 · 12.3s` to `深度求索中 · 12.3s` (`DeepSeeking · 12.3s` in English — the same pun, since 深度求索 is DeepSeek's Chinese name). This card is scanned while the model works: "what is happening now" is already carried by the running step's header light (previous entry), the tool count is readable from the rows below, so the title only has to answer two questions — still running, and for how long. Icon and count went with it, and `turnCardTitleRunning` narrowed from `(calls, elapsed)` to `(elapsed)`. The settled titles are untouched (`⚙️ 本回合 · N 个工具 · 耗时` / `⚙️ 本回合失败 · …`): no row is moving any more by then, and the count is what that title is for. While updating the specs, five streaming assertions that told a turn card from a step card by looking for `本回合` in the title were rewritten to `isTurnCardTitle()` — the running title no longer contains that word, so left alone they would have asserted nothing ("no progress card at this level" would have been trivially true). typecheck clean, **1118 tests across 57 files** green, artifacts rebuilt.

### 调整：`compact` 过程卡的可见窗口从 3 步改回 5 步（`src/feishu-progress.ts`，2026-10-12）

`PROGRESS_MAX_STEPS` 3 → 5。这个常量本身是 5 → 3 → 5：10-09 上线时是 5，10-12 白天按「一眼就够」收成 3，**同日晚些时候使用者要求改回 5**。窗口仍然**按步骤计数**、整步（连标题）折叠，`PROGRESS_MAX_ROWS = 40` 仍是外层上限，所以这次只动一个常量与它的说明，**卡片形状零变化**。

**为什么 3 太短**：这张卡是「一边干活一边看」的，3 步 = 运行中的那一步 + 「怎么走到这」的两步。回合稍长一点，想回头核对某一步做了什么时，它的标题已经折进面板里了。5 步留下「正在跑的 + 它之前四步」，代价只是长回合多几行（超过 40 行照样折）。

**顺带把两条测试改成常量驱动**（这次的直接教训）：原来写死 `3` / `steps 6-8` / `hr ×2` 的地方，现在按 `PROGRESS_MAX_STEPS` 推导（`total = PROGRESS_MAX_STEPS + 3`、`dropped * 3`、`PROGRESS_MAX_STEPS - 1`）。其中「分隔线画在折叠面板之后」那条用的 4 步，在窗口变成 5 后**折叠面板整个不再出现**，于是直接失败——不是因为功能坏了，而是测试钉着旧窗口。以后再调这个常量不会再出现同一类假失败。

**验证**：`npm run typecheck` 0 error；**1118 tests / 57 files 全绿**（改 2 例、新增 0 例）；`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**English**: `PROGRESS_MAX_STEPS` goes from 3 back to 5 (the constant has been 5 → 3 → 5: 5 when the card shipped on 10-09, narrowed to 3 on 10-12 for "one glance is enough", changed back to 5 later the same day at the user's request). The window still counts STEPS and folds whole steps, headers included, with `PROGRESS_MAX_ROWS = 40` as the outer bound — so this is one constant and its comment, and the card's shape is unchanged. Three steps means the running one plus the two that led to it, which is too short a memory for a turn that keeps working: by the time a step is worth re-reading, its header has folded away. Five keeps the running step and the four before it on screen, at the cost of a few more rows on long turns (past 40 rows the folding still applies). Two specs were made constant-driven in the same commit — they hardcoded `3`, `steps 6-8` and `hr ×2`, and the separator spec (four steps) failed outright once five fitted on screen, because it was pinning the old window rather than the behaviour. typecheck clean, **1118 tests across 57 files** green, artifacts rebuilt.

### 修复：模型把代码块的**收尾围栏粘在最后一行代码后面** → 后面整篇正文都变成代码（`src/card-markdown.ts`，关键坑 68，2026-10-12）

使用者报「某个会话第 518 轮第 2 步，代码块渲染错误」。查证如下。

**事实**：那条回复的正文（会话日志原文）里，代码块**只有开头一行是干净的**，收尾粘在最后一行代码末尾：

````text
```
--size {draft, draft-v, quality, quality-v}   ← 只有这四个写死档```
````

**为什么整篇都坏了**：飞书按**卡片元素**渲染 markdown，只有**独占一行**的围栏才算收尾（`…写死档``` ` 不算）。于是这个代码块**永远不闭合**，它后面所有的标题、表格、"请你选"全部被当成代码——就是使用者看到的"代码块渲染错了"。

**这不是插件改坏的**：把这条真实文本喂给真实的 `renderStepCard`，再走发送前那道 `neutralizeCard`，**修前两处输出逐字一致**（围栏仍然粘着）——插件是忠实透传，粘的是模型自己写的。

**量级**（2026-10-12 全量扫本机 26 个会话日志）：**931 条带围栏的助手消息里，6 条围栏没有闭合**，其中 **4 条正是这种粘连**（分布在 3 个不同会话），另 1 条是"围栏开头粘在正文行尾"，1 条是"真的忘了写收尾"。**是复发行为、不是一次性事故**，而模型改不了，只能在渲染层修。

**修法**（`repairGluedFenceClosers(text)`，排在 `neutralizeCardMarkdown()` 的**第一步**）：在**围栏内部**，如果一行以「与开头同字符、长度不短于开头」的围栏串**结尾**，就把这个串挪到自己一行（于是它真的收尾了）。两条边界是这次的关键：

1. **只在元素本身围栏不闭合时才动手**——已闭合的元素**原样返回**。这挡住的是「在围栏里演示围栏」（代码示例本身有一行以 ``` 结尾）：那种形状自带真正的收尾、走不到修复分支；不设这道闸，把合法的示例拆开会把它自己变成两个块。
2. **必须排在图片/链接/音频中和之前**：不先修，下面那半篇会被扫描器当成"代码里"而跳过中和——那里若有一个 `![x](本地路径)` 就会让整张卡被拒收。

**刻意不修**的两种：开头粘在正文行尾的（把散文切出一个代码块是猜测）、真的没写收尾的（无从判断模型想在哪一行结束）。**有证据、有安全读法的才动手。**

**验证**：`npm run typecheck` 0 error；**1124 tests / 57 files 全绿**（本批 +6：真实原文的粘连被拆开且下面的散文留在块外、经 `neutralizeCardMarkdown` 的端到端行为、**已闭合元素不动**、无粘连候选的不动、开头是 4 个反引号时 3 个反引号的行不算收尾（嵌套写法）、波浪号 / 行尾空格 / 幂等）；真实原文重放：修前 `neutralizeCard` 输出仍带 `…写死档``` `，修后是「代码行 + 独立 ` ``` ` 行」，后面的 `SIZES = …` 与标题回到块外；`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**⚠️ 已经发出去的那张卡不会变**：卡片只发不更新（关键坑 57），第 518 轮那张卡停在飞书里就是这个样子；这条修复只对**新**卡片生效。

**English**: A user reported a broken code block in one session's turn 518 step 2. The assistant text itself is malformed: the opening fence sits on its own line but the closing fence is glued to the end of the last code line (`--size {…}   ← 只有这四个写死档``` `). Feishu renders each card element on its own and only a line that is NOTHING but the fence run closes a block, so the block never closed and every heading, table and sentence after it rendered as code. The plugin is not what broke it: feeding that exact text through the real `renderStepCard` and then through the pre-send `neutralizeCard` produced byte-identical fences before the fix — model text is passed through faithfully. This is recurring, not a one-off: across 26 session logs on this machine (2026-10-12), 931 assistant messages carry fences and 6 leave one unterminated, **4 of them exactly this glue** (in three different sessions); the other two are one opener glued to prose and one genuinely missing closer. `repairGluedFenceClosers()` runs FIRST inside `neutralizeCardMarkdown()` and moves a trailing fence run (same character, at least as long as the opener) onto its own line — but only for an element whose fences do not balance. That guard is the point: an element that closes later is returned untouched, so a code sample documenting fences inside a fence keeps its content instead of being split in two. Running it before the reference/audio passes matters as well, because those deliberately skip code: without the repair the second half of the answer counted as "inside code", and an image reference down there would have been left for Feishu to reject. Two shapes are deliberately NOT repaired — an opener glued to prose, and a fence with no closer at all — because neither has a reading we can defend. typecheck clean, **1124 tests across 57 files** green (6 new), a replay of the real text now yields "code line + its own ` ``` ` line" with the prose back outside the block, artifacts rebuilt. The card already sent cannot be fixed (cards are send-only, pitfall 57); this applies to new cards.

### 新增：`/subagents` —— 手动打开子代理面板（TODO O2，`src/feishu-subagents.ts` / `src/index.ts` / `src/commands.ts` / `src/i18n.ts`，2026-10-12）

面板此前**只能自动出现**（名册完全来自本进程的事件流：`subagent/catalog` + 宿主 `subagent/start`·`end`），于是**重启后看不见之前跑过的子代理**，也不能主动查一眼「现在有哪些、在跑什么」。WebUI 侧对应的是会话头部的**血缘视图**（`ui-subagent`，数据来自投影 ⇒ 打开即最新），所以这个手动入口也必须**打开即权威**，而不是只回放本进程见过的事件。

**命令**：`/subagents` = 打开**当前会话**的子代理面板；`/subagents tree` = 用 `listDescendants` 列**整棵子树**（复用既有的 `├─ ` / `└─ ` / `│  ` 树渲染）。不需要活的 agent，只需要 bridge 已经绑定的会话 ⇒ **重启后立刻可用**（与 `/status`、`/session` 同类）。

**数据 = 宿主目录 ∪ 本进程名册**（同一行「谁有谁填」）：

| 来源 | 给什么 |
|---|---|
| `ctx.get('subagents')` 的 `listChildren` / `listDescendants`（**可选依赖**，不进 `inject`，坑 2） | **权威目录**：id / label / mode（一次性·可续谈）/ 父会话 / 深度；以及 `kind: 'diagnostic'` + `reason` |
| 本进程名册（既有） | 模型（`provider/model`）、每轮耗时、**结算原因**（completed / max-tokens / refused / aborted / error） |
| `ctx.agents.get(id).status === 'running'` | 只有目录信息时的运行状态（与宿主自己的 `list_agents` 同口径） |

**取舍与边界**：① **只有目录信息的行不编造耗时**，写 `—`；② 宿主那个 `list_agents` 工具**故意丢掉一次性子代理**（它为 `send_message` 服务），我们**两种 mode 都列**；③ 宿主读取**有界**（`withTimeout` 5s，坑 29）：超时或抛错**退回名册 + warn**；④ **空态回一行纯文本**（`当前没有子代理`），不发空表卡（坑 40 的口径）；⑤ 与**上一次手动打开**的快照签名相同 ⇒ 回「面板没有变化」，不重复发卡；⑥ 卡片**不加按钮**（面板是「只发不更新」，加按钮会踩坑 11 / 57，「刷新」就是再敲一次命令）；⑦ **自动面板的既有行为完全不变**（有一条测试专门钉住）。

**验证**：`npm run typecheck` 0 error；**1107 tests / 57 files 全绿**（本批新增 17 例：目录行解析与容错（两种 mode / 位置与深度 / diagnostic / 丢弃不可用项）、目录∪名册合并（身份取目录、运行取名册、名册独有行保留、目录独有行不编造耗时）、`tree` 按 parent 画树、无子代理回文本而不发卡、本进程从未见过创建的子代理也能列出、服务缺失退回名册、读取超时退回名册并 warn、去重、**卡片无按钮**、**自动面板不受影响**）；`npm run build` 已产出（`client/client.js` 未变，纯宿主侧）。

**English**: The subagent panel used to appear only on its own (its roster is built purely from this process's event stream), so after a restart earlier subagents were invisible and there was no way to ask "what is running right now". The WebUI counterpart is the session header's lineage view, whose data comes from a projection — i.e. opening it is authoritative — so this manual entry point had to be authoritative too. `/subagents` opens the current session's panel; `/subagents tree` reads `listDescendants` and draws the whole subtree with the existing tree renderer. No live agent is required, only the session the bridge already binds, so it works immediately after a restart like `/status` and `/session`. The data is the Host catalog (`subagents.listChildren`/`listDescendants`, an OPTIONAL dependency read through `ctx.get`, never injected — pitfall 2) unioned with this process's roster: the catalog supplies id / label / mode / parent / depth (and `kind: 'diagnostic'` + `reason`), the roster supplies the model (`provider/model`), per-run duration and the outcome, and `agents.get(id).status === 'running'` states a catalog-only row. Deliberate choices: a catalog-only row claims NO duration (`—`); unlike the Host's own `list_agents` tool we keep BOTH modes (that tool drops one-shot children because it serves `send_message`); the host read is bounded at 5s (`withTimeout`, pitfall 29) and falls back to the roster with a warning; an empty panel answers in one line of text instead of an empty table card; an identical snapshot to the last manual open answers "unchanged" rather than reposting; the card carries no buttons (the panel is send-only — pitfalls 11/57 — so "refresh" means running the command again); and the automatic panel's behaviour is untouched (one test pins exactly that). typecheck clean, **1107 tests across 57 files** green (17 new), artifacts rebuilt.

### 修复：子代理面板的「模型」列对**被恢复**的子代理永远是 `—`（`src/feishu-subagents.ts` / `src/index.ts`，2026-10-12）

使用者报「另外一个会话运行完的卡片仍然是 `-`」。查下来是**真 bug，而且上游代码就是证据**：DSH **只在路线发生变化时**才追加 `request/context`——

```ts
// packages/core/agent-loop/src/agent.ts
const previousContext = session.requestContext()
if (previousContext?.provider !== requestContext.provider
  || previousContext.model !== requestContext.model || …) {
  session.append('request/context', requestContext)   // 只有变了才记
}
```

而面板**只靠这个事件**填模型列 ⇒ **被恢复的 continuable 子代理**（路线与上次相同）**一个事件都不会发**，那一格永远停在 `—`。

**取证**（那个话题 `omt_19fdba…` 的子会话 `72d42fb3`）：子会话日志里最后一条 `request/context` 是**当天 10:11:02**（`cpa-codex/gpt-6.1-sol`），而它 **10:28 被恢复**跑了一次（2m34s）⇒ 路线没变 ⇒ 那段窗口里没有任何模型事件；两张面板卡（10:28:34 运行中、10:31:06 已完成）都只能是 `—`。对照：同一小时内新起的子代理（全新会话，第一次请求必然与「无」不同）模型正常显示 ⇒ 机制本身没坏，缺的是**事件覆盖不到的场景**。

**改法**：不要只等事件 —— 行的模型有第二个来源，**直接问宿主该子会话当前的路线**（`sessions.get(childId).requestContext()`，**纯内存、同步**；那个 fold 会**重放整份日志**，所以恢复的会话也有值）。三处落地：① 行创建时（`subagent/catalog` 到达）就填；② 快照构建时，对**仍为空**的行再问一次（覆盖「catalog 先到、会话随后才驻留」）；③ 实时 `request/context` 到达时照旧覆盖。**顺带**：列现在显示 **`provider/model`**（如 `cpa-codex/gpt-6.1-sol`），因为事件与缓存两边都能拿到 provider，两个不同 provider 上的同名模型因此可区分；单元格上限 24 → 32 字符。宿主给不出路线时（子会话已不在内存）仍然是 `—`。

**这是坑 66 的同类错误**：坑 66 是「把**宿主后端缺一个方法**当成**这件事做不到**」，这条是「把**没有信号**当成**没有事实**」——两条都是**用错误的层去推断**。记为坑 67。

**验证**：`npm run typecheck` 0 error；**1090 tests / 56 files 全绿**（新增 2 例：**「被恢复的子代理一个 `request/context` 都不发，第一张卡就已经带路线」**、**「catalog 先到时先显示 `—`，会话随后驻留则在下一张卡补上路线」**；原「事件到达才显示模型」那条改成断言 `provider/model`）；`npm run build` 已产出。

**English**: Reported as "another session's finished card still shows `-`", and it was a real bug with the upstream code as evidence: DSH appends `request/context` ONLY when the route CHANGES (`packages/core/agent-loop/src/agent.ts` compares against the session's previous context), while the panel waited for exactly that event — so a RESUMED continuable subagent (same route as before) never emits one and its row sat at `—` forever. Evidence from the affected thread: the child's own log's last `request/context` was 10:11:02 (`cpa-codex/gpt-6.1-sol`) and the child was resumed at 10:28 for 2m34s, so no model event existed in that window and both panel cards (running, then completed) could only show `—`; a brand-new child started in the same hour displayed its model normally, which proves the mechanism works and only the event's coverage was missing. The row's model now has a SECOND source: ask the host for that session's current route (`sessions.get(childId).requestContext()` — pure memory, synchronous; the fold replays the whole log, so resumed sessions answer too). It is applied in three places: when the row is created, when a snapshot is built for a row that is still empty (covering "catalog arrived before the session was resident"), and by the live event as before. Along the way the column now reads `provider/model` (both sources carry the provider, and two same-named models on different providers are now tellable apart) with the cell cap raised from 24 to 32 characters; a child the host cannot answer for (no longer resident) still shows `—`. typecheck clean, **1090 tests across 56 files** green (2 new), artifacts rebuilt.

### 修复：「新建文件夹」按钮被自己的门控藏掉了（O17 补丁，`src/feishu-onboarding.ts` / `tests/onboarding.spec.ts`，2026-10-12）

使用者报「**没看见新建目录按钮**」。查下来是上一批我加的门控**把功能藏没了**，而不是没发布（自检里 `browse-mkdir` 明明在产物里）：本机 `dsh` 进程带着 `DISPLAY=:0` / `XDG_SESSION_TYPE=x11`，`directory-picker-auto` 于是选了 **`native` 后端**（`resolve.ts`：linux 上有 `DISPLAY`/`WAYLAND_DISPLAY` 且非远程绑定就 `native`），而 `native` 没有 `createDirectory` ⇒ 按「后端不是 `browse` 就藏按钮」的判据，按钮永不出现。

**根因是判据跨层推断了**：`native` 说明的是**宿主的选择框**不可用（它要弹系统对话框），**不等于文件系统不能建目录**。这个插件在没有 `browse` 后端时本来就在**自己列目录**（`listDirectoryLocally`），O16 那批也**已经在自己 `mkdir`** —— 没有理由在这个按钮上突然要求宿主必须能建。

**改法**：`resolveDirectoryCreator()` **不再返回 `undefined`** —— 宿主挂载了 `browse.createDirectory` 就用它（保留它的围栏：单段、非递归、`directory-exists`），否则返回一个**插件自己的 `mkdir`** 实现（同样非递归 `mkdir`，名字在调用前按同一口径校验：非空、单段、不含 `/` 或 `\`、不是 `.` / `..`），**按钮无条件显示**；非法名字在**碰磁盘之前**就被拒（一行中文提示挂在浏览器上），`EEXIST` 仍翻成「已经有一个叫 … 的文件夹了」。

**验证**：`npm run typecheck` 0 error；**1088 tests / 57 files 全绿**（`tests/onboarding.spec.ts`：把「后端不能建 ⇒ 藏按钮」那条**反转为**「`native` 后端下按钮照在，并且真的用插件自己的 `mkdir` 在临时目录里建出文件夹、随后进入它」，另加「名字含 `/` 在碰盘前被拒」；「浏览器卡上只有一个 form（新建文件夹）」那条断言同步）；`npm run build` 已产出。

**English**: The user reported they could not see the new-folder button. It was my own gate from the previous batch hiding a feature that had shipped (the self-check showed `browse-mkdir` present in the artifact): this host's `dsh` runs with `DISPLAY=:0`/X11, so `directory-picker-auto` selects the **`native` backend**, which has no `createDirectory` — and my criterion ("hide the button unless the backend is `browse`") therefore hid it forever. The criterion crossed a layer: `native` is a statement about the host's CHOOSER (it opens an OS dialog), not about the filesystem. This plugin already lists levels itself when `browse` is absent and already does its own `mkdir` for the `/new` flow, so there was no reason to demand a host capability here. `resolveDirectoryCreator()` no longer returns `undefined`: it uses `browse.createDirectory` when mounted (keeping that backend's fences — one segment, non-recursive, `directory-exists`) and otherwise falls back to the plugin's own non-recursive `mkdir`, with the name validated to the same contract (non-blank, one segment, no `/` or `\`, not `.`/`..`) BEFORE anything touches disk. The button is unconditional; an invalid name is refused with one Chinese line on the browser, and `EEXIST` still reads "a folder named … is already there". typecheck clean, **1088 tests across 57 files** green (the "backend cannot create ⇒ hide it" case was inverted into "under a `native` backend the button is there and the plugin's own `mkdir` really creates the folder, then enters it", plus a case for the separator being refused before disk I/O), artifacts rebuilt.

### 修复：`/new` 的路径不存在时先问再建、目录浏览器能新建文件夹、注册推迟到最后一步（O16 / O17 / O19，`src/feishu-onboarding.ts` / `src/index.ts` / `src/new-session-card.ts` / `src/i18n.ts`，2026-10-12）

三件事同批结案（O16 与 O19 共用 `commitWorkspace`，一次重构）。

**O16（手输一个不存在的路径 → 流程走死）**：`commitWorkspace` 原来是**直接** `workspaceRegistry.create(path)`，而上游 `Workspace.create` 先 `realpathNormalize` 再 `stat` ⇒ 目录不存在就在第一步抛 `ENOENT`，红卡上印着原始英文错误；失败分支**连日志都没有**（只有成功路径打 `created workspace`）。现在：**先用 `stat` 判存在性**，不存在就发一张确认卡「这个目录还不存在」——卡上除了「✅ 就建这个目录 / ← 返回重输」，还列出**最深已存在父目录的同级目录**（可点行，点一下直接改用那个）：这是**路径打错的一键修正**，也是卡片输入框**做不了补全**（没有候选字段、且飞书不回传按键事件，见 `docs/feishu-capabilities.md` §2.2.2）之后能做的最便宜的替代。**确认本身也不落盘**，见 O19。同一处顺带修掉两条难懂/静默的分支：**相对路径**现在给中文说明（原来抛上游的 `TypeError: not fully qualified`）、**路径存在但是个文件**单独报；失败一律补 `logger.warn`。

**O17（目录浏览器不能在当前层新建文件夹）**：`DirectoryPickerLike` 里早就声明了 `createDirectory?` 却**0 个调用点**。现在浏览器上多一个「📁＋ 新建文件夹」（`form` + 单段名输入 + 提交，与工作区选择卡同一种已验证过的形状）→ 新动作 `browse-mkdir` → `directoryPicker.createDirectory(当前层, 名字)` → 成功后**直接进入新目录**（顺手把它的内容列出来）；`directory-exists`（上游是 `DirectoryPickerError('directory-exists')`）与非法名字翻成中文，作为**一行提示挂在原来那张浏览器上**，层级不丢。**门控**：只有挂载的后端真有 `createDirectory`（`browse`）才显示按钮；`native` 后端或插件自己的只读 listing 不显示 —— 一个只能失败的按钮比没有按钮更糟。台账原来写的判据是「非 browse 后端就藏浏览入口」，**这条既太宽也不成立**（浏览入口本来就是无条件显示的），按推荐只藏这一个按钮。

**O19（`/new` 的副作用不全在最后一步）**：`commitWorkspace` 过去会**当场** `workspaceRegistry.create`，于是「工作区在第二步就注册并落盘，中途取消也不撤销」。现在 `commitWorkspace` 只**校验并记录**（`flowState.workspace` / `workspaceMissing`），真正的 `mkdir -p`（仅当操作者在确认卡上点了「就建这个目录」）与 `workspaceRegistry.create` 一起挪到流程**最后一步**：`commitNewSession` 新增 `prepareWorkspace` 钩子，在 `startNewSession` **之前**执行，失败则**不创建会话**并把原因写在操作者刚按的那张确认卡上（这是整个 `/new` 流程唯一触碰世界的地方，「取消则什么都不留」因此成立）。最终确认卡多一行 `🆕 将新建目录：…`，说清楚目录是按下按钮才出现的。**文本命令路径**（`/new --workspace …`）不受影响：它只接受已注册的工作区（找不到就报错），本来无需注册。

**验证**：`npm run typecheck` 0 error；**1088 tests / 57 files 全绿**（新增 9 例：`tests/onboarding.spec.ts` 6 例 —— 已存在路径不注册就进预设步 / 不存在的路径只确认、不注册、不落盘（断言目录仍不存在）/ 同级候选行可一键改用并清掉 missing 标记 / 相对路径与「是个文件」各自的中文报错 + 有 warn / 后端不能建目录时按钮隐藏 / 新建文件夹成功后进入新目录、重名翻成一行提示 / 无后端时忽略陈旧表单；`tests/new-session-commit.spec.ts`（新文件）3 例 —— **prepareWorkspace 在 startNewSession 之前执行**、准备失败则不建会话且卡上写明原因、无钩子时照常工作）；`npm run build` 已产出（`client/client.js` 未变，本批纯宿主侧）。

**English**: Three ledger items closed together (O16 and O19 share `commitWorkspace`, so they were one refactor). **O16**: `commitWorkspace` used to call `workspaceRegistry.create(path)` directly, and upstream `Workspace.create` runs `realpathNormalize` then `stat`, so a path that does not exist threw `ENOENT` at the first step and the red card carried the raw English error — with no log line at all on the failure branch (only the success path logged "created workspace"). It now stats the path first, and a missing one gets a confirmation card ("that folder does not exist yet") whose rows list the **neighbours of the deepest existing ancestor**: one tap fixes a typo, which is the cheapest substitute for path completion after the card input turned out to be unable to complete (no candidate field, and Feishu sends no keystroke events — capabilities 2.2.2). Confirming writes NOTHING yet (O19). Two other branches were fixed in the same place: a **relative path** now explains itself in Chinese (it used to surface upstream's `TypeError: not fully qualified`), and "the path exists but is a file" says so; every failure now logs a warning. **O17**: `DirectoryPickerLike` had declared `createDirectory?` all along with **zero call sites**; the browser now offers "📁＋ New folder" (a `form` + one-segment input + submit, the shape the workspace picker already proved) → new `browse-mkdir` action → `directoryPicker.createDirectory(currentLevel, name)` → on success it **enters the new folder**; `directory-exists` and invalid names become one Chinese line on the browser the operator is already looking at, so the level is not lost. It is gated on the mounted backend actually having `createDirectory` (the `browse` backend): the `native` chooser and the plugin's own read-only listing get no button, because a button that can only fail is worse than none — the ledger's original criterion ("hide the whole browser entry") was both broader and untrue, since that entry was unconditional. **O19**: registration used to happen inside the picker step, so cancelling `/new` left a workspace behind. `commitWorkspace` now only validates and records (`workspace` / `workspaceMissing`), and the `mkdir -p` (only after the operator confirmed) plus `workspaceRegistry.create` moved to the flow's final step, via a new `prepareWorkspace` hook on `commitNewSession` that runs BEFORE `startNewSession`; a failure creates no session and explains itself on the card that was just pressed. The final confirmation card gained a `🆕 Will create the folder` line. The text-command path (`/new --workspace …`) is unaffected — it only accepts already-registered workspaces. typecheck clean, **1088 tests across 57 files** green (9 new: 6 in `tests/onboarding.spec.ts`, 3 in the new `tests/new-session-commit.spec.ts` pinning that preparation runs before session creation and that a failed preparation creates no session), artifacts rebuilt (`client/client.js` unchanged: host-only).

### 文档：`input` 不能预填、也不能补全——「路径补全」这条路按能力事实封死（`docs/feishu-capabilities.md` §2.2.2，2026-10-12）

使用者问「`/new` 的输入框能不能预填 home，能不能像 Linux 的 tab 那样一边输入一边补全」。逐个字段名真发（对照组 `bogus_xyz` 同样被拒 ⇒ 「被拒」是可信的否定证据）：

- `value` 是 `input` 上**唯一**被接受的初值字段，但**发出去输入框仍是空的**（发了 A/B 对照样板，使用者目视确认）——服务端容忍它，客户端不用它渲染；
- `default_value` / `initial_value` / `default` / `preset_text` / `prefill` / `text`、form 级 `value`/`initial_value`、以及 `options` / `autocomplete` / `suggestions` / `datasource`（元素级与 form 级）**全部 `unknown property` 拒收整卡**。

⇒ **预填做不到；补全也做不到，而且不只是缺字段**：飞书不回传按键事件（卡片是静态 JSON，输入只在客户端，**只有「提交」产生一次回调**），没有事件源就没有实时补全。能做的最接近的是**「点着补全」**（提交前缀 → 候选可点行 → 点一行把路径补全后回填输入框），或在「路径不存在」的确认卡里列出**最深已存在父目录**的同级候选（更便宜）。两条都记进台账，供 O16/O17 落地时选。

**English**: The user asked whether the `/new` path input can be prefilled with home, and whether it can autocomplete as the user types (like a shell's tab completion). Every candidate field was tried with a real send, with the `bogus_xyz` control refused the same way, so a refusal is trustworthy negative evidence: `value` is the ONLY accepted initial-value field on `input`, and a real A/B sample card showed the box stays EMPTY after sending (the server tolerates the field, the client does not render it); `default_value`, `initial_value`, `default`, `preset_text`, `prefill`, `text`, form-level `value`/`initial_value`, and `options` / `autocomplete` / `suggestions` / `datasource` (element- and form-level) are all refused whole-card as `unknown property`. So prefill is impossible, and completion is impossible for a second reason: Feishu does not send keystroke events back to the bot — the card is static JSON, typing happens client-side, and only a SUBMIT produces a callback, so there is no event source to complete from. The closest thing that CAN be built is click-to-complete (submit a prefix → candidate rows → tap one to extend the path back into the input), or the cheaper variant of listing siblings of the deepest existing parent on the "path does not exist" confirm card. Both are recorded in the ledger for O16/O17.

### 文档：把「飞书能不能只折叠一部分内容」的实测结论记进能力台账（`docs/feishu-capabilities.md` §2.3.3，2026-10-12）

使用者问「除了折叠卡片，feishu 是否还支持折叠部分内容、点击展示全部内容」。官方文档在本机仍不可达（`open.feishu.cn` / `open.larksuite.com` / `raw.githubusercontent.com` 全被解析成非公网地址），所以按老规矩实测：把 `lines` / `max_lines` / `collapsed` / `fold` / `tooltip` 五个猜测的属性名塞进 markdown 元素**真发一次**，全部被 `230099 · 200621 unknown property` **整卡拒收**；对照组 `bogus_xyz` 同样被拒、而「已知名字配非法值」（`text_size: 'gigantic'`）被接受 ⇒ 服务端校验的是**属性名是否存在**，因此这些「被拒」是可信的否定证据。

结论：**折叠机制只有 `collapsible_panel` 一种**，markdown 没有「显示前 N 行 + 展开全文」；但**「折叠部分内容」本身支持** —— 面板只包住选中的那几个元素，前后元素照常显示（当天发过真机样板：`markdown` + 面板 + `markdown`，只有中间那段折起来）。折叠粒度是**整个元素**（块级容器，折不进一段文本中间）；`overflow` 元素确实存在但它是**动作菜单**，不能就地揭示内容。要「点击看到全部」只有两条路：面板展开（原生）或自己发按钮 + **重发一张展开的卡**（坑 11）。

**English**: The user asked whether Feishu can fold PART of a card's content with a click-to-reveal, beyond the fold panel. The official docs remain unreachable from this machine, so the question was settled by real sends: five guessed property names on the markdown element (`lines`, `max_lines`, `collapsed`, `fold`, `tooltip`) are all refused whole-card with `230099 · 200621 unknown property`, while the control `bogus_xyz` is refused the same way and a KNOWN name with an illegal value (`text_size: 'gigantic'`) is accepted — so the validator checks property NAMES, which makes those refusals trustworthy negative evidence. Conclusion: `collapsible_panel` is the only folding mechanism and markdown has no "show N lines + expand"; but folding a PART of the content is supported — the panel simply wraps the chosen elements and its siblings stay visible (a real sample card with `markdown` + panel + `markdown` was sent). Folding granularity is one whole element (a block container cannot fold half a paragraph), and although an `overflow` element exists it is an action menu, not a content reveal. Click-to-see-everything therefore has two routes: expand the panel (native), or send a button whose action re-posts an expanded card (pitfall 11).

### 改进：过程卡的文件行只写裸文件名（`src/feishu-streaming.ts`，2026-10-12）

使用者：「读写文件的文件名显示就不显示上一级目录了，只显示裸文件名」。

**改法**：`progressToolDetails()` 里文件类工具（read / write / edit）的 `shortPath()`（末两段，`…/src/feishu-progress.ts`）换成 `bareFileName()`（**只留最后一段**，`feishu-progress.ts`）。两张卡的分工保持不变：**详细档的步骤卡**照旧带模型自己的描述与整条路径，**简洁档的过程行**是一行扫读用的索引 —— 目录不是「改了什么」，而它每行都在占用宽度。

**两条边界**：① Windows 反斜杠同样只取最后一段；② **空路径、或以分隔符结尾的路径不给名字**（那一行干脆不写），因为「写一个目录名」比「不写」更糟 —— 与坑 64「读不出的程序名直接丢掉」同一条口径。**已知且接受的代价**：不同目录下的同名文件在这张卡上读起来一样（`src/client/client.ts` 与 `src/client.ts` 都是 `client.ts`）——这一行是指向那次调用，不是文件在磁盘上的身份（写进了函数注释与 `docs/architecture.md`）。

**顺带取证**：用**真实渲染器**（`renderProgressCard`，且 detail 由**真实的 `progressToolDetails()`** 算出、不是手写名字）渲染「步头在框外 + 步内每行在框里 + 文件只给裸名」的合成效果，真发一张样板到飞书核对。

**验证**：`npm run typecheck` 0 error；**1079 tests / 56 files 全绿**（`tests/feishu-streaming.spec.ts` 那组改为钉住裸名、补 Windows 路径一例、补「不指向任何文件则这一行不写」一例；`tests/feishu-progress.spec.ts` 的行断言同步）；`npm run build` 已产出。

**English**: The user asked for the file rows to stop showing the parent directory and carry the bare file name only. `progressToolDetails()` now reduces a read/write/edit path to its last segment (`bareFileName()`), replacing the two-segment form (`…/src/feishu-progress.ts`). The division of labour is unchanged: the DETAILED step card still shows the model's own description and the whole path, while this one-line compact row is an index for scanning — the directory is not what changed, and it spends width on every row. Two boundaries: a Windows backslash path is cut the same way, and a path that names no file (empty, or ending in a separator) contributes NO name at all, because printing a directory name would be worse than printing nothing — the same rule as "a program name we cannot read is dropped" (pitfall 64). The accepted cost is that same-named files in different directories read alike here (`src/client/client.ts` and `src/client.ts` both read `client.ts`), which is written into the function's comment and `docs/architecture.md`: this row points at a call, it does not identify a file on disk. A sample card of both changes combined — heading outside the quote, content inside it, bare file names — was rendered by the REAL renderer (with the details produced by the real `progressToolDetails()`) and sent to Feishu for a look. typecheck clean, **1079 tests across 56 files** green, artifacts rebuilt.

### 改进：回合过程卡——引用块框住「步内内容」，步骤标题留在块外（`src/feishu-progress.ts` / `tests/feishu-progress.spec.ts`，2026-10-12）

使用者先追问「工具调用的 quote 逻辑是什么，**为什么上下文注入的显示不会出现那个符号**」，随后自己给出规则：**竖线只框步骤内的内容，不要把步骤标题也框住**；再补一条判断标准：「已经有那个 emoji 图标了，再加个竖线不是多余吗，**要不全有 要么全没有**」。

**问题**：上一版只有**叙述行**带 `> `，于是竖线靠飞书的**惰性延续**顺带盖住它下面的工具行，而**它上面的注入行在框外** —— 同一张卡上三种待遇（框外 / 框内 / 看起来被框住），读起来就像「漏了一个符号」，而且竖线的含义（「模型说的话」）和它实际盖住的范围（整步）对不上。

**改法**：**注入行、叙述行、工具行统一带 `PROGRESS_QUOTE_MARKER`**，步头 `▸ **第 N 步** · 4.8s` 保持平铺 ⇒ 步头是这一节的标题，它下面的每一行都属于「这一步做了什么」的那一个引用块。**逐行显式加，不靠惰性延续**：叙述行行内标记不成对时会单独成一个元素（坑 60），延续会在那里断掉、把该步的工具行留在框外——同一张卡就会有的步骤框住、有的没框住（这条写进了常量注释）。

**先发样板再改**（关键坑 63 的做法）：用**真实渲染器**（`renderProgressCard`，不是手写 JSON）渲染同一份 2 步内容，发到飞书共 **7 张**——A 现状 / B 叙述单独成元素 / C 注入也加线 / D 全无竖线 / E 连标题一起框 / F 框内容不框标题（逐行显式）/ F2 同上但只标第一行（靠延续）。使用者确认 **F 与 F2 看不出差别** ⇒ 取 **F**（显式，理由见上）。

**成本**：元素数不变（步头与内容仍在同一个元素里，元素内换行不付间距），样板卡 699 → 731 字节。

**验证**：`npm run typecheck` 0 error；**1077 tests / 56 files 全绿**（`tests/feishu-progress.spec.ts` 49 → 50：新增一条钉住「**只有步头不带 `> `，其余每一行都带**」，另把 3 处行断言改走新的 `row()` 助手，形状改动集中在一处）；`npm run build` 已产出。

**English**: The user first asked what the tool rows' quote logic was and **why context-injection rows did not carry that symbol**, then stated the rule: the bar frames a step's CONTENT, never its heading — with the tie-breaker "the emoji is already there, so a bar on top of it is redundant: **either all rows or none**". The previous shape quoted only the narration, so the renderer's lazy continuation dragged the bar over the tool rows below it while the injection row ABOVE it sat outside — three different treatments on one card, reading like a missing marker, and a bar whose meaning ("the model speaking") no longer matched what it covered. Now every content row — injection notices, narration and tool rows — carries `PROGRESS_QUOTE_MARKER`, while the `▸ **Step N**` heading stays plain: the heading titles the section and everything under it is what the step did. The marker is emitted **per line instead of leaning on lazy continuation**, because a narration with unbalanced inline markup keeps an element of its own (pitfall 60) and the continuation would break exactly there, leaving that step's tool rows unframed — some steps framed, others not. Seven sample cards rendered by the REAL renderer (`renderProgressCard`) went to Feishu before any code changed (A current / B narration alone / C injections quoted too / D no bar / E heading quoted too / F content framed with the heading outside / F2 same but relying on continuation); the user confirmed F and F2 look identical, so F (explicit) was taken. Element count is unchanged (heading and content still share one element, so in-element newlines cost nothing) and the sample card went from 699 to 731 bytes. typecheck clean, **1077 tests across 55 files** green (one new case pins "only the heading is unquoted, every other row is quoted"), artifacts rebuilt.

### 改进：压缩摘要从「200 字」提到「单卡能装的上限」（`src/feishu-compaction.ts` / `src/i18n.ts`，2026-10-12）

使用者要求「增多压缩摘要可显示的字数」。**先量真实数据再定数**：65 个会话日志里 **182 条真实压缩摘要** —— 最短 **1,338**、中位 **11,303**、p90 15,478、最长 21,127 字 ⇒ 原来的 200 字上限**只显示了不到 2%**。

**量着量着发现单位就错了**：卡片真正的约束是 **JSON 体积**（~30KB），而**中文在 JSON 里 3 字节/字**。用真实卡片外壳实测：

| 摘要 | 卡片 JSON | 占 30KB |
|---|---|---|
| 200 字（旧上限） | 1.0KB | 3% |
| 5,000 字 | 13.3KB | 43% |
| 8,000 字 | 21.0KB | 68% |
| 11,303 字（真实中位） | 29.4KB | 96% 贴边 |
| 15,478 字（p90） | 40.1KB | **130% ⇒ 整卡会被拒收** |
| 21,127 字（最长） | 54.5KB | 177% |
| 英文 20,000 字 | 20.5KB | 67% ✅ |

**改法**：上限从「200 个字符」改成**字节预算** `COMPACTION_SUMMARY_BYTES = 22_000`（`fitBytes()` 按 UTF-8 逐码点累计，不会把一个码点切成半个）⇒ **≈7,300 中文 / ≈22,000 英文**，是单卡能装的最多内容（**比原来多 36 倍**），并留出其余卡片内容与 JSON 转义的余量。截断仍走 `truncateInline`（切口落在 `**` 里会留字面星号，坑 60）。**「按字节切会不会乱码」使用者追问后实测**（把混合文本——中日韩 + 星光面 emoji + ZWJ 家族 + 组合音标——**每一个字节预算**都扫一遍，53 档）：**孤立代理项 0、UTF-8 往返失败 0、超预算 0** —— 因为切点按**码点**走（`for…of` + `codePointAt`），不可能切进多字节序列或代理对（朴素的 `slice(0, 字节数)` 才会乱码）。但发现**字形簇**会被切开（53 档里 16 档）：`👨‍👩‍👧` 这种 ZWJ 序列会只剩 `👨`。⇒ 切点再**回退到最近的字形簇边界**（`Intl.Segmenter`，无 ICU 时退回码点切，仍是合法文本）；两条都加了永久测试。**装不下时卡片自己说清楚**：新增 i18n 键在摘要下面补一行「⚠️ 单张卡片装不下整份摘要：上面是前约 N 字，全文 M 字」，不再只留一个省略号。

**没做的**：把完整摘要（中位 11.3K、最长 21K 字）送进飞书 —— **一张卡物理上装不下**，要完整只能多条续卡或文件消息；设计文档 §2.4 当初明确否掉了「另发文件」的按钮，本轮不动，已在 `docs/transcript-parity-design.md` 记下这条路仍空着。

**验证**：`npm run typecheck` 0 error；**1076 tests / 56 files 全绿**（新增 6 例：5,000 字摘要**完整**带上卡、最长真实摘要（21,127 字）下**卡片 JSON 仍 <30KB**、英文按字节装得更多、**每个字节预算都不乱码**（扫 53 档）、**不切进字形簇**、无 ICU 时退回码点切仍合法）；`npm run build` 已产出。**未重启**（要生效需重启）。

### 修复：`bash` 行里的「程序名」认错——引号内的 `\|`、heredoc 正文、循环关键字都被当成程序（O27 补丁，`src/shell-programs.ts`（新）/ `src/feishu-streaming.ts`，2026-10-12）

使用者看着真机卡片提出「bash 命令获取不准确」。**没有猜，直接把真实输入捞出来复现**：从会话日志里取出最近 **12 条 `bash` 调用**的原始命令，逐条跑当时的提取函数 —— **6 条是错的**：

| 真实命令（节选） | 当时提取出 | 为什么错 |
|---|---|---|
| `grep -n "first.frame\|first_frame" scripts/x.py \| head -6` | `echo / grep / **first_frame"**` | 引号内的 `\|` 是 grep 的「或」，被当成了管道（带引号的名字就是这么漏出来的） |
| `cat > out/prompt.txt <<'EOF' … EOF` | `cat / **For** / **integrated_multimodal_description:**` | **heredoc 正文**（提示词散文）被逐行当成命令 |
| `python3 -c "…\nimport sys…"` | `echo / python3 / **import**` | 多行引号里的 Python 被当成命令 |
| `for i in $(seq 1 90); do … done` | `run_h3.sh / **for** / **do**` | shell 关键字 |
| 含 `# 注释` / `⚠️` / `2026-10-12` 的命令 | `python3 / **#** / **Qwen-Image-2.1（2026-10-12` | 注释、emoji、日期 |

**根因**：当时的实现是「按 `\| ; && 换行` 硬切 + 取第一个词」——不认引号、不认注释、不认 heredoc、不认关键字。

**改法**：**不再切分，改成解析**（新模块 `src/shell-programs.ts`）：引号/注释/heredoc 正文整体跳过、分隔符只在它们之外生效、`\` 续行留在同一段（否则下一行的 `--flag` 会被当成命令）、候选词必须**长得像个程序**（裸名字）才被采纳，`do`/`then`/`{` 这类**前缀关键字跳过它自己**（`do curl …` 要认的是 `curl`），`for`/`done`/`$(…)`/`cd` 这类**整段跳过**。读不出来的词直接丢掉——**写错一个程序名比不写更糟**（这条写进了模块注释）。

**验证**：12 条真实命令**全部给出合理结果**（`python3` / `git / echo / grep` / `echo / grep / head` / `cat / python3` / `run_h3.sh / curl / echo` …），并把这 6 条**逐字**写进 `tests/shell-programs.spec.ts` 当回归（16 例，含 `splitShellSegments` 的引号/注释/heredoc/续行四条）；`npm run typecheck` 0 error、**1070 tests / 56 files 全绿**、`npm run build` 已产出。**按要求未重启**。

### 改进：compact 回合过程卡——一步一个元素，工具行标出「碰了什么」（O27，`src/feishu-progress.ts` / `src/feishu-streaming.ts`，2026-10-11）

使用者反馈「compact 的步骤卡片不够 compact」。**先用真实渲染器量了一遍**（10 步 / 42 次调用 / 3 失败）：卡片只有 **1578 字节**（上限 30KB ⇒ 字节完全不是瓶颈），却渲染成 **17 个元素、16 个都是单行**，可见文本仅 **327 字** —— 平均每个元素装 20 字。每个元素都是一个独立块、两侧各付一次 `vertical_spacing` 4px（坑 58），于是 **64px 纯间距**花在 327 字上。构成是：**5 行纯步标题** + 8 行工具行 + 2 行叙述 + 1 行注入。

**做了一条（②）**：**一步的行装进同一个 markdown 元素**。元素内换行是普通换行，只有**步与步之间**付间距 ⇒ 同一张卡 **17 元素 → 6-10 元素**（取决于该步有没有叙述行），步骤边界照样看得出来。**没做**的三条（行数/注入聚合/笔记截断/回合结束收起）使用者明确说不改：行数没减，卡的"高度"主要来自行数，这一点在建议里已如实说明。

**叙述行有一条安全边界**：它是模型文本，**只有行内标记成对**（`**`／反引号计数为偶）才并入本步元素；奇数时单独占一个元素 —— 多行同元素会让未闭合的 `**` 与下一行配对、渲染成错的加粗（坑 60）。这是"多塞一行"与"渲染出错"之间唯一诚实的取舍。

**顺带**（使用者要求）**给工具行标出它碰了什么**：读/写/编辑给文件名（末两段路径，`…/src/feishu-progress.ts`），`bash`/`pwsh` 给**程序名**（按 `| && ; 换行` 切开、丢掉 `sudo`/`time`/`env`/`cd` 这类包装及其参数、取 basename、去重），其余工具不给（名字已经说明一切）。派生发生在流式层（`progressToolDetails()`，参数只在那里），卡片层只负责渲染。**合并行的名字跨调用累计、上限 3 个** —— 第一版把上限加在"调用数"上，一张样板卡当场印出 5 个（`npm / tail / git / node / tail`），已改为按名字累计（`bash ×3 · npm / tail / git`，测试钉住）。**`$(…)` 这类命令替换不解析**：猜一个名字比留空更糟，测试里写明这条口径。

**验证**：`npm run typecheck` 0 error；**1055 tests / 55 files 全绿**（本批新增 20 例：`tests/feishu-progress.spec.ts` 钉住"一步一元素 / 步边界仍分开 / 叙述行成对才并入 / 不成对单独成元素 / 行数不变 / 上限 3 个名字"，`tests/feishu-streaming.spec.ts` 钉住文件名与程序名派生、包装与 `cd` 参数不被误认、basename 与去重、替换不解析）；`npm run build` 已产出。**另发了两版真机样板卡到飞书**（用真实渲染器渲染后直接发送，第一版暴露了上面那个 5 名字的 bug，修完重发）。**按要求未重启 dsh**：线上仍是旧构建。

**同日跟进（使用者看完样板后的第二条反馈）**：「一个步骤内的工具调用挤在一起，步骤不是很明显」，并且**可见窗口要按步骤数量算、显示最近 3 个**。两处已改：

- **步骤标题的中括号试过又撤了**：`**【第 3 步】**`（en `**[Step 3]**`）实测被使用者否掉——「不要中括号 看起来很丑」，改回 `**第 3 步** · 1.2s`。**这条记下来**：让标题更显眼不等于更好看，标题的样式最终由人眼定，所以先发样板再改代码。
- **`PROGRESS_MAX_STEPS` 5 → 3**：窗口**按步骤计数**（不是按行数）—— 最新一步是"在干什么"、前两步是"怎么走到这的"，更早的整步进折叠面板。`PROGRESS_MAX_ROWS = 40` 仍留作外层兜底（单步可能有几十个调用）。
- **行的样式已按使用者选定落地**：**步骤行加图标**（`▸ **第 N 步** · 1.2s`，en `▸ **Step N**`；先发 `🔹` / `▸` / `📍` 三版样板，使用者选了小三角）、**工具行不带列表符**（先按样板选了 `- ` 无序列表，隔天使用者看过带分隔线的效果后取消：「感觉有了分割线以后效果不错，取消无序列表」—— 有了 `hr` 之后列表符只是多余的标点）、**步骤中间夹的 reply（叙述行）用 quote**（`> 💬 改完两处…`）、**步骤之间加分隔线**。分隔线用的是**原生 `hr` 元素**（不是 `---` 文本：卡片 markdown 不保证把它画成线，而画一排制表符只是假线、还照样占一行）；规则只落在**步与步之间**——第一组之前不加、被叙述行拆成两个元素的同一步内部也不加（有测试钉住这三条）。标记集中在 `PROGRESS_TOOL_MARKER` / `PROGRESS_QUOTE_MARKER` 两个常量，图标在 i18n 的 `turnCardStep` 模板里。
  **为什么坚持先发样板**：`- ` 会不会被飞书画成真圆点、`>` 会不会画成引用条、行首空格会不会被 markdown 吃掉 —— 这些**只有人眼能判**（关键坑 54 的同一条道理：卡片语法真伪只能靠真发一次）。中括号那版就是被这样否掉的。


### 修复：连接状态指示在出站全断时仍显示「已连接」（O26，`src/outbound-health.ts`（新）/ `src/runtime.ts` / `src/index.ts` / `src/client/LarkPluginDetail.tsx` / `src/client/LarkChannelStatusController.ts` / `src/client/index.ts`，2026-10-11）

**事故**（2026-10-11 16:48:29 → 16:56:50）：**79 行 `write EPROTO … tlsv1 unrecognized name (SSL alert 112)`**，**每一个新建的出站 TLS 握手都被拒** —— 回复、卡片创建与更新、`feishu_send_file`、reaction 全部发不出去；而那 8 分半里**插件详情页的徽章一直是「已连接」**。真正发生的是**两个方向命运不同**：已建立的长连接（入站）活着（16:49/16:50/16:51 的 `[msg]` 照收），新建的出站握手全挂。当时观测到 `open.feishu.cn` 走网关 fake-IP，故障排查指向新建出站的网关/代理路径；**fake-IP 本身不能证明 DNS 被劫持，也未取得实际命中规则与出站日志来确认精确根因**。插件无法修复外部路由，但能改的是**不要在出站无响应时仍报告正常**（2026-10-13 文档整理收窄了原记录过强的归因）。

**问题**：`LarkRuntime` 的 `connected` 是**建连那一刻的快照** —— `start()` 返回即置位，之后永不复查（`src/runtime.ts` 的 `snapshot`），UI 只读这一个字段。于是「WebSocket 连上了」被当成「链路健康」，而链路真正能不能发东西，这个快照从来不知道。

**改法：两个方向都按事实报，不按建连结果报。**

1. **出站 = 请求自己的历史（`src/outbound-health.ts`（新））**：SDK 的每一个 HTTP 请求都走 `Client`/`WSClient` 的 `httpInstance`（实测只调用 `.request`，`lib/index.js:100718` 以 `params.httpInstance || defaultHttpInstance` 兜底）⇒ 把 SDK 自己的 `defaultHttpInstance` 包一层 **Proxy**（不是逐方法转发：接口以后新增方法也自动被观测；非函数属性原样透传；调用一律以**原实例**作 receiver，所以 axios 内部 `get → this.request` 的自调用不会重复计数）后经 `createLarkChannel({ httpInstance })` 交给通道。**判定只有一条**：rejection 里**有 `response`** = 对端**答了**（400/429/500 都算答了，链路是好的）；**没有 `response`** = 链路失败；`ERR_CANCELED`（我们自己取消的）**两者都不算**。`verdict` 从**第一次无人应答**起就是 `failing`，直到下一次收到应答才回到 `ok`（失败计数作为历史保留）。
2. **入站 = 长连接的真实生命周期**：`runtime.status()` 每次都读 `channel.getConnectionStatus()`，随状态一起报 `inbound: { state, reconnectAttempts, … }`（可选：通道没这个方法就只报建连结论，绝不因此让 `/status` 挂掉）。
3. **UI 不再二选一**：`connected` 之上若出站 `failing` → 徽章「**已连接 · 出站异常**」+ 红点 + 明细行（连续失败次数 + 对端原话）；长连接 `reconnecting`/`failed`/`idle` → 「**已连接 · 长连接断开**」+ 重连次数。**只有 `connected` 会被二次判读**（`connecting`/`error` 本来就在描述自己，旧失败不该改它们的画）。另：**`observed === 0` 时不再暗示健康**，明细行写「尚未观测到出站请求」——「没测过」和「测过是好的」必须区分。
4. **指示本身必须是活的**：这条路由原来**每个页面只读一次**（进入详情页那一刻），所以「页面已经开着、之后才断」照样看不出来 —— 正是这次事故的形态。现在只要有条目挂在页上就持续复读：配置流程在跑时 2s、其余 **10s**（本机 loopback 的 JSON GET，页面关掉即停）。顺带把「一次配置跑完回调一次」的保证从「读完就停表」改成**观察到 active → terminal 那次跳变**，否则慢速轮询会把「重读凭据徽章」重复触发。

**验证**：`npm run typecheck` 0 error；**1024 tests / 55 files 全绿**（本批新增 32 例：`tests/outbound-health.spec.ts` 18 例钉住分类口径/计数/复发与恢复/Proxy 透传与「一次调用只记一次」，`tests/runtime.spec.ts` 5 例钉住入站随取随读、可选字段与「通道没有 getter 也不崩」，`tests/client.spec.ts` 9 例钉住两种异常徽章、明细行、健康时不多嘴、未观测提示、脏状态不改 `connecting`，以及轮询节拍/页面关掉即停/配置完成只回调一次）；`npm run build` 产出 `lib/index.js` + `client/client.js`。**另跑了一次一次性真机探针**（真 SDK + 真凭据，跑完即删）：真实 `chat.get` 走通且 `observed` 累加到 2（token 请求也在这条线上），把域名指到一个没人监听的本地端口后 `verdict` 立刻变 `failing`、`lastError = connect ECONNREFUSED`，再答一次即回到 `ok` —— 证明插件确实截到了 SDK 的真实流量，而不是只在单测里自洽。**生效需要重启 dsh**。

### 改进：出站「静默挂起」也看得出来——放弃等待时上报（O26 补完，`src/outbound-timeout.ts` / `src/outbound-health.ts` / `src/index.ts` / 5 个发送模块，2026-10-11）

接上一节留下的空洞：**永不 settle 的请求**。半开连接（对端已经不在了、却没有 FIN/RST）会让一个 HTTP 请求**既不成功也不失败**，而 `outbound-health.ts` 只看「有结局」的请求 ⇒ 表上什么都不留、徽章照样绿，用户那边**一条消息都收不到**。这正是坑 29 实测过的形态（2026-09-21，SDK 的 HTTP client 是 `timeout: 0`）。

**为什么不在健康表里加看门狗**：那必须在模块内拍一个「多久没回应算故障」的阈值 —— 定 20s，30MB 文件上传、带媒体的卡片写入**正常也会超过**；定 120s，更短的挂起漏掉、更慢的上传照样误报。那只是把「谎报正常」换成「谎报故障」。

**改成在已经知道自己在等多久的地方上报**：

- **`src/outbound-timeout.ts`**：新增 `withLinkTimeout`（= `link` 版 `withTimeout`）与 `observeOutboundWaits` 观察者。**预算由调用点自己给**（普通发送 20s、发文件 120s、卡内媒体按整卡预算），所以「本来就是慢」的大文件不会被误判。上报是 **best-effort**：观察者抛错也必须让等待结束 —— 写这条时被自己的测试抓到过一次，原实现里 observer 抛错会让 timer 回调中断、promise **永远不 settle**，正是本模块要防的事。
- **哪些等待算链路事实**：全部 **18 个真的发飞书请求**的调用点改成 `withLinkTimeout`（`index.ts` 8、`feishu-send-file.ts` 3、`media-upload.ts` 3、`card-images.ts` 3、`channel.ts` 1）。**等在自家管线上的（卡片链 flush、上一张卡 settle）不算**，仍走普通 `withTimeout`/`settleWithin` —— 它们超时说明我们自己的链路卡了，不是飞书。这条边界有测试钉住（发送模块里不许再出现普通 `withTimeout(`，`card-send-barrier.ts` / `feishu-streaming.ts` 里不许出现 `withLinkTimeout(`）。
- **`src/outbound-health.ts`**：新增 `noteAbandoned(what, ms)`，写入 `no answer within <预算>ms: <调用点>` 并计入 `failing`；**超时不是取消**（请求可能稍后才回来），所以任何一次收到应答都会像别的失败一样把它清掉。
- **`src/index.ts`**：安装观察者，把 `noteAbandoned` 接到同一个 `OutboundHealth`。

**效果**：网络断得干净时看 reject（上一节），断得不干净时看这里 —— 20 秒（或该调用点自己的预算）之后徽章就变红、明细行写明「按 20000ms 预算放弃了等待 send message」，而不是让你对着一个绿点猜为什么没人回话。

**验证**：`npm run typecheck` 0 error；**1035 tests / 55 files 全绿**（本批新增 11 例：`tests/outbound-safety.spec.ts` 9 例钉住上报内容与预算、及时应答不上报、自家管线不上报、摘掉观察者后不再上报、观察者抛错仍按原消息 reject，以及「哪些等待算链路等待」的三条源码边界；`tests/outbound-health.spec.ts` 2 例钉住 `noteAbandoned` 的计数与迟到应答可清除）；`npm run build` 已产出（**按要求未重启 dsh**）。

### 新增：本轮「产出物」——一行计数 + 只投产出物形状的那一份（O3 结案，`src/produced-files.ts`（新）/ `src/feishu-streaming.ts` / `src/channel.ts` / `src/config.ts` / `src/i18n.ts` / `src/client/`，2026-10-11）

承接 O3（「飞书这边没有 produced 产物行」）。**先决定不做什么**：WebUI 的 produced 是**成功 `write`/`edit` 改过的文件**，而飞书是聊天不是工作区浏览器 —— 本会话实测 **69 个 produced 路径 vs 3 个 presented**，逐条看全是 `src/`、`tests/`、`docs/` 与 `/tmp` 脚本，**没有一个是用户要拿走的东西**；每轮贴 4–6 行路径只会把答案挤出屏幕。所以**不做 produced 全表**（也因此没去接 `workspace/changes` / `workspaceChanges.summary()` 那条 git 口径的主机服务：全表都不做，它就没有必须接的理由）。

**做的是两件**：

1. **Turn Complete 卡加一行计数**：`📦 本回合新生成 N 个文件`（notation 档、**不列路径、不带按钮**），只在真有产出物时出现。
2. **只投「产出物形状」的那一份**：媒体（图/视频/音频）与 pdf/office 文档，**复用既有 `present` 投递管线** —— 媒体卡内内联、文档 ≤ `deliverDocMaxMb` 自动发原生文件消息、其余给可点行。源码、测试、临时脚本**永不投递**（`producedArtifacts()` 按 `deliver-files.ts` 的分类过滤）。这条正是几次真机场景：模型生成了图/报告却忘了 `present`，以前聊天里毫无迹象。

**实现**：

- **`src/produced-files.ts`（新，纯函数）**：`mutationPathOf()` 按 WebUI `ui-deliverables/src/client/turn-deliverables.ts` 的同一套规则从工具参数取路径（`write` 需 string `content`；`edit` 需非空且真的不同的 `old_string`/`new_string`；`str_replace_editor` 只认 `create`/`str_replace`/`insert`）；`settleProducedCall()` 与**成功**的 `tool/result` 配对（失败的结果不产出任何东西）；`producedArtifacts()` 只留媒体与文档；`mergeProducedArtifacts()` 按**解析后路径**去重（模型写 `out.png`、`present` 写 `/abs/ws/out.png` 时不能投两次）后并入 `present` 的清单。
- **采集（`feishu-streaming.ts`）**：`tool/call` 时把「这个调用会写哪个文件」记在 `StepToolCall.produced`（**参数只在 `tool/call` 上**），`tool/result` 时按 `isError` 结算进 `turnStats.produced`（逐回合清空）；另有**会话级** `everPresentedPaths` —— `present` 声明过的路径记一辈子，避免「更早的轮次 `present` 交付过、这一轮又写了一次」被再投一遍。
- **合并与显示（`channel.ts`）**：只有 `produceCard === 'delivery'` 才把这些产出物并进 `deliver.plan()` 的 `files`（于是走 `stat`/`realpath`/大小/白名单那一整套既有校验）；计数行由 `renderFooterCard(..., producedCount)` 渲染，`off` 时调用方传 `undefined`。
- **开关（`produceCard`，默认 `delivery`）**：`off` 完全静默（= 以前的行为）/ `summary` 只报个数、不投任何文件 / `delivery` 两者都做。WebUI 设置页「卡片显示」里的「本轮产出物」也是它，`.volatile()` 热生效。默认选 `delivery` 是因为缺口是实测的（21 个回合写过文件，只有 1 个回合调过 `present`）；不同意就选 `off`。

**验证**：`npm run typecheck` 0 error；**993 tests / 54 files 全绿**（新增 27 例：`tests/produced-files.spec.ts` 18 例钉住参数规则/成败配对/分类过滤/去重口径，`feishu-streaming.spec.ts` 4 例钉住采集与逐回合清空，`channel-footer.spec.ts` 2 例钉住计数行**只报数不列路径**与 `off`/0 的静默，`plugin.spec.ts` 2 例钉住 `delivery` 真的把产出物并进 plan、`summary` 一个都不投，`config.spec.ts` 1 例钉住默认与未知值回退）；`npm run build` 产出 `lib/index.js` + `client/client.js`。**生效需要重启 dsh**（本次按要求未重启）。

### 修复：提问卡的「确认提交」点完卡片原样不动，看不出是否已确认（`src/feishu-questions.ts` / `src/i18n.ts`，2026-10-11）

操作者反馈：提问卡的最后一张「📝 确认全部回答」卡上点「✅ 确认提交」后**卡片样式没有任何变化**，因此无法判断答案是否已经提交给模型。

**取证（只查、未重启）**：

- 事件日志（2026-10-11 09:08，`ask_user_question` 单题批次）：09:08:21 发问题卡 `om_…ef7ad` → 09:08:42 `answer-open`（点选项行）→ 09:08:48 `[card] type=batch-confirm` → 09:08:48 `[q] batch card tap type=batch-confirm` → 09:08:48 起**再无任何卡片写入**（无 patch、无 `230020`、无拒收警告）。
- 只读读回飞书上的两张卡（`im.v1.message.get` + `card_msg_content_type=user_card_content`）：问题卡已是 `turquoise` 表头、选中项 `✅ … — *已选择*`、无按钮（说明**选项行那一步确实重绘过**）；确认卡仍是 `blue` 表头、两行答案 + `✅ 确认提交` / `↩️ 返回上一题` 两个按钮**原样**，其最后写入时间就是它**发出**的时刻。
- 提交本身是成功的：该会话日志 `turn 417 step 1` 的 `tool/result` = `{"answers":[{"id":"which_two","selected":["三个都跑（5 个模型）"]}]}`。
- 代码侧对得上：`batch-confirm` 分支原来只 `dispatch({kind:'confirm'})` 就放行回合，`askBatchConfirm` 里提交后也没有任何重绘 ⇒ **不是写入失败，是提交后从来没写入过**。单题批次的回执卡按设计被跳过（最后一个答案由最终卡记录），所以用户连 `✅ 已提交` 那张回执也看不到，观感被放大。

**改了什么**：`batch-confirm` 被认下的那次点击，在把答案交给模型**之前**把确认卡就地重绘为结算态——表头 `blue 📝 确认全部回答` → `green ✅ 已提交`，保留逐题答案行，底部提示换成「这组回答已经交给模型，这张卡片不再接受修改。要改请在下面直接回复。」，**去掉两个按钮**。写入走 `updateCardQuiet`（失败只记 warn），提交本身绝不依赖卡片写入（坑 29）；重绘只在**真正被认下**的点击上发生，歧义卡（`fromCard` 忽略掉的陈旧点击）不会留下假回执。行渲染抽成 `batchAnswerRows()`，确认卡与结算卡共用。

**验证**：`npm run typecheck` 0 error；**966 tests / 53 files 全绿**（`tests/feishu-questions.spec.ts` 23 → 24 例，新增「确认后确认卡被重绘成绿色回执、答案仍在、按钮为 0」；测试替身顺手补上**真实 message id**：此前 `commitBatch` 在确认卡还没发出时就点「最后一张卡」，走的是 `evt.messageId === undefined` 兜底路径，根本测不到重绘）；`npm run build` 产出 `lib/index.js`。**生效需要重启 dsh**（本次按操作者要求**未重启**）。

### 修复：标点被包进加粗（`**加粗。**后面`）时飞书按字面渲染星号（`src/card-emphasis.ts`（新）/ `src/card-markdown.ts` / `tests/card-emphasis.spec.ts`（新），2026-10-10）

承接上一条排查时发现的第二类成因。真机探针（两张编号卡：A 每行一个 `markdown` 元素，B 全部行放一个元素 + 一个表格单元格）逐条确认：

| 源文本 | 渲染 |
|---|---|
| `**加粗。**后面` / `**加粗：**后面` / `**带括号（说明）**后面` / `**加粗…**后面` | **字面 `**`**（编号 2 / 4 / 9 / 11，表格单元格同） |
| `**加粗**。后面` / `**加粗**：后面` / `**加粗**，后面` | 粗体正常（3 / 5 / 6） |
| `**加粗** 前后有空格` / `前缀**加粗**后缀` / `**整行只有加粗**` / `**两处**和**第二处**` / 行内代码混排 | 粗体正常（1 / 7 / 8 / 10 / 12 / 14） |

即：**关闭 `**` 夹在"末尾标点"与"紧跟的字"之间时不是合法的关闭分隔符**，飞书照字面输出；把标点移到加粗外面即可（可见文字完全不变）。这正是 CommonMark 的分隔符规则，第三方实现（[loopx PR #5352](https://github.com/loopx-project/loopx/pull/5352)）独立得出了同一条结论。

- 新增 `src/card-emphasis.ts` 的 `normalizeCardEmphasis(text)`：只处理成对的 `**`（`***` 长串不碰），按规则把加粗内部的末尾标点移到外面；围栏代码块、行内代码 span、转义字符、链接目标一律不透明，未闭合的 marker 不动（那是上一条截断问题，不是这里的事）；**幂等**。
- 接入 `neutralizeCardMarkdown` 的**最后一道**：判的是飞书真正收到的 markdown（包括前面回退逻辑刚插入的代码 span），于是每张出站卡片自动经过。
- **全量实测**：9019 条真实助手文本中 **67 条（0.74%）、87 行**被改写；**可见文字 0 变化**（只移动 `**` 的位置）；对全部真实文本幂等。
- 测试：`tests/card-emphasis.spec.ts` 17 例（探针 14 条逐条钉住、不透明性、幂等、与 `neutralizeCardMarkdown` 的集成）。
- **上线与确认**：两条修复（本条 + 上一条截断）于 **2026-10-10 12:39:54** 插件重载后同时生效（重载后仍正常收发卡片、无 error），使用者当日确认「没问题了」。

### 修复：卡片里的加粗被固定字数硬切，星号按字面渲染（`src/text-chunk.ts` / `src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/feishu-compaction.ts` / `src/channel.ts` / `src/feishu-deliver.ts` / `src/error-text.ts`，2026-10-10）

使用者反馈「卡片消息加粗符号近期经常渲染失败」。逐条排查后确认，问题在**我们自己把文本切短的方式**，不在飞书：

- **根因**：所有一行式预览都用 `slice(0, N) + '…'` 硬切。当切口落在 `**…**` 的中间，卡上就剩下一个**未闭合的 `**`**，飞书按字面渲染出星号；如果切口落在行内代码 span 里，同样会留下一个孤零零的反引号。全量取证：8998 条助手文本里，简洁档解说行（上限 80 字）有 **218 条（3.1%）** 会被切出悬空 `**`，近三天为 6/63、2/272、5/281——与「近期经常」吻合（简洁档的解说行是 2026-10-09 那一批改动引入的）。
- **修法**：新增 `truncateInline(text, maxLen)`（`src/text-chunk.ts`）：切之前先定位切口处仍未闭合的 `**` 或行内代码 span，把该 opener **丢掉**再补省略号。刻意**不自动补闭合**——补了会把模型没写完的句子整段加粗；丢掉 marker 只是少一处强调，读者看到的文字不变。转义字符（`\*`）与三连星（`***`）不参与判定，反引号只有"与开 span 等长"才算闭合。
- **接入点**：简洁档解说行 `condenseStepNote`（80）、推理预览（80）、压缩摘要（200）、回合交付物说明（60）、交付清单行说明（60）、错误原因（1000）。推理全文与摘要正文渲染在代码围栏里，不受影响。
- **测试**：`tests/truncation.spec.ts` 新增 8 例（含"切口正好落在 `**` 两个星号之间"、"闭合的粗体对保持不动"、"未闭合行内代码被丢掉"），`tests/feishu-progress.spec.ts` 新增 1 例；**948 tests / 52 files** 全绿，typecheck 0 error，`npm run build` 通过（`client/client.js` 未变动）。**上线**：与下一条（强调边界规范化）同批于 2026-10-10 12:39:54 插件重载后生效。
- **同批发现的第二条**（真机探针确认，修法见下一条）：第三方实现 [loopx PR #5352](https://github.com/loopx-project/loopx/pull/5352) 报告的「关闭 `**` 夹在标点与后字之间时 Lark 不认」确实作用于**卡片**元素——已发两张编号探针卡实测确认。

### 新增：简洁档把整轮的工具活动合并到一张卡片（O22 第二轮，`src/feishu-progress.ts`（新）/ `src/display-level.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-10-09）

O22 落地时留了一条「仍待拍板」：**`compact` 档要不要真的合并卡片**。当时只把步骤卡缩成状态行（`🔧 N 个工具调用 · M 个失败`），理由是要合并就得新造一套跨 step 的卡片生命周期。本轮按使用者的要求补上，形态先拍板（卡片 vs 普通消息 → **卡片**）。

- **一张回合级过程卡**：从 `turn/start` 起算，**首个工具调用时懒创建**（没有工具调用的回合根本没有这张卡），之后整轮就地更新，`turn/end` 定格。标题 `⚙️ 本回合进行中 · N 个工具 · 12.3s`（运行中灰头 → 正常结束绿头 → 回合失败红头；失败原因仍由那张失败卡承载，不重复，坑 7/40）；正文按 **step 小节**（`**第 2 步** · 3.4s`，运行中带 `…`）+ **每行一个工具**（`✅ \`read\` · 0.4s` / `⏳ \`bash\` · 1.2s…` / `❌ \`edit\` · 50ms`）。**只显示工具名与耗时**，没有参数、结果与推理——那正是 `compact` 的定义。
- **连续同名调用合并成一行**（`✅ \`read\` ×2 · 1.2s`，耗时累加；运行中的按首个开始时刻走表）。**超过 40 行按整步折叠**进 `collapsible_panel`（复用 `card-fold.ts` 那套「看得出来已折叠」的外观），面板正文另有 60 行上限——折叠只少占屏，**JSON 仍然随卡发出去**，所以两处都必须有界（坑 42 的 30KB 整卡拒收）。
- **写入纪律**（坑 45 的 `230020` 真机链条）：单卡同时只允许**一次写入在飞**、只写**最新一版**（被顶掉的渲染直接丢弃、不重放），并加 900ms 合并窗口；CardKit 实例优先（无编辑上限），退化走 `im.v1.message.patch`；整张卡彻底发不出去时，**回合结束时补一条纯文本汇总**（文本而不是第二张卡，坑 40）。
- **三条寿命红线，都来自实测**：① 卡片实体**只能发送一次、有效期 14 天**（`cardkit.card.create` 接口说明，见 `docs/feishu-capabilities.md` §七）⇒ **每回合新建实体、不跨回合复用、不落盘**，重启后这张卡停在最后一次写入的形态（沿用既有「陈旧卡」文本兜底，不做跨重启恢复）；② 带按钮的卡就地更新 2–3 次后**停止投递回调**（坑 11），`interactive_container` 行被点过一次后该卡不再投递行回调（坑 55）⇒ 这张卡**永远没有按钮、没有可点行**（有测试钉住）；③ 本插件**未启用** `streaming_mode` ⇒ 不受「流式卡片 10 分钟自动关闭」约束，长回合不会被强制关闭。
- **档位门控**：新增策略轴 `turnCard`，**只有 `compact` 为真**（`showToolCalls=false` 时同样关闭——要求完全不显示工具的人不该收到一张列出每个工具的卡）；`standard` / `detailed` / `verbose` 行为零变化。**步骤卡与过程卡的分工（2026-10-09 真机复核后按使用者拍板定稿）**：`compact` 的步骤卡**只承载答案正文**——`tools` 降为 `off`，工具段整段不渲染，**只有工具调用的步骤因此不再发卡**（它的活动全在那张回合过程卡上），`step/start` 的占位卡也只在**该步带着注入提示行**时才发（注入行只渲染在步骤卡上，丢了就真丢了，O21①；`step/end` 的终态 `done` 形态同样保留注入行）。⇒ 一轮的实际形态是「`⚙️ 本回合…`（工具时间线）+ 有正文的那几张卡」，而不是「每步一张计数卡 + 一张过程卡」。答案正文**不并进**过程卡（30KB 上限与溢出续卡会失控）。
- **明确没做**：卡上不带参数/结果（`verbose` 才显示）；不做跨回合/跨天复用的常驻卡（实体 14 天且只能发送一次）；不把答案正文合并进来。

**验证**：`npm run typecheck` 0 error；**908 tests / 51 files 全绿**（新增 25 例：`tests/feishu-progress.spec.ts` 18 例——耗时格式化、运行与终态头色、同名合并、运行/失败行、整步折叠与面板上限、无按钮无行、懒开卡、每回合新实体、无工具回合零卡片、突发合并成一次写入、一次在飞且渲染最新态、终态绿色且 `turn/end` 后不再动作、发卡失败只补一条文本、话题坐标、`stop()`；`tests/feishu-streaming.spec.ts` 新增 5 例接线——简洁档只有工具的一步**一张卡都不发**、正文卡不含任何工具痕迹、简洁档由**正文**开卡（占位不再无条件发）、详细档不发过程卡、`showToolCalls=false` 不发、无工具回合不发、简洁档的正文/隐藏推理渲染；`tests/display-level.spec.ts` 新增 2 例——档位映射与「简洁用过程卡取代步骤卡的工具段」）；`npm run build`（`lib/index.js` 656,855 → 672,376 B；`client/client.js` 未变，本批纯宿主侧）；**生效需要重启 dsh**。

**English**: The one open question O22 left behind — should `compact` really merge cards — is now implemented, with the shape picked first (card vs plain message → **card**). A **turn-level progress card** opens lazily on the first tool call (a turn that calls no tool never sees it), is updated in place for the whole turn and freezes at `turn/end`: grey running header → green on success / red on failure (the failure facts still ride the dedicated failure card), a section per step (`**Step 2** · 3.4s`, `…` while running) and one line per tool (`✅ \`read\` · 0.4s`, `⏳ \`bash\` · 1.2s…`, `❌ \`edit\` · 50ms`) — names and durations only, no arguments, no results, no reasoning. Consecutive same-named calls merge into one row with a summed duration; past 40 rows the older **whole steps** fold into a `collapsible_panel` (same "you can see it is folded" chrome as the reasoning panel) whose body is itself capped at 60 lines, because folding hides pixels but the JSON still ships (坑 42's 30KB rejection). Writes follow the `230020` discipline measured in 坑 45: at most one write in flight per card, only the newest render, a 900ms coalescing window, the CardKit instance first and `im.v1.message.patch` as the fallback, plus one plain-text summary at `turn/end` when no card could be created at all. Three lifetime rules, all measured: a card entity may be **sent once only** and is operable for **14 days**, so every turn gets a new entity and nothing is persisted (after a restart the card simply stops updating); a card carrying buttons stops delivering callbacks after 2-3 in-place updates (坑 11) and a tapped `interactive_container` row stops delivering row callbacks (坑 55), so this card **never carries a button or a tappable row** (pinned by a test); and this plugin does not enable `streaming_mode`, so the 10-minute auto-close of native streaming cards does not apply. The feature is gated by a new `turnCard` policy axis that is true only at `compact` (and false when tool display is off entirely); the other three levels are unchanged. The split between the two cards was finalised after seeing it live: under `compact` the step cards carry the ANSWER only (their tool section is off entirely), so a step that only ran tools posts no card at all, and the `step/start` placeholder is now sent only for a step that claimed injection notices (those render on a step card and nowhere else); the answer text is deliberately NOT merged into the turn card. Verified with typecheck clean, **906 tests across 51 files green** (23 new), and a rebuilt `lib/index.js` (`client/client.js` untouched, host-only batch).

### 修复：续接（重建）会话被强行切到「全局默认模型」（`src/harness.ts` / `tests/harness.spec.ts`，2026-10-09）

现象：重启 dsh（或某个会话的 agent 已被回收）之后，很多飞书会话的模型被换成了「别的地方最近挑过的那个模型」。

根因（两层，缺一不可）：
- **上游：一个 loop 的路线只认「创建者传的 `agentOptions`」**——`packages/core/agent-loop/src/agent.ts:556` 是 `const route = { provider: this.options.provider ?? '', model: this.options.model ?? '' }`，会话自己日志里的 `request/header` **只在 provider+model 相同时**用来补 `reasoningEffort`。会话控制器（`session-controller`）本来会给它建的 agent 装一个 selection 监听器，让「会话自己的路线」优先（`selectionFor`：pending → 日志里的 header → 全局默认）；但本插件是**直接**走 `agents.create` / `agents.resume` 建 agent 的（为了自己挂 preset），**没装那个监听器**，于是 `agentOptions` 说了算。
- **插件：新建和续接共用同一段 `initial`**——`creation?.provider ?? config.provider ?? deps.selection()`，而 `deps.selection()` 就是 `agentDefaultModel.currentSelection()`，即**全局默认**；`config.provider/model` 本部署没配，续接时 `creation` 也不存在（`creation` 只由 `/new` 与新会话卡片写入）⇒ **每次重建都拿全局默认当路线**。而 DSH 的 `selectModel` 每次都会 `agentDefaultModel.saveSelection()` 把这个选择持久化成默认 ⇒ 任何一个入口（Web UI 选择器 / 插件 `/model`、`/effort`、模型卡、`/new`）挑一次模型，之后**每次重启都会把所有被重建的飞书会话拽到那个模型**。

实测（真机日志）：本会话 20:47:10 打出 `request/header reason=resume cfg=cpa-codex/gpt-6.1-sol/medium startsSeries=true`，而它自己的路线是 `deepseek-official/deepseek-flash`，且全日志**没有任何 cpa-codex 的 `model/selection`**；同一时段另一个飞书会话 20:50:20 也是「minimax → cpa-codex，无 selection 事件」——两个都是被默认值顶掉的。

修法：新增 `recordedRoute(sessionId)`，续接前读**该会话自己的日志**（`sessionPersistence.open(id,'read')` 分块读、`readFrom` 兜底、内存有界；不缓存，所以 agent 存活期间改过的路线照样生效），优先级 **最后一条 `model/selection`（明确的用户/插件选择）> 最后一条非 `resume` 的 `request/header`（它自己在自己进程里跑过的路线）> 第一条 header**；`initial` 改成 **`creation` > `recorded` > `config` > 全局默认**（新建会话行为不变）。日志读不出来时静默回退到配置——绝不让一条消息因为读日志失败而卡住。

已发生的会话修复（一次性，**不需要重启**）：扫全部 53 个会话，只有 4 个「自身记录 ≠ 最后一次请求路线」，其中 2 个有明确自选记录被 resume 顶掉（`lark-v2-2b18e9cf…`：10-02 选了 MiniMax-M3.1-Flash-Preview，10-08 被顶成 deepseek-flash；`lark-v2-6185f515…`：09-28 选了 MiniMax-M3.1-Flash-Preview，09-30 被顶掉），用运行中宿主自己的 RPC（`POST /api/session/selectModel`，走 `dsh web` 的 cookie 认证）写回各自路线，并把 `selectModel` 顺带改写的全局默认**还原**；另外 2 个未动——`session-2be5cb53…` 其实还带着 pending 选择（UI 显示本来就对），`lark-v2-e4a580b1…` 从来没有 `model/selection`（63 条 header 全是 `resume`，无从判断意图，强改等于猜）。验证：`session/list` 的 `modelSelection.next` 已是各自路线。

**English**: Re-created (resumed) sessions were silently moved onto the deployment default model. Upstream takes a loop's route from the `agentOptions` its creator passed — a session's own logged `request/header` only donates a reasoning effort, and only when provider and model already match (`agent-loop`). The session controller installs a selection listener that would prefer the session's own route, but this bridge creates and resumes its agents through `agents` directly (to mount its own preset), so no listener exists and `agentOptions` decides; the bridge built those options as `creation ?? config ?? deps.selection()` — and `deps.selection()` is `agentDefaultModel.currentSelection()`, the global default. Since DSH's `selectModel` persists every pick as that default, any pick anywhere plus any restart dragged every rebuilt chat onto it. The fix reads the session's own route from its log before resuming (`recordedRoute`: last `model/selection` > last non-`resume` `request/header` > first header, chunked and uncached) and prefers it over the default; creation routes still win. The four already-mismatched sessions were inspected, the two with a recorded choice were restored through the running host's own `session/selectModel` RPC (no restart) and the default that call rewrote was put back.

### 改进：提问卡的确认流程重做——点选即作答、回执卡带「返回」、最后一张卡统一提交（`src/feishu-questions.ts` / `src/i18n.ts`，2026-10-09）

使用者的三条要求（原话）：① 点击后还是会发确认卡，但**默认就是确认**，不再需要用户点击确认；② 确认卡上增加一个「返回」按钮，用来**反悔这一次作答**；③ 当用户回答完所有的卡片后，有一个**最终的确认卡**用来提交回答，此时需要用户选择「确认」或「返回上一题」。

- **点选即作答**：`interactive_container` 行 / `checker` 提交 / 自定义回答 / 跳过，一次点击就把这一题记下来（旧流程是「先弹确认卡、再点一次确认」，两次点击）。问题卡**就地写成本题的结算卡**（选中项打勾、无交互），**不再有第二次确认**。
- **每答一题发一张回执卡（`✅ 已提交`）**：写明「已选：X」，带一个 **`↩️ 返回重答`** 按钮——这就是「反悔这一次作答」的入口；点它会把这道题**重开成一张全新的问题卡**（被点过行的卡飞书不再投递行回调，坑 55），回执卡就地变成灰色「已撤销」提示，已记下的答案被丢弃。
- **最后一张卡统一提交**：所有题都有答案后发一张 `📝 确认全部回答`，逐题列出「问题 → 作答」，两个按钮 **`✅ 确认提交`（把整组答案交给模型）/ `↩️ 返回上一题`（丢掉最后一题、重开那张卡）**。**只有点「确认提交」才真正 resolve 这次 `ask_user_question`**——所以一张卡的答案也能反悔，代价是单问题也要多点一次确认（这是「最终确认卡」语义的直接结果；想改回「单问题一票即交」只需去掉这条分支）。
- **卡片数**：N 题 = **N 张问题卡 + (N-1) 张回执卡 + 1 张最终卡**（最后一题的答案由最终卡记录，不再多发一张回执）；单问题 = 2 张。相比旧流程的「问题卡 + 确认卡 + 结果卡」三连，每题的卡片数没增加，但**每一步都能反悔**，且不再有「已作废·结果见下方新卡的卡片」这种指针卡。
- **实现**：`PendingCard`（每问一个）换成 **`PendingBatch`**（整批一个状态：答案表 / 当前是第几题 / 问题卡与回执卡的 message id / 最终卡 / 等待中的 settle + 队列），`presentQuestions` 变成一个状态机循环：跳过已作答的题 → 问下一题 → 记答案、发回执 → 全答完发最终卡 → `确认` 结束 / `返回上一题` 或任一回执的 `返回` 走 `{kind:'undo'}` 分支回到那一题。回调一律**按 `evt.messageId` 认当前卡**（问题卡 / 回执卡 / 最终卡各只认自己那张），旧卡与已作废卡的点击一律忽略。被 Web UI 抢先或回合中止时，**整批的三类卡片一起退休**（`cancelCard`）。

**验证**：`npm run typecheck` 0 error；**936 tests / 52 files 全绿**（`tests/feishu-questions.spec.ts` 23 例按新流程重写/新增：两问批次「问题卡 → 回执 → 问题卡 → 最终卡 → 确认」的顺序与答案、`返回上一题` 重开最后一题后重新作答再确认、回执「返回重答」撤销后再作答、点选即作答（无第二次确认）、回执卡与最终卡的按钮类型、已作答的卡再点不产生第二张卡/第二个答案、Web UI 抢先时整批退休）；**未重启**（使用者上一轮要求先不重启，本次同样等确认）。

**English**: The operator's three requirements for the question cards, implemented literally: tapping a row IS the answer (no second confirmation tap), every answer is followed by a receipt card carrying 返回 so that one answer can be redone, and once every question is answered a single final card commits the whole set with 确认提交 / 返回上一题. Internals: the per-question `PendingCard` became one `PendingBatch` (answers, current index, the message ids of the question/receipt/final cards, a parked settle plus a one-slot queue), and `presentQuestions` is now a small state machine — skip answered questions, ask the next one, record the answer and post a receipt, then post the final card; 确认 resolves the `ask_user_question` call, while 返回上一题 or any receipt's 返回 dispatches an undo that re-asks exactly that question on a fresh card. Card count per batch: N question cards + (N-1) receipts + one final card. Every callback is validated against the message id of the card that role owns, and an abort or a Web UI win retires the whole batch.

### 修复：提问卡不再为每个答案多发一张「结果卡」+「已作废」指针（`src/feishu-questions.ts` / `src/i18n.ts`，2026-10-09）

使用者复看时指出「**在 Agent 发出问题卡片的时候还是会产生大量的碎卡片**」，并怀疑是**废卡机制**的问题。取真机证据后确认：**两边都对**——碎卡片里既有一半是我上一批引入的（见下一条），另一半正是提问卡的**废卡指针**机制。

**证据**（话题 `dsh-sshtk`，一轮 5 个问题的问答，19:41–19:47，用 `im/v1/messages` 逐条读回 `create_time` / `update_time` / 当前卡片内容）：

- **每个被作答的问题都产生三张新卡片**：`问题卡`（`[q] sending card`）→ 点选后**新发的确认卡** → 提交后**又新发一张「结果卡」**，同时原来的问题卡被就地改写成灰色 `已作废 · 本题已提交，结果见下方新发的卡片` 指着它。⇒ 一轮 5 问 ≈ 15 张卡起步（实测那 4 分钟里 22 条消息）。
- **「废卡」本身是就地改写、不是新发**（`create_time` 早于 `update_time`，如 `19:41:09 → 19:41:55`，同一条消息）⇒ 机制没坏，**坏的是「结果另发一张、再让旧卡指向它」这个形状**：多一张卡，还要多一张灰卡去解释它。

**改法**：`submitAnswer` 把结算卡**写回问题卡本卡**（`updateCard`，与多选 / 跳过 / 自定义回答三条分支本来就是同一个形状），**不再新发结果卡**，`renderSubmittedQuestionCard` 与 `questionCardSubmitted` 随之删除（没有指针要解释了）。只有「问题卡的 message id 从来没拿到」这一种情况才兜底发一张。⇒ 一次作答从 **3 张实体卡降到 2 张**（问题卡 + 确认卡），且不再出现 `已作废`。

**验证**：`npm run typecheck` 0 error；**935 tests / 52 files 全绿**（`tests/feishu-questions.spec.ts` 里钉住旧形状的那一例改成新形状：提交后 `sentCards` 从 3 降到 2，问题卡被就地写成带勾选的结算卡）；**未重启**（使用者要求先不重启）。

**English**: The operator pushed back on my first diagnosis — "I think the retired-card mechanism is the problem" — and the evidence backs them. Reading every message of one five-question batch back from the API (`create_time`, `update_time`, current card JSON) shows **three new cards per answered question**: the question card, a new confirmation card on the first tap, and **another new "result" card** on submit — while the spent question card was repainted in place as a grey `已作废 · 本题已提交，结果见下方新发的卡片` pointer at it. The retirement itself is an in-place rewrite (create time older than update time), so the mechanism was fine; the **shape** was wrong. `submitAnswer` now writes the settled card **into the question card itself** — the same shape the multi-select, skip and custom branches always used — so no result card is posted, no pointer is needed, and `renderSubmittedQuestionCard` / `questionCardSubmitted` are gone. One answered question now costs two cards instead of three, and no `已作废` card appears at all. (The other half of the fragments was mine and is fixed in the entry below.)

### 修复 / 改进：简洁档的「单卡」收口——注入与中段正文并入过程卡、外部卡片后另起新卡、只显示最新 5 步、运行中的工具不再显示 0ms（`src/card-interleave.ts`（新）/ `src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/feishu-compaction.ts` / `src/index.ts` / `src/i18n.ts`，2026-10-09）

上一轮上线后使用者复看，报了五条。逐条都取到了真机证据（会话日志 + 从聊天读回卡片）：

- **「reply 出现在第一步时会溢出成为单卡」与「上下文注入消息也是单独卡片」是同一个根因**。真机证据：每个回合的 **step 1** 都必然认领一条 `user/message`（`source.kind = 'time-context'`，即「Time sampled while preparing turn N, step 1: …」）。旧逻辑里「带注入的 step 必须发卡」（O21① 的例外）于是**每个回合的第一步都被强制开一张步骤卡**，而它同时载着这一步的正文 ⇒ 看起来就是「第一步冒出一张 reply 卡」。**改法：`compact` 下注入提示行改为回合过程卡上该步小节里的一行**（`📥 注入上下文 · …`，渲染在叙述行与工具行之前），**不再为注入开任何步骤卡**；注入先于 `step/start` 到达时照旧缓冲、由那一步认领。**O21① 的意图（注入不能丢）保留**：回合过程卡存在时注入在它上面；整轮没有任何工具时，步骤卡（即答案卡）仍会带上注入行——所以一条提示**只会出现一次**，也**不会**为了渲染它而多出一张卡。中段正文（同一条消息既写话又调用工具）因此回到上一轮定下的行为，第一步不再有例外。
- **外部卡片之后另起新卡（`src/card-interleave.ts` 新）**：就地更新的卡会把新内容画在**它原来的位置**——一旦别的模块在它下面发了一张卡（📋 Todo List、任务卡、子代理名册、提问卡、压缩卡），继续就地更新就会让「最新的一行」出现在那张卡的**上面**，读起来是乱的。**只在真的有新内容时才开新卡**（同日真机教训）：提问卡一次是**三张连着**（问题卡 → 确认卡 → 作废卡），第一版实现「收到通知立刻开新卡」于是每次问答都刷出一张内容完全相同、只有耗时在变的 `⚙️ 本回合进行中 · 1 个工具 · …`，一轮 5 个问题的问答里 17 条消息有 9 条是这种碎片。现在收到通知只是**关掉当前分段**（旧卡冻结、不再增长），**下一件真事**（新的 `tool/call` 或新 step）才开新卡；被关掉的那张卡仍保留**时钟**（仍在跑的调用每 30 秒照旧刷新已耗时间，但不会多出一行），并在 `turn/end` 时**只改表头**写成终态（绿/红 + 工具计数），正文保持冻结——一张永远写着「进行中」的卡是假话。新增一个极小的注册表：`cardChannel.send`（所有**别的**模块发卡的路径，且只针对卡片、不含纯文本）在发送成功后 `note(chatId)`，压缩卡自己 `note`。回合过程卡收到通知就**结束当前分段**：屏幕上那张停更，下一次事件**新开一张卡**，只渲染从那之后发生的步骤/工具（标题里的计数仍是整轮总数；分段切在一个还没结束的 step 上时，那一步留在新卡里，否则它的后续工具行会落进一张永远不显示它们的卡）。`compact` 的答案卡同理：收到通知后本步这张卡**退休**，之后新到的正文**发新卡、只带新增的那部分**（`supersededFrom` 记录切点）。
- **过程卡只显示最新 5 步**（原来按 40 行预算，长回合约 20 步）：新增 `PROGRESS_MAX_STEPS = 5`，可见窗口是**最新的 5 个整步**，更早的整步（连同小节标题）折叠进 `collapsible_panel`；40 行仍作为外层上限保留（单步就可能几十行）。
- **运行中的工具不再显示 `0ms`**：没跑满 1 秒的调用显示 **`执行中`**（`turnCardRunningLabel`），超过 1 秒显示已消耗时间，并新增 **30 秒一次的重绘**（`PROGRESS_RUNNING_TICK_MS`）让这个时间真的在走——以前卡片是在调用刚开始时写的，那一行于是永远停在 `0ms`。**快的工具不付这笔开销**：计时器只在有调用仍在跑时存在，最后一个跑完就撤掉，没到 30 秒的调用一次都不会触发。

**验证**：`npm run typecheck` 0 error；**935 tests / 52 files 全绿**（本批新增 13 例：`tests/feishu-progress.spec.ts` 9 例——注入行顺序、只留最新 5 步且折叠计数正确、分段只渲染本段行而计数保持整轮、`执行中`→30s 重绘、快调用不排 tick、外部卡片后另起新卡且旧卡零更新、跨中断的「仍在跑的 step」留在新段；`tests/feishu-streaming.spec.ts` 3 例——注入 + 工具 + 叙述**只发一张回合卡**（注入与 `💬` 都在上面）、其他档位仍把注入留在步骤卡、外部卡片后简洁答案卡另起新卡且只带新增正文；`tests/card-interleave.spec.ts` 3 例——广播、退订、监听器抛错不打断发送；2 例钉住碎片回归——**连续三次中断通知只关分段、不新开卡**，以及被关掉的分段**只走时钟、不加行**）；`npm run build`（`lib/index.js` 676,881 → 686,794 B；`client/client.js` 未变，本批纯宿主侧）；**生效需要重启 dsh**。

**English**: Five follow-ups from the user's second look, each grounded in live evidence. First, the two card complaints share one root cause: EVERY turn's step 1 claims a `time-context` injection, and the old "an injection-bearing step must have a card" rule (O21①) therefore forced a step card on it — a card that also carried that step's narration, which is what read as "a stray reply at step 1". Injection notices are now one row of the turn card's step section, no card is opened for them, and O21① survives as content rather than as a card: the notice shows on the turn card when it exists and on the answer card when the turn ran no tool — exactly once, never a card of its own. Second, a new tiny `card-interleave` registry (`src/card-interleave.ts`): the channel's general `send` path (what every OTHER module posts cards through — todos, jobs, subagent panels, questions; plus the compaction card explicitly) announces that a card landed in a chat, and the long-lived compact cards end their segment there. The turn card stops updating and the next event that has something genuinely new — a tool call, a step — opens a NEW card below the interruption carrying only what happened since (the first implementation opened one immediately on every notice, so a question card, its confirmation card and its retirement notice each spawned an identical `本回合进行中` fragment: 9 of the 17 messages in one five-question exchange; a closed card now keeps only its elapsed clock alive and gets a header-only terminal render at `turn/end`) (counters stay turn-wide; a step that is still running stays in the new segment so its remaining rows stay readable), and `compact`'s answer card retires so further text arrives as a new card with only the new part. Third, the turn card keeps only the NEWEST FIVE steps visible (`PROGRESS_MAX_STEPS`); older whole steps fold away with their headers, and the 40-row budget stays as the outer bound. Fourth, a running tool no longer prints a frozen `0ms`: under a second it says `执行中`, after that it shows the elapsed time, and a 30-second tick repaints the card so that time actually moves — dropped as soon as the last call settles, so a fast tool pays nothing.

### 改进：中间回复不再单独发卡 + 简洁档卡片收紧（O22 第三轮，`src/feishu-progress.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-10-09）

第二轮上线后使用者报了两条：**「模型中间的 reply 还是单独发，应该压到步骤卡片里面，或者不显示」**、**「compact 的步骤卡片行距太大，可以小一些」**。两条都按「压进去 + 收紧」处理，没有选「不显示」。

- **中间回复改判为「过程」，不再单独发卡**。判据取 WebUI 自己的定义：只有**不含 tool-call 块的正文消息**才算一轮的最终答案（`ui-chat/src/client/conversation-nodes/turn-process.ts` 的 `latestAnswer` 明确拒绝任何带 tool-call 的 assistant 消息），所以在**同一条消息里既写了话又调用了工具**的正文属于**过程叙述**。`compact` 下它不再开步骤卡（以前会被当成一次「回复」，一轮里出现好几张），而是作为**该步小节下的一行 `💬 …`** 落到那张回合过程卡上——只取首个非空行、空白折叠、80 字截断（过程卡是索引，正文归答案卡）。**判定发生在 `assistant/message`**：tool-call 块就在这条已组装消息里（`tool/call` 事件是之后才来的），所以在「本来要发卡」的那一刻就能判。**保留的例外**：该步带着注入提示行时步骤卡照发（注入行只渲染在步骤卡上，O21①），正文跟它一起留在卡上、不再往过程卡上重复一份；另外三档行为不变（中段正文仍各自成卡）。
- **简洁档答案卡收紧**：去掉 `📝 **消息**` 小节标题（这一档只有这一节，标题只是多一个空段落）、去掉正文与脚注之间的 `hr`、**脚注两行（`⏱/📥/📤` 与 `🚀/📊`）合并成一个元素**（每个元素都要各自付一次元素间距）、并给整张卡设 `body.vertical_spacing: 4px`。回合过程卡同样设为 4px（它整张卡就是一行行短文本，40+ 行时默认间距读起来像每行之间空一行）。**字段是实测的，不是猜的**：`cardkit.card.create` 静默容忍未知字段（坑 48），所以按坑 54 的办法在**一次性测试群**里逐案真发一次、随即撤回（`~/.dsh/probe-card-spacing.py`）——未知字段与非法取值分别被 `230099`（`2006 unknown property` / `11310` 取值）拒收，而 markdown 的 `margin`（`0px`、`4px 4px`、`0px 0px 8px 0px`、裸 `0` 均可）、`body.vertical_spacing`（`small|medium|large|extra_large` 或任意 px）**都被接受**；`body.vertical_spacing: 'none'`、markdown `padding`、`line_height` 则被拒。⇒ 新的关键坑 58。

**验证**：`npm run typecheck` 0 error；**921 tests / 51 files 全绿**（本批新增 13 例：`tests/feishu-progress.spec.ts` 6 例——`condenseStepNote` 取首行/折叠空白/截断/纯空白、小节下的 `💬` 行顺序与「无叙述则无该行」、`vertical_spacing`、懒开卡时叙述进入**首版**渲染、重复叙述不产生写入且只保留最新；`tests/feishu-streaming.spec.ts` 5 例——简洁档「带工具的消息」正文只落过程卡且**只发一张卡**、带注入的同类步骤仍发步骤卡且不重复、详细档行为不变、简洁档答案卡无小节标题/无 `hr`/脚注只有一个 notation 元素/间距 4px、详细档小节标题与 `hr` 仍在；另含既有 2 例回归）；`npm run build`（`lib/index.js` 672,376 → 676,881 B；`client/client.js` 未变，本批纯宿主侧）；**生效需要重启 dsh**。上一节记录的 908 tests 是本批开始前的数字，以本节为准。

**English**: Two things the user reported right after the second round: the model's mid-turn reply still arrived as a card of its own, and `compact`'s step card had too much spacing. Both are handled by folding and tightening — not by hiding. **A reply-bearing assistant message that also calls tools is process, not the answer**: the Web UI draws exactly that line (`ui-chat/src/client/conversation-nodes/turn-process.ts` → `latestAnswer` refuses any assistant message whose blocks contain a tool call), and the tool-call blocks are already inside the assembled `assistant/message`, so `compact` can decide at the moment it would have sent the card. Such text no longer opens a step card; it becomes one `💬 …` row under that step's section on the turn progress card (first non-empty line, whitespace squeezed, 80 characters — the card is an index, the prose belongs to the answer). A step that carries injection notices keeps its step card (notices render there and nowhere else), and the other three levels are unchanged. The `compact` answer card also loses chrome that only made it taller: no `📝 Message` section label, no `hr` before the footer, both footer lines in ONE element, and `body.vertical_spacing: 4px` on the card (the progress card too, whose every row is a short line). The spacing fields were **measured, not guessed**: `cardkit.card.create` silently tolerates unknown fields, so each candidate was really sent once to a throwaway group and deleted immediately — unknown fields and bad values come back as `230099` (`2006` / `11310`), while markdown `margin` and `body.vertical_spacing` are accepted (`none`, markdown `padding` and `line_height` are not). See key pitfall 58.

### 改进：所有「自动启动的回合」都有标记——与 Web UI 同一张触发来源表（`src/feishu-turn-origin.ts` / `src/feishu-streaming.ts` / `src/feishu-external-turns.ts` / `src/channel.ts` / `src/i18n.ts`，2026-10-08）

紧跟上一批：外部入口的回合已经能回显、收尾、交付，但**步骤卡**上只有后台任务那一种标记（`tool-jobs` → 「本回合由后台任务完成通知触发」），定时提醒 / 子代理 / 团队消息等自动启动的回合在飞书侧看不出「谁把它叫醒的」。

- **用上游自己的触发器表**：DSH Web UI 的 `ui-chat/src/client/chat/turn-trigger.ts` 就是这件事的权威清单，逐项对齐——`tool-jobs`（后台任务状态更新）· `schedule`（自动化任务）· `subagent-settled`（子任务状态更新）· `agent-message`（收到任务消息）· `team-message`（收到团队消息）· `goal`（继续执行目标）· `webhook`（收到外部事件，`provider: github` 时是 GitHub 事件）· `cordis-host-runner`（插件状态更新）· 其余非人类来源兜底「收到执行请求」。**文案照抄 Web UI 的中英用词**，同一个事件在聊天与 GUI 里叫同一个名字。
- **宿主侧唤醒点逐个核对过**（`followup()` 调用点 = 能在空闲 owner 上开新回合的地方）：`jobs/tool-jobs`、`schedule/schedule/src/runtime.ts`、`subagent/subagent`（结算与 `agent-message`）、`webhook/webhook/src/session.ts`、`goal/goal-round-driver` —— 全部落在上表里；`api/session-controller` / `acp` / `sdk` / `headless` 的 `user` 来源是人类入口，不算自动启动。自定义/未知来源走兜底家族，**只报家族名、绝不贴 `source` 里的自由文本**（坑 50）。
- **两条判定规则（都对齐 Web UI）**：① **人类消息拥有这一回合**——人类先说话，则本回合里后来被认领的通知不再算触发器（既有「忙回合里被注入的通知不算触发」测试语义不变，也避免 Web GUI 回合被后台通知抢标）；② **具名家族优先于兜底**——新会话的第一个回合先认领指令注入（`agent-instructions` → 兜底「收到执行请求」），随后真正的唤醒者（如 `schedule`）把它升级成具名家族；反过来，兜底项遇到人类消息会被**撤下**。
- **两处标记**：步骤卡首行 `⚡ 本回合由**<家族名>**自动触发`（回合级属性，每个 step 都带）；收尾卡首行改成**具名来源**——`💬 本回合的来源是**Web GUI**` / `**自动化任务**` / `**后台任务状态更新**`…，不再是笼统的「Web GUI / 后台任务」。

**验证**：`npm run typecheck` 0 error；**883 tests / 50 files 全绿**（新增 13 例：触发表 3、回合归因 5、步骤卡具名/升级/撤销 3、收尾卡具名与兜底 2）；`npm run build`。**生效需要重启 dsh。**

**English**: Follow-up to the previous entry. External turns could already be mirrored and completed, but only ONE automatic way to start a turn was marked on the step cards (a settled background job). The marker is now driven by the DSH Web UI's own turn-trigger table (`ui-chat/src/client/chat/turn-trigger.ts`), with the same names in both languages: `tool-jobs`, `schedule`, `subagent-settled`, `agent-message`, `team-message`, `goal`, `webhook` (GitHub flavour when `provider: github`), `cordis-host-runner`, and a generic "Execution requested" family for any other non-human source (named, never quoted). Every host-side `followup()` call site that can open a turn on an idle owner was checked and lands in that table: `jobs/tool-jobs`, `schedule/schedule`, `subagent/subagent`, `webhook/webhook`, `goal/goal-round-driver`; the `user` sources of `session-controller` / `acp` / `sdk` / `headless` are human entrances. Two rules, both mirroring the Web UI: a human message owns its turn (a notice claimed later in it is not a trigger), and a named family beats the generic fallback (a fresh session claims its instruction injection first, then the real waker upgrades it; the generic guess is dropped once a human message arrives). Step cards now lead with `⚡ This turn was started automatically: **<family>**`, and the completion card names the source (`Web GUI`, `Automation task`, `Background task updated`, …). typecheck clean, 883 tests across 50 files green (13 new), artifacts rebuilt.

### 新增：外部入口的回合也完整镜像到飞书（Web GUI / 后台任务 / 定时任务）+ 飞书界面提示词（`src/feishu-turn-origin.ts`（新）/ `src/feishu-surface.ts`（新）/ `src/feishu-external-turns.ts`（新）/ `src/harness.ts` / `src/channel.ts` / `src/config.ts` / `src/i18n.ts` / `src/index.ts`，2026-10-08）

操作者的问题：「绑定飞书会话、但我在 Web GUI 操作会发生什么」——答案是**飞书只看到过程、看不到收尾**。`channel.ts` 只处理它自己分发的回合（收到飞书消息 → prompt → 回复卡 + Turn Complete 卡 + 交付），所以 Web GUI 发起或后台任务唤醒的回合在飞书侧只有步骤卡：**没有「谁问的」，没有收尾卡，也没有 `present` 的交付面**（`renderFooterCard` 全仓只有 `channel.ts` 那两处），而模型那一轮看到的提示词恰好是「你在 Web GUI 里 + present 有 native-open」，于是它既不会调 `feishu_send_file`，飞书也不会收到任何交付物。这就是 TODO O25 记的「仍未做：WebUI 触发的轮次没有交付卡」。

**这一批用原生机制补齐三件事**（不改 DSH 源码、不改会话记录格式、不新增 `MessageSourceMap` kind、不遮蔽上游任何 section）：

- **回合来源判别**（`feishu-turn-origin.ts`）：DSH 的 `SessionPromptRequest` **没有客户端身份字段**（只有 `requestId` / `mode` / `content` / 可选 `clientTimeZone`），所以来源从原生 `user/message.source` 读——插件 mint 的 `requestId` 被 session-controller **原样**写进 `source.rpcId`（`commands.ts`），因此「这条用户消息是我替飞书发的」可以精确匹配；走 `agent.steer/followup` 直连的图片/文件消息（无 `rpcId`）记一次性标记，且**只被「带附件的下一条消息」消费**（别的 surface 发一条纯文本插不进来）；其余 `kind:'user'` 即其它入口（`clientTimeZone` 由浏览器客户端带、我们从不带，**只用来区分「Web GUI」与「其它入口」的文案**，不用来判定来源）。判定是**逐回合**的：`turn/start` 重置、本回合第一条用户消息定调 ⇒ Web GUI 的插话不会把正在跑的飞书回合改判成外部回合。
- **回显用户消息**：外部入口的用户消息以**纯文本**（150KB、不经 markdown ⇒ 不会被图片/链接语法整卡拒收）发进该会话的**话题**（硬规则 3），前缀 `💬 Web GUI：` / `💬 其它入口：`；**一期不上传附件**，只写「（附件：N 张图片、N 个文件，未镜像到飞书）」。实现上是渲染 `user/message` 事件——Web GUI 显示飞书消息用的就是同一份会话事件流，方向反过来而已。
- **收尾 + 交付**：`turn/end` 时对**绑定会话中非飞书发起**的回合（含后台任务唤醒、定时任务这种根本没有用户消息的回合）复用：streaming 的 `flushed()`（这正是「收尾卡必须排在最后一张步骤卡之后」的保证）、`renderFooterCard()`（新增可选的 `externalTurn` 标记，卡首行写「💬 本回合不是从飞书消息发起的（Web GUI / 后台任务）」）、以及**同一个 deliver 控制器**（`plan` + `autoSend`，可点行 token、话题登记、文档自动投递与飞书发起的回合完全同一条路径）。**飞书发起的回合仍由 `channel.ts` 独占** ⇒ 一个回合不可能出现两张收尾卡。
- **飞书界面提示词**（`feishu-surface.ts`）：用 `systemPrompt.section`（`inject` 动态注入，**与 Web bundle 的 `app:web-surface` 完全同形**、同一个 `WEB_SURFACE` 顺序槽，排在 `ui:deliverable-file-references` 之后，正好就地纠正那句 native-open）补一句只有本通道知道的事实：用户在飞书聊天里、打不开本地路径、`present` 落在回合末交付卡上（媒体内联 / 白名单文档自动发 / 其余点一下）、要「能保存或转发的原件」或「回合没结束就要给」就调 `feishu_send_file`。`text` 是 provider：**非绑定飞书的会话返回空串**（别人的提示词一个字节不变）；文案**每会话稳定、不随回合变**——因为交付面补上之后，这句话对任何回合都成立 ⇒ 组装出的提示词在绑定期间永不变化（变化的系统提示词会让上游**追加**一条 `system/message` 节点并使缓存前缀失效）。两个开关 `surfaceContext` / `mirrorExternalTurns`（都默认开，形状与上游 `surfaceContext` 一致）。

**明确没做**：外部回合若「最后一张步骤卡写入失败」不会回退发正文卡（发起方通常正看着 Web GUI；飞书发起回合的那条回退仍在 `channel.ts`）；附件不上传；O3 的 `produced` 口径（write/edit 产出的文件）不在本条。

**验证**：`npm run typecheck` 0 error；**870 tests / 50 files 全绿**（新增 30 例 / 3 文件：`tests/feishu-turn-origin.spec.ts` 11 例——minted `rpcId` 命中 / 外来 `rpcId` 按 `clientTimeZone` 分 Web GUI 与其它入口 / 宿主注入 kind 不算外部 / 跨会话不误配 / TTL 过期 / 逐回合定调且插话不改判 / 直连标记只被附件消息消费 / 直连标记过期；`tests/feishu-surface.spec.ts` 7 例——注册名与 `WEB_SURFACE` 槽、绑定会话出文案、非绑定与诊断组装为空、开关关掉为空、开关**实时读取**、文案里不含 native-open、disposer 幂等；`tests/feishu-external-turns.spec.ts` 12 例——文本/附件/非浏览器三类回显与话题坐标、自己分发的消息不回显、宿主注入不回显、开关关掉与未绑定不动作、外部回开发收尾卡（含标记行 + `plan`/`autoSend`/话题登记）、飞书发起的回合不发第二张、无用户消息的后台回合照样收尾、`describeExternalMessage` 的空消息与超长截断）；`npm run build` 产出 `lib/index.js` + `client/client.js`；**生效需要重启 dsh**。

**English**: A session bound to one Feishu chat can also be driven from the Web GUI, and turns started there (or woken by a background job or a schedule) reached the chat as step cards only: no message above them, no Turn Complete card, no `present` delivery — while that turn's prompt said "you are in the Web GUI" and "present gives preview and native-open", so the model never called `feishu_send_file` and nothing was delivered. The fix uses only native mechanisms (no DSH patch, no new session event, no new `MessageSourceMap` kind, no shadowing of upstream sections): a **turn-origin** module reads the native `user/message.source` (the session controller writes this plugin's `requestId` verbatim into `source.rpcId`, so a message this plugin dispatched matches exactly; a direct `steer`/`followup` carries no id and is covered by a one-shot marker consumed only by the next message that has an attachment; `source.clientTimeZone` merely labels the echo as "Web GUI" vs "another surface"). The origin is decided **per turn** from its first user message, so a Web GUI steering message cannot relabel a running Feishu turn. Other surfaces' user messages are echoed into the same topic as plain text (attachments are named, not uploaded in phase one), and `turn/end` for a non-Feishu turn posts the **same Turn Complete card** — with a first line saying so — and runs the **same delivery pipeline**, reusing streaming's `flushed()` so the footer can never overtake the final step card; a Feishu-started turn stays owned by `channel.ts`, so no turn can produce two footers. Finally, a **Feishu surface prompt section** — the exact shape of the Web bundle's `app:web-surface`, in the same `WEB_SURFACE` slot and after `ui:deliverable-file-references`, so it reads as the correction of the native-open promise — tells a bound session where the user is; its provider returns `''` for any other session, and the text is stable per session (after this change no part of it depends on where the turn came from, so the assembled prompt never changes and no extra `system/message` node or cache invalidation is produced). Two settings, both default on: `surfaceContext` and `mirrorExternalTurns`. Verified with typecheck clean and **870 tests across 50 files green** (30 new across three specs). Known gaps: no text fallback when the final step card failed on an external turn, attachments are not uploaded, and O3's `produced` files are untouched.

### 修复：问题卡片——选项描述终于显示、单选改成「整行可点 + 确认卡」、选项不再被截断、多选题可以作答（O24，`src/feishu-questions.ts` / `src/i18n.ts`，2026-10-07）

操作者的原话是「在 WebUI 中，每个选项下面都有一个具体的描述，但在我们这里只有选项，没有选项的描述」，本轮他判定这是**最影响使用的缺口**。根因全在渲染层，上游一路都给足了数据（`AskUserQuestionOption.description`、`AskUserQuestionItem.multiSelect` 都是随 `user-questions/request` 一起到的持久字段）：

- **描述从未被读取**：卡片正文只拼 `header / question / detail`，选项**只**做成按钮、按钮文字就是 `option.label`。现在**单选题的每个选项本身就是整行可点的内容**（但**点一下不会直接作答**：先弹一张确认卡，见下）（`interactive_container`，与工作区选择面板、交付清单同一形状：`width:fill` + `has_border:false` + `padding:4px 12px`），行内是 `1. **标签**` + 一行 `description`（`text_size: notation`）——**点一下选中的就是这一项**（但要过确认卡才结算），不再有「选项 → 序号按钮 → 自己对照」这一步，**也没有任何选项按钮**；结算卡同样带描述，并用 `✅`/`⬜` 标出选中项。
- **第 7 个选项起凭空消失**：`options.slice(0, 6)` 是插件自己造的上限、不是飞书边界，已删除（不另设上限；卡片真正的硬边界仍是关键坑 42 的 200 元素 / ~30KB）。
- **多选题不再把选项写两遍**（操作者 2026-10-07 反馈「主干会显示选项，选项也会显示，太重复了」）：正文只留一行提示，**复选框自己带标签 + 描述**（`checker.text` 用 `lark_md`：`1. **标签**` 加粗、描述换行在下；该 tag 已用**发送校验器**验过会被接受）。
- **多选题在飞书侧原本答不出来**：`multiSelect` 过去只改按钮配色（`default` vs `primary`），点一下仍然只回一个 label。多选题**不用可点行**（每次勾选都要重绘卡片 → 撞坑 11），而是渲染成 `form` + **每个选项一个 `checker` 复选框**（正文保留带描述的选项列表）+ 一个「✅ 提交」按钮，**一次提交带回全部勾选项**（`form_value = {"opt_0":true,"opt_1":false,…}`）——过程中没有任何就地重绘，天然避开「带按钮的卡改 2–3 次后回调失效」（关键坑 11）。
- **回退安全**：若租户/客户端拒收复选框卡，发送失败后**自动重试一次「只放序号」的单选卡**，问题不会因为控件不支持而丢失（新用例覆盖）。
- **点选即冻结 + 两个出口都以「旧卡变灰 + 发新卡」收尾**（操作者 2026-10-07 第二轮要求）：点一行后**立刻**把问题卡改成无交互的灰卡（`⏳ 已选择 **标签**，请在下方确认卡上确认或返回。`，行与按钮全部移除）；然后 ① 按「✅ 确认提交」→ **结果作为一张新卡发出**（已选态 ✅/⬜），原问题卡变灰「本题已提交，结果见下方新发的卡片」；② 按「↩️ 返回」→ 原问题卡变灰「已作废」，**新发一张可交互的同一张问题卡**。两条出口的终态一致：**问题卡永远不再复用**。结果卡发不出去时回退为「直接把结果写进问题卡」（否则结果无处可见）；跳过 / 自定义回答 / 多选题提交仍是单次交互，保持原地结算。
- **可点行必须防误触（操作者 2026-10-07 要求）**：整行点击的命中面积大，点错了答案就错了。现在点选一行只**弹确认卡**（`📋 确认提交`：显示将要提交的选项 + 描述，按钮「✅ 确认提交」/「↩️ 返回」），只有「确认提交」才结算；「返回」把确认卡与那张问题卡**一并改成灰卡**，并**另发一张可交互的问题卡**（首版写的是「返回后原问题卡还能继续选」，真机验收证否：被点过的可点行不再投递回调，见下方 15:37 那段与关键坑 55）。确认卡带按钮 ⇒ **最多只写一次**：换选另一个选项时**发新卡并退休旧卡**（不就地改），因此不碰坑 11。取消/被 WebUI 抢先/Turn 中断时，确认卡也会被一并退休（问题卡与确认卡各写一次）。**确认卡发送失败不能变成死路**：此时直接按原选择提交并留 warning（问题不会卡住）。跳过与自定义回答不受影响（它们本来就不是「一下即生效」的误触路径）。
- 顺带修掉：卡片里的「自定义回答」提示 / 占位 / 按钮 / 跳过按钮此前**硬编码中文**，`i18n.ts` 里的键早就存在却没接上，现按当前语言渲染。
- **确认卡文案与实现对齐**（2026-10-07 复审文档时发现）：确认卡上写的还是首版口径「点错了就按『返回』——问题卡片仍然可以继续选别的」/「已返回。问题卡片仍然可以作答」，而「返回」的实际行为是**作废这张卡 + 另发一张新的问题卡**（下面 15:37 那段就是它被迫改的原因）⇒ 改成「这张卡会作废，并另发一张新的问题卡给你重选」/「已返回。这张确认卡已作废，请在下方新发的问题卡上继续作答」，英文同步（`questionConfirmNote` / `questionConfirmBacked`）。

**探针发现（已固化为关键坑 54）**：`cardkit.card.create` **容忍未知字段**（只有伪造 tag 才会被拒），所以它证明不了字段名；而 `im.v1.message.create` **严格校验**——给 `checker` 塞 `options` 直接被拒（`200621 unknown property`），且**被拒的卡不会发出去**，于是「真发一次」成了**免费的字段探针**。实测结论：`checker` 是**单个复选框**（`text` + `checked`，**没有 `options` 字段**），多选 = 每个选项一个 checker（`name` 各异），回调形状 `form_value = {"c1":true,…}`。

**验证**：`npm run typecheck` 0 error；**840 tests / 47 files 全绿**（`tests/feishu-questions.spec.ts` 由 11 例增到 22 例：选项整行可点且无按钮、结算卡带描述、8 个选项全渲染（旧上限外）、多选 = 每项一个 `checker` + 一次提交、未勾选不结算 + 列表形状容错、复选框卡被拒时回退单选、返回时**重发新问题卡**、重复点同一项忽略、确认卡发不出去时直接提交、别处答完后退休确认卡、自定义回答 i18n 接线）；`npm run build` 产出 `lib/index.js`。**多选控件真机验证（2026-10-07 14:14）**：先经 `cardkit` 探针确认 tag 存在（伪造 tag 对照被拒），再向操作者发一张三复选框试验卡，勾选三项提交后 journal 读回 `[q] probe=checker form_value={"c1":true,"c2":true,"c3":true}` ⇒ 复选框**渲染成功**且**每项只带回一个布尔**，与实现的解析口径一致。**真机端到端验证（2026-10-07 14:29–14:30，重启后）**：在飞书里真发一张 **8 个长选项**（每项都带描述，标签 20–30 字）的单选卡 + 一张 **5 选项多选卡** —— ① 正文 8 条「序号 + 标签 · 描述」与 **8 个序号按钮**全部渲染（那一轮还是「序号按钮」；15:37 的确认卡验收才把它换成整行可点），操作者点第 3 项，答案按 label 正确结算（`O3 补 produced 交付物`），即第 7、8 个选项**不再被截断**；② 多选卡勾 3 项后**一次提交**，journal 读回 `[q] multi-submit form_value={"opt_0":true,"opt_1":true,"opt_2":false,"opt_3":true,"opt_4":false}`，工具侧收到 3 个 label ⇒ 复选框卡走的是**主路径**、没有触发单选回退；③ 操作者确认「描述都显示了 / 序号按钮点下去是那一项 / 多选提交顺手」三项到位。**确认卡真机验收（2026-10-07 15:37–15:38，重启后）踩到一个真 bug，已修**：操作者点第一行 → journal 出现 `value={"selected":["照搬 WebUI 的 produced 口径：…"],"type":"answer-open"}`（行可点、长标签原样带回）→ **另发了一张确认卡**（回调来自新的 message id）→ 按「↩️ 返回」→ **再点选项行就没有任何回调了**（`[card]` 那行日志是无条件打的，`src/index.ts:557`：这段时间一条都没有），**而同一张卡上的「⏭️ 跳过本题」按钮照样能回调**。⇒ 判定为**飞书客户端侧的行为**：**一张卡上的 `interactive_container` 行一旦被点过一次，这张卡后续的行点击不再投递回调**（普通 `button` 不受影响）。修法：①「↩️ 返回」不再只是清状态，而是**重发一张全新的问题卡**，并把用过的那张改成灰卡（「已作废…请使用下方新发的同一张问题卡」）；② 所有回调**按 `evt.messageId` 认卡**——确认卡的回调只认当前确认卡、其余只认当前问题卡，**旧卡上的点击一律忽略**（否则旧卡能再开一张确认卡）。⇒ 修复后二轮真机验收通过（2026-10-07 15:44–15:46）：4 次回调分别来自 **4 个不同的 message id** —— ① `answer-open`（原问题卡）→ ② `answer-back`（确认卡）→ ③ **`answer-open`（「返回」后新发的那张问题卡）**←这一步就是原先丢回调的地方，现在通了 → ④ `answer-confirm`（新的确认卡，**「✅ 确认提交」此前从未真机点过，这次也通了**），工具侧收到所选 label。三条路径（行可点 / 返回重发新卡后仍可点 / 确认提交）全部真机通过。注意：卡片正文**读不回来**（`im.v1.message.get` 只回「请升级至最新版本客户端」），这类结论只能靠回调日志 + 使用者目视（关键坑 26）。**生效需要重启 dsh。**

**明确没做**：`plan-review` 意图不渲染（上游只有接收端、没有发送端，模型造不出来，等上游）；选项数照旧不设自造上限，真撞到卡片元素预算时按步骤卡相位那套处理。

**English**: The question card had three rendering defects, all fixable without waiting for upstream, which already ships `AskUserQuestionOption.description` and `AskUserQuestionItem.multiSelect` on the request event: the option descriptions were never read (the body only carried header/question/detail and every option became a button labelled with its own text), options past the sixth were dropped by a self-invented `slice(0, 6)`, and a multi-select question could only ever return one label (`multiSelect` merely changed the button colour). Each single-select option is now a **full-width tappable row** (the same `interactive_container` as the workspace picker and the deliverable list: the label and its description live in the row and there are **no option buttons** at all), and one tap does **not** settle the answer — it freezes that card into a button-less grey card and posts a **confirmation card** (`✅ Submit` / `↩️ Back`). Submit posts the **result as a new card** and greys the old one; Back greys the spent card and **posts a fresh question card**, because the Feishu client consumes a tapped `interactive_container` row and that card then never delivers further row taps (key pitfall 55) — so callbacks are matched by `evt.messageId` and taps on a superseded card are ignored. Settled cards keep the descriptions and mark the picked rows with `✅`/`⬜`, the six-option cap is gone, and a multi-select question renders one `checker` checkbox per option in a form plus a single Submit — **one submission carries every check** (`form_value = {"opt_0":true,…}`) with no card re-render at all, sidestepping the callback death after 2–3 in-place updates (key pitfall 11). If a tenant or client rejects the checkbox card, the send retries once as a single-pick index card so the question is never lost, and the custom-answer controls are finally translated instead of hardcoded Chinese. The probe finding behind the shape is now key pitfall 54: `cardkit.card.create` **tolerates unknown fields** (it only rejects made-up tags), while `im.v1.message.create` **validates them** — a `checker` with an `options` field is refused with `200621 unknown property`, and a refused card **is never posted**, which makes a real send a free field-name oracle. `checker` is a single checkbox (`text` + `checked`, no `options`), so multi-select means one checker per option, and the live tap returned `form_value = {"c1":true,"c2":true,"c3":true}`. Verified with typecheck clean, 840 tests across 47 files green (11 new in that spec), and a rebuilt `lib/index.js`; a restart is required.

### 新增：`present` 交付物按类型投递——文档自动发、其余确认后发、媒体卡内内联（O25，`src/deliver-files.ts`（新）/ `src/feishu-deliver.ts`（新）/ `src/feishu-send-file.ts` / `src/channel.ts` / `src/config.ts` / `src/client/` / `src/i18n.ts`，2026-10-07）



原来 `present` 只做了一件事：把路径列成 Turn Complete 卡上的一行。清单本身没错，但**清单就是终点**——真机扫过的 13 次 `present` 里只有 1 次真正送达（那一次还是模型自己额外调了 `feishu_send_file`），而卡片根本没有文件组件，`.md` / `.csv` / `.zip` 这类文件在卡上**无处可放**（关键坑 42），于是那行永远是「点不动的路径」。本次按操作者 2026-10-07 拍板的四条口径补齐投递：

- **媒体（图片 / 视频 / 音频）**：**卡内内联**（复用既有 `card-images.ts` 水合器，不额外发消息），但行上**写出文件名**——内联图片的 alt 只是悬停提示，不写名字就看不出收到的是哪个文件；引用仍写成 `[预览](路径)` 交给水合器上传。
- **文档白名单**（`pdf` / `doc` / `docx` / `ppt` / `pptx` / `xls` / `xlsx`）：不超过新设置项 **`deliverDocMaxMb`**（1–30，默认 30 = 飞书文件接口硬顶）就**自动发成原生文件消息**，行尾标 `自动投递`——**故意不写「已发送」**，因为这一行在推送之前就已渲染好，失败另有文字提示。**单轮最多自动发 8 个**（`DELIVER_AUTO_CAP`）——聊天消息撤不回，超出的文档与其余文件一样变成可点行，由操作者点。
- **其余文件**（源码、`.md`、`.csv`、压缩包……）与**超限文档**：交付清单里变成**可点行**（`interactive_container`，即工作区选择面板那种整行可点样式），点一下弹**确认卡**，只有按下「📤 发送」才真正投递。这是操作者的要求（聊天消息撤不回），也是本次唯一新增的交互。
- **超过飞书 30MB / 文件已不存在 / 落在会话工作区外**：不给按钮，行内直接写原因——一个点了没反应的按钮比没有按钮更糟。

实现要点（安全与有界是硬要求）：

- **回调里绝不放路径**。[`src/feishu-deliver.ts`](<https://github.com/Starxer/chatterbox4dsh/blob/main/src/feishu-deliver.ts>) 为每个可点行发一个**不透明 token**（`randomUUID`），登记「会话 / 聊天 / 工作区 real root / real 绝对路径 / 大小 / 描述 / 时间戳」；token **30 分钟过期、最多 200 个**，每次点击都**重新校验**（文件仍在、是普通文件、非空、≤30MB、`realpath` 仍在工作区内）——卡片发出后把文件换成指向工作区外的符号链接，点击一样会被拒。
- **自动发送天然有界且去重**：走的是从 `feishu_send_file` 抽出来的同一个 `sendWorkspaceFile`（`src/feishu-send-file.ts`），**每次发送都套 120s 上限**（SDK 的 HTTP client `timeout: 0`，此前工具路径其实没有上限——顺手补上关键坑 29 的这处缺口）；`src/deliver-files.ts` 记「本会话 10 分钟内已发过这个路径」，所以模型已经显式 `feishu_send_file` 过的文件不会因为 `present` 再发一遍。失败只发一条文字说明，不抛错（确认卡回调抛错会杀进程，见 `card-dispatch.ts`）。
- **清单与投递不会被「没有步骤卡」那条路径吃掉**：`channel.ts` 现在在发卡**前**规划交付物，把行的渲染交给新模块；没有步骤卡承载正文的回退分支**只在真的有交付物时**补发 Turn Complete 卡（顺带补上 O3 里「回退分支不带 `turnStats`」的缺口）。
- **确认卡只被改一次**（点「发送」/「取消」后结算），Turn Complete 卡本身**只发不改**，因此不碰「带按钮的卡就地更新 2–3 次后回调失效」（关键坑 11）；确认卡与随后的文件消息一律用**这张卡自己的话题**（硬规则 3 / 关键坑 31）——两层保证：规划时就把话题存进 token，同时 `channel.ts` 把交付卡的 message id **登记进 `card-topics`**（新增 `noteCardTopic` 接线），所以点击**不再依赖**「按群最近使用」的兜底（评审发现的缺口：这张卡此前从没登记过，多话题群里会把确认卡与文件发进另一个话题）。同一轮评审还顺手补了两个会在自动路径上咬人的旧隐患：**封面帧上传**（`im.v1.image.create`）此前没有超时上限；内联失败回退成文件消息时，若失败原因正是**我们自己的 120s 超时**则不再回退（超时不是拒绝，回退会把同一个文件发两次）。
- 新设置项落在 WebUI 插件设置页（`deliverDocMaxMb`，中英双语说明），`.volatile()` 热生效不重启。

**明确没做的**：① WebUI 触发的轮次**仍然没有任何交付卡**（完整卡只在飞书入站那条链路上发，O3 的剩余部分），本次只覆盖飞书触发的轮次；② **提示词层未动**——`ui-deliverables` 那条全局 system prompt 仍会让模型以为「已经交付了」（关键坑 52 / O25 的 C 方案），文档类现在至少会真的送达，但模型的行为没有被纠正；③ 清单仍最多显示 10 行（超出只计数），第 11 行起的文件不会自动投递也不会给按钮；④ 交付清单**有意不去重**（同一文件可能既内联又作为文件消息出现一次）。

**验证**：`npm run typecheck` 0 error；**829 tests / 47 files 全绿**（新增 42 例：`tests/feishu-deliver.spec.ts` 31 例覆盖分类 / 规划 / 自动投递上限 / 渲染 / 自动投递 / 去重 / 失败通知 / 点击确认 / 取消 / 串聊拒绝 / 文件消失 / 符号链接逃逸 / 过期与淘汰 token / 计划期话题优先 / 双击只发一次 / dispose；另加 `channel.ts` 接线 4 例、footer 渲染与媒体水合 2 例、配置与设置页钳制/一致性 3 例、共享发送器超时与工具记账 2 例）；`npm run build` 产出 `lib/index.js` + `client/client.js`；两张新卡形态另经**真机 `cardkit.card.create` 探针**验证（`code=0`，只建实体不发消息）。**生效需要重启 dsh**。

**真机验证（2026-10-07 13:08–13:23，重启后）**：一轮真实对话里用 `present` 声明三份探针文件（PDF / PNG / Markdown），再用 `im.v1.message.list` **回读聊天**核对：① 13:09:02 的 Turn Complete 卡**第一个元素就是 `img`** ⇒ `still.png` **卡内内联**（媒体分支，且行上写了文件名）；② 13:09:03 收到 **`file` 消息 `report.pdf`** ⇒ 文档分支**自动送达、无需任何点击**；③ 13:22:58 点击 `notes.md` 那一行（回调载荷实测只有 `{"p":"deliver-open","token":"…uuid…"}`，**不含路径**）→ 13:22:59 弹出 **「📤 文件投递」确认卡** → 13:23:03 按「📤 发送」→ 13:23:04 收到 **`file` 消息 `notes.md`**。三条分支（媒体内联 / 文档自动 / 其他确认）**全部真机通过**；客户端侧新设置项需刷新页面后可见（client bundle 已重建）。

**English**: `present` used to end at a line on the Turn Complete card, and that line cannot be tapped — a card has no file component (key pitfall 42), so 12 of 13 real `present` calls delivered nothing. Per the operator's 2026-10-07 decisions, delivery now splits three ways: **media** stays inline in the card via the existing hydrator (with the FILE NAME written out, since an inlined picture's alt text is only a tooltip); **office documents** (`pdf`/`doc`/`docx`/`ppt`/`pptx`/`xls`/`xlsx`) under the new `deliverDocMaxMb` setting (1–30 MB, default 30 = Feishu's file ceiling) are pushed as native file messages by themselves (at most **8 per turn**, `DELIVER_AUTO_CAP`) and labelled `auto-delivery` — deliberately not "sent", because the row is rendered before the push and a failure reports itself separately; **everything else** — and any document over the setting — becomes a tappable row (`interactive_container`, the workspace picker's whole-row shape) that opens a confirmation card, where only its Send button delivers. Files over 30 MB, missing files and paths outside the session workspace get an explanatory row instead of a dead button. A callback never carries a path: each row carries an opaque token (30-minute TTL, 200-entry cap) whose entry is re-validated on every tap — still present, a regular non-empty file, ≤30 MB, and still inside the workspace on its REAL path, so a symlink swapped in after the card was built is refused. Auto-delivery reuses the same `sendWorkspaceFile` the tool now uses, every send is bounded at 120 s (the old tool path was unbounded — a latent pitfall 29 hole), and `deliver-files.ts` suppresses a file the model already sent with `feishu_send_file` in the same session. The fallback reply path (no step card carried the text) now also posts the footer, but only when there really are deliverables. Confirmation cards settle with one update; the Turn Complete card is never edited, so pitfall 11's callback death does not apply, and both the confirmation and the file message resolve their topic from that card's own topic (pitfall 31) — the plan stores it in each token AND `channel.ts` now registers the delivery card's message id in `card-topics` via a new `noteCardTopic` hook, so the chat-level "most recent topic" guess is no longer relied on (this card had never been registered, which would have sent the confirmation and the file into another topic of a multi-topic group). The same review closed two older hazards on the automatic path: the cover-frame upload (`im.v1.image.create`) had no timeout, and an inline-failure fallback no longer runs when the failure was our own 120 s timeout (a timeout is not a rejection — retrying as a file would deliver the same file twice). Not done: WebUI-triggered turns still get no delivery card at all, and the global `ui-deliverables` prompt that tells the model `present` already delivered is untouched (pitfall 52). Verified with a clean typecheck, **829 tests in 47 files** (31 deliver-module cases plus 11 elsewhere), a production build, and a live `cardkit.card.create` probe of both new card shapes (`code=0`, entities only — no messages sent); a dsh restart is required for it to take effect. **Live verification (2026-10-07 13:08–13:23, after the restart)**: one real turn declared three probe files (PDF / PNG / Markdown) with `present`, and reading the chat back through `im.v1.message.list` confirmed all three branches — the Turn Complete card at 13:09:02 leads with an `img` element (the PNG inlined, with its file name written on the row), `report.pdf` arrived as a `file` message at 13:09:03 **with no tap at all**, and tapping the `notes.md` row (whose callback payload carried only `{"p":"deliver-open","token":"<uuid>"}` — no path) opened the confirmation card at 13:22:59, whose Send button delivered `notes.md` at 13:23:04. The new setting needs a page refresh to show up, since the client bundle was rebuilt.

### 文档：README / 设计文档按 rc.2 与已上线能力刷新（2026-10-02，零代码改动）

升级之后做的一次**文档体检**，找出并修掉三处已经过时的说法（都不涉及代码）：

- 🔴 **安装要求写错了整整一个大版本线**：README 仍写「要求 DSH `0.1.5-alpha.1` 或更高（同一 `0.1.5` 预发布线）」，而插件实际的 peer 范围早已是 **`^0.2.0-rc.1`**。更糟的是 DSH 0.1.7 起有**版本闸门**（peer 不满足就静默跳过加载），照着旧说明装会直接装不上。已改成「要求 DSH `0.2.0-rc.1` 或更高（同一 `0.2.0` 预发布线，已在 `0.2.0-rc.2` 实测）」，并说明同一 `0.2.0` 线内升 `rc.2` 无需改动。
- 🔴 **已上线的能力在 README 里查不到**：4 档工作展示（`transcriptView`，含「开关只能减不能加」的合成规则）、可折叠的思考面板与压缩摘要、**上下文注入提示行**、**压缩卡**（自动压缩与 `/compact` 都会发）——README 的能力表、`/display` 命令行、配置项说明都还是这批能力之前的样子（`/display` 只写了四个布尔开关，压缩那段还写着「本插件不订阅 compaction」）。中英双语表都已补齐，并新增 `transcriptView` 配置项说明。
- ⚠️ **一处会让人以为卡上有数的说法**：README 两处写「reasoning 标题带思考耗时与**思考 token**」。思考 token 取不到（见上一条结论），已改成只写耗时并指向原因。
- ℹ️ `docs/transcript-parity-design.md` 的基线从 `0.2.0-rc.1`（`4878cdabd8`）刷新到 `0.2.0-rc.2`（`639ed01539`）：核实 `packages/llm/llm/src/message.ts` 在两版之间**零改动**（`MessageSourceMap` 仍在第 110 行），状态行从「§3 待拍板、尚未动代码」改为「三件事都已实现」，并在「已实现」表里补上折叠可见性那一项。**顺带查出一件新事**：rc.2 给 `MessageSourceMap` 加了第 29 个声明者 —— `user-questions` 的 `user-question-reply`（timed 问答的迟到答案），已记为坑 50 与 TODO；本部署 `Config.mode` 仍是 `legacy`，所以它还从未在真机上出现。

**English**: documentation-only pass after the rc.2 upgrade. The README's install requirement still named DSH `0.1.5-alpha.1` while the plugin's peer range has been `^0.2.0-rc.1` for a while — and since DSH 0.1.7 a mismatched peer range is silently skipped at load, so following the old line could not have worked. It now states DSH `0.2.0-rc.1`+ on the `0.2.0` prerelease line (verified on `0.2.0-rc.2`). The feature tables, the `/display` row and the configuration table now document what actually shipped: the four work-detail levels (with the rule that the old switches can only subtract), the folded reasoning panel and compaction summary, the context-injection notice line, and the compaction card. Two claims that reasoning tokens are shown were corrected — they are not obtainable. The parity design doc's baseline moved to `0.2.0-rc.2` and its status line now says the three gaps are closed; that review also surfaced DSH rc.2 adding a 29th `MessageSourceMap` producer (`user-question-reply`, the late-reply injection of timed questions), recorded as key pitfall 50 and a TODO — unreachable on this deployment because `Config.mode` is still `legacy`.

### 文档：跨平台兼容性审计入档（2026-10-05，零代码改动）

有人问「我们这个插件是否跨平台兼容」，于是做了一次**只读的跨平台审计**，结论与三处文档更新（**没有改任何 `src/` 或 `client/` 代码，因此不重建、不重启**）：

- ✅ **构造上跨平台，证据是硬的**：`src/` 里 `process.platform` 出现 **0 次**；没有 `/proc`、`/etc`、systemctl、`chmod`、`process.kill`、信号等 POSIX-only 调用；**没有硬编码的平台绝对路径**；只用了 `node:os`（`homedir`/`tmpdir`）、`node:path`、`node:fs/promises`、`node:child_process`（**仅**用于按裸名调 ffmpeg / ffprobe）。4 个运行时依赖全是纯 JS，无原生模块、无 install script、无 `os`/`cpu`/`engines` 约束；本包 `package.json` **也没有** `os`/`cpu`/`engines` ⇒ 任何平台都装得上。依赖树里 76 个平台限定包**全部是 `optional`**（esbuild / rolldown / rollup / node-addon），由 npm 按平台自选，且都在构建期。
- ✅ **Windows 意识早就在代码里**，不是这次推断的：`pwsh` 与 `bash` 归一到同一个摘要变体（[`src/feishu-streaming.ts`](<https://github.com/Starxer/chatterbox4dsh/blob/main/src/feishu-streaming.ts>) 与 [`src/feishu-jobs.ts`](<https://github.com/Starxer/chatterbox4dsh/blob/main/src/feishu-jobs.ts>) 各有一处）、`~` 展开同时接受 `~/` 与 `~\`、vitest 配置用 `fileURLToPath(new URL(...))` 而非 `__dirname`。
- ⚠️ **但「构造兼容」不等于「验证过」**：完整链路（真机卡片渲染、媒体转码、宿主联调）**只在 Linux x64 跑过一次**。新增的 README「平台支持 / Platform support」一节把这句话写在了最显眼处，并按中英双语说明 **实测只有 Linux**、ffmpeg 是**可选**外部依赖（缺失只影响封面与音频转码，媒体引用退化为路径文字）。
- 🔴 **记一条待修（TODO O23）**：「聊天 → 会话」绑定表的路径是自己手拼的 `` `${homedir()}/.dsh` ``（[`src/index.ts`](<https://github.com/Starxer/chatterbox4dsh/blob/main/src/index.ts>)），**没问宿主**。当前口径与上游 `resolveDshHome` 一致，**所以现在不是 bug**；但宿主已经把 `dshHomePath` 服务 provide 出来了，上游一旦改口径就会**静默写到另一个目录** ⇒ 重启后聊天退回默认会话，症状与 O13 一样却查不到原因。**未动代码**，等拍板。
- ⚪ **一个 Windows 上的已知退化**（失败方向安全，不会漏发工作区外文件）：工作区包含判断是路径前缀比较，Windows 的大小写不敏感与 8.3 短名可能让工作区**内**的媒体判成区外、只留路径文字。
- 📋 **验证状态本身进 TODO（H5）**：别的平台跑一遍 `typecheck` + `test` 只能证明「装得上、测得过」，证不了卡片渲染；要真的算「支持」得在 macOS / Windows 上各起一次冷启动 + 一轮真实对话。

**English**: a read-only cross-platform audit, prompted by the question of whether this plugin is cross-platform. `src/` contains **zero** `process.platform` branches, no POSIX-only calls, no hardcoded platform paths, and all four runtime dependencies are pure JavaScript with no `os`/`cpu`/`engines` constraints (the 76 platform-constrained packages in the tree are all `optional` build-time entries npm picks per platform). Windows awareness was already in the code rather than inferred: `pwsh` and `bash` normalize to the same summary variant, `~` expansion accepts both separators, and the vitest config resolves paths with `fileURLToPath(new URL(...))`. But "compatible by construction" is not "verified": the full path has only ever run on Linux x64, and the new README **Platform support** section now says so in both languages, also recording that ffmpeg is an *optional* external dependency. Two findings became TODOs — the chat→session binding path is hand-assembled instead of asking the host's `dshHomePath` service (not a bug today, since the resolution currently matches upstream, but a silent-divergence risk), and the fact that no non-Linux platform has been verified at all. No `src/` or `client/` code changed, so nothing was rebuilt and dsh was not restarted.

### 文档：`present` 交付缺口入档（2026-10-06，零代码改动）

有人问「present 工具，是不是我们插件没实现兼容」，于是把这条从头核了一遍。结论是**部分兼容，而且缺口恰好落在 `present` 真正被用的那一类文件上**（记入 TODO O25 + 关键坑 52，**没有改任何 `src/`，不需要 build / 重启**）：

- ✅ **事件层是接了的**：订阅 `deliverables/presented`，按 path 去重收集（单轮上限 16），渲染成 Turn Complete 卡第一个元素 `📦 交付文件（N）`（≤6 条 + 「另 N 个」）。
- ✅ **媒体类交付真能到用户手里**：`png` / `mp4` / `ogg` 的条目走既有 hydrator 真上传、在卡内内联。
- ❌ **文档类交付只落到一行点不动的纯文本**：`docx` / `xlsx` / `pdf` / `zip` / `md` / `csv` / `ts` 会被 `linkFallback()` 降级成 `描述 · \`path\``。根因是卡片能力边界（卡片没有文件/附件组件，只能走原生文件消息），**不是渲染 bug**。
- ❌ **提示词层我们零干预，模型被误导**：WebUI 的 `ui-deliverables` 在 host 半注册了一条**全局** system prompt（「Each presented file adds a card below the reply, with preview and native-open actions」），**不区分客户端**，飞书会话同样收到；而飞书既没有 `native-open`（那是 WebUI 的宿主桌面路由）也没有文档预览 ⇒ 模型以为已经交付了。
- 📊 **真机数据（3 个飞书会话 / 444 轮）**：`present` 调用 **13 次**，其中**只有 1 次**真正送达（那一轮模型自己额外调了 `feishu_send_file`）；13 次全是非媒体（`.md`/`.sh`/`.csv`/`.tsx`/`.ts`），媒体 **0 次**。
- 🧭 **三个候选修法（当时建议「卡片加『发送文件』按钮 + 给飞书会话注入一段说明」，两者都没做）**：卡片按钮（路径须校验「本会话本轮声明过 + 在工作区内」）、收到事件后自动推送（有重复/刷屏与排序风险）、或只注入一段提示让模型改用 `feishu_send_file`。

**English**: a documentation-only record of the `present` (deliverables) compatibility review, prompted by the question of whether the plugin is compatible with DSH's `present` tool. The event is consumed and rendered on the Turn Complete card, and media deliverables (image/video/audio) are genuinely uploaded and inlined; but every non-media deliverable — the exact file types `present` is actually used for — degrades to an inert `description · \`path\`` text line, because Feishu cards have no attachment component. Worse, the WebUI's `ui-deliverables` host half registers a **global** system-prompt section promising "a card below the reply, with preview and native-open actions", which reaches Feishu sessions too and is not corrected anywhere in this plugin. A scan of three Feishu sessions (444 turns) found 13 `present` calls, exactly one of which reached the user (that turn also called `feishu_send_file` explicitly), and all 13 were non-media. Three candidate fixes were identified; the operator chose to record the finding for now. Recorded as TODO O25 and pitfall 52; no `src/` or `client/` code changed.

### DSH 适配：0.2.0-rc.1 → 0.2.0-rc.2（2026-10-02，插件零必改）

> 本跳 **187 commits / 1022 文件、同一 `0.2.0` tuple、零包增删**，是 rc.1 以来以**桌面端/客户端**为主的小版本。完整逐符号/逐事件核查、三轨彩排、切换与实测见本机 `notes/upgrade-0.2.0-rc.2.md`。

- ✅ **插件零必改**：被 import 的 18 个宿主包 + 客户端 5 个包导出**零删除**，插件用到的 **30 个事件名逐个仍在**。
- ✅ **依赖范围有意保持在 `^0.2.0-rc.1`**（同 tuple 覆盖 rc.2，semver 与运行时 peer 闸门都实测通过）；升到 `^0.2.0-rc.2` 反而会让**回滚到 rc.1 被闸门拒**。只把 `package-lock.json` 刷新到 rc.2（提交 `3d009d5`，零源码改动、产物逐字节一致），使本地 typecheck / **787 用例 / 46 文件**跑在真正运行的那版上。
- ⚠️ 两个有源码改动的相关包：`user-questions` 新增**实验性异步问答**（`tool-ask-user` 行 `Config.mode` 默认 `'legacy'` ⇒ 本部署行为不变）；`llm-pi-ai` 升到 **pi-ai 0.87.1**（compat 字段有增删，本部署用到的 `forceAdaptiveThinking`/`reasoningEfforts` 均不受影响，冷启动彩排已验证补丁整体解析通过）。
- ✅ **先彩排后切换、三轨全绿**（宿主构建 / 插件全新装 787 用例 / 真实补丁隔离 `DSH_HOME` 冷启动且 0 peer denial）；**正式切换一次跑通**：`TARGET_OK=1 PLUGIN_OK=1 ROLLED_BACK=0`，`NRestarts=0`，session map 与停服前逐项一致，journal 无 error、**peer denial 0**。
- ⚠️ 如实记录一次**与升级无关的瞬时网络抖动**（`20:11` 两次到飞书的 `ECONNRESET`，插件重试后送达，此后 0 条 `sdk error`）——非 rc.2 回归。

### 结论（无代码改动）：推理面板的 `· N tokens` 为什么永远不出现（2026-09-29）

使用者问「思考块还是获取不了 token 数目吗」。答案是**拿不到，而且不是插件的 bug**，所以这一条**不改代码**（`renderStepCard` 里「有 `usage.reasoningTokens` 就显示」的分支保留，作为等上游的出口）。三环取证：

1. **最上游就不给**：本部署飞书会话跑 MiniMax-M3.1-Flash-Preview（pi-ai 的 anthropic-messages 协议，`https://api.minimaxi.com/anthropic`）。直连原始接口（返回体里确实有 `type:"thinking"` 块），`usage` 只有 `input_tokens` / `output_tokens` / `cache_creation_input_tokens` / `cache_read_input_tokens` —— **没有思考明细**，思考被算进 `output_tokens`。
2. **pi-ai 只给部分协议填 `usage.reasoning`**：`@earendil-works/pi-ai@0.85.1` 的 `Usage.reasoning` 只在 `openai-completions` / `openai-responses` / `google-vertex` / `google-generative-ai` 里赋值，**anthropic-messages 不填**。
3. **DSH 的适配层也不映射**：`packages/llm/llm-pi-ai/src/stream.ts` 的 `mapUsage()` 与 `packages/llm/llm-deepseek/src/translate.ts` 的 `updateUsage()` 都只带 input/output/cache/total —— 全仓库 `grep -rn "reasoningTokens:" packages apps`（排除测试）**没有任何生产者**；最近 7 天 12 个会话日志里 `"reasoningTokens"` 命中 **0** 次。

⇒ 卡片上那个 `· N tokens` 是**永不执行**的「等上游」代码；真机读回同一张卡也确认 header 只有耗时（`💬 **推理** · 1.3s（▸ 已折叠 · 点击展开）`）。

**曾评估、未采用**：显示估算值 `≈ N tokens`。实测标定（直连 MiniMax，比较 `output_tokens` 与 thinking 文本长度）显示字符/token 在 **2.5–4.3** 之间浮动（短链路固定开销占比大），误差约 ±40%；且**中文提问时 thinking 文本常常是英文**，「中文 1 字≈1 token」的直觉不成立。使用者最终选择**保持现状**，所以既不做估算、也不把 `output_tokens` 当思考量（那里面还含正文与工具调用）。**排查口诀**：要显示某个用量字段前，先 `grep -rn "<字段>:" packages apps` 确认**真有人生产**它。

**English**: no code change — the reasoning header's `· N tokens` can never appear, and it is not a plugin bug. (1) The provider does not report it: a raw call to the MiniMax Anthropic endpoint this deployment uses (the response really does carry `type:"thinking"` blocks) returns `usage` with only `input_tokens` / `output_tokens` / `cache_creation_input_tokens` / `cache_read_input_tokens`. (2) pi-ai fills `Usage.reasoning` only for its `openai-completions`, `openai-responses`, `google-vertex` and `google-generative-ai` APIs, not for `anthropic-messages`. (3) DSH's adapters do not map it either (`mapUsage()` in the pi-ai adapter, `updateUsage()` in the DeepSeek one), and a repository-wide grep finds **no producer** of `reasoningTokens` outside tests; 12 session logs from the last week contain zero occurrences. The branch therefore stays as a dormant "waiting on upstream" path. An estimated `≈ N tokens` was evaluated and rejected: calibration against the real API put the ratio at 2.5–4.3 chars/token (±40%), and MiniMax's thinking text is frequently English even for Chinese prompts. Rule of thumb recorded for next time: before displaying a usage field, grep for its producer.

### 修复：折叠面板现在一眼能看出「已折叠」（`src/card-fold.ts`（新）/ `src/feishu-streaming.ts` / `src/feishu-compaction.ts` / `src/i18n.ts`，2026-09-29）

**问题**（使用者原话）：「思考块看不出来是已经折叠的样子。不了解的人不知道这个东西已经折叠了」——压缩卡的摘要面板同理。这是收起态的**结构性**事实：面板收起时只渲染 `header`，而光秃秃的 header 就是一个「小标题」的样子；WebUI 的同类行有 chevron，飞书这张卡什么都没有。

**修法**（两条一起上：一条靠我们说，一条靠客户端画）：

1. **文案**：面板 header 标题结尾统一加 `（▸ 已折叠 · 点击展开）`（英文 ` (▸ Collapsed · click to expand)`）——写成 i18n 函数 `cardFoldTitle(title)`，因为中文不要空格、英文要。这是**唯一客户端丢不掉**的信号。
2. **外观**：面板加 `border: {color:'grey-300', corner_radius:'4px'}`，header 加 `background_color: 'grey-100'`——有边框、有底色的 header 才像「一块可点的东西」，而不是「一行标题」。

推理面板与压缩摘要面板改走同一个 `foldedPanel()`（`src/card-fold.ts`），值只存在一处，不会再各自漂移。

**取证口径（重要，已写进关键坑 48）**：`cardkit.card.create` **静默容忍未知字段**——往 `collapsible_panel.header` 里塞 `bogus_xyz` 照样 `code=0`。所以「建卡成功」**不能**证明字段存在，**只有「某个值被拒」才算**：

| 字段 | 通过 | 被拒 |
|---|---|---|
| `border.color` | 命名色 token（`grey` / `grey-300` / `blue` / `neutral`） | `#DEE0E3`、`rgba(...)` → `11310 collapsible panel border color is invalid` |
| `header.background_color` | 同一套命名色 token（`grey-50`…`grey-300`、`blue`、`yellow`…） | hex / rgba → `11310 … header background color is invalid`；**对象** `{light,dark}` → `10002 expected string for background_color` |
| `border.corner_radius` | `4px` / `8px` / `0px` | `4`、`50%`、`4pt` → `10002 invalid corner radius` |
| `header.padding` | `4px`，或四个值 `4px 8px 4px 8px` | `4px 8px`、`4`、对象 → `10002 invalid panel header padding` |
| `expanded` | `true` / `false` | 字符串 → `10002 bad variable formmat` |
| `header.icon` | `{tag:'standard_icon',…}`（**token 不校验**，乱写也过 ⇒ 不可用） | `{tag:'custom_icon', img_key:'img_v3_…伪造'}` → `200570 card contains invalid image keys` |

端到端再校一遍：把**插件真实渲染出来的**产物——zh/en 各一张步骤卡（折叠推理 + 工具参数/结果 + 页脚）、压缩卡的 summary 与 done 两态——直接打给 `cardkit.card.create`，四张全部 `code=0`（脚本 `~/.dsh/probe-real-fold-cards.py`，渲染走插件的 `vite-node`）——防止「手写探针能过、产物不能过」。完整表与脚本清单见 [`docs/feishu-capabilities.md`](./docs/feishu-capabilities.md) §2.3.2。

**验证**：`npm run typecheck` 0 error；**787 tests / 46 files 全绿**（新增 `tests/card-fold.spec.ts` 5 例，并把「色值只能是命名 token / 半径只能是 px」写进断言，防止以后有人手滑改成 hex）；`npm run build` 通过，`lib/index.js` 已重建（本批不动客户端，`client/client.js` 无 diff）。**真机验证（2026-09-29 02:21:33 重启后）**：读回线上卡片（`im.v1.messages.get?card_msg_content_type=user_card_content`）确认三个字段都到了服务端渲染态——`collapsible_panel expanded=false border={grey-300, 4px} header.background_color=grey-100 title=💬 **推理** · 1.3s（▸ 已折叠 · 点击展开）`；journal 0 条 error / `230020`。

**English**: a folded panel must look folded. A collapsed `collapsible_panel` renders only its header, and a bare header reads as a section title — nothing suggests there is more behind it (the Web UI's equivalent row draws a chevron; this card had nothing). The fix is two-layered: the header title now always ends with `（▸ 已折叠 · 点击展开）` / ` (▸ Collapsed · click to expand)` via an i18n function (`cardFoldTitle`, because CJK takes no space and Latin does), and the panel is drawn as a bordered, tinted block (`border {grey-300, 4px}` + `header.background_color: grey-100`) so the header reads as a control. Both folds (reasoning and compaction summary) now share one `foldedPanel()` builder. The evidence rule matters here and is recorded as key pitfall 48: `cardkit.card.create` **silently tolerates unknown fields** (a `bogus_xyz` inside `header` still returns `code=0`), so a successful create proves nothing — only a *rejected value* does (named colour tokens only: hex/rgba are refused with `11310` and an object-valued `background_color` with `10002`; `corner_radius` is px-only; `header.padding` takes one or four px values). The plugin's real render output for four cards (zh/en step cards, compaction summary and done) was then fed straight to `cardkit.card.create` — all `code=0`. `npm run typecheck` clean, **787 tests across 46 files** green (5 new in `tests/card-fold.spec.ts`, which also pins the probed value constraints), `npm run build` rebuilt `lib/index.js` with no client diff. Live check after the 02:21:33 restart: reading a real card back (`im.v1.messages.get?card_msg_content_type=user_card_content`) shows `collapsible_panel expanded=false border={grey-300, 4px} header.background_color=grey-100 title=💬 **推理** · 1.3s（▸ 已折叠 · 点击展开）`, with zero error / `230020` lines in the journal.

**上线与实测（2026-09-23，两次重启）**：

- **上线**：`49df1ba`（L1+L2）+ `0b82880`（L3）于 18:36:14 重启生效（`MainPID` 4193368 → 384812）；`e914bc9`（`cardImages` 设置）于 20:10:45 重启生效（→ 529495）。两次都 `systemctl` active、journal 里**卡片相关的 error / `invalid image keys` / `message handling failed` 均为 0**；产物核对 `lib/index.js` 与 `client/client.js` 都含 `cardImages`。
- **L3 真机端到端（使用者要求"不走 `feishu_send_file`、直接内联"）**：在工作区内造了一张 120×120 蓝白棋盘格 PNG（`notes/inline-probe.png`，297 字节，放在 gitignore 的 `notes/` 下，工作区保持干净），然后**只在回答正文里**写 `![内联探针 · 蓝白棋盘格](notes/inline-probe.png)`：
  - journal：`21:26:01 dsh-feishu: [img] uploaded notes/inline-probe.png → img_v3_0215q_b271840d-…` —— **整个回合只上传一次**（步骤卡期间被 update 多次，命中的是 `path+mtime+size` 缓存），且**没有**任何 `card image … left as text`；
  - **服务端回读**（`im.v1.messages` + `card_msg_content_type=user_card_content`）：最近 20 条卡片里有 **2 张**的正文已经是 `![内联探针 · 蓝白棋盘格](img_v3_0215q_b271840d-…)`，即卡片确实被改写成了真 key，而不是只上传成功；
  - **使用者目视确认**：卡片里直接显示了那张棋盘格图片。⇒ L3 从"相对路径 → 工作区解析 → 上传 → 内联渲染"整条链路成立，全程未调用 `feishu_send_file`。
- **仍未真机触发过的路径**（如实记录）：L2 的"飞书仍拒收 → 剥净重试 → 回退 patch"——L1 已经覆盖了实测到的全部非法形态，重启后 0 次拒收，所以这三步目前只有单测（`tests/card-write.spec.ts` 的 12 例）覆盖，还没有活体样本。

### 新增：四档「工作步骤展示」+ 推理可折叠 + 压缩卡 + 注入提示行（O22 / O5 / O21，`src/display-level.ts`（新）/ `src/injection-notice.ts`（新）/ `src/feishu-compaction.ts`（新）/ `src/feishu-streaming.ts` / `src/config.ts` / `src/commands.ts` / `src/feishu-display.ts` / `src/i18n.ts` / `src/client/`，2026-09-29）

一批四件事，全部围绕「飞书里能看到多少、以及看不到的那两件事」。调研与逐条实测见 [`docs/transcript-parity-design.md`](<https://github.com/Starxer/chatterbox4dsh/blob/main/docs/transcript-parity-design.md>)。

**① 四档显示级别（对齐 WebUI 的 `ui-chat.transcriptView`，O22）**

新增设置项 `transcriptView`：`compact｜standard｜detailed｜verbose`，**默认 `detailed`**，文案与 WebUI 逐字一致（简洁 / 标准 / 详细 / 完全展开）；`/display <档位>` 与 `/display` 卡片顶部四个按钮都能切换，WebUI 设置页也新增同名下拉框。历史写法 `normal` / `expanded` 一律**按 `detailed` 读**（0.2.0 自己的读法），非法值也退回默认。

- 档位**只改渲染轴**，不比对枚举：`compact` = 推理不显示 + 工具只报计数；`standard` = 推理首行 + 每个工具一行摘要（无参数、无结果）；`detailed` = 推理 200 字折叠 + 参数 + 结果（**与加档位之前完全相同**）；`verbose` = 推理全文 + 参数/结果放宽到 4 倍上限。
- **档位是基线，四个老开关只能「减」不能「加」**（用 AND 合成）：任何档位下 `showReasoning=false` 都等于「推理 off」，`detailed` 下 `showToolArgs=false` 仍生效。这样升级不会把用户关掉的东西又打开，也不需要再造一个 `custom` 档。
- **飞书侧不做「合并卡片」**：WebUI 的 `foldCompletedTurns` / `stepGrouping` 两轴在飞书没有视觉等价物（一个 step 只能一张卡，关键坑 12），所以 `compact` 只是把卡片缩成状态行，**不合并一轮里的多张卡**——合并会让交付正文归属变得含混。
- 一处诚实说明：`verbose` 的「不截断」是**把上限提到 4 倍**（结果 1500→6000、参数 2000→6000 字符），不是真的无限——卡片 JSON 过 ~30KB 会被整张拒收（关键坑 42），而**被拒收的卡什么都不显示**，所以上界必须留。

**② 推理可折叠（O5，`collapsible_panel` 首次真机使用）**

推理段从「明文代码块 + 开头 200 字」改成**默认收起、点开看全文**的折叠面板：头部就是原来的 `💬 **推理** · 耗时 · tokens`（外加推理时长与思考 token 数），正文在面板里。

- 组件名是 **`collapsible_panel`**（2.0 的名字）；1.0 时代的 `collapsible` 会被服务端以 `10002 not support tag` 拒收——本机文档不可达，这条是用**只建实体、不发送**的 `cardkit.v1.card.create` 探针 + **伪造 tag 对照**实测出来的（见 `docs/feishu-capabilities.md` §2.3.1）。
- **顺带解决了信息损失**：以前砍到 200 字是因为「不折叠会占满屏」；收起来之后 `detailed` 仍给 200 字（与旧观感一致）、`verbose` 给全文。
- 已知小限制：卡片**就地更新会重写整张卡的 JSON**，客户端本地的展开状态可能被重置（一步通常只剩 1–2 次写入）；压缩卡同理。

**③ 压缩卡（O21 第②件）**

以前自动压缩与 `/compact` 在聊天里**完全没有迹象**（插件根本没订阅 `compaction/*`），使用者不知道模型刚丢掉了几百条历史。现在一次压缩是一张可更新卡：

```
🗜️ 正在压缩上下文…            ← compaction/start，grey，写明触发方式（自动 / /compact）
🗜️ 上下文已压缩                ← compaction/summary，green
已折叠 609 条历史记录 · 约 302K tokens · provider/model   ← 详情行在折叠区【之上】
 摘要（▸ 已折叠 · 点击展开）      ← collapsible_panel，expanded:false，正文上限 200 字；灰底+边框（2026-09-29 追加）
⚠️ 上下文压缩失败 + 原因 + 「本次没有产生摘要」  ← compaction/end 带 error 时，red
```

- **不假设「start 之后必有 summary」**：失败路径（`compaction/end.error`）没有摘要；`compaction/prune`（无模型的纯裁剪）整场都没有 `summary` 事件——两者都按实际有的事实渲染，没有正文时明说「这次压缩没有摘要内容」。
- **没有「把完整摘要另发文件」按钮**（使用者已否掉）；摘要超 200 字即截断。
- 写入走同一套 CardKit 实例更新（一次一张、序列递增）；**卡片完全发不出去时退回纯文本**一行（关键坑 40：报告写入失败的东西不能又是卡片）。

**④ 上下文注入提示行（O21 第①件）**

DSH 的上下文注入是持久事件（统一落在 `user/message`，`data.source.kind !== 'user'`），来源是**开放集合**；以前插件只认 `tool-jobs`，其余**全部静默丢弃**，所以「这轮被喂了什么」在飞书完全看不到。现在每条注入在**它所归属的那张 step 卡的正文最前面**加**一行提示**：

- 只显示**元数据**，**绝不显示注入内容**（`content` 是给模型看的，实测 `AGENTS.md` 基线一条 6.2k 字）；
- 例如 `📥 注入上下文 · AGENTS.md（已更新）`、`📥 注入上下文 · 技能目录（12 条）`、`📥 注入上下文 · 插件 @deepseek-ai/dsh-system-prompt`、`🔗 跨会话召回 · …`、`✉️ 会话间消息 · 来自会话 …`、`🤖 子代理已结算 · …`；未知 kind 只报种类，**不 dump 原始字段**（将来的生产者不能借这个通道往卡片上贴任意文本）；
- **`compact-checkpoint` 与 `tool-jobs` 静默**：前者由压缩卡负责，后者已有「本回合由后台任务完成通知触发」标记（关键坑 37），不能重复；
- **位置规则**：注入总是先于它所归属的那次请求落盘（实测 93.0% 落在 `step/start` 之后、`request/header` 之前），所以「插到卡的最前面」既是语义正确、也是「这一次请求确实读到了它」的可视证据；剩下 6.8% 落在 `step/start` **之前**（全是压缩事务里的插件重注入）→ **先进会话级缓冲**，等那个 step 建卡时并入首版（放在 step 状态里会被 `resetStep` 清掉，这正是要缓冲的原因）；提案里「追加到卡片末尾」那一档在持久事件里**实测 0 条**，故不实现。
- 卡片总数**不增加一张**；有注入的 step 一定有卡（`step/start` 的建卡是无条件的，已就地注释）。

**同时改动**：`/display` 文本命令新增档位形式（`/display compact`），`/display` 后不带参数会先报当前档位；`src/commands.ts` 的 `DisplayControl` 增加 `getLevel` / `setLevel`（档位与四个开关写的是同一批 `lark-channel` 配置字段，三个入口永远同源）；WebUI 设置页新增「工作步骤展示」下拉框（`transcriptView`）。

**验证**：`npm run typecheck` 0 error（含 client）；**782 tests / 45 files 全绿**（新增 **51 例**：三个新模块自带 35 例——档位→策略映射与 legacy 读法、注入提示行（**用真机会话日志里的真实 `source` 载荷**逐个核对字段名）、压缩卡渲染与控制器（顺序、序列、话题、纯文本兜底、`stop()` 后不再开卡）；`feishu-streaming.spec.ts` 新增 13 例折叠/档位/注入/压缩接线；`config.spec.ts` 1 例、`client.spec.ts` 2 例）；`npm run build` 通过，`lib/index.js` 与受跟踪的 `client/client.js` 均已重建。另跑了一次**只建实体、不发送**的整卡探针（`~/.dsh/probe-step-card-panel.py`，用例与结果见 [`docs/feishu-capabilities.md`](./docs/feishu-capabilities.md) §2.3.1）：本批产出的**步骤卡**（注入提示行 + 折叠推理面板 + 正文 + 工具参数/结果 + 页脚）与**压缩卡**都被 CardKit 接受（`code=0`），把面板换回 1.0 的 `collapsible` 则被拒（`10002`）——对照组有效。**真机验证（2026-09-29 01:55 重启后）**：按 09-23 那次内联媒体验证用过的同一招读回线上卡片（`im.v1.messages` + **`card_msg_content_type=user_card_content`**；不加这个参数只会拿到降级内容、只有 title 是新的），**一张真实步骤卡同时确认三件事**——`📥 注入上下文 · AGENTS.md（已更新）` 在**正文最前面**且卡内没有注入正文（由一次真实的 `agent-instructions/replace` 注入触发）、推理面板 `collapsible_panel` + **`expanded:false`（默认收起真的生效）**、默认「详细」档的工具段完整；元素顺序与页脚正确，写入链 seq 1→4 完好、无 `230020`。WebUI 半边也已核对：启动页拼出的插件包里含 `transcriptView*` 全部键与「工作步骤展示」文案。**仍未真机验**：压缩卡三态（需一次真压缩）、`/display compact|verbose` 的观感切换。

**English**: four things in one batch. (1) A new `transcriptView` setting mirroring the WebUI's `ui-chat.transcriptView` (`compact`/`standard`/`detailed`/`verbose`, default `detailed`, same wording), switchable from `/display <level>`, from four buttons on the `/display` card, and from the WebUI settings page; the two WebUI legacy spellings (`normal`, `expanded`) both read as `detailed` and anything unreadable falls back to the default. A level only projects onto render axes (compact = no reasoning text + tool counts; standard = reasoning first line + one summary line per call; detailed = the exact pre-level behavior; verbose = whole reasoning + 4x payload caps), and it is a BASELINE: the four existing switches are ANDed in and can only ever remove detail, so an upgrade cannot re-enable something a deployment had turned off. Feishu deliberately does NOT merge cards across a turn — the WebUI's folding axes have no visual equivalent when one step is one card. "Untruncated" at `verbose` honestly means four times the cap, because a card over ~30 KB is refused whole and would show nothing. (2) Reasoning is now a collapsed `collapsible_panel` (the 1.0-era `collapsible` tag is refused with `10002 not support tag` — verified with a send-free `cardkit.card.create` probe plus a bogus-tag control), which also lifts the information loss: the 200-character cut only ever existed because an unfolded chain filled the screen. (3) A compaction card finally reports what used to be invisible: `compaction/start` opens it, `compaction/summary` adds a details line above a folded, 200-character-capped summary, and `compaction/end` closes it green or red with the failure reason and an explicit "no summary was produced" — never assuming a summary exists, since neither a failed attempt nor a `compaction/prune` emits one. (4) Every injected context message now adds ONE metadata-only notice line at the top of the step card whose request reads it (`compact-checkpoint` and `tool-jobs` stay silent, unknown kinds are named but never dumped), buffered session-side when it arrives before `step/start` (6.8%, all of them compaction re-injections) so `resetStep` cannot lose it; the proposed "append before the footer" position has zero occurrences in the durable log and is not implemented. Typecheck clean, 782 tests across 45 files pass (51 new, using real `source` payloads copied from this machine's session logs), artifacts rebuilt.

### 变更：步骤卡区分「请求还没发出 / 已发出等待 / 思考中 / 回复中」（O20 方案 2，`src/feishu-streaming.ts` / `src/i18n.ts`，2026-09-29）

**问题**（使用者原话）：「卡片就是在模型输出首字之前的那个卡片，和模型开始思考的卡片要区分开来」。占位卡在 `step/start` 就发出，而那一刻 DSH **还没组装、更没发出**请求，标题却写着「🧠 深度思考中…」——该说「等待」的时候说「思考」；等模型真的开始思考时，插件手里**没有任何实时信号**（0.1.3 起 token 级增量不再是持久事件，`assistant/chunk` 已死，代码里那段是只累加不发卡的历史遗留），只能等整条消息落地后一次性写进同一张卡，标题此刻已经是「回复」——该说「思考」的时候又说了「回复」。

**修法（方案 2：接实时流，只用来切阶段；内容仍等 `assistant/message`）**：

1. **订阅瞬时发布 `agent/assistant-stream`**：注册 `{ global: true }`（它是 agent-scoped 的 `emit`，与子代理名册同一套写法），按 `payload.agent.session.id` 关联会话，并沿用既有的 `bridge.resolveChat` 门控——只服务已绑定飞书聊天的会话（关键坑 31）。帧序 `start → chunk… → end`，按 attempt 发布。
2. **相位机（一次尝试内只前进）**：`start` → **`awaiting`**（请求已发出、还没拿到 token）；首个 `reasoning-delta` → **`thinking`**；首个 `text-delta` → **`replying`**；`end` 且 `outcome.kind === 'abandoned'`（重试 / 中断）→ 退回占位，等重试自己的 `start`。迟到的 reasoning delta **不会**把「回复中」改回「思考中」。
3. **文案**：占位改成 `⏳ 正在分析请求 · 第 N 轮 · 第 M 步` + 「请求还没发出，模型尚未收到这一轮的内容」，把「深度思考」从这个阶段彻底拿掉；新增 `📡 已发出请求，等待输出…` / `🧠 思考中…` / `✍️ 回复中`（zh + en）。
4. **等待阶段带 route**：`awaiting` 时在卡上补一行 `📡 provider / model`，取自持久的 `request/context`（路由变化时才有该事件，所以按会话记住、不按步清空），回答「这次请求发给了谁」。
5. **只重绘没有内容的卡**：相位只在卡的「无内容」形态上生效——内容一旦落地，标题仍由既有规则（回复 / 工具进行中 / 工具完成 / 工具出错 / 本步无输出）决定，迟到的帧影响不到已结算的卡。
6. **生命周期**：退订挂在 `stop()`；`step/end` 之后不再理会该步的帧；`step/start` / `turn/end` 复位相位。

**写入纪律不变**：相位切换走既有的 `updateStepCard`（按卡防抖、一卡同时只允许一次写入在飞、只保留最新一版），每步最多多 2–3 次写入；卡仍是**一个 step 一张**（关键坑 12），相位切换**只更新不重发**。

**验证**：typecheck 0 error；**729 tests / 42 files 全绿**，其中新增 **9 例**——4 例单元（四相位的标题与正文、route 只在等待阶段出现、有内容时相位被忽略）+ 5 例接线（一张卡走完 占位→等待→思考→回复、迟到推理不倒退、`abandoned` 退回后再 `start`、非绑定会话的帧被忽略、`step/end` 后与 `stop()` 不再响应）。测试替身同步改成**按事件名**登记监听器，避免把瞬时帧喂给持久事件的处理器。产物已重建（`lib/index.js`；`client/client.js` 逐字节未变）。

**English**: the step card used to say "Thinking…" the moment `step/start` arrived — before DSH had even built the request — and then say "Reply" while the model was actually thinking, because no token delta is a durable session event any more (`assistant/chunk` was removed in 0.1.3). The card now carries a live phase fed by the transient `agent/assistant-stream` publication, subscribed `{ global: true }` and attributed through `payload.agent.session.id`, gated on a bound Feishu chat. Phase machine: the attempt's `start` frame means "request sent, awaiting output", the first reasoning delta means thinking, the first text delta means replying, and an `abandoned` end returns to the placeholder for the retry that follows; within one attempt the phase only moves forward. The pre-request placeholder is now "Analyzing request" plus "the request has not been sent", the awaiting card names the route from the durable `request/context`, and the phase only ever repaints a card that still has no content, so settled steps are untouched. Phases ride the existing debounced per-card update path with latest-wins coalescing, keep one card per step, and are unsubscribed on `stop()`. Typecheck clean, 729 tests across 42 files pass (9 new), artifacts rebuilt.

### 修复：最后一张步骤卡停在「深度思考中」——卡片发送自己等自己 60 秒（`src/feishu-streaming.ts` / `src/index.ts` / `src/card-write.ts`，2026-09-24）



**现象**（使用者报告）：「刚才有个会话的最后卡片又卡在思考了，turn complete 卡片出来了以后那个卡片都没有最终更新」。journal 里这次留下了完整链条（19:30:27–19:31:28）：

1. `[send] card instance create failed: Client network socket disconnected before secure TLS connection was established` —— CardKit 建卡掉线，走 `channel.send` 兜底；
2. 之后 30 秒每 5 秒一条 `[update] no card instance, falling back to patch`（占位卡的计时 tick），全部悬在 `ref.messageId` 上；
3. `pending card flush gave up: … step-card flush before send timed out after 60000ms` **紧跟** `[send] message=om_… via send` —— 卡片比它本该出现的时间晚了整整 **60.000s**（= `CARD_BARRIER_TIMEOUT_MS`）；随后 **7 次** `[update] patch` 在同一秒齐发，飞书回 `230020 This operation triggers the frequency limit, ext=Update the single messages too frequently`，载着这一版答案的那次写入被拒（400）；turn 随即结束，`[reply] a step card carried the text → footer only` —— 插件以为正文已上屏，于是只发了 footer，那张卡永远停在「🧠 深度思考中」。

**根因（自锁死）**：`actuallySendStepCard` 在**发起 send 之前**就把这条 send 的 promise 登记进 `lastCardSendByChat`（这是"后一张卡必须等前一张卡的消息建好"的顺序保证），而 `cardChannel.send` 走 `cardBarrier.run(...)`，它的 flush 正是「flush 本聊天还没发的防抖卡 + `await lastCardSendByChat.get(chatId)`」。于是**步骤卡自己的兜底 send 在等自己**：只有「由 flush 内部触发的 send」（`flushPendingSend → actuallySendStepCard`）被屏障的 `flushing` 集合豁免，而由防抖定时器直接触发的那条路径不在其中 → 一直卡到 barrier 超时。首选的 `sendCardByReference` 不走屏障，所以这条路径平时看不见。

**修法（三处，另加一处韧性）**：

1. **步骤卡自己的 send 不再过屏障**：新增 `cardChannel.sendStepCard`（`index.ts`，只保留 HTTP 外层的有界超时），流式侧的兜底分支用 `channel.sendStepCard ?? channel.send`。这与首选的 `sendCardByReference` 同一档位；「与前一张卡的顺序」本来就由调用方的 `previousSettled` 保证（`resetStep` 会先 `flushPendingSend`，所以前一张卡一定已登记进链）。
2. **一张卡同时只允许一次写入在飞，且只保留最新一张**：`writeSlots`（按 `StepCardRef`）。在飞时到达的渲染只记住最新那张，被顶掉的旧渲染直接以 `false` 结束——它的内容更旧，重放只会制造 `230020`。慢写入 + 5 秒 tick 因此不再堆积成突发。
3. **送达判据从「有文本落地过」改成「最新一版文本落地了」**：`turnTextOrder`（`{next, delivered, failed}`）按**构建顺序**（内容新旧）盖戳，而不是完成顺序；被顶掉的写入不盖戳。`flushed()` 只在 `delivered > 0 && failed <= delivered` 时保留乐观标记，否则撤回 → `channel.ts` 照发回复卡。旧的布尔标记会把「第一步落地、最后一步被拒」判成"已送达"，于是最后一版答案静默消失。
4. **建卡传输失败重试一次**：`createCardInstanceWithRetry`（`card-write.ts`）。内容类拒收不重试（card writer 已经剥图重试过）。一次掉线不再把这张卡**永久**降到 `patch` 路径——而 `patch` 正是有 `230020` 频率限制的那条路。

**验证**：typecheck 0 error、**720 tests / 42 files** 全绿，产物已重建（`lib/index.js` 含 `sendStepCard`/`writeSlots`/`turnTextOrder`；`client/client.js` 逐字节未变）。新增 4 例回归（`tests/feishu-streaming.spec.ts`「the step card must not wait on the ordering barrier it belongs to」）+ 3 例重试（`tests/card-write.spec.ts`）。**反向验证**：三例在修前全红——真实 barrier 装配下 raw send **调用 0 次**（自锁死）、并发渲染产生 **4 次**写入而不是 1 次、被拒后 `clearIntermediateSent` **0 次**。

**English**: the last step card of a turn could stay on "🧠 深度思考中" after the Turn Complete card had already been posted. The journal shows the whole chain: the CardKit instance create dropped its socket, the fallback send wedged for exactly 60.000s (`CARD_BARRIER_TIMEOUT_MS`) because it was waiting on the chat's own step-card send chain — which held the very promise that send was inside — then the seven updates scheduled in between were released in one burst, Feishu answered `230020` (per-message edit frequency) and the write carrying the answer was refused. Three changes: the step card's own send now goes through `cardChannel.sendStepCard`, which is deliberately not barrier-wrapped (ordering against the previous card is already guaranteed by the caller's `previousSettled`, and the preferred `sendCardByReference` path never used the barrier either); card writes are serialized per card with latest-wins coalescing (`writeSlots`), so a slow write plus the 5s placeholder tick can no longer pile up into a burst; and the delivery record became `turnTextOrder`, a content-order stamp of the newest text-carrying write that landed versus the newest one refused, because a plain "some text landed" boolean judged "first step landed, last step refused" as delivered and silently lost the final answer. A dropped socket during the instance create is also retried once (`createCardInstanceWithRetry`) instead of permanently downgrading that card to the rate-limited patch path. All 720 tests pass, and each of the three regressions fails before the fix.

### 新增：三个媒体**大小**上限分开设置；修 `feishu_send_file` 的图片兜底（`src/config.ts` / `src/card-images.ts` / `src/feishu-send-file.ts` / `src/client/`，2026-09-24）

**动机**（使用者的要求）：「增加设置自动内联的媒体大小，默认 15mb。三个媒体分开设置，注意输入范围检查」，以及「顺便把刚才那个发图片的修了」（TODO O15）。

**做法**：

- 新增三个配置字段，各自带范围（`.volatile()`，保存即生效）：`cardImageMaxMb` **1–10，默认 10**、`cardVideoMaxMb` **1–30，默认 15**、`cardAudioMaxMb` **1–30，默认 15**。**图片的默认值是 10 而不是 15**：飞书 `im.v1.image.create` 的硬上限就是 10MB，给 15 只会是个永远碰不到的数字（图片转成卡片图片元素必须走这个接口）；视频/音频走 `im.v1.file.create`，30MB。所以三个范围的上界都是**平台边界**，不是我们的口味；视频/音频默认 15 是刻意的——超过它的代价是**等**（上传发生在写卡路径上），不是被拒收。
- 判定改成**按分类后的类型**逐类比上限：以前是"图片一个上限、其余一切共享一个上限"，而且 ISO-BMFF 的检查发生在分类之前。现在 ISO-BMFF 先分类（video/audio）再各比各的上限；`inspect()` 的返回值也分出第三种结果 `{ refused: 'size' }`，与"根本不是媒体"区分开。
- **顺带堵住一个洞**：Opus/WAV/MP3/FLAC 这些非 ISO-BMFF 音频**从来没有字节检查**（旧的 `maxFileBytes` 只作用在 ISO-BMFF 分支），一个 100MB 的 WAV 会被转码并上传。现在同样受 `cardAudioMaxMb` 约束。
- **超限文件不再写「检过但不是媒体」的负缓存**（加设置时发现的交互 bug）：那张负缓存按 `path+mtime+size` 命中就直接跳过，于是**把上限改大不会生效**，要等缓存淘汰或文件变动。现在只有"真的不是媒体"才记负缓存；超限的每次重新判（代价是一次 64 字节头读，不是上传）。用例直接锁死这条：先用 1KB 上限跑一遍、再抬到 10KB 跑第二张卡，必须内联出来。
- **`feishu_send_file` 的图片补上 `{file}` 兜底**（O15）：工具里视频/音频本来就有 `sendWithFileFallback`，图片却是直接 `ch.send({ image })`——一张 ≤10MB 但超过分辨率上限的图（GIF > 2000×2000、其他 > 12000×12000，`234039`）会让整次调用抛错、文件一份都不落地，而官方文档对这类图的口径正是「请用上传文件接口以文件形式发送」。现在图片也走同一条兜底，`sent_as` 如实报 `file`；工具描述同步写明超分辨率也算。

**验证**：typecheck 0 error、**713 tests / 42 files** 全绿。新增：`tests/config.spec.ts` 2 例（三个默认值 + 逐类钳制：999→上界、0→下界、小数取整、`NaN`/空→该类默认）、`tests/card-images.spec.ts` 3 例（各类各比各的上限、超限的**非 ISO 音频**也被拦、上限**实时重读**所以改大下一张卡就生效）、`tests/client.spec.ts` 2 例（三个输入框各自的 min/max 与默认值、保存写出**数字**且越界/清空分别落到上界/默认）、`tests/feishu-send-file.spec.ts` 1 例（图片被拒 → 仍以 `file` 送达、`sent_as: 'file'`）。**反向验证**：把图片分支还原成旧的直接 `ch.send({image})`，用例立刻转红（`Failed to send "tall.png" via Feishu: … 234039 …`），恢复后转绿。

**English**：The auto-inline SIZE limit became three settings, one per media kind, each with its own range: `cardImageMaxMb` (1-10, default 10), `cardVideoMaxMb` and `cardAudioMaxMb` (1-30, default 15). The image default is 10 rather than 15 because that is Feishu's own ceiling — a card image must come from `im.v1.image.create`, which refuses more than 10 MB, so a larger field value could never be reached; video/audio go through `im.v1.file.create` (30 MB). The hydrator now measures each file against the ceiling of its CLASSIFIED kind (ISO-BMFF is classified before the check), which also closed a hole: Opus/WAV/MP3/FLAC had no byte check at all, so an oversized WAV was transcoded and uploaded regardless. Over-ceiling files are no longer written to the "inspected, not media" negative cache — that entry is keyed on path+mtime+size and short-circuited the next card, so raising a limit would not have taken effect until the entry was evicted. And `feishu_send_file` gained the file fallback its image branch was missing: a picture under 10 MB but over Feishu's resolution ceiling (GIF > 2000x2000, anything else > 12000x12000, `234039`) used to fail the whole call and deliver nothing, where the API's own advice is to send it as a file; it now arrives as an attachment with `sent_as: 'file'`, and reverting the branch turns the new test red.

### 新增：单卡媒体上限做成设置项（`src/config.ts` / `src/card-images.ts` / `src/index.ts` / `src/client/`，2026-09-24）

**动机**（使用者的要求）：「这个媒体文件的数量限制也在设置页面做一个」——上一批把视频/音频上限从 2 提到 12，但那个数字是代码里的常量，改它要发版。

**做法**：新增配置字段 `cardMediaLimit`（`1–30`，默认 `12`，`.volatile()` ⇒ 保存即生效、不重启、不打断正在跑的 turn）。语义与设置页文案一致：**图片算一处、视频与音频合起来算一处（各按这个数）**——这样一份图片很多的回答不会把同一条消息里的视频挤掉。hydrator 通过 `mediaLimit: () => currentSettings().cardMediaLimit` **每次判定时实时读**，所以下一次卡片写入就用新值；`claim()` 里两个计数各自对着这个数判。客户端是自包含的（不 import host 模块，否则会把 zod 和 config schema 打进浏览器包），所以 `CARD_MEDIA_LIMIT` 的边界在 `src/client/LarkSettingsCardController.ts` 里镜像了一份，真正校验的是 host schema；客户端 `writeValue` 再把暂存的文本转成**数字**（`999 → 30`、空 → 回到默认 12 而不是写最小值）。上限取 30 不是随意的：30 个视频 = 90 个计名额 + 它们拆出的文本段，仍在飞书 200 元素预算内，不变量测试就按**设置的上限**跑。

**验证**：typecheck 0 error、**704 tests / 42 files** 全绿（新增 `tests/config.spec.ts` 2 例：默认值/取值 + 越界钳制；`tests/client.spec.ts` 2 例：输入框渲染与 min/max、保存写出**数字**、越界与清空分别落到 30 / 默认；`tests/card-images.spec.ts` 2 例：上限**实时**生效、按组各算一份而不是一个共享池；最坏情况不变量测试改用设置的上限）。

**English**：The per-card media limit is now a setting, `cardMediaLimit` (1-30, default 12, `.volatile()` so a save applies without a restart and without killing a running turn). It counts per group — images on the one hand, video and audio together on the other — so an image-heavy reply cannot starve its own clips. The hydrator reads it live on every card write, and the worst-case card-budget test now runs at the setting's maximum, which is why 30 is the ceiling (30 videos spend 90 counted elements plus the text segments around them, still inside Feishu's 200). The client bundle mirrors the bounds because it deliberately imports no host module.

### 修复：卡片内联媒体的三个缺口——单卡只放 2 个、交付清单走不到内联、溢出续卡不过 hydrator（`src/card-images.ts` / `src/channel.ts` / `src/feishu-streaming.ts`，2026-09-24）

**现象**（使用者报告）：① 一张卡里的视频超过两个就不再内联，只剩路径文字；② 末尾那张 Turn Complete（交付文件）卡完全不渲染媒体。

**先查清"这是插件的限制还是飞书的限制"**（使用者的第一个要求）：真机打 `cardkit.v1.card.create`（只建卡片实体、不发消息），并带**负对照**证明探针能测出拒绝：

| 卡片内容 | 元素数 | 卡片字节 | 结果 |
|---|---|---|---|
| 2 / 8 / 16 / 32 / 64 个视频（带封面+fallback） | 3–65 | 0.7–19.3 KB | ✅ 全部接受 |
| **66 个视频** | 67 | 19.8 KB | ✅ 接受 |
| **67 个视频** | 68 | 20.2 KB | ❌ `300305 element exceeds the limit` |
| 198 个视频（不带封面/fallback） | 199 | 25.5 KB | ✅ 接受 |
| 199 个内联 `<audio>` | 200 | 28.7 KB | ✅ 接受 |
| 8 图 + 8 视频 + 8 音频 | 24 | 4.4 KB | ✅ 接受 |
| **负对照：201 个纯文本元素** / 对照：200 个 | 201 / 200 | 8.8 / 8.7 KB | ❌ / ✅ |

⇒ 飞书的真边界是**一张卡 200 个元素或组件**（嵌套的 `cover`、`fallback` 各占一个名额，所以带封面的视频一个吃 3 个，上限 66 个）与**卡片 JSON ~30KB**（`200860`，66 个视频才 19.8KB，先撞的是元素数）。**"2"完全是插件自己的上限，比飞书的边界小 33 倍**；真实成本只有上传时间（实测 ~1.2MB/s、串行、写卡前 `await`）。

**根因（三处）**：

1. `DEFAULT_MAX_MEDIA_PER_CARD = 2`，而且计数只算"新上传"——缓存命中的分支在计数前就 `continue`，于是同一张卡重复渲染时能内联几个取决于缓存时序而不是规则。
2. Turn Complete 卡的交付清单用行内代码 `` • `path` `` 渲染，而扫描器按坑 42 只认带 `()` 的 Markdown 引用 ⇒ **这张卡永远不可能内联**。2026-09-24 14:07 那轮 `present` 交付了 3 个视频（正文里根本没引用它们），3 个全成了路径。
3. 溢出 "continued" 续卡走的是裸 `channel.send`，**完全没过 hydrator** ⇒ 正文超过 `TEXT_STEP_CAP`（3000 字）之后，尾部的媒体永远不内联。

**修法**：

- 上限改为 **12/12**（视频/音频 12、图片 12），并改成数"**这张卡实际渲染几个**"（缓存命中与新上传一起计数）⇒ 同一张卡的重复渲染得到同一组媒体。附一条**最坏情况不变量测试**：12 视频 × 3 个计名额 + 12 张图 + 由它们拆出的文本段 ≤ 200 元素且 < 30KB。
- 上传改**有界并发 3**（`UPLOAD_CONCURRENCY`）：六个片段从六次串行往返降到一轮；每次上传仍带自己的 `withTimeout`，卡片总等待仍由每类预算封顶。
- 新增**预热**（`cardImages.warm`）：流式 `text-delta` 防抖 400ms 后，拿当前正文当一张一次性卡片跑**同一条判定链**（同 mode / 同工作区 realpath / 同字节与数量上限），只丢弃结果 ⇒ 真正写卡时基本是缓存命中，或直接 await 同一个在飞上传（`pending` 表本来就去重）。预热**不写负面缓存**（`recordFailure: false`）：流式文本可能在工具写完文件之前就出现该路径，记一条 60s 的"缺失"会让本该内联的媒体陪跑（关键坑 44）。
- 交付清单改为 `• [desc](path)`（无描述时 label 用路径；描述里的 `[`/`]`/反引号会破坏链接，做清洗；路径含空格或括号时用 `[label](<target>)` 形式），非媒体仍由中和逻辑退回 `desc · \`path\`` —— 与改动前等价。溢出续卡改为**并发 `prepareCard` 后按序发送**（一张一发地内联会让 N 张卡各付一次预算）。
- 去重有意不做：DSH Web UI 本身就是"正文一份 + 交付行一份"，且按 turn 去重会让步骤卡**自己的下一次更新**把媒体删掉（坑 43 同类）；缓存命中后重复几乎免费。

**验证**：typecheck 0 error、**698 tests / 42 files** 全绿（`card-images` 48、`channel-footer` 15、`feishu-streaming` 74）。新增用例覆盖：六片段回答全部内联（旧上限下会掉 4 个）、13 个引用只内联 12 个且第 13 个仍是可读引用、缓存命中计入上限使重复渲染得到同一组、上传确实重叠、预热命中缓存且**不污染**失败缓存、交付卡端到端内联出 `video` 元素、非媒体交付物退回"label · code span"、溢出续卡经 hydrator、以及飞书元素/体积不变量。

**English**：Card media inlining had three gaps. (1) The per-card cap was 2 videos/audio, and it counted only *fresh* uploads (a cache hit `continue`d before the counters), so how many media a card could render depended on cache timing. (2) The Turn Complete card rendered its `present` deliverables as inline code spans, which the reference scanner deliberately ignores — so that card could never inline anything. (3) The overflow "continued" cards were handed to the raw channel and never hydrated at all, so media past `TEXT_STEP_CAP` never rendered. A live probe against `cardkit.v1.card.create` (with a negative control) established that none of this comes from Feishu: a card may hold **200 elements or components**, where a `video` with `cover` + `fallback` spends three — 66 videos were accepted and 67 refused with `300305 element exceeds the limit` (198 cover-less videos, 199 inline `<audio>` tags and 200 plain elements all fine) — plus a ~30 KB card-JSON ceiling. The plugin's cap of 2 was 33x stricter than Feishu's own. The caps are now 12/12 and count what the card actually renders (cached hits included), uploads run with a bounded concurrency of three, a new `warm()` pass resolves the streaming text's media ahead of the write (identical pipeline, result discarded, and it deliberately does **not** record a missing file in the negative cache — key pitfall 44), deliverables became Markdown links so the existing hydrator inlines them, and the overflow cards now go through the same hydrator. Deduplication between the reply text and the deliverable list is intentionally absent: it mirrors the Web UI, and per-turn bookkeeping would strip media from a step card's own next update. A worst-case invariant test keeps the built card inside Feishu's 200-element and 30 KB budgets.



### 修复：媒体内联让卡片写入变慢，交付守卫读到过期状态 → 回复后多发一张 reply 卡（`src/feishu-streaming.ts` / `src/channel.ts`，2026-09-24）

**现象**（使用者报告）：「在 reply 以后又生成了一张 reply 卡」——同一段回答先随步骤卡上屏，紧接着又出现一张正文相同的回复卡。

**根因（不是新逻辑写错，而是旧竞态被拉宽）**：`channel.ts` 靠两个标记决定"这段文字是不是已经在屏上了"——流式侧 `noteStepCardText()` 在把带文字的卡**交给飞书的那一刻**乐观地打标（`markIntermediateSent`），确认送达后再由 `noteTextDelivered()` 记 `turnTextDelivered`；`flushed()` 在 turn/end 时**如果没有任何确认送达，就撤回那个乐观标记**，channel 于是走"没人显示过正文"的分支、把整段回复再发一遍（这是为了让"卡片根本没发出去"时不吞掉答案，2026-09-21 的修复）。

问题在"撤回"这一侧的判据：`flushed()` 只等 `flushPromises`（turn/end 的 flush，覆盖**还在 150ms 防抖窗口里**的那次写入）和最后一次 send，**不等已经出窗口、正在飞的那次 update**。媒体内联把这一次写入从毫秒级拉到**秒级**（要上传整段视频/音频、可能还要 ffmpeg 转封装）——于是 turn/end 到来时：防抖条目早就删了 → `flushPromises` 立刻 resolve → `flushed()` 读到 `turnTextDelivered === false` → 撤回乐观标记 → channel 发完整回复卡；而那次在飞的写入随后落地（02:17:20 的 `[update] seq=2`），步骤卡也拿到了同一段文字 ⇒ 两张卡内容重复，且第二张出现在 reply 之后。journal 时间线完全对上：`02:17:18 assistant/message → updating` → 三次 `[media] uploaded` → `02:17:20 [update] seq=2`。单看旧行为（只内联图片）也能命中，但窗口只有几百毫秒，所以一直没被踩到。

**修法**：跟踪**在飞的步骤卡写入**（`inFlightUpdates`，按 session 记一组 promise），`flushed()` 在读完 `flushPromises`/最后一次 send **之后**再 `Promise.all` 等它们落地，然后才读 `turnTextDelivered`。等待是有界的（`FLUSH_TIMEOUT_MS = 120s`，而单卡媒体预算最多 15s）；写入失败仍会保持"未送达"→ 照旧回退到发回复卡，所以"卡片发不出去"的兜底没有被削弱。

**顺带加了两行诊断日志**（这类问题以前在 journal 里完全看不见）：命中步骤卡分支打 `[reply] a step card carried the text → footer only`，回退分支打 `[reply] no step card carried the text → posting N reply card(s)`。

**验证**：新增回归用例 `tests/feishu-streaming.spec.ts`「waits for a text-carrying write that is still in flight instead of withdrawing the note」——门控 `updateCard` 只在带正文的那次写入上挂起，断言 `flushed()` 在写入落地前**不会** resolve、且 `clearIntermediateSent` 不被调用。**反向验证过**：把 `flushed()` 里新加的 `Promise.all(inFlightUpdates…)` 那一行去掉，该用例立刻转红（`expected true to be false`），恢复后转绿。全量 **683 tests / 42 files** 全绿，typecheck 0 error，产物已重建。

**真机复核（2026-09-24 02:23）**：修好后那次重启的同一轮回答里，journal 只出现 `[reply] a step card carried the text → footer only`，第二张 reply 卡没再出现；使用者确认「没有异常，都正常渲染」。

**English**：The duplicate reply was a pre-existing race that media hydration widened. `channel.ts` trusts two marks to decide whether the turn's text is already on screen: an optimistic one set when a text-carrying card is handed to Feishu, and a confirmed one set when that write lands; `flushed()` withdraws the optimistic mark when nothing was confirmed, so the fallback reply card is posted. It only awaited the turn/end flush (which covers a write still inside the 150 ms debounce) and the last `send` — never a write that had left the debounce and was in flight. Uploading a video/audio file for card media turns that write into a multi-second operation, so `flushed()` read `turnTextDelivered === false` while the card that would receive the very same text was still on its way, posted the full reply card, and the in-flight update landed right after it. `flushed()` now awaits every in-flight step-card write (bounded by the existing 120 s flush timeout; per-card media budgets are 15 s at most) before reading the delivery record, and two journal lines now say which branch was taken. A regression test gates the text-carrying write and asserts the flush waits; removing the new await makes it fail.

### 新增：卡片内联媒体——视频与音频也能进消息（`src/media-upload.ts`（新）/ `src/card-images.ts` / `src/card-markdown.ts` / `src/media-sniff.ts` / `src/config.ts` / `src/client/`，2026-09-24）

**动机（对齐 DSH，而非自造功能）**：DSH 的 Web UI 把模型正文里的工作区路径解析成可打开的文件（`[图](runs/a.png)` 内联成图、`[clip](runs/a.mp4)` 是可点击的文件链接、正文里的 `` `report.pdf` `` 会变成可点开的文件 chip），模型因此习惯用 Markdown 引用自己产出的文件。飞书卡片**没有**指向本地文件的链接能力，但**有真正的媒体组件**——所以对齐方式就是把媒体直接渲染在消息里。

**官方事实（2026-09-24 逐条读文档确认，`open.feishu.cn` 的 `.md` 端点）**：

- **视频**：卡片 JSON 2.0 的 `{tag:'video'}` 元素，**只认 MP4 容器**、单文件 ≤30MB、客户端 ≥V7.56（低版本显示 `fallback`），且**含视频的卡片必须在 `config` 里写 `enable_forward: false`，否则卡片发送直接失败**；`file_key` 必须由 `im.v1.file.create({file_type:'mp4', duration})` 上传，且上传应用与发卡应用一致。
- **音频**：`{tag:'audio'}` 元素，**或**富文本里的 `<audio file_key='file_v3_…' audio_id='…' show_time=true></audio>`（本插件用后者：不必把 markdown 元素拆开）；**只认 Opus**、≥V7.49、同样要求 `enable_forward:false`，且含音频的卡片不能用「仅特定人可见」接口发送。`audio_id` 相同 + `file_key` 相同时，卡片更新不打断播放。
- **其余文件类型（PDF / doc / xls / ppt / zip / stream…）：没有任何内联组件**——`file` / `attachment` / `media` / `cloud-doc` / `file-preview` 文档路径全部 404，v2 组件总览里也没有文件类；富文本的 HTML 白名单里同样没有 `<file>`（`<video>` 也不能写进富文本，视频只能是独立元素）。这类文件只能继续走原生文件气泡（`msg_type:'file'`，即现状）。

**实现**（沿用 L3 的水位线：路径限定、上传有界、失败退回文字）：

- `src/media-sniff.ts`：新增 `sniffAudioFormat()`（opus/wav/mp3/flac/m4a，按魔数）与 `classifyMedia()`（图片 → 可播 MP4/QuickTime → 音频）；ISO-BMFF 只有**没有视频轨**时才判为音频，避免把「编解码器飞书播不了的 MP4」误传到 `file_type:'opus'`。`sampleEntryCodecs()` 从 `findVideoCodec()` 里提出，两处共用。
- `src/media-upload.ts`（新）：`im.v1.image.create` / `im.v1.file.create` 的上传 + `ffprobe` 时长 + `ffmpeg` 抽封面（视频）与**转封装/转码**：QuickTime → MP4（`-c copy`）、wav/mp3/m4a/flac → Opus。每个网络调用与每个 ffmpeg 调用都有超时，临时文件必删，任何失败只 warn 并返回 `undefined`（引用退回文字，绝不让媒体拖垮消息）。
- `src/card-images.ts`：从「只认 `![](path)` 图片」扩到**所有卡片媒体**——`[label](path)` 这类**链接**也会被识别（DSH 的 Web UI 正是这样渲染文件链接的，而飞书点不开本地路径）。改写规则：图片 → `img_v3_…`；音频 → 原地插入 `<audio>` 播放器（`audio_id` 由 key 派生，所以卡片反复更新也不会打断播放）；视频 → **把 markdown 元素拆成「文字 + `{tag:'video'}` 元素 + 文字」**（媒体元素装不进富文本组件），并给卡片补 `config.enable_forward = false`。缓存按 `path+mtime+size`，并新增**「已检查过但不是媒体」的负缓存**（普通文件链接不会被反复读盘）；并发去重覆盖三种媒体。
- **边界**：图片 ≤10MB、视频/音频 ≤30MB；单卡最多 8 张图 + 2 个音/视频；图片预算 6s、媒体预算 15s（超时就留在文字里，**在途上传继续跑并把 key 写进缓存**，下一张卡就能用上）；`any` 模式仍然只放宽路径范围，不放松大小/数量/时间。
- `src/card-markdown.ts`：新增 `<audio>` 中和——`file_key` 不是飞书发的 `file_v3_…` 就降级成 `🔊 \`…\``（代码块/闭合行内代码里原样保留）；末次兜底（`aggressive`）会把 `{tag:'video'}`/`{tag:'audio'}` 元素一并降级成文字——被拒收时「卡片发出去」优先于「内联播放」。
- **设置项**：沿用 `cardImages` 这个键（改名会丢已保存的值），含义扩为**正文里的媒体**：`text` 永不上传 / `workspace` 仅工作区内（默认）/ `any` 任意可读路径。设置页文案与 `Config.description` 已同步。

**实测**：`npm run typecheck` 0 error；**682 tests / 42 files 全绿**（新增 32 例：媒体分类 6、卡片改写与限额 10、音频中和 4、上传器 12）；`npm run build` 产出 `lib/index.js` + `client/client.js`。**ffmpeg/ffprobe 真机联调**（一次性脚本，不留在测试里）：真实 H.264 MP4 → 分类 `video/mp4/avc1`、时长 1000ms、封面抽取并上传成功；真实 WAV → 转 Opus 上传、时长 1007ms。

**真机端到端（2026-09-24 02:23，修复重复 reply 卡后的那次重启）**：在工作区 `notes/` 下造了三个探针文件（1.5KB PNG / 11.5KB 2s H.264 MP4 / 14.8KB 2s Opus），**只在回答正文里**写 `![探针图片](notes/media-probe.png)`、`[探针视频](notes/media-probe.mp4)`、`[探针音频](notes/media-probe.opus)`：

- journal：`[media] uploaded …png → image img_v3_…` / `…mp4 → video file_v3_…` / `…opus → audio file_v3_…`，三条各一次，随后 `[reply] a step card carried the text → footer only`（**没有** `posting N reply card(s)`，即没有第二张回复卡）；
- **使用者目视确认**：图片、卡片内可播放的视频（带封面、2s）、卡片内音频播放器三样都正常渲染，整轮没有异常、没有重复卡片。

⇒ 「Markdown 里的工作区媒体引用 → 解析 → 上传 → 卡片内联渲染」整条链路成立，且与「一张回复卡」的交付语义并存。

**这一批明确没做**（记录在案）：① 正文里的**行内代码路径**（`` `runs/a.mp4` ``，DSH 的 `fileMentions` 会把它变成可点 chip）未扫描——只处理带 `()` 目标的 Markdown 引用，避免正文里任何一段代码都被当成待上传文件；② 非媒体文件仍然无法内联（上游没有组件），也不新开公网文件服务（本插件唯一的 HTTP 路由是 loopback-only）；③ 只有 `workspace`/`any` 两档路径范围，没有「只内联视频不内联音频」这类细分开关。

**English**：Feishu cards gained real media components (video/audio element, Opus-only audio, `enable_forward:false` mandatory, MP4-only video) while offering no way to open a local path — so the DSH-WebUI habit of writing `[clip](runs/a.mp4)` in a reply produced nothing clickable here. The plugin now resolves Markdown **image and link** destinations against the session workspace and renders them natively: images become `img_v3_…` (L3, unchanged), audio becomes an inline `<audio>` player (Opus; other containers are transcoded with ffmpeg), and video becomes a real `{tag:'video'}` element spliced next to the surrounding text (QuickTime is remuxed to MP4), with `config.enable_forward = false` added because Feishu refuses such a card otherwise. Uploads keep the L3 discipline — workspace-scoped paths (plus an opt-in `any`), byte/quantity/time caps, `path+mtime+size` caching with a negative cache for inspected non-media, bounded uploads and ffmpeg runs, and a text fallback that is always cheaper than losing the card. Every other file type (PDF/office/zip/stream) has no card component at all and still travels as a native file message. The `cardImages` setting now governs all media (key kept so saved values survive). typecheck clean, **682 tests green**, artifacts rebuilt; verified against real ffmpeg/ffprobe output (MP4 duration + cover, WAV → Opus).

### 修复：重启落在活跃回合上，会把「聊天 → 会话」绑定整份清空（`src/harness.ts` / `src/index.ts` / `src/feishu-streaming.ts`，2026-09-23）

**现象**：使用者报告「服务重启了以后，切换到了一个以前的 session，而不是自动回到当前的 session」。查下来不是"选错了会话"，而是**磁盘上的绑定表被清空**，聊天于是退回**按 chatId 算出来的默认会话**——那个默认会话恰好是一个旧会话。

**取证（三条独立证据）**：

1. **有升级前的备份可对照**。09-23 01:47 的 alpha.2 升级脚本留了一份 `lark-session-map.json` 副本：`chatToSession` **11 条**（1 个 DM + 10 个群话题）、`chatToRootId` **10 条**；而事故后磁盘上只剩 `chatToSession` 1 条、`chatToRootId` **0 条**——**唯独 `busyMode` 6 条完好无损**。
2. **默认会话是确定性哈希，可验算**。`toSessionId` = `sha256('feishu\0' + chatKey)` 前 40 位（`conversation.ts`）。算 `chat:<DM>` 得到一个确定的 `lark-v2-…` id，正是重启后聊天落到的那个"旧 session"。
3. **会话日志时间线对得上**。事故前的那个会话在 **21:51:19 → 22:01:29 没有任何事件**；而算出来的默认会话（此前最后活动是凌晨 03:20）在 **21:56:37** 突然被唤醒，使用者 21:56 那条消息就是进了它。

**根因**：`HarnessConversationService.dispose()` 会清空 `chatToSession` / `chatToRootId` / `seenChatKeys` / `chatToCreation`，而 `saveSessionMap()` 把内存里的这几张表整体写成文件。**dispose 之后仍有 in-flight 异步任务持有这个已 dispose 的实例**（`bridgeHolder.current` 不被清），任何一次 `recordChatKey` / `noteTopic` / `setBusyMode` 都会触发保存 → **把清空后的状态写回磁盘**。触发条件是「重启正好打在正在跑的回合上」（本次 21:51:06 的停止，21:51:04 还在发步骤卡；20:10 那次重启时聊天空闲，所以没丢）。`chatToBusyMode` 是唯一幸存字段，因为 dispose 漏清了它——这条特征也正是把嫌疑锁定到 dispose 的依据（文件被截断或解析失败会让四个字段一起空，并且会打 `loadSessionMap failed`，journal 里 0 条）。

**改动**：

- `dispose()` 先置 `disposed`；`saveSessionMap()` 见到它直接**拒写**并留一行日志。
- 再加一条**空表拒写**：本次启动从磁盘读回过绑定（`loadedBindings > 0`）而现在两张表都空了，说明有*第二条*清空路径，同样拒写并打日志——这行日志若真出现，就是那条未知路径的线索。
- 落盘改为**临时文件 + rename**（原子写）：重启/SIGKILL 打在写盘中间不再留下半截 JSON（那会让下一次启动把**全部**绑定一起丢掉，而不只是上次保存之后的改动）。
- 启动读取失败时把坏文件**隔离**成 `lark-session-map.json.corrupt-<ts>`，而不是让下一次保存直接覆盖掉唯一的副本。
- `loadSessionMap()` 每次启动打一行「读回了几条绑定 / 几个话题根」——本次事故只能靠不相关的升级备份反推，就是因为少了这一行。
- `dispose()` 顺带清 `chatToBusyMode`，不再制造「只剩一个字段」这种看着像正常的半损坏文件。

**顺带修掉的第二个洞（真机实测发现）**：飞书对**非法卡内容不抛错**，而是返回 **`code=200570` + `card_id: ""`**（实测：普通卡 `code=0` + 19 位 id；带非法图片 key 的卡 `code=200570` + 空 id）。而 `createCardInstance` 原先只判 `cardId === undefined`，**空字符串会通过**，被当成正常 card_id 交给 `sendCardByReference('')` → 飞书报 `cardid is invalid`，且该分支**不再回退普通发送** → **那张步骤卡永远不出现**。这正是 journal 里 `[send] send by reference failed: … cardid is invalid` 的成因。现在：`createCardInstance` 遇非零 code 抛出**带 code/msg 文本**的错误（于是能被 `card-write.ts` 的拒收重试与回退 patch 认出来），空 id 一律拒绝；`feishu-streaming.ts` 侧也把空 id 当"没有可用引用"，直接走普通发送。

**测试**：`tests/harness.spec.ts` +2（disposed 实例不得覆写已持久化的 map——含话题根；原子写不留 `.tmp`），`tests/feishu-streaming.spec.ts` +1（空 card id 回退普通发送、不调 `sendCardByReference`）。全量 **650 passed / 41 files**，typecheck 0 error，build 通过且 `client/client.js` **逐字节未变**。

**数据恢复（已执行 2026-09-23 22:10–22:11）**：事故丢掉的是 10 个群话题的绑定与 10 个话题根坐标（它们**全部**不等于各自的默认值，也就是说这 10 个话题当时也一起退回了默认会话）。恢复脚本：先把合并结果写成暂存文件（**失败就不动服务**）→ `systemctl --user stop dsh` → 在**服务已停的窗口内**安装（运行实例不可能覆盖它）→ `start`。合并口径＝`chatToSession` + `seenChatKeys` + `chatToRootId` 取 01:47 备份、`busyMode` 取当前（当天 `/busy` 的最新值）、DM 那条以使用者 22:01 手切的结果为准。

- **一处硬限制**：11 条绑定里 **2 条恢复不了**——`omt_19f4c75f…` / `omt_19f108b6…` 指向的会话在 `~/.dsh/sessions/**` 里**已无任何日志文件**（其余 9 条都在）。脚本按"会话日志是否存在"过滤，跳过这两条并写进日志；它们此后按默认会话走。
- **实测**：`staged 9 bindings, 10 roots, 6 busy modes` → `installed 9 / 10 / 6` → 启动后 journal 出现新加的那行 `dsh-feishu: session map loaded: 9 bound, 11 seen, 10 topic roots, 6 busy modes`（此前是 `1 / 1 / 0 / 6`），复检文件仍为 9/11/10/6、**未被再次清空**，重启后 **0 条 error**。
- **证据状态（如实记录）**：`disposed` 门与空表拒写在真机上**还没有被触发过一次**（重启后尚无保存发生），二者的证据目前是单测两例；真再发生会在 journal 留下 `refusing to persist the session map` 一行。

### 修复：卡片写不进去时用户不再一无所知；错误原因不再被外层包装吃掉（`src/error-text.ts` / `src/feishu-streaming.ts` / `src/i18n.ts`，2026-09-23）

**先纠正旧结论**：TODO 里 O6 记的是「飞书侧报错被截断、不如 WebUI 详细」。使用者先说「现在很多错误在飞书已经能看得到了」，实测证实了这个观察——**那四条截断上限在真实负载下一次都没咬到**。口径：本机全部 **23 个会话日志**（`session.v3.jsonl.zstd`）解出每个 `tool-result` 块，取 `isError === true` 的正文长度：

| 指标 | 实测值 |
|---|---|
| 工具结果总数 / `isError=true` | 21645 / **734** |
| 错误文本长度 | min 22 · p50 **149** · p90 **313** · p99 **313** · **max 344** |
| 超过 600 / 1500 / 3000 / 10000 字 | **0 / 0 / 0 / 0 条** |
| `turn/end` 且 `reason.kind === 'error'` | 全历史 **3 次**，最长 **140** 字 |

p90 才 313 字，离 1500 的预览上限差 5 倍。真正没解决的因此不是"被截断"，而是**有一类错误用户完全看不到**：7 天 journal 里 `[update] failed`（`cardkit.card.update` / patch）出现 **15 次**，而那两个分支只 `console.log` + `logger.warn` —— 卡片**静默停在旧内容**，这正是「WebUI 已经在跑工具调用、飞书仍显示🧠深度思考中」那两张卡的成因（另一类 `message handling failed` 6 次是有用户可见文本的）。

**改动 1：`errorText()` 补上根因（`src/error-text.ts`）**

- 补 **`cause` 链**：最多 4 跳、去重、防自引用（`cause === 自身` 直接停），用 ` ← ` 拼在原文后面，例如 `Request failed with status code 400 ← socket hang up`。此前只取 `error.message`，而本仓最常见的两个错误形态恰恰是外层没有信息量的包装：`withTimeout` 的 `xxx failed: ...` 与飞书 SDK 的 `Request failed with status code 400`。
- 补**飞书 SDK 响应信封**的 `response.data.msg`（真正的原因在那里，如 `Failed to create card content, ext=ErrCode: 200570; ErrMsg: card contains invalid image keys`），`code` 也认信封里的业务码。
- **只读 `message` / `code` / `response.data`，绝不读 `config` / `request`**——那是请求体，token 路径上带应用凭据（关键坑 29）。
- 上限 600 → **1000** 字符。这里不涉及卡片体积：9 个调用点全是**文本消息**，而文本消息请求体上限 150 KB，是卡片的 5 倍；`errorText` 的输出也不再进 markdown，所以不会被图片/链接语法连带拒收（关键坑 39）。

**改动 2：陈旧卡改为用户可见（`src/feishu-streaming.ts` + `src/i18n.ts`）**

- `StepCardRef` 记下**最近一次写入是否失败**：失败的 `catch` 里记原因，成功时清除。只报"**最终**没被写回去"的卡，一次网络抖动被下一次防抖写入救回时**不报**（`STALE_CARD_CONFIRM_MS = 2s` 确认窗，比 150ms 防抖 + 一次出站往返宽松）。
- 超过确认窗仍在失败 → 发一条**纯文本**消息，`⚠️ 第 N 轮第 M 步的卡片没能更新，已停在旧内容。\n原因：…`（轮/步号在发卡时捕获，`resetStep` 清空状态后仍能准确指认）。**每张卡只报一次**；`stop()` 清掉待发定时器，dispose 之后绝不再发。
- **为什么用普通文本消息而不是卡片**：要上报的正是"这张卡写不进去"，再用卡片上报是自相矛盾（同一类拒收会把它一起吞掉）；文本不经 markdown 解析，错误原文里的任何图片/链接语法都只是文字（关键坑 39）；150 KB 的预算也让原因不必再截断。
- 与既有的"答案兜底"分工不重叠：channel.ts 的 `Reply` 兜底卡负责**别丢答案**，这条通知负责**告诉用户那张卡为什么停在旧内容**。

**仍保留的上限（有数据支撑，本次不动）**：`RESULT_PREVIEW_CAP = RESULT_CONTENT_CAP = 1500`、结构化预览取样（paths 20 / files 5 / matches 3 / diffs 3×8 行）、`REASONING_CAP = 200`、`TEXT_STEP_CAP = 3000`（正文溢出拆续卡，**不丢**）。仍可选的逃生口记录在 TODO O6：工具结果 >4k 时另发文本全文（0/734 触发）、超大错误落文件交 `feishu_send_file`；`/error` 回看**倾向不做**（与前者信息重复）。

**测试**：`tests/error-text.spec.ts` 7 → **14 例**（cause 链、嵌套与深度上限、cause 与正文重复时不复述、`response.data.msg`、信封业务码、自引用 cause、**`config` 里的内容绝不外泄**、新上限）；`tests/feishu-streaming.spec.ts` 新增 **3 例**（持续失败 → 恰好一条文本通知且带轮/步号与因果链、被后续成功写入救回则**静默**、`stop()` 后待发通知不再发出）。全量 **647 passed / 41 files**，typecheck 0 error，`npm run build` 通过且 `client/client.js` **逐字节未变**（本次未动客户端）。

### 新增：卡片图片模式设置（`src/config.ts` / `src/client/` / `src/card-images.ts`，2026-09-23）

- **新增配置项 `cardImages: 'text' | 'workspace' | 'any'`（默认 `workspace`）**，在 **Settings → 飞书与 Lark → 卡片显示** 里以「正文里的图片」下拉呈现（沿用该页既有的原生 `<select>` 行，不需要新组件）。三档的含义：
  - `workspace`（默认）：自动上传**会话工作区内**的图片并**内联显示**在卡片里（即上面 L3 的行为）；
  - `text`：**永不上传**，正文里的图片引用只保留成路径文字（最保守；需要图时让模型调 `feishu_send_file`）；
  - `any`：正文里出现的**任意可读图片路径**（含工作区外）都上传并内联。
- **为什么没有「关闭」档**：L1 的中和不是可选项——不做卡片就会被飞书**整张拒收**（`200570`）。所以这一项管的是「允许多走多远」，不是「要不要防炸卡」；设置项提示里写明了这一点。
- **热生效、不重启**：字段与其余可编辑字段一样是 `.volatile()`，读取点是 `startCardImages({ mode: () => currentSettings().cardImages })` 里的**活取值**，保存即生效（与 P6-3 同一套语义；`connectionFingerprint` 不含它，所以改它不会推倒 runtime）。
- **`any` 不是新增能力而是放宽**：模型本来就能用 `feishu_send_file` 发工作区外的任意文件，所以这一档只是省掉一次显式工具调用；`workspace` 之所以作为默认，是把"隐式上传"的范围收在工作区内（隐私边界，见关键坑 39）。
- **测试**：`tests/card-images.spec.ts` 新增 5 例（`text` 零上传、`any` 允许越界、越界告警里提示 `any`、`any` 下跟随符号链接到真实文件、**活取值**——运行时切换档位立即生效）；`tests/config.spec.ts` 1 例（三档取值与默认）；`tests/client.spec.ts` 2 例（下拉渲染三个选项与当前值、改档后保存实写 `cardImages`）。全量 **637 passed / 41 files**，typecheck 0 error，`npm run build` 通过并重建 `client/client.js`（客户端 UI 有改动，必须一起提交）。

### 修复：飞书因 markdown 图片拒收整张卡片（`src/card-markdown.ts` / `src/card-write.ts` / `src/card-images.ts`，2026-09-23）

**现象**：一张步骤卡**永久停在「🧠 深度思考中…」**，而 WebUI 里那一轮的工具调用和答案都已经出来了；同一轮里另一处「处理这条消息时出错：Failed to create card content, ext=ErrCode: 200570; ErrMsg: card contains invalid image keys; ErrorValue: image key runs/…png」。

**根因（已取证到 API 层）**：飞书卡片 markdown 里的 `![alt](src)` **不是文本，是图片元素**，而那个槽位只认**上传图片接口返回的 `img_key`**（官方[富文本文档](https://open.feishu.cn/document/feishu-cards/card-components/content-components/rich-text?lang=zh-CN)：图片语法即 `![hover_text](image_key)`）。括号里放本地路径、甚至放公网 URL，都会让**整张卡 400**（`200570`，外层再包一层 `230099`）——不是丢那张图，是整条消息作废。模型之所以会写这种 markdown：**WebUI 会解析工作区路径**，那句在那里是有用的。于是「一个模型输出、两个渲染器」的问题被飞书用最激烈的方式暴露出来。

对同一个卡片实体逐个试过（`card.create` + `card.update`，未发任何消息）：

| 载荷 | 结果 |
|---|---|
| `![](runs/a.png)` | ❌ `200570`，ErrorValue 就是那个路径 |
| `![](https://example.com/a.png)` | ❌ `200570`，**公网 URL 同样不行**（飞书卡片不做外链抓取） |
| `![](img_v3_…)`（真上传过的 key） | ✅ 通过 |
| `[a](runs/a.png)`（没有 `!`） | ✅ 通过（渲染成链接，但点不动） |
| 围栏 / **闭合**行内代码里的 `![]()` | ✅ 通过（当字面量） |
| `` `![x](runs/a.png) ``（**未闭合**的反引号） | ❌ `200570`（反引号并不保护） |
| `> ![x](…)`（引用块）、`\| ![x](…) \|`（表格单元）、`![a](p "t")`（带标题） | ❌ 全部 `200570` |
| `![a](runs/a\`b.png)`（目标里有反引号） | ❌ `200570`——**反引号在目标里也不算代码跨度** |
| `![a](runs/a b.png)`（目标里有空格） | ✅ 通过 |

**修法（三层，按 2026-09-23 的决定做 L1–L3；L4 明确不做）**：

1. **L1 中和**（`src/card-markdown.ts`）：卡片 markdown 里凡是**代码跨度和围栏之外**、又不是真 `img_v3_…` key 的图片引用，降级为 `🖼 alt · \`path\``；飞书点不动的相对/绝对路径链接降级为 `label · \`path\``；外链、`mailto:`、真 key、**闭合**代码跨度一律原样保留。信息不丢——路径还在，可以复制，也可以让模型用 `feishu_send_file` 补发。扫描器按上面那张表的实测结论写：**只有闭合**的反引号才保护，未闭合的、以及目标里的反引号都不保护。
2. **L2 拒收兜底**（`src/card-write.ts` + `src/index.ts`）：L1 之后仍被拒（说明有没想到的非法元素）→ **无差别剥掉所有图片引用再写一次**；CardKit 的 `sequence` 用内部**单调下限**推进（重试重复了调用方已经计过的一次写，不能复用它的号）；`card_id → message_id` 记账，实例更新仍被拒就**回退 `im.v1.message.patch`**——于是"卡片静默停在旧内容"这条路被堵死；连剥净版都被拒才告警。
3. **L3 内联真图**（`src/card-images.ts`）：正文里指向**本会话工作区内真实图片**的路径，先上传拿到 `img_key`，再把卡片改写成 `![alt](img_v3_…)` → **图片直接在卡片里渲染**（不必另发一条图片消息）。范围严格收窄：只认 `![alt](path)` 语法里的路径、只认工作区**真实路径**之内（`realpath` 后再判包含，符号链接指向外面一律拒绝）、只认真实图片格式（魔数嗅探）、单个 ≤10MB、每卡最多 8 张、单卡总预算 6s；按 `path+mtime+size` 缓存 key 并在同文件并发时**共享同一次上传**（步骤卡一次要 update 十几回）；任何失败都只是退回 L1 的文字形态，**绝不因为图而丢内容**。
4. **L4「让模型别再写」明确不做**（使用者 2026-09-23 决定）：那会破坏 WebUI 体验——**模型输出只有一份，WebUI 是它的正确渲染器**，该适配的是渲染侧的飞书，而不是让模型迁就某个渠道。

**接入点（单点兜底，不改那 ~90 处 markdown 构建）**：适配器覆盖所有自己发卡的模块；**并把 channel 工厂包一层**，因为 `channel.ts` 的回复卡/续卡/footer 是直接走 SDK 的，否则会绕过全部保护。

**验证**：`tests/card-markdown.spec.ts` 22 例 + `tests/card-write.spec.ts` 12 例 + `tests/card-images.spec.ts` 24 例（越界与符号链接逃逸、缓存与并发去重、mtime 变化重传、非图片/缺失/超限、上传抛错、预算耗尽、每卡上限、围栏内不处理）；全量 **630 passed / 41 files**，typecheck 0 error，`npm run build` 通过且 **`client/client.js` 逐字节未变**（本批只动 host 侧）。见关键坑 39。

### 变更：面板卡三处跟进（清理按钮 / 触发归属 / 子代理模型与树形，2026-09-23）

**1. 后台任务卡加「🧹 清理已完成」按钮**（`src/feishu-jobs.ts` / `src/feishu-panel.ts`）

- **语义对齐 WebUI**：WebUI 的 job list 里那个 Clear 是**只清视图**（源码注释原文 *client-side hide only; the registry keeps its records*）——飞书这边照抄：把**已结算的行**从名册里删掉，宿主注册表一条不动，聊天里已发出的历史卡也不动。
- **只在卡上确实有已结算行时才出现**（点了没用的按钮比没按钮更糟）。点完：还有运行中的行 → **重发一张干净的面板卡**（那就是反馈）；全清光了 → 回一句 `🧹 已清理 N 个已完成的后台任务`（否则清空后没有卡可发，用户看不到任何反馈）。
- **回查按被点击卡片的 message id**：面板发送器维护一份**有界**的 `messageId → 名册键` 映射（`keyOf`，上限 64 条，FIFO 淘汰）——卡片回调只带 `chatId` + `messageId`，而一个群可以有多个话题（关键坑 31），绝不按群猜。查不到就记一行 info 而不是装作没事。
- 卡**只发不更新**，所以按钮永远不会撞上「就地更新 2–3 次后回调失效」（关键坑 11）；载荷走 `behaviors`（关键坑 4）。

**2. 标记「本回合由后台任务完成通知触发」**（`src/feishu-streaming.ts`）

- **上游事实**：任务结算时 `@deepseek-ai/dsh-tool-jobs` 会塞一条**带来源的用户消息**（`source.kind = 'tool-jobs'`）：owner **空闲** → `owner.followup(...)`（**这一轮就是它开的**）；owner **忙** → `owner.inject(...)`（只是插进当前轮的上下文）。
- **判据**：DSH 把开轮的消息紧跟在 `turn/start` 之后第一个 `step/start` 后面 append，而注入的 notice 要到更靠后的某一步才被认领 —— 所以「**本回合第一条 `user/message` 的来源**」就是触发源（`turn/start` 重置两个回合级开关）。这与 WebUI 的 turn-trigger 归属同源（它按客户端专有的 `inbox-next-turn` 认领集判定，宿主侧读不到）。
- **渲染**：该回合**每一张步骤卡**正文最上方加一行 `⚡ 本回合由**后台任务完成通知**触发`（notation）；`step/start` 早于那条消息，所以占位卡是先上屏、随后**同一张卡**补上标记；若通知落在首卡 150ms 防抖窗口内，首卡构建时就已经带上（两条路径都有单测）。
- **有意不标**：忙时注入的 notice（那一轮是人发起的）。目前只认 `tool-jobs`；`schedule` / `subagent-settled` / `goal` / `agent-message` / `webhook` 等同类来源各自加一行即可。

**3. 子代理卡显示模型 + 树形连线**（`src/feishu-subagents.ts`）

- **模型列**：值来自**子会话自己**的 `request/context`（`{provider, model, contextWindow}`）——父会话的 `subagent/catalog` 与 `subagent/start|end` 都不带模型；子会话同样是普通 session，其事件本来就到这个插件的 `session/event` 订阅里（`session.append` 对每次 append 都发布，无类型过滤），所以**零新依赖、零异步读取**。未知时显示 `—`。
  - 噪音控制：模型只算"细节变化" → 走面板**非紧急刷新下限**（30s），且若此刻正有一张卡在构建中就直接跳过（那次构建已经带上新模型，`hasPending()`）。净效果：短子代理仍然只发 2 张卡（注册 / 结算带模型）。
- **树形连线**：每行记住 `parentId`（子会话 id），卡片按**深度优先**排列（父行紧跟其整棵子树），标签前画 `├─ ` / `└─ `（最后一个子节点），祖先"下面还有节点"时补 `│  `。
  - 起因：使用者反馈**全角空格缩进在飞书里"效果很一般"**——表格单元格里的前导空白会被折叠/吃掉，缩进看起来就是平铺。改画线后可见、还能看出哪个是最后一个子节点。
  - 实现坑：连接线必须写在**行内代码之外**——`tableCell()` 会 `.replace(/\s+/g, ' ')`，把 `│  `（两空格）压成 `│ `，树的竖线就错位了。
  - 兜底：父行不在名册里（被 30 分钟 TTL 清掉）时该行**当根**渲染（无连线）；被 8 行上限挤出窗口时连线仍在（会指向表外的父），卡上另有「另有 N 条更早的记录未列出」。

**验证**：typecheck（host + client）0 error；**572 passed / 38 files**（相对上一笔 +5：清理按钮的存在/载荷/清理重发/清空回执/未跟踪卡/外来载荷/回调退订、`keyOf`、`hasPending`、模型已知未知、树形兄弟/第三层/孤儿行/树序、触发标记五例等）；`client/client.js` 逐字节未变。

**实测（2026-09-23 12:20–14:33，三次重启后）**：

- **清理按钮 / 触发归属**：`run_in_background` 的 `sleep 45` 结算时（12:18:20）**我没有发任何消息**，DSH 自己开了新的一轮；该轮的步骤卡由实测走的就是这条判定（日志时间线与 `source.kind = tool-jobs` 的事实链见上）。**按钮的实际点击**只能由使用者在飞书上做——API 读回的卡片正文是实体引用（`请升级至最新版本客户端，以查看内容`），读不到按钮；回调路径本身有 6 例单测。
- **子代理模型**：让子代理显式传 `provider: minimax-cn, model: MiniMax-M3` 去建孙代理，孙代理**自己的会话日志**里 `request/context` 正是 `{"provider":"minimax-cn","model":"MiniMax-M3"}`（不是继承的）；不传时两层都继承父级 `deepseek-flash`。
- **嵌套**：本部署在 profile patch 里把 `subagent.maxDepth` 由默认 1 提到 2（**loader patch 层热应用、不需要重启**，实测同一进程 1h33m 未重启即生效）；`多子代理-父` 一次建出 `孙代理-A` / `孙代理-B` 两个孙代理（从子代理自己的会话日志读到 2 条 catalog 事件），面板在 14:32:55–58 发 4 张卡、message id 各异、无就地更新。
- ✅ **使用者目视确认（2026-09-23）**：表格与树形连线在客户端里显示正常，`🧹 清理已完成` 按钮可用（点击后确实按预期清理）。此前记的那条观测局限仍然成立——**API 只读得到卡片实体引用**（`请升级至最新版本客户端，以查看内容`），所以这类结论只能由使用者在客户端给出。

### 变更：后台任务 / 子代理**面板卡**（O9 + O10，2026-09-23，`src/feishu-panel.ts` / `src/feishu-jobs.ts` / `src/feishu-subagents.ts` / `src/index.ts` / `src/i18n.ts`）

**使用者定形（原话）**：标题不该用命令，要固定为「后台任务」；卡里要**列出全部后台任务**（命令、状态、进度、耗时、退出原因），**子代理同理**；**发卡即可、不需要就地更新**——两者都是后台任务，卡是通知而不是控制面。

**新增 `src/feishu-panel.ts`（两张卡共用的只发不更新快照发送器）**，四条规则：

1. **同一刻合并**：同步突发（一步里起 3 个后台任务）只发**一张**卡，卡在 flush 时**重新渲染**，所以永远是最新名册；
2. **非紧急刷新有下限**（默认 30s）：名册变化（新增行 / 状态翻转 / 结算）是紧急的、立即发；**只有进度文案变了**的刷新排队等下限——否则一个每秒改进度的任务会每秒一张卡。这是**可调**的（`refreshMs`）；
3. **指纹去重**：卡的结构指纹与"上一条**已送达**的"相同就不发；**耗时这类由时钟产生的文本不进指纹**，所以"时间流逝"本身永远不能成为发卡理由；
4. **按 chat 串行**：同一聊天的发送排队，后发的快照不会排到先发的上面。

新名册的**首卡既不延迟也不去重**（关键坑 12：只会看到新触发的防抖会让名册一直不可见）。话题纪律沿用调用方给的坐标（`replyTo` + `reply_in_thread`，关键坑 25/31）；与步骤卡的先后顺序仍由既有的卡片屏障负责，本模块不需要自己的屏障。

**`src/feishu-jobs.ts` 重写：一任务一卡 → 一聊天一张面板卡**

- **标题固定** `🧩 后台任务`（不再拿命令当标题），表列 = 状态 · 任务 · 编号 · 耗时 · 进度/结果；每次触发**发新卡**，**不再就地更新**、也不再发灰色「已失效」卡。
- **判据不变**（关键坑 37）：只列**模型真的拿到 jobId** 的后台任务，前台 `bash`/`pwsh` 调用既不进表也不发卡。
- 终态那一行**留在表里**（`removed` 只清账不动名册），后续卡片仍能看到它刚结束的样子——这正是旧实现丢掉的信息。
- 名册**有界**：一张卡最多 **8 行**（`PANEL_MAX_ROWS`，多余的按"另有 N 条更早的记录未列出"提示），已结算的行 **30 分钟**后（`PANEL_ROW_TTL_MS`）从名册里清掉；聊天里的历史卡不受影响，它们就是记录本身。

**新增 `src/feishu-subagents.ts`：一聊天一张 `🤖 子代理` 面板卡**

侦察结论（原「实施前要侦察」的第 1 条）：**子代理的终态没有会话事件**。`subagent/catalog` 只在**创建**时 append 到父会话，running → inactive 没有任何 `session/event`。可用的是宿主自己的 lifecycle 扇出 `subagent/start` / `subagent/end`（`packages/subagent/subagent/src/lifecycle.ts`），**按委派父级做 scoped dispatch**——本模块用 `{ global: true }` 注册（与 DSH 自己的 invariant 同一写法），因此不受作用域过滤影响。据此：

- **两张事实按子会话 id 关联**：`subagent/catalog`（会话事件）给"谁被创建了 + 模式 + 委派描述 + 创建时间"，`subagent/start` / `subagent/end` 给"这一轮开始 / 结束 + 停止原因"。宿主先 `establishCatalogChild` 再 `observeRun`，所以行一定先存在。**不需要** `listChildren` / `listDescendants`（因此**没有**每事件一次的异步全量读取，也不需要节流），也**不需要**新依赖（`dsh-subagent` / `dsh-scope` 都不是本插件 peer）。
- **归属**：父会话是本插件已知的**子**会话 → 孙代理，同一个聊天、深度 +1；否则父会话能解析出飞书聊天 → 直接子代理；否则（没人绑定的会话）**不渲染**。表里用**缩进**表示嵌套，不占第六列。
- **状态**：`🔄 运行中` / `✅ 已完成` / `❌ 失败` / `⛔ 已中止` / `🚫 已拒绝` / `⚠️ 超出 token 上限` / `⏹️ 已结束`（未知停止原因）。续谈型子代理再次被唤醒时该行**回到运行中**并重新计时。
- **已知不覆盖**：**进程外**子代理（`local: false`，如 claude-code / codex provider）没有本地子会话、不 append catalog，lifecycle 事件又不带聊天归属 → **不列**。当前部署只用 in-process provider，如将来启用进程外 provider 需要再补归属（可读 `subagent/start` 的 scope carrier）。

**验证**：typecheck（host + client）0 error；**555 passed / 38 files**（新增 `tests/feishu-panel.spec.ts` 18 例、`tests/feishu-subagents.spec.ts` 21 例，重写 `tests/feishu-jobs.spec.ts` 30 例：门控、面板合并、指纹去重、刷新下限、上限与提示、跨聊天隔离、失败重试、`removed` 保留行、嵌套归属、终态映射等）；`npm run build` 通过，`client/client.js` **逐字节未变**（只改 host 侧）。

**上线核对（2026-09-23 12:00:57 重启后）**：

- **重启**：`MainPID` 3926849 → **3964870**，启动时刻 11:38:18 → **12:00:57**；`systemd-run` 独立 cgroup（关键坑 14，脚本 `sleep 40` 后重启、不在同一脚本里自检）。启动序列 `apply()` → `startFeishuStreaming` → `[ws] ws client ready` → `dsh web:` banner，`error|failed|already registered` **0 命中**；`lib/index.js` 含 `startFeishuSubagents` / `jobPanelTitle`。
- **实测（探针，12:02:41→12:03:09；采样器跑在独立 systemd 单元里，只读聊天记录）**：先用 `run_in_background` 起 `sleep 25; echo panel-probe-done`（job `bash-N`），并前台调一次 `subagent`（描述 "Panel card probe"）。窗口内与两张面板卡相关的消息**恰好 4 条**：
  - `12:02:45` **`🧩 后台任务`**（任务开始，1 行，状态运行中）；
  - `12:02:45` **`🤖 子代理`**（子代理注册，1 行，运行中）；
  - `12:02:48` **`🤖 子代理`**（同一次运行的终态：**新消息**，不是就地更新）；
  - `12:03:09` **`🧩 后台任务`**（任务 `exit code: 0` 后的**新消息**）。
- **「只发不更新」被证实**：两张 `🧩 后台任务` 的 **message id 不同**（采样器全程没有对它们报过 `CHANGED`），即终态是**新卡**；同一窗口里**没有**任何多余的 job 卡（该轮的前台 `bash` 调用、读日志等都没进表）。
- ✅ **使用者目视确认（2026-09-23）**：表格在客户端里观感正常（列宽、长命令截断、zh/en 排版都没问题）。观测局限不变：卡片**正文**在 API 侧读到的是卡片实体引用（`请升级至最新版本客户端，以查看内容`），**用 API 看不到表格**，这类结论只能由使用者给出。备用改法仍保留——若哪天某客户端渲染不佳，把 `renderTable` 一处换成"一行一个任务"的列表即可（`src/feishu-panel.ts` 单点）。

### 修复：任务卡只镜像真后台任务（关键坑 37）+ 步骤卡思考期占位（O1，2026-09-23）

**问题（使用者报）**：每个工具调用旁边多出一张卡，标题就是那条命令 —— 看起来像某一步的卡片被拆了出来。

**根因**：DSH 里「job」≠「后台任务」。`promoteOnTimeout` 默认开，所以**每个前台 `bash`/`pwsh` 调用**（以及后台 `terminal_send`）都会注册成 job（让命令一开始就可见、可 kill、超时可提升），而 `src/feishu-jobs.ts` 原本的判据是「registry 里有 job 就发卡」→ **每个工具调用多一张卡**（实测同窗口 51 次 bash 调用 ↔ 51 张这种卡）。`JobView` 里没有前台/后台标志，会话事件流里也没有 job 事件；唯一能区分两者的事实是**工具结果文本**（`JobSpec.label` 的官方定义即「the command; the delegation description」，所以卡标题才会是命令 / 委派描述）。

**修复**：

- 判据改为「模型真的拿到了 jobId」：`src/feishu-streaming.ts` 把每条 `tool/result` 转发给任务卡模块，后者用**按工具名固定的整行句式**（`started background job <id>` / `started background subagent job <id>` / `workflow "…" started in the background as job <id>.`，只认第一非空行，工具名限制为 `bash` / `pwsh` / `terminal_send` / `subagent` / `subagent_fork` / `workflow`）提取 id，**只有确认过的任务才建卡**；owner 与会话不一致、或 registry 里查不到该句柄时记日志并跳过（不猜聊天，关键坑 31）。
- 首卡从**已缓存的最近投影**构建（确认通常在 `registered` 之后、`settled` 之前到达），仍然不防抖。
- **不再把终态卡改写成灰色「已失效」**：`settled` 必然先于 `removed`，卡上已经是终态事实，改写只会丢信息（那句文案还指向一张并不存在的「最新卡片」）。现在任务离开可见集合只清账、不动卡。

**同时实现 O1（步骤卡思考期占位）**：`step/start`（模型请求发出前）立即发出「🧠 深度思考中…」卡（带轮/步号），并按 **5s** 刷新已用时；`assistant/message`（reasoning / 文本）、`tool/call`、`tool/result` 全部在**同一张卡**上就地更新 —— 即「占位 → 思考 → 工具调用 → 结果」四阶段一张卡。某步最终没有任何可显示内容时，占位卡在 `step/end` 折叠为「本步无输出」，不会一直停在思考中。

**验证**：typecheck（host + client）0 error；**512 passed / 36 files**（新增 13 例：句式正反例、门控、owner 守卫、`removed` 不再改灰卡、占位卡四个阶段 + 结果转发）；`npm run build` 通过，`client/client.js` 逐字节未变（本次只改 host 侧）。

**上线核对（2026-09-23 11:38:18 重启后）**：

- **重启**：`MainPID` 3110625 → **3926849**，启动时刻 02:33:24 → **11:38:18**；重启单元 `Result=success` / `ExecMainStatus=0`（`systemd-run` 独立 cgroup，关键坑 14）；启动序列 `apply()` → `startFeishuStreaming` → `[ws] ws client ready` → `dsh web:` banner，journal 无 error。
- **修复生效（实测）**：重启后第一个回合（第 82 轮）聊天里只有 **2 条消息、都是步骤卡**（`工具完成 · 第 82 轮 · 第 1 步` / `工具调用 · 第 82 轮 · 第 2 步`），**`✅ <命令>` 这种 job 卡 0 张**、灰色「已失效」卡 0 张 —— 而该轮有多次前台 bash 调用，修复前会一一多出卡片。
- **占位卡生效（journal 证据）**：该轮出现 `[message] card already sent for this step → updating`，即**卡片在模型消息落地之前就已经在屏幕上**（旧路径下首卡只会在 `assistant/message` 或首个 `tool/call` 时发出）。占位标题「🧠 深度思考中…」会在思考结束时被就地更新掉，所以它只在"正在思考"那一刻可见（长思考步骤最明显）——✅ **使用者已目视确认（2026-09-23）**。观测局限不变：它会被就地更新掉，**事后再拉卡片历史只能看到末态**，所以这类「瞬时态」结论只能由使用者给出。
- **真后台任务实测（11:42，探针；观察者放在独立 systemd 单元里，不占用前台）**：`run_in_background` 的 `sleep 18`（job `bash-9`，exit 0）→ ①工具调用**立刻返回** `started background job bash-9`；任务存活期间（11:42:34→53）第 3、4 步照常跑完（11:42:37→45），**前台不被阻塞**；②聊天里**只多出一张卡**：11:42:34 为 `🔄 sleep 18; echo probe2-done`，11:42:53 **同一条消息**就地变成 `✅ …`（用完整 message id 核对过，不是新发一张）；③该窗口共 4 张步骤卡 + 1 张任务卡，**0 张多余卡**（含同批的前台 `systemd-run` / `date` / 读日志这些 bash 调用）。
- **占位卡现场（11:42，同一探针）**：采样器抓到 `🧠 深度思考中… · 第 84 轮 · 第 3 步`（11:42:37）→ `工具调用 · 第 84 轮 · 第 3 步`（11:42:40）→ `工具完成 · 第 84 轮 · 第 3 步`（11:42:43），第 4 步同样（11:42:43 → 11:42:45）——「占位 → 思考 → 工具调用 → 结果」四阶段同一张卡的实测证据。

> 备注：11:40 的第一轮探针把轮询脚本放在了**同一个 step 的前台**，那一步因此被阻塞了 34 秒——那是观察者的代价，不是后台任务的（`run_in_background` 的工具结果本身就是立刻返回的 `started background job <id>`）。该轮只用于验证卡片数量，**"不阻塞"以 11:42 这轮为准。**

### 上线：P6 批次已重启生效（2026-09-23 02:33），逐项核对结果

- **重启**：`MainPID` 3017371 → 3110625，启动时刻 01:50:34 → **02:33:24**；重启单元 `Result=success`（`systemd-run` 独立 cgroup，关键坑 14）。
- **启动序列**：`apply() called, sessionController= available userQuestions= available approval= available` → `startFeishuStreaming` → `[ws] ws client ready` → `dsh web:` banner；**journal error 计数 0**。
- **后台任务注册表**：`ctx.get('jobs')` **拿到了**服务——那条「no background-job registry in this composition」出现 **0** 次，任务卡功能是开的；job 卡失败告警 **0** 次。
- **产物**：`lib/index.js` 与 `client/client.js` 均为本批次重建（分别含 `startFeishuJobs` 与 `plugins.detail.*`）；工具调用正常（关键坑 28 的双实例未复现），飞书入站/出站链路正常。
- ⚠️ **一个观测局限（如实记录）**：`src/feishu-jobs.ts` 只在**失败时**记日志，而它的卡走 `channel.send`（**不打日志**）——`[send] instance card=` 那条日志是 `feishu-streaming.ts` 的**步骤卡专用**。因此 **journal 无法证明任务卡是否送达**，只能证明「没有失败」；任务卡到没到只能在飞书里目视。
- ⚠️ **页面级效果仍留给使用者确认**：插件详情页的徽章 / 「扫码配置」按钮 / 「连接与扫码」区块（含二维码），以及设置页「打开配置文件」按钮回归与那句指路。

### 变更：后台任务卡（`src/feishu-jobs.ts` / `src/index.ts` / `src/i18n.ts`）

- **一个后台任务一张卡**，发在**它所属会话绑定的那个飞书会话**里：`registered` 建卡 → `progress` / `stopping` **就地更新同一张卡** → `settled` 立刻刷新为终态（completed 绿 / failed 红 / killed 灰 / stopping 橙）→ `removed` 用 `renderSupersededCard` 改写为「已失效」。卡上**没有按钮**（带按钮的卡不能连续就地更新，关键坑 11），因此也不提供 kill；**未绑定会话或无主的任务一张卡都不发**——绝不按群猜话题（关键坑 31）。
- **首次发卡永不防抖**：`progress` 变化比合并窗口（300ms）还快的长任务，如果首发也进防抖就会被一次次推迟，直到它安静下来才出现——正好反了。所以只有**就地更新**参与合并，首发立即发；发送失败后的重试也不早于这个窗口（不会变成无界重试）。
- **按 job 串行链**：同一任务的 send/update 串起来，避免「首次 send 还没返回就 update」——那会拿着还不知道的 messageId 去 patch，或者干脆多发一张卡（关键坑 12）。
- **记账有界**：`removed` 直接删；宿主不发 `removed` 时，已结算的记账在下一次**结算**或下一次建卡时按 30 分钟 TTL 清掉。注册表监听器是同步派发的，整个 handler 被 try/catch 包住（监听器抛错会打断注册表派发）；`dispose()` 退订并清掉所有待触发定时器。
- **可选服务**：`ctx.get('jobs')` 判 undefined、不进 `inject`（关键坑 2）——组合里没有该服务时只记一行 info，插件照常启动，只是没有任务卡。
- **测试**：新增 `tests/feishu-jobs.spec.ts` **18 例**（建卡、就地更新不重复发卡、三种终态、未绑定会话一张都不发、重复 `registered` 不重发、`dispose()` 之后不再发、发送抛错不打挂订阅、首发不被防抖吞掉、300ms 合并）。全量 **499 passed / 36 files**、typecheck 0 error。

### 变更：扫码与连接状态移到「插件」详情页，设置页只管配置（`src/client/`）

- **分开摆放**：**配置**（凭据 / 访问策略 / 卡片显示）留在 DSH **Settings → 飞书与 Lark**；**连接状态与扫码授权**搬到 **Plugins → 飞书与 Lark 详情页**，通过三个根作用域槽位贡献——`plugins.detail.badge`（标题旁的状态标签）、`plugins.detail.actions`（头部的「扫码配置 / 重新扫码」）、`plugins.detail.section`（页面内容之下的「连接与扫码」区块，二维码在这里）。设置页保留一句指路。
- **每个贡献点都认 subject**：只对 `kind: 'bundle' | 'row'` 且 `pkg.name` 是本插件的页面渲染，其它插件的详情页返回 `null`——**而且不订阅、不发请求**。三个 entry 都是「guard + body」两段：guard 先判 subject，订阅发生在只命中时才挂载的子组件里；这样既不会在早退之后调 hook（切页会打乱 hook 顺序），也不让别家的详情页触发我们的状态读取。
- **注册 id 用自己的新值**：`plugins.detail.*` 的单元格 id 是 `lark-channel`（不是壳层的任何 id），所以是**在旁边新增单元格**，而不是遮蔽别人的条目（关键坑 35）。
- **是「扫码配置」而不是「重新连接」**：浏览器侧强制重连**不可达**——宿主 `reconcile()` 按**连接指纹**门控（指纹不变直接返回），四个调用点全在宿主侧（扫码完成 / 凭据引用更新 / 配置热更新 / 进程启动）。所以这里给一个**有真实副作用**的动作，而不是一个点了不会重连的按钮；`docs/feishu-setup.md` 写明了这一点与两个可用替代（改一次连接相关配置触发 reconcile，或重走授权）。
- **控制器拆分**：`LarkSettingsCardController` 只留表单 + 凭据（新增 `rereadCredential()`）；连接与扫码抽到新的 `LarkChannelStatusController`——**懒读**（第一个订阅者才发请求）、**最后一个订阅者离开即停轮询**、`dispose()` 兜底、每个请求另有 10s abort 上限（关键坑 29）。共享的 30 行 `SnapshotStore` 是零依赖实现；注释写明了为什么不用平台那份（采用它要 devDep + 打包 `external` + vitest alias 三处协同，就是关键坑 18 那个三件套），以及 `latest` dist-tag 陈旧这个坑。
- **文档同步**：`README.md`（中英双语「两个页面」+ 快速开始第 3 步改为先去 Plugins 详情页扫码、新增第 5 步回 Settings 调策略/显示）与 `docs/feishu-setup.md`（扫码三步改从详情页进入、新增「为什么是扫码而不是重新连接」、注明设置页只管配置）。
- **验证**：build ✅、typecheck **0 error**、全量 **497 passed / 36 files**；`tests/client.spec.ts` 11 → 25（新增覆盖 subject 过滤、徽章/按钮/区块渲染、懒读与「最后一个订阅者离开即停轮询」）。**页面级渲染仍留给使用者在浏览器里目视确认。**

### 变更：会话面板支持置顶 / 取消置顶（`src/feishu-session.ts` / `src/index.ts` / `src/i18n.ts`）

- **宿主能力**：`workspaceRegistry` 上有一份 **registry 全局、按置顶顺序**的 `pinnedSessionIds`，外加两个**幂等**方法 `pinSession(id)` / `unpinSession(id)`（已置顶再 pin、未置顶再 unpin 都是空操作）。这与 WebUI 侧边栏的置顶是同一份数据。
- **面板**：新增「📌 置顶」「📍 取消置顶」两个按钮（与切换 / 断开 / 归档 / 分叉 / 改名同一行）。点完发一条确认文案，并把面板**重绘一次**，让 📌 标记跟上注册表。
- **标记**：`/session` 面板的下拉项与 `/session list` 表格里，已置顶的会话名前面加 `📌`。表格**不加列**、只加前缀，所以 `sessionListTableHeader` 的列数不用动。
- **归档互斥**：给已归档会话置顶时宿主抛 `WorkspaceArchivedSessionPinError`，插件**按 `name` 鸭子类型识别**（宿主抛的类，插件可能持有另一份副本，与关键坑 28 同源）并回「已归档，无法置顶——请先取消归档」，而不是一句泛泛的失败；注册表没暴露方法时只记 warn、不发消息。
- **测试**：`tests/feishu-session.spec.ts` 新增 5 例——置顶与取消置顶各一条并核对确认文案、归档互斥走专门文案、注册表缺能力时只告警、📌 出现在下拉与列表且未置顶项**不带**标记。该文件 14 → 19 例。

### 变更：模型选择改走宿主自己的模型目录（`src/feishu-model-select.ts`）

- **背景**：模型选择器此前自己拼三份数据——`llm.listProviders()`、`llm.listModels(provider)`，再对**单个**模型调 `llm.resolveModelInfo()` 取推理档位。宿主的 `sessionController.modelCatalog()` **一次**就答完这三件事，还带上**可读模型名**（`name`）与每个模型的 `reasoning.efforts`。
- **改法**：新增两个内部助手 `discoverProviders()` 与 `discoverModels(provider)`，内部先读 `sessionController.modelCatalog()`；`modelCatalog` **不存在、或读取抛错**时回落到原来的 llm 目录路径（并留一条 warn 日志）。`resolveModelInfo` 现在只出现在回落路径里。
- **为什么能如实映射**：`LlmProviderInfo` 恰好就是 `{id, name}`，而 `LlmModelInfo` 除 `provider`/`id`/`name` 外全是可选字段 —— 所以目录项可以直接构造成这两个类型，**没有类型强转**。
- **测试**：`tests/feishu-model-select.spec.ts` 新增 4 例——目录路径渲染可读名且**完全不碰 llm**、目录读取失败时回落并告警、宿主没有目录时走 llm、确认时按目录的档位自动降级（给 `low` 而目录只有 `high` → 落 `high`）。本文件 7 → 11 例。

### 修复：不再压掉壳层的「打开配置文件」按钮（`src/client/index.ts`）

- **背景**：插件从上游 dsh-lark 继承了一条 `settings.action` 注册——与壳层 `ui-settings-general` 的 `open-document` **同名同 id**、`priority: -1`，渲染一个什么都不画的分支，旧注释写的是「替换掉壳层那个按钮」。这条注册**没有任何代码、注释或提交信息解释过为什么**要压它（在 fork 点上就已经是这样）。
- **为什么它其实是错的**：`settings.action` 是**根作用域**的 list 槽位，单元格按 `name` + `id` 遮蔽、且 **`priority` 最小者渲染**。所以 `-1` 压掉的不是「我们这一节」，而是**设置页里每一个 section** 的同一个按钮——包括壳层自己的「常规」页。
- **那个按钮该不该在**：该在。宿主 `settings-controller` 对 `hasDocument` **无条件返回 `true`**，`openSettingsDocument()` 会先 `prepareDocument()`（文件不存在就创建）再交给系统原生打开器；而且 0.1.7 之前我们的配置**正是**写在那份文档里（`settings.yaml` 的 `lark-channel` 段）。
- **改法**：删掉这条注册，并把结论写进代码注释（说明为什么删、以及"别按『压掉壳层』的思路加回来"）。
- **验证**：`client/client.js` 里 `open-document` 出现次数 **0**；typecheck 0 error、458 tests 全绿。页面上重新出现「打开配置文件」按钮这一**视觉效果**留给使用者在浏览器里目视确认。

### 变更：插件在「插件」页有了本地化名称与图标（`package.json` / `locale/` / `icon.svg`）

- **本地化显示名**：新增 `locale/en.json` 与 `locale/zh.json`（各含 `meta.title` / `meta.description`），并在 `exports` 里放行 `./locale/*.json`。DSH 的插件清单按「**语言 id 作文件名**、且必须与 `en.json` 同目录」的规则读取这些文件，`title` 缺失时回落成包名——所以此前插件页显示的是 `@starxer/chatterbox4dsh` 这个技术名。
- **图标**：新增 `icon.svg`（64×64 圆角蓝底 + 白色对话气泡），在 `package.json` 顶层声明 `icon` 为**相对路径**。清单读取器接受 SVG/PNG/JPEG/WebP、≤256 KiB、且必须落在 manifest 目录内；越界路径、非法扩展名或超限会让整个 `meta` **只剩一条 `error`**（标题描述也一起没有），所以这三条约束是硬要求。
- **`files` 白名单**同步加入 `icon.svg` 与 `locale/*.json`——否则 npm 包里不会有这两个资源，安装后图标与本地化名都会消失。
- **验证**：直接调用宿主自己的 `readPluginMeta('<包名>', '<profile>/package.json')`（由 `@deepseek-ai/dsh-app-boot` 导出，**就是插件清单用的那个函数**），返回中英两套标题与描述 + `data:image/svg+xml;base64,…`，且**没有 `error` 字段**。

### 变更：设置页改用 DSH 原生配置表单与凭据服务，删除自建 HTTP 写路径（`src/client/` / `src/web.ts` / `src/index.ts`）

- **背景**：插件此前自带一整套设置页后端——客户端把改动 `POST /dsh-feishu/settings`，宿主侧 `src/settings-api.ts`（140 行）负责**字段白名单、密钥脱敏、`expectedRevision` 版本栅栏**。DSH `0.1.7` 已提供等价且更完整的能力，这层自建基础设施可以整块删掉。
- **字段读写改走 `ctx.configForms`**（`ui-settings` 的客户端服务）：`configForms.get('lark-channel')` 取得该 profile 行的表单控制器，`mutate(ops, revision)` **一次提交全部改动**；**版本栅栏、宿主校验、持久化、被拒后重载由 DSH 自己完成**。`whileServed(['lark-channel'])` 保证宿主没组合这一行时页面上不出现任何痕迹。
- **密钥值不走配置字段，走凭据域**：`ctx.remote.credentials.describe([ref])` 读状态、`.set(ref, value)` 写、`.unset(ref)` 删除（引用默认 `DSH_LARK_APP_SECRET`），并用 `credentials/reference-updated` 事件在别处改了同一引用时刷新徽章。「留空 = 保留」由**只在用户真的输入了内容时才写**保证；清除只能走独立的删除按钮。
- **页面位置不变**：仍是 Settings → 飞书与 Lark 标签页（`settings.section`，id / order / label 与之前一致），因此 README 与 `docs/feishu-setup.md` 的指路无需改动。这些字段都是 `.volatile()`，保存**不需要重启 Harness**。
- **宿主只留一个自建路由**：`/dsh-feishu/provision` —— 扫码配置与飞书连接状态，这两件事没有原生对应物；GET/POST 统一返回 `{ runtime, provision }`。
- **删除**：`src/settings-api.ts`、`tests/settings-api.spec.ts`、旧的 `src/client/LarkSettingsSection.tsx`（fetch 版）、`SETTINGS_PATH` 与 `handleSettingsRequest`。
- **附带清理**：`dsh.client.inject` 补上 `@deepseek-ai/dsh-client-ui-plugin-manager` 与 `@deepseek-ai/dsh-api-remotes`（与官方 `ui-settings-web-search` 的清单逐项一致，纯解析顺序提示，不新增 npm 依赖）；测试里一个私网 IP 字面量换成 RFC 5737 文档地址。
- **验证**：typecheck 0 error、build ✅（`client/client.js` 重建）。测试数 472 → 458：删掉的 11 例属于已删除路由的专属用例，客户端用例改写为新的服务面（保存时 ops 与 revision 正确、留空不写凭据、删除凭据、四个显示开关的联动、凭据徽章、扫码与运行状态）。
- **注意**：宿主与客户端的载荷形状一起变了（`{ runtime, provision }`），**两侧需同时重启**；只刷新页面会看到运行状态停在 `connecting`。
- **实测（2026-09-23 00:13 重启后）**：服务 `active`、插件 `apply()` 正常、`[ws] ws client ready`、journal **无 error**；产物核对确认线上就是新代码——客户端含 `whileServed` / `lark-channel` / `settings.section` 且 `dsh-feishu/settings` **0 处**，宿主只剩 `dsh-feishu/provision`。**页面级行为**（保存、留空保留凭据、删除凭据、运行状态徽章）留给使用者在浏览器里目视确认。
- **已知限制**：凭据徽章只反映**凭据域**（按 `appSecretRef` 引用查）。若某个部署仍在用已废弃的**字面量 `appSecret`**（明文写在配置里，原生表单快照会把它脱敏掉），徽章会显示「未配置」而通道其实可用——本机走 `appSecretRef`，不受影响。

### 新增：归档运行中的会话先问「停止并归档」（`src/feishu-session.ts` / `src/i18n.ts`）

- **背景**：DSH `0.1.7` 起 `archiveSession(id)` 会**拒绝仍有活动的会话**（`WorkspaceActiveSessionError`，列出 turn / subagent / job / schedule）。此前的处理是让这个错误落到通用的「操作失败」卡上——安全（不会静默杀掉正在跑的 turn），但用户只看到一句英文报错，也没有"要不要停"的选择。
- **改法**：对齐 Web UI 的「先问再停」。第一次归档**不带** `stopActivity`，因此任何情况下都不会静默停止正在跑的工作；若 DSH 回以活动错误，就发**第二张确认卡**，写明仍在运行的活动类型（turn / 子代理 / 后台任务 / 定时任务），确认按钮变成「停止并归档」；**只有这张卡的确认**才调用 `archiveSession(id, { stopActivity: true })`。其它错误仍走原来的失败卡。
- **错误识别用鸭子类型**（`name === 'WorkspaceActiveSessionError'` + 读 `activity[].kind`），不用 `instanceof`——错误由宿主抛出，而插件可能持有同一类的另一份副本（与关键坑 28 同源的风险）。
- **验证**：新增 6 例（卡片文案与按钮、鸭子类型识别、二次确认后才停、非活动错误仍出失败卡）。472 passed / 36 files，typecheck 0 error，build ✅。

### 变更：会话列表改读宿主投影，不再重放实时会话日志（`src/harness.ts` / `src/index.ts`）

- `Session.snapshotEvents()` / `eventAt()` / `ownEvents()` 已被 DSH 弃用（2026-09-09 决策：「既有逻辑可以暂不迁移，但**禁止新增调用**」）。`/session` 列表过去对**活动中的**会话读实时事件快照，用来取标题、预设和「是否空白」。
- 现在改为读宿主自己维护的**投影**：`title`、`agentPreset`、`sessionListMetadata`（空白位 + 最近一次提示时间），活跃度用与 Web UI 相同的口径 `max(header.createdAt, lastPromptAt)`——于是聊天列表与 Web UI 列表由**同一个来源**得出，不再各扫各的日志。投影服务用 `ctx.get` 读取（**不进 `inject`**，宿主没有该服务也能启动，关键坑 2）；服务缺失时保留原有的日志回放路径。
- 剩下的一处弃用调用（`summarizeTurn`）**有意保留**，并在注释里写明原因：它需要**单轮**的原始事件（逐步计时、assistant 流、tool/result 配对、事件时间）才能还原 Web UI 的轮次指标，而现有投影不提供逐步计时；它也没有新增任何事件依赖。

### 清理：客户端清单里解析不到的包 + 影子注册补注释（`package.json` / `src/client/index.ts`）

- `dsh.client.inject` 里的 `@deepseek-ai/dsh-client-runtime` 在 `0.1.6` / `0.1.7` 都解析不到（该字段只是解析提示，不报错）→ 移除；单测同步改为断言「不含它」。
- `settings.action` 的影子注册（`id: 'open-document'` + `priority: -1`）补注释：说明它与壳层 `ui-settings-general` 的注册**同 id、因而替换掉**那个「打开文档」动作，以及 id 必须保持一致、否则该动作会重新出现。意图未再核实，注释如实标注。

### 修复：恢复会话时按**会话记录的 preset** 挂载，不再静默套用插件配置默认（`src/harness.ts`）

- **现象**：进程重启后第一次收到消息（或 `/session` 切换到一个未激活的会话）时，会话**实际运行在 `agentPresets.defaultId`（`standard`）下**，与它记录的 preset 不一致。DSH `0.1.7-alpha.1` 上表现为：会话 header、`/status`、footer 都写 `cordis`，但工具集里没有 `cordis_inspect` / `plugin_manager`，随附技能目录也是空的（`standard` 的预期行为）。**这不是 0.1.7 的回归**——同一现象在 `0.1.6-alpha.2` 上已复现过。
- **根因**：插件的冷会话重建路径（`createAgent`）在**恢复**分支里也用 `creation?.agentPreset ?? config.agentPreset` 解析 preset；本部署的 profile 行没有配 `agentPreset` → `agentPresets.resolve(undefined)` 回落到默认 preset，随后把这个 preset 的 `setup` 交给 `agents.resume(...)`，**覆盖掉会话自己记录的组合**。宿主自己的恢复路径（`session-controller` → `presetForObservation`）读的是 `agentPreset` Session 投影（`header.agentPreset`，被较晚的 `agent-preset/selected` 覆盖），插件绕过了它。
- **改法**：恢复分支先读会话记录——`header.agentPreset`，被日志里最后一条 `agent-preset/selected` 覆盖（与 `getSessionMeta`、`/session list` 已在使用的规则一致）——再挂载它；**新建会话仍用配置 / `/new` 指定的 preset**。记录里的 preset 在当前安装中无法解析时（例如只以扫描目录形式存在过的 preset）不阻塞恢复：回落到配置默认并打一条 `console.warn`。
- **验证**：新增 5 例（新建会话仍用配置 preset；恢复按 header 挂载；`agent-preset/selected` 覆盖 header；未知 preset 回落并告警；只读日志头部恢复 preset）。464 passed / 36 files，typecheck 0 error，build ✅（`client/client.js` 未变）。

### 兼容：对齐 DSH `0.1.7-alpha.1`——设置服务换代为 `SettingsForms`、preset 包改名、扁平的 `tool/result`、归档语义（`src/config.ts` / `src/index.ts` / `src/feishu-streaming.ts` / `src/feishu-toolcalls.ts` / `src/feishu-session.ts` / `package.json`）

- **依赖范围**：`@deepseek-ai/dsh-*` 整体 `^0.1.6-alpha.1` → `^0.1.7-alpha.1`（预发布 comparator 只在同一 `major.minor.patch` 内生效，旧范围永远不会满足新版本）；`@deepseek-ai/schemastery` `^3.18.1` → `^3.18.3`（新增 `.volatile()`）；`@deepseek-ai/cordis` `^4.0.1` → `^4.0.3`。
- **设置：`settings.register()` / `settingsScope.get()` / `scope.watch()` 在 0.1.7 全部被删除**（服务更名为 `SettingsForms`，只剩 `configure / describe / update / replace / mutate / prepareDocument / documentPath`）。改法：
  1. 配置**直接从 `apply(ctx, config)` 收到的 live Config 读**——每个可编辑字段现在是 `.volatile()` 引用，`Volatile.get()` 才是当前生效值。`resolveSettingsConfig()` 因此接受 `ConfigInput`（`LiveConfig | Config`），新增 `readField()` 同时兼容引用与普通值（单测、以及任何直接传已解析值的宿主仍可用）。
  2. `ConfigSchema` 的**每个字段都声明 `.volatile()`**：0.1.7 拒绝写非 volatile 字段（`has no volatile fields` / `Config field "…" is not volatile`），而 volatile 字段正是原来 `{ applies: 'live' }` 的语义——写入进运行中的引用、**不重挂插件**。
  3. 命名空间 **`ns` 现在是 profile 行 id**（`describe()` 按 `entry.options.id` 索引），改为从自身 fiber 反查（`ctx.fiber.entry.options.id`），不再依赖「插件恰好叫 `lark-channel`」。
  4. `scope.watch(cb)` → `ctx.on('loader/volatile-update', cb)`（0.1.7 把值提交进引用之后，向**该配置所属 fiber** 发这个本地事件）。`/display`、`/lang`、设置页写的仍是 `settings.mutate(ns, ops, revision)`，签名未变。
  5. 插件自带设置页，按官方约定用 `settings.configure({ auto: false }, ctx.fiber)` 关掉「自动生成页面」（不改变配置读写能力）。
  6. `locale: 'auto'`（跟随 DSH 界面语言）此前用 `settings.get('locale')` 读取，该 API 已删除；改为从 `describe()` 的表单投影里取，并**加了一秒 TTL + 「写入即失效」的缓存**——`currentLocale()` 在每次卡片重绘时都会走，而 `describe()` 会重建每个条目的表单并读 profile 目录，不能放在热路径上。
- **preset 包改名**：`@deepseek-ai/dsh-agent-presets` 整包删除 → `@deepseek-ai/dsh-agent-preset-registry`。服务名与 `list / resolve / mount / defaultId` **全都不变**，插件逻辑零改动，只换了类型引入的包名与依赖项。
- **`tool/result` 消息被拍平**：旧形态是 user 角色、真正的 `{ content, isError }` 嵌在 `content[0]`（一个 `tool-result` 块）里；0.1.7 直接把 `{ role: 'tool', toolCallId, content, isError }` 放在 message 上。插件原来读嵌套块，**失败会被渲染成成功**（内容靠兜底侥幸显示）。改为读 message 自身的 `content` / `isError`，并新增回归测试锁死「失败必须渲染成 ❌ 失败」。
- **`archiveSession()` 拒绝运行中的会话**：0.1.7 新增 `options.stopActivity`，不传且会话仍有活动时抛 `WorkspaceActiveSessionError`（列明是 turn / subagent / job / schedule）。插件**刻意不传 `stopActivity`**——Web UI 在停掉一个 turn 之前会先征求确认，而这里的失败已由既有 `try/catch` 渲染成一张报错卡，不会静默杀掉正在跑的 turn。飞书侧更友好的「是否停止并归档」确认卡留作后续。
- **未改但要留意的语义**：`snapshotEvents / eventAt / ownEvents` 已被标 `@deprecated`（仍可用，后续迁 `sessionProjections`）；`sessionController.prompt()` 的 content 契约换成 base64 / `{ type: 'file', receiptId }`——插件里那条 `return false` 回落到 `agent.steer/followup` 的绕行**必须保留**。
- **验证**：`npm run typecheck` 0 error，`npm test` **459 passed / 36 files**（新增 3 例：扁平 `tool/result` 的失败态、live Config 引用读取、数组字段拷贝），`npm run build` ✅（`lib/index.js` 与受跟踪的 `client/client.js` 一起更新；本次客户端代码零改动）。
- **其余升级前置项属于部署数据**（legacy `settings.yaml` 的段导入、默认 preset 回落、目录型 preset 在 0.1.7 不再被发现），不在插件代码范围内。

### 修复：群里新建话题建 DSH 会话时，创建流程的卡片被发到另一个话题（`src/card-topics.ts`（新）/ `src/index.ts` / `src/feishu-onboarding.ts` / `src/feishu-model-select.ts` / `tests/card-topics.spec.ts`（新））

- **问题**（2026-09-21 使用者报告「在群里创建话题创建 dsh 会话，创建过程的卡片被发错话题」）：在已开启话题的群里新开一个话题、并在其中走 `/new` 创建会话时，**流程前半段的卡片落在新话题里，后半段（模型选择卡、最终确认卡）却落到另一个旧话题里**。
- **根因**：**话题坐标被按「群」保存和查询**。飞书卡片回调只带 `chatId` + `messageId`，而一个群只有一个 `chatId`、却可以有任意多个话题，于是所有 `chatId` 维度的话题表（`feishu-onboarding` 的 `chatTopic`、bridge 的 `topicFor`）都只能记住**这个群最后用过的那一个话题**。事故链（journal 可复现）：
  1. 某群新话题里的第一条消息被记录，`topicFor` 指向**新**话题；流程的引导卡、工作区选择卡、目录浏览卡、预设卡都正确进入新话题；
  2. 约 8 分钟后，**同一群的旧话题**来了一条无关消息（在另一个会话里继续对话），`noteTopic` 把旧话题移到「最近使用」队尾；
  3. `index.ts` 的 `onModelStep` / `onNewSessionConfirm` 明明拿到的是**带正确话题坐标**的卡片回调（`feishu-onboarding` 已经补齐了 `threadId`/`rootId`），却丢弃它、改用 `chatTopicFor(chatId)` 按**群**重查 → 命中刚刚变成「最近使用」的旧话题 → 模型卡与确认卡被发进旧话题。
  同源的隐患：`feishu-model-select` 的 `topicFor` 也只看 `chatId`。
- **改法**（新增 `src/card-topics.ts`）：
  1. **按被点击的卡片精确回查**：新增 `messageId → 话题` 注册表（`createCardTopicRegistry`，有界 500 条、LRU 淘汰）。**每发出一张卡就登记它落在哪个话题**（`feishu-onboarding.sendCard`、`index.ts` 的模型卡/确认卡、`sendModelCardV2` 的 `/model` 卡），点击回调再按 `messageId` 取回——`messageId` 唯一定位「操作者点的到底是哪张卡」，与群里有多少话题无关。
  2. **统一解析顺序**（`resolveCardTopic`）：① 回调消息自带的坐标（话题里的入站消息、已被上游补齐的回调）→ ② 该卡片自己的话题（注册表）→ ③ 才轮到按群猜（bridge 的「最近使用」→ onboarding 的副本，重启后靠 bridge 的持久化兜底）。前两级命中时**不再调用**第③级，避免它再次劫持。
  3. `feishu-model-select` 的 `topicFor` 改为接收 `{ chatId, messageId }`（把回调里的 message id 透出来），`feishu-onboarding.withTopicContext` 同样先按卡片自身的 message id 回查、再退回按群记的旧表。
  4. 半已知坐标（只有 `threadId` 没有 `rootId`）**一律不登记、不采信**——那正是「`reply_in_thread` 但没有 `replyTo`」的静默顶层兜底，在话题群里等于**又开一个新话题**。
- **验证**：新增 `tests/card-topics.spec.ts` 11 例（注册表往返/半已知坐标被拒/超上限淘汰/`clear`；`resolveCardTopic` 的三级优先级，并**直接锁死本次事故**：卡片已知时必须忽略「群最近使用」那个猜测，且该猜测**不得被查询**；**私聊/未开话题的群聊解析为「无话题」**）；`tests/onboarding.spec.ts` 新增 4 例（**同群另一个话题来消息后，点击新话题里的卡片仍把下一张卡发回新话题**；注册表没有记录的旧卡仍按群兜底；**私聊流程每张卡都是普通顶层消息（`{}`）、且不会往 `chatMessage` 上塞话题**；**未开话题的群聊同理**）；`tests/feishu-model-select.spec.ts` 新增 3 例（`topicFor` 必须收到被点击卡片的 messageId、恢复的话题要落到转发出去的 `chatMessage` 上、`sendModelCardV2` 必须登记所发卡片的话题）。全套 **456 passed / 36 files**（原 438 / 35），typecheck 0 error，build ✅。
- **兼容性（DM / 未开话题的群聊）**：私聊与未开话题的群聊里，消息**没有** `threadId`/`rootId`，注册表也**不登记**无话题的发送，因此 `resolveCardTopic` 三级全部落空 → 返回 `{}` → 卡片照旧以**普通顶层消息**发送，`chatMessage` 上也不会被塞进话题（会话仍绑定 `chat:<chatId>`）。即：**开启话题的群聊被修好，其余场景逐字未变**（新增的 4 例专门锁这条）。
- **注意**：修复需要**重启 dsh** 才对运行中的进程生效。
- **已知残余**：注册表是**进程内**的。插件重载后点击「重载前发出的旧卡」时会退回按群猜测（第③级）；此时若同群另一个话题恰好刚有流量，仍可能发错话题。要彻底消除需要按 message id 调飞书 API 反查 `thread_id`（`topic-roots.ts` 已有同类调用），未做——重载中途还在点旧卡属于窄缝，代价（每次点击多一次 API 调用）不值当。

### 修复：卡片排序屏障曾被一次挂起**静默**废掉——问卡重新抢在步骤卡之前（`src/card-send-barrier.ts`（新）/ `src/index.ts` / `tests/card-send-barrier.spec.ts`（新））

- **问题**（2026-09-21 使用者报告「问题卡片在生成步骤卡片之前出现，应该是先生成步骤卡片，然后才生成提出的问题」，并指出这是**老问题重现**）：飞书侧实测问卡与步骤卡分别为 `…36.161` / `…36.326`，问卡早 165ms。同一现象 2026-09-09 已修过。
- **根因（两处设计缺陷叠加，与下一条同源）**：「步骤卡必须先于它自己那一步发起的问答/审批卡」由 `index.ts` 的 `cardChannel.send` 保证——发任何卡之前先 `await pendingCardFlush(chatId)`，让 streaming 把还在防抖窗口里的步骤卡立刻发出并等它的消息落地。而：
  1. **再入哨兵是全局计数器 `cardSendDepth`**（与 chatId 无关）；
  2. **屏障内部的等待没有上界**（最后 `await lastCardSendByChat.get(chatId)`）。

  事故链：某群话题一次 `message.create` 挂起 ⇒ 46 秒后同一话题又一张卡走 `send` 兜底路径 ⇒ 进入屏障并**永久**等待那个永不 settle 的 promise ⇒ `finally` 永不执行 ⇒ **`cardSendDepth` 永久停在 1** ⇒ 此后**所有聊天**的 `cardChannel.send` 都静默跳过 flush、排序保证消失、**日志里一个字都没有**；近 3 小时后私聊里的一次 `ask_user_question` 就复现了 09-09 的倒序。
- **改法**（新模块 `src/card-send-barrier.ts`）：
  1. **哨兵按 chat 记账**（`Set<chatId>`）：一个聊天卡住不再影响其他聊天；同聊天的再入仍被挡住——步骤卡自己走 `send` 兜底时必须不能等那个正在生产它的 flush。
  2. **屏障等待有界**（`CARD_BARRIER_TIMEOUT_MS = 60s`）：即使 flush 永不 settle，`finally` 也一定执行、哨兵一定释放；超时只是**放弃排序**并打一行 `pending card flush gave up: …`，卡片照发。
  3. `cardChannel.send` 的外层上界相应为「屏障 60s + 出站 20s」（原来最坏是无限等待）。
- **验证**：新增 `tests/card-send-barrier.spec.ts` 6 例，其中两例**直接锁死这次的失效模式**——「某聊天 flush 永不 settle 时，**另一个聊天**的 flush 仍必须执行」（旧全局计数器下第二个 flush 会被跳过）、「一次卡住的 flush 之后哨兵必须释放，下一次 flush 仍会执行」（旧实现下永久为 1）；另 4 例覆盖顺序保证、同聊天再入不重复 flush、超时后照发并回报原因、未注册 flush 时直接发送。全套 **438 passed / 35 files**（原 432 / 34），typecheck 0 error，build ✅。
- **注意**：与下一条一样，修复需要**重启 dsh** 才对运行中的进程生效。
- **真机复验（2026-09-21 14:10 重启后）**：同一步骤先 `assistant/message`（步骤卡进入防抖窗口）再 `ask_user_question`，日志为 `[q] sending card` → `[send] instance card=…` → `[send] message=… via card=…` → `[q] card sent`，即**屏障先 flush 步骤卡并等其消息落地，才发问卡**；飞书侧实测步骤卡 `…47.559` 早于问卡 `…48.569`。作为对照，修复前同一场景为问卡 `…36.161` 早于步骤卡 `…36.326`。

### 修复：一次永不返回的出站请求会永久冻结整个聊天的卡片投递——出站调用加超时、卡片链加兜底、正文加兜底，并给 SDK 日志脱敏（`src/outbound-timeout.ts`（新）/ `src/log-redact.ts`（新）/ `src/feishu-streaming.ts` / `src/index.ts` / `src/channel.ts` / `src/harness.ts`）

- **问题**（2026-09-21 使用者报告「从飞书发消息，Agent 完成了回答，WebUI 上能看见，但飞书上就看不见回答」）：某个**群话题**在某一刻之后对 Agent 卡片彻底静默——步骤卡、回答正文、Turn Complete 页脚全都不再出现，但同一进程里的私聊一切正常，斜杠命令卡与纯文本通知也照常到达。
- **根因（三段，缺一不成灾）**：
  1. **SDK 的 HTTP 客户端没有请求超时**（`timeout: 0`）。网络抖动（日志里成对的 `ECONNRESET`）之后，一次 `im.v1.message.create` 请求发出去**再也没返回**，promise 永久 pending。
  2. **步骤卡按聊天串行，且这个串行等待没有上界**：每张卡都排在「上一张卡的消息」之后（`previousSend.catch(...).then(...)`）。第一张卡的消息永不 settle，**之后每张卡都只创建了 CardKit 实例、消息永远发不出去**——日志特征就是 `[send] instance card=…` 后面**不再**跟 `[send] message=… via card=…`。取证：该话题最后一条成功投递是某时刻，之后 8 个孤立卡实例；全量日志按 card id 做集合差，历史上共有 **80 个**孤立实例，分两批（另一次更早的爆发 72 个，被重启清掉）。
  3. **回答正文只以「更新步骤卡」的方式上屏，而兜底被自己关掉了**：`noteStepCardText()` 是**乐观**标记——卡片交给飞书就置位「正文已上屏」，而 `channel.ts` 只有两条分支（发页脚 / 发整卡），于是「没上屏就补发整卡」这条路被跳过；同时 `flushed()` 又 `await` 同一个永不 settle 的 promise，**连页脚也发不出去**。三者叠加 = 该聊天彻底静默。
- **改法**：
  1. **出站调用一律有界**（`src/outbound-timeout.ts`：`withTimeout` / `settleWithin`，20s）。落在 `cardChannel` 的全部方法（`send` / `createCardInstance` / `sendCardByReference` / `updateCardInstance` / `updateCard`）与 `channel.ts` 的所有出站发送上。超时**不是取消**——请求可能仍在服务端成功，所以只把「结果未知」当失败处理，**绝不重试发送**。
  2. **卡片链等待有上界**：串行等待改成 `settleWithin(previousSend, …, 45s)`，等不到就照发——**代价是卡片顺序，不是整个回答**。
  3. **正文兜底真的兜得住**：新增 `clearIntermediateSent()`；`feishu-streaming` 按轮记录「确实有带正文的卡片被飞书**确认**投递」（`turnTextDelivered`，`turn/start` 复位），`flushed()` 发现没有就把乐观标记**撤回**；`channel.ts` 相应把 `consumeIntermediateSent()` **移到 `await flushed()` 之后**，于是这种情况会走「发整卡」分支把回答送出去。标记按轮隔离，不会把上一轮的投递结论带到下一轮。
  4. **`flushed()` 自身也有界**（120s）——等待超时必须退化成「照发页脚」，而不是「什么都不发」。
  5. **顺带的安全修复（独立问题）**：SDK 默认 logger 是 `console.log('[error]:', …)`，会把整个 axios error 打出来，而它的 `config.data` 就是取 token 的请求体——**`app_secret` 明文进了 journal**。现在改为自建 logger（`src/log-redact.ts`）：Error 只留 message + stack（不含请求体），其余值 JSON 化并**按已知密钥值逐个打码**，Bearer token 也一并打码。
- **验证**：新增 `tests/outbound-safety.spec.ts` 11 例（`withTimeout` 透传/传播拒绝/到点拒绝并点名、`settleWithin` 超时回报并返回 undefined、密钥与 Bearer 打码、axios 形态错误不泄漏 `config.data`）；`tests/feishu-streaming.spec.ts` 新增 4 例（发送未确认投递 → `flushed()` 撤回标记；确认投递 → 保留标记；**投递结论不跨轮泄漏**；假计时器下**前一张卡永不 settle 时后一张卡仍会发出**）；`tests/plugin.spec.ts` 新增 2 例（**撤回标记后必须发整卡正文**、确认后只发页脚——直接锁住「先 `flushed()` 再读标记」的顺序）。全套 **432 passed / 34 files**（原 415 / 33），typecheck 0 error，build ✅。
- **注意**：这是**进程内状态**的修复；出问题的那一刻起已经被冻结的聊天，需要**重启 dsh** 才会解锁（重启前的挂起 promise 无法回收）。

### 修复：超阈值分卡把表格/代码块切成两半——切分改为块感知（`src/text-chunk.ts` / `src/feishu-streaming.ts`）

- **问题**（2026-09-18 使用者报告「卡片消息超出设定的字数阈值后，分卡发消息会破坏 Markdown 格式（比如表格等）」）：长回复被拆到多张卡时，**跨行结构**被从中间切开，两端各渲染半张表。两处硬切：① `feishu-streaming.ts` 的 `fullText.slice(TEXT_STEP_CAP)` 是纯字符切片，切点落进表格/代码块内部就切坏；② `text-chunk.ts` 在「单个段落超预算」时 `para.split('\n')` 逐行硬切——而 Markdown 表格行间只有单个 `\n`、没有空行，所以**整张表算一个段落**，必走这条分支。同一问题也影响 `channel.ts` 的 reply 卡。
- **改法**（按使用者提出的「从空行切、提前点切」）：
  1. **切分器重写为块感知**（`src/text-chunk.ts`）：先切块——空行分隔，且**代码围栏内部的空行不算分隔**、整块保留；再装箱，当下一块放不进剩余预算时**回退到上一个块边界**结束当前卡，绝不切进块内部。
  2. **超预算单块**按类型给最小破坏的切法：代码围栏在每片**闭合再重开**（每片都是合法代码块），表格在每片**重复表头与分隔行**（每片都是合法表格），其余退回行边界、单行超长才按字符切。
  3. **步骤卡与续卡共用同一次切分**（`src/feishu-streaming.ts`）：步骤卡渲染 `segments[0]`，其余成为 `Reply (continued N/M)` 续卡——两者不再各自切片，因此不可能对不上；`MAX_OVERFLOW_CARDS = 30` 沿用原有续卡上限。
- **顺带核实并保留（勿清理）**：`TOOL_SUMMARY_VARIANTS` / `TOOL_SUMMARY_TITLED` 里的 `cordis_package_inspect` / `cordis_runtime_inspect` / `cordis_run` / `cordis_stop` / `cordis_undefine` 看着像「alpha.2 已删除的工具」，但它们**必须留着**——这张表镜像的是 Web UI 的 `TOOL_VARIANTS`，而该文件在 alpha.1/alpha.2 之间**逐字节未变**、仍映射这些旧名，为的是让**旧会话记录下来的工具调用**继续以相同摘要重渲染。升级时曾按「已删除」把这几行换成 `cordis_inspect_list`/`cordis_inspect_query`，核对 Web UI 后**已回退**；`plugin_manager`（alpha.2 新增、Web UI 变体表未收录）走通用 `plugin_manager · <action>` 行，与 Web UI 一致。
- **验证**：`tests/truncation.spec.ts` 新增 7 例（提前切到上一个空行 / 表格整体进下一张卡 / 超预算表格重复表头 / 代码围栏闭合重开 / 围栏内空行不作边界 / 单行超长仍按字符切 / 混合文档逐块保真），`tests/feishu-streaming.spec.ts` 新增 2 例并改写 1 例（2990 字填充 + 表格 → 步骤卡只含填充、表格整体进续卡；短文本表格完整渲染；titled 工具改用 `cordis_inspect_query`）。全套 **415 passed / 33 files**（原 405 / 33），typecheck 0 error，build ✅。

### 修复：工具先开卡、正文后到时误判「没显示过正文」，会多发一张重复回复卡（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **问题**（2026-09-17 排查「产物信息出现在步骤卡而不是 complete 卡」时顺带发现、同日修复）：某一步先被 `tool/call` **开卡**、该步正文稍后才到时，`channel.ts` 会误判「飞书这边还没显示过正文」，于是**再发一张蓝色 `Reply` 卡**（同一段正文出现两遍），并且**不发 Turn Complete 卡**——连同 📦 交付文件 清单与本轮耗时/token 指标一起丢掉。
- **根因**：`bridge.markIntermediateSent()` 只在 **`actuallySendStepCard()`** 里判定，判据是「卡片发出那一刻 `state.text` 是否为空」。而卡片常常由 `tool/call` 在正文到达前就发出（工具要跑几秒，卡先以 `⏳ running…` 上屏），正文随后只经 **`updateStepCard()`** 到达屏幕——更新路径从不补这个标记，于是 `bridge.consumeIntermediateSent()` 返回 false，channel.ts 走了「没有中间卡」的分支。
- **改法**：把判定抽成 `noteStepCardText(sessionId, state)`（正文非空 → `markIntermediateSent`），**发送路径与更新路径都调用**。`updateStepCard` 因此需要 sessionId，把它放进了 `SessionStepState`（该状态本就是 per-session）。
- **影响面**：只关掉这个误判；同时**缩小**（不消除）`channel.ts` 那条「整块丢交付清单 + 指标」的 else 分支的触发面。交付物面本身仍窄（produced 整半未实现、complete 卡只对飞书触发的轮次发送）——见 `TODO.md`。
- **验证**：`tests/feishu-streaming.spec.ts` 新增 3 例：① 工具开卡（无正文）→ 正文经 `request/context` 的更新上屏 → 断言**卡片里确有正文**且已标记；② 正文随卡一起发出 → 仍标记（回归保护）；③ 无正文的更新 → **不**标记（保持判据狭窄）。全套 **405 passed / 33 files**（原 402 / 33），typecheck 0 error。

### 修复：飞书把 turn 失败压成一句通用错误——改为按 WebUI 的方式渲染同一份失败事实（`src/turn-failure.ts`（新）/ `src/conversation.ts` / `src/harness.ts` / `src/channel.ts` / `src/i18n.ts`）

- **问题**（2026-09-17 使用者报告「飞书端报错没有 1:1 对应 WebUI，有时能正确显示，有时只剩一个默认的句子」）：同一个失败，WebUI 显示的是**具体原因 + 错误码**，飞书这边却只回一句 `处理这条消息时出错：Harness turn did not produce a successful assistant response`。日志取证：这句话在 journald 里**出现过 20+ 次**（09-08 至 09-17），最近的几次正对应会话里的 413（`DeepSeek Messages request failed (413)` / `INVALID_REQUEST`）。
- **根因**：`harness.reply()` 只拿 `summarizeTurn()` 的结果做非空判断，而 `summarizeTurn()` 读到 `turn/end` 的 `reason` 时**只记 `kind`、把 `reason.error` 整段丢掉**，随后 `reply()` 抛出一句硬编码英文。**结构化失败事实在插件里走了一整圈又被扔掉**，于是飞书显示什么与 WebUI 显示什么毫无关系。
- **改法（按使用者要求：插件不自己解释错误，只看 WebUI 怎么显示）**：
  1. **新增 `src/turn-failure.ts`，逐行移植 WebUI 的投影**——`displayFailure()`（= `packages/client/ui-chat/src/client/conversation-nodes/event-projection.ts`：非对象取 `String(failure)`、非字符串 `code` 丢弃、非字符串 `message` 落 JSON 序列化、`code === 'AUTH'` 只留 code 丢掉 message 以防凭据回显）与 `renderTurnFailureCard()`（= 同包 `chat/MessageItem.tsx` 的 `TurnErrorItem`：红头 + `message.turnError` 标题 + 原文正文 + `code` 内联代码；`AUTH` 换成本地化的 `message.failure.auth`）。两条文案直接对齐 DSH locale：`本轮运行失败` / `This turn failed`、`API 密钥无效` / `API key is invalid`。
  2. **`summarizeTurn()` 保留失败事实**：新增 `ended`（`turn/end` 的 `reason.kind`）与 `failure`（`error` 结束时的投影结果）两个字段，不再只回 `{ text, ok }`。
  3. **`harness.reply()` 不再吞掉原因**：`error` 结束 → 抛 `TurnFailureError`（携带 `failure`）；`aborted` / `interrupted` / `blocked` / `max-tokens` 等**非失败**结束 → 不再报错，改为返回本轮已有的文本（WebUI 对它们也从不显示错误行）。顺带修掉一个长期存在的错报：`/stop` 中止当前轮后，发起该轮的那条消息原来一定会收到这句"运行失败"。
  4. **`channel.ts` 按类型分流**：`TurnFailureError` → 红卡（与 WebUI 的 turn-error 行同构）；其余插件侧错误（飞书 API、斜杠命令、图片/文件准入）继续走 `errorText()` 的具体原因。**卡片若被飞书拒绝，自动退回纯文本 `本轮运行失败：<原因> [<CODE>]`**——换了更丰富的载体，不等于可以把原因赌丢。
- **未改**（仍是已知问题，见下条）：工具失败的结果预览上限（1500 字符 / 结构化取样）与 `errorText()` 的 600 字符截断。
- **验证**：新增 `tests/turn-failure.spec.ts` 10 例（投影的四种形态含 `AUTH` 去 message / 卡片三段结构 / AUTH 双语替换 / 空体兜底 / 文本行与卡片刻画同一份事实 / `TurnFailureError` 不重新推导），`tests/conversation.spec.ts` 由 2 例扩到 6 例（保留 `ended`+`failure`、`AUTH` 投影、`aborted` 不造假失败），`tests/harness.spec.ts` 3 例（结构化失败原样抛出 / 无细节时按 WebUI 方式投影 / `aborted` 不报错而是返回已产出的文本），`tests/plugin.spec.ts` 2 例（`TurnFailureError` 渲染成红卡且载荷逐字段断言 / 卡片被拒后回退文本仍带原因与 code）。全套 **402 passed / 33 files**（原 387 / 32），typecheck 0 error，build ✅。

### 已知问题（**未修，只记录**）：飞书侧报错内容比 WebUI 简略——错误摘要有三处硬上限（2026-09-16 使用者报告）

> ① turn 级错误的"通用句子"问题已于 **2026-09-17 修复**（见上一条）；`errorText()` 的 600 字符截断与下面②③仍是已知差距。

- **现象**：使用者报告「报错时 feishu 端显示的内容不详细，没有和 webui 对齐」。同一次失败，WebUI 能看到完整错误原文，飞书这边只剩一句被截断的摘要。
- **现状（三处上限，均在插件侧）**：① **turn 级错误**走 `channel.ts` 的纯文本 `处理这条消息时出错：<reason>`，`reason` 由 `src/error-text.ts` 的 `errorText()` 生成——只取 `error.message` + 数字/字符串 `code`，**丢掉 `cause` 链与堆栈**，并**在 600 字符处截断加 `…`**；② **工具失败**在步骤卡里只有结果预览，`RESULT_PREVIEW_CAP = RESULT_CONTENT_CAP = 1500` 字符，结构化预览还会再取样（`paths` 前 20 / `files` 前 5 / `matches` 前 3 / `diffs` 前 3 / 每个 diff 各 8 行）；③ 思考 200、正文 3000（正文溢出拆「Reply (continued N/M)」卡**不丢**，但错误文本没有等价机制）。
- **WebUI 对照**：`packages/client/ui-trajectory/src/client/TrajectoryTable.tsx` 把 `record.cell.outputDetail` **整段**放进 `<pre>` 并附「复制输出」按钮，**不做字符截断**；聊天区同样保留完整错误文本。
- **为什么这样**：飞书单条消息/卡片有体积与渲染上限，卡片是即时可读界面，整段堆栈会淹掉卡片。**要"对齐"就得另想办法**，不能直接放开上限。
- **可选方向（未定、未动工）**：① 出错时额外发一张「详细错误卡」/溢出卡；② `/error` 命令回看最近一次错误全文；③ 把完整错误写成 `.log`/`.txt` 落工作区，交给已有的 `feishu_send_file` 推送（零新面）。
- **处理**：**2026-09-16 决定先记录、不改**（与上文推理 token 回归同处理方式）。

### 新增：视频/语音改走飞书原生消息（可播放视频气泡 / 语音气泡），并接收用户发来的视频与语音（`src/media-sniff.ts`（新）/ `src/feishu-resource.ts`（新）/ `src/feishu-send-file.ts` / `src/feishu-receive-file.ts` / `src/channel.ts`）

- **问题**（2026-09-16 使用者报告「视频也是以文件的形式发送的」）：agent 用 `feishu_send_file` 推出的 mp4 一律走 `{ file }` → `file_type:'stream'` + `msg_type:'file'`，用户只能点开下载；而**用户发来的**视频/语音则完全收不到——SDK 把视频归一化成 `resources: [{ type:'video', … }]`、语音成 `type:'audio'`，而 `admitFilesForMessage` 只筛 `type === 'file'`，于是 agent 只看到 `content` 里一行 `<video key="…" name="…" duration="…"/>` 标签。
- **出站（真机取证后实现）**：SDK（`@larksuiteoapi/node-sdk@1.74.0`）本身就带这两条 payload，插件只需**按字节**判定走哪条，不用手写上传：`{ video }` → `im.v1.file.create({ file_type:'mp4', duration })` + `msg_type:'media'`；`{ audio }` → `file_type:'opus'` + `msg_type:'audio'`。新增 `src/media-sniff.ts`：`sniffVideoContainer` 要求 ISO-BMFF `ftyp` 盒子、MP4 系 brand（或 `qt  `）**且**视频 sample entry 的 codec 属可播集合（`avc1`/`avc3`/`hvc1`/`hev1`/`mp4v`）**且** `moov → mvhd` 存在（SDK 要从它算时长）；`sniffAudioContainer` 要求 `OggS` + `OpusHead`。不满足一律退回文件——**把放不出来的容器当 mp4 传上去，比"下载后本地播"更糟**，而且 SDK 对 `media` 没有降级路径（只对 `post` 有）。
- **封面**：飞书**不会**从 mp4 里抽帧，`msg_type:'media'` 的 `image_key` 只是"发送方交给它的海报图"（实测：只有 `file_key` 时参数校验通过、消息也发得出去，但客户端没有可画的东西 → 气泡无缩略图；同一 file_key 配上另一次 `im.v1.image.create` 得到的 `image_key` 就有封面）。故新增 best-effort 封面：PATH 上有 `ffmpeg` 就抽第 1 秒一帧（比 1 秒还短的片子回退第 0 帧），按 `image_type:'message'` 上传换 `image_key`；**没有 ffmpeg、抽帧失败、上传失败都只 warn**，照常发不带封面的视频。为便于测试，抽帧函数经 `FeishuSendFileDeps.extractCoverFrame` 注入（默认真 ffmpeg 实现）。
- **兜底**：SDK 在算不出 mp4/opus 时长时会抛 `duration could not be determined for …`，所以 `{video}`/`{audio}` 发送失败一律退回 `{file}` 再发一次，**任何情况下都不丢投递**。
- **入站**：`channel.ts` 的准入集合从 `file` 扩到 `file | video | audio`；下载统一收敛到新的 `src/feishu-resource.ts`。**两条下载端点是互补的（2026-09-16 双向真机实测）**：`im.v1.messageResource.get` 的 `type` **只认 `image` / `file`**（传 `media`/`video` 直接 `234001 Invalid request param`），而 `type='file'` 在**用户发的** media 消息上可用（用户发的 12.5s 视频完整取回 2.6MB），在 **app 自己发的**上却得 `234003 File not in msg.`；`im.v1.file.get({ file_key })` 恰好相反（app 发的可取回，用户发的得 `234008 The app is not the resource sender.`）。所以实现是「先 `messageResource`，失败再 `file.get`」，两种来源都不丢。无文件名的语音/视频会补上 `.mp4` / `.opus` 扩展名。<br>另注：用户用飞书客户端发的视频**自带 `image_key` 封面**（消息 content 里就有），印证了「封面由发送方提供」这一点。
- **可观测性**：工具输出新增 `sent_as`（`image` / `video` / `audio` / `file`），工具描述同步说明各分支；`feishu_receive_file` 也改走同一个下载助手。
- **验证**：`tests/media-sniff.spec.ts` 12 例（真 MP4 形态 / `qt  ` / 仅兼容 brand 命中 / ProRes 与 VP9 拒绝 / 纯音频轨 / 缺 `mvhd` / 截断与空字节 / Ogg-Opus / 非 Opus Ogg）；`tests/feishu-send-file.spec.ts` 10 例（图片、文件、视频带封面、无封面、封面上传失败仍发视频、视频失败回退文件、ProRes 走文件、Opus 语音、语音失败回退文件）；`tests/plugin.spec.ts` +3 例（入站 video 落附件库、无名语音补 `.opus`、`messageResource` 失败后走 `file.get`）。全套 **387 passed / 32 files**（原 365 / 31），typecheck 0 error。真机预检（未重启、只发消息）：本机一段 H.264+AAC mp4（5.17s / 728KB / `ftyp`=`isom,avc1,mp41`）以 `file_type:'mp4'` 上传成功（不传 `duration` 也成功），带/不带封面的 `media` 消息均正常送达。**入站也真机验证过**：使用者在聊天里发的 12.5s 视频（`msg_type=media`、`sender=user`、带 `image_key`）经 `messageResource.get?type=file` 完整取回 2622263 字节，而 `im.v1.file.get` 对它报 `234008`——与上面的双向结论一致。

### 已知回归（**宿主侧，非插件 bug，未修只记录**）：DSH `0.1.6` 起推理 token 数消失——默认 wire 协议换成 `messages`，而该端点不上报 thinking token（2026-09-16 定性）

- **现象**（使用者真机报告「升级 0.1.6 以后推理的 token 速度丢失」）：步骤卡的推理标题从 `💬 **推理** · 807ms · 135 tokens` 变成 `💬 **推理** · 5.3s`——**思考耗时还在，推理 token 数没了**。真机卡片历史取证（`im.v1.message.list` + `card_msg_content_type: 'user_card_content'`，264 张推理卡）：09-15 15:45 及以前均带 token 数（不带的都是该步本就没有推理），**09-15 20:20 重启后 0 张**。
- **根因（取证到 wire 层）**：DSH `0.1.6` 把 `@deepseek-ai/dsh-llm-deepseek` 的 `protocol` 默认值改成 **`messages`**（`packages/llm/llm-deepseek/src/config.ts`，端点 `https://api.deepseek.com/anthropic`），而**该端点 usage 不带 thinking 明细**——直接打 API（流式与非流式）只返回 `input_tokens` / `output_tokens` / `cache_creation_input_tokens` / `cache_read_input_tokens` / `service_tier`，`protocols/messages/translate.ts` 的 `updateUsage` 也只映射这四个计数。老协议 `/chat/completions` 仍返回 `completion_tokens_details.reasoning_tokens`（实测 `{"reasoning_tokens": 23}`），`chat-completions/mapUsage` 会映射成 `reasoningTokens`。会话日志逐小时统计佐证：09-15 20 点前几乎每步都有 `usage.reasoningTokens`，**20:20 重启后 174 步全部为 0**。
- **影响面**：插件步骤卡的 `· N tokens`；**以及 DSH WebUI Trajectory 的 think 用量格**（`packages/client/ui-trajectory` 读的是同一个 `usage.reasoningTokens`）——两端一起丢，属宿主侧行为变化。
- **为什么没修**：数值在 wire 上不存在，宿主拿不到、插件更拿不到。可选只有「切回 `chat-completions`（精确）」或「按推理文本估算并标 `≈`（近似）」两条取舍，**2026-09-16 使用者决定只记录、不改**。要恢复精确值只需给 `llm-deepseek` settings 段（或 profile overlay 行）设 `protocol: chat-completions`。
- **建议**：反馈给 DSH——`TokenUsage.reasoningTokens` 仍在类型里、`ui-trajectory` 仍在读，但默认协议已不再产出它。

### 修复：WebUI 里跑话题会话时，卡片溢出到话题外（`src/harness.ts` / `src/conversation.ts` / `src/channel.ts` / `src/topic-roots.ts`（新）/ `src/index.ts`）

- **问题**（2026-09-16 使用者真机报告「在 webui 对话时，feishu 话题绑定了的 session 的消息会在 feishu 群里面溢出到话题外」）：一个绑定到飞书话题的会话，如果从 **WebUI** 侧驱动（而不是在话题里发消息），它产生的每张卡片都不落在原话题里，而是变成**群里的新话题**——每个话题下只有那一条孤零零的卡片。真机取证：`im.v1.message.list`（`container_id_type=chat`）拉回该群最近 29 条顶层消息，其中 **10 条是 `sender=app` 的 `interactive`，且各自所在话题内只有它自己 1 条消息**，而 9 个已绑定话题的根消息都在群里（说明会话绑定完好，问题只出在发送坐标上）。
- **根因（两层）**：
  1. **话题根消息 id 只存在于内存**：飞书话题回复必须 `replyTo: <话题根消息 id>` + `reply_in_thread`，否则 SDK 的 `rawSend` 在 `replyTo` 为空时**直接退回 `im.v1.message.create`**——`create` 没有话题参数，于是消息成为新的顶层消息（话题群里就是新话题）。这个根 id 只在**入站**消息里出现（`message.root_id`，话题根消息自身则用 `message_id` 兜底），原实现把它记在 `HarnessConversationService.chatToRootId` 这个**纯内存 Map** 里，`dispose()` 还会清空它。
  2. **WebUI 驱动的 turn 没有入站消息**：它的坐标只能由 `resolveChat(sessionId)` 从那张 Map 反查。于是**任何一次重启（每次插件更新都会重启）、或任何一次连接 reconcile**之后，从 WebUI 发起的 turn 都拿不到根 id，卡片全部 `message.create` 到群顶层。同源的第二处泄漏：`channel.ts` 原先只在**非命令消息**进入 `bridge.reply()` 时才记录根 id，所以"只在话题里用过斜杠命令"的话题同样没有记录。
- **改法**：
  1. **话题根随状态文件持久化**（`harness.ts` + `conversation.ts`）：`chatToRootId` 与 `chatToSession` / `seenChatKeys` / `busyMode` 一起写进 `lark-session-map.json`，重启后自动恢复。记录时 `delete()` + `set()` 让 Map（及落盘顺序）按**最近使用**排序。
  2. **每个入站话题消息都记录**（`channel.ts`）：新增 `bridge.noteTopic(...)`，放在 `replyToId = rootId ?? messageId` 之后、**斜杠命令分支之前**——命令提前 return 也不再漏记。这同时统一了原先分散在 `feishu-onboarding.ts` 里的另一份内存话题表：`topicFor(chatId)`（卡片回调只带 `chatId`，需要反查话题）现在**优先问 bridge**，onboarding 的内存表退化为回退。
  3. **一次性补齐历史上缺失的根**（`src/topic-roots.ts`（新）+ `index.ts`）：`fetchThreadRootId()` 用 `im.v1.message.list` 的 `container_id_type: 'thread'`（`ByCreateTimeAsc`、`page_size: 1`）取话题第一条消息作为根（其 `root_id` 为空即它自己；若非根则优先用 `root_id`）。每次通道连上后，`recoverTopicRoots()` 在后台把 `missingTopicRoots()` 列出的历史话题逐个补齐，**不阻塞连接、失败只记日志**。真机预检：9/9 个已绑定话题都能解析出根。
  4. **让"降级"不再静默**（`index.ts`）：`sendCardByReference` 在 `replyInThread` 为真却拿不到 `replyTo` 时打一行日志——这种降级此前完全不可观测。顺带把卡片通道 `send` / `sendCardByReference` 的 `opts` 类型补上 `replyTo`（原先只在后者上声明，`cardChannel.send` 的签名把 `replyTo` 吞掉了）。
- **验证**：新增 `tests/topic-roots.spec.ts` 四例（取话题第一条 / 优先 `root_id` / 空话题与空参返回 `undefined` / API 抛错时降级为 `undefined` 且不抛）、`tests/harness.spec.ts` 六例（`resolveChat` 带上话题根 / 根跨重启持久化 / 无话题或无根时 `noteTopic` 不记录 / `topicFor` 返回最近使用的话题且缺根时返回 `{}` / `missingTopicRoots` 与 `setTopicRoot`）、`tests/plugin.spec.ts` 两例（入站话题消息——含**话题根消息自身没有 `root_id`**——都记录；斜杠命令提前返回前也已记录）。全套 **365 passed / 31 files**（原 354 / 30），typecheck 0 error，build ✅。

### 修复：一次卡片点击能杀掉整个 dsh 进程——`/permission` 切换触发 DSH 拒绝后被升级成 `fatal load failure`（`src/card-dispatch.ts`（新）/ `src/feishu-permission.ts` / `src/feishu-session.ts` / `src/index.ts` / `src/i18n.ts`）

- **问题**（2026-09-14 使用者真机报告「刚才有一次 permission 切换故障」）：在话题里点 `/permission` 卡片的「🔓 Full access」，**dsh 进程直接以 status=1 退出**，systemd 重启（`restart counter is at 1`），当时所有正在跑的 turn 一起被杀。日志证据：`[card] … value={"p":"permission","mode":"danger-full-access"}` 紧跟一行 `dsh: fatal load failure: Error: cannot change sandbox mode from "workspace-write" to "danger-full-access" while persistent terminal sessions are open or being created`。
- **根因（两层，缺一不可）**：
  1. **DSH 的合法拒绝**：`dsh-terminal-bash` 注册了一个 `internal/dispatch` 全局监听——某会话仍有常驻 PTY（`terminals.hasOwnerActivity(owner)`）时，禁止改沙箱模式（会波及正在执行的命令）。该监听在 `session.append('sandbox/mode')` 的**回调收集阶段**抛出，所以事件根本没入日志。触发它的会话是 `minimal` 预设——**该预设唯一的 shell 就是常驻 bash**（`dsh-tool-bash-persistent`），于是 agent 跑过任何一条命令之后，这个会话在整个生命周期内都不能再切沙箱模式。**这是 DSH 行为，不是插件 bug**（WebUI 走 `/permission` 命令同样会撞上）。
  2. **插件把拒绝升级成了致命错误**：卡片回调的扇出是 `for (const h of cardActionHandlers) void h(evt)`——没有任何人 await、也没有任何人持有这个 promise。`feishu-permission` 的处理器是 `async`，`permissionPresets.set()` 的同步抛出因此变成一个**无主的 rejected promise**；DSH 的 `installFailLoud` 把 `unhandledRejection` 一律当成启动失败（打印 `fatal load failure` 后 `process.exit(1)`）。**结论：在这个插件里，任何一个被丢弃的 promise 都能杀掉守护进程。**
- **改法**：
  1. **扇出逐个兜住失败**（新模块 `src/card-dispatch.ts` 的 `dispatchCardAction`）：`Promise.resolve(handler(evt)).catch(onError)` + 同步 throw 的 try/catch，一个处理器失败不影响其余处理器，失败走 `console.log`（进 journald）。按钮点错可以失败，但不能停服务。
  2. **`/permission` 把拒绝讲清楚**（`src/feishu-permission.ts` 的 `describePermissionSwitchFailure`）：写入失败不再上抛，而是**原地重绘卡片**并附一行 `⚠️ 切换未生效：<DSH 原文>`；命中常驻终端围栏时再补一句可执行的建议（新建会话 / 换用不含常驻终端的预设）。`/permission <模式>` 文本路径同样接管，不再回落到通道的兜底 `命令执行出错`。读回当前模式也加了保护——读失败不能掩盖写失败。
  3. **`feishu-session.ts` 的 `return void handleRename/handleConfirm/handlePanel(...)` 改为 `return handle...(...)`**：这是同一个病——`void` 丢掉的 promise 若 reject 同样无主、同样致命。改为让失败传回扇出（由第 1 条兜住并记录）。
- **影响面与遗留**：崩溃后重启会清空 `terminals`（PTY 是内存态），所以围栏只在"会话跑过常驻 shell"期间存在；但**崩溃前已发出的那张 `/permission` 卡片在重启后成了死卡**（`byCard` 是进程内 Map），需要重新执行 `/permission` 拿新卡。
- **验证**：新增 `tests/card-dispatch.spec.ts` 五例（逐个投递 / 异步 reject 被兜住且不影响后续处理器 / 同步 throw 不打断扇出 / **不产生 `unhandledRejection`** / 健康处理器不报错），`tests/feishu-permission.spec.ts` 三例（围栏拒绝时处理器**resolve 而非 reject**、卡片含原因+建议且按钮仍在 / 非围栏原因的拒绝不带那段建议 / 读回模式抛错时仍重绘卡片），`tests/feishu-session.spec.ts` 一例（面板操作失败必须由处理器 promise 传出，供扇出兜住）。**反证过**：把扇出改回 `void handler(evt)`，`unhandledRejection` 那例立刻变红（并把 `boom` 原样打出来）；把 session 改回 `return void handlePanel(...)`，新例变红。全套 **354 passed / 30 files**，typecheck 0 error，build ✅。

### 修复：`/new` 走到模型卡就断——换 provider 后下拉初始值不属于该 provider，确认被静默丢弃（`src/feishu-model-select.ts` / `src/index.ts`）

- **问题**（2026-09-11 使用者真机二次反馈「选择模式的卡片还是被 retire 了，似乎也没有最后的参数确定卡片」）：真机卡片时间线显示流程走到 `🤖 模型选择` 就停住——目录决定卡已正确冻结，但它之后只有一张灰提示（预设卡）和那张模型卡，**确认卡从未出现**；`lark-session-map.json` 未更新、主聊天也没有落错地方的卡片，`ctx.logger` 又不进 journald，所以整条链路没有任何痕迹。
- **根因**：`handleSelectProvider` 把**当前会话的模型**直接塞给刚选中的 provider 的下拉——`renderModelSelectCard(providers, models, provider, current.model, …)`。话题里的当前模型是 `deepseek-official/deepseek-flash`，而 operator 点的是 `minimax-cn`（选项只有 MiniMax-M2.7 / M2.7-highspeed / M3）：`select_static` 的 `value` 不在自己的 `options` 里，飞书渲染成空下拉，提交时 `form_value.model` 为空，`parseCardAction` 判 `model !== ''` 不成立便 **`return undefined`，无卡片、无报错、无日志**，确认按钮看起来完全没反应。（14:31 那次能建出会话，只是因为当时当前模型恰好落在 minimax 列表里。）
- **改法**：
  1. **初始值回退到该 provider 自己的模型表**：`const initialModel = models.find(m => m.id === current.model)?.id ?? models[0]?.id ?? current.model`——属于当前 provider 就沿用，否则取该 provider 的第一个。下拉永远有合法选中项，确认永远不会再因为"没选中"而丢。
  2. **消灭静默失败**：`model` 为空时打一行 `console.log`（进 journald，见关键坑 7 的"不许静默失败"），把 provider 与收到的 `form_value` 一起写出来。
  3. **补上卡片回调日志**：`cardChannel.onCardAction` 的扇出入口新增一行 `dsh-feishu: [card] …`（`chatId` / `messageId` / `action.value` / `raw.action.form_value`）。此前**没有任何地方记录卡片点击**（`channel.ts` 只记 `[msg]` 文本），"点了没反应"从外部根本无法定位。一次点击一行，成本可忽略。
  4. **预设卡改为冻结保留**（`onModelStep`）：它记录的是真实决定（`标准模式`/`PTC 模式`…），不再收成通用灰提示，末尾追加 `✅ 已选择：<预设名> —— 这张卡片已锁定，不能再修改`。
- **验证**：新增 `tests/feishu-model-select.spec.ts`（该模块**此前零测试**，正是这个 bug 长期存活的原因）四例——换 provider 后下拉初始值必须是该 provider 的合法选项、当前模型属于该 provider 时保持不变、`flow: 'new-session'` 的确认确实转发给 `onNewSessionConfirm`（这条链路之前无法真机验证）、提交缺 `model` 时不静默而是留下日志。**反证过**：把初始值改回 `current.model`，第一条立刻转红。全套 **345 passed / 29 files**，typecheck 0 error。

### 修复：目录决定卡仍退化成灰色提示——载荷被"翻页"标记丢掉了（`src/card-supersede.ts` / `src/feishu-onboarding.ts`）

- **问题**（2026-09-11 使用者真机反馈「怎么和之前没有差别」）：上一节的「决定卡冻结保留」上线后，走 `/new` 的**目录浏览器**路径时，点「✅ 用这个目录」那张卡**仍然是裸灰提示**，没有冻结显示所选路径。真机卡片时间线可证：`/new` 之后连续 8 张全是「⬆️ 此卡片已失效」，没有一张带结算文案。
- **根因**：`sendCard` 记「上一张卡」时按导航标记决定要不要带上原始载荷——`...(options?.navigation === true ? {} : { card })`。目录页正是 `navigation: true` 发的，于是它的载荷**根本没被记住**；而 `supersedePrevious` 里 `keep` 的前提是 `previous.card !== undefined`，于是 `commitWorkspace` 明明传了 `{ mode: 'keep', note }` 也拿不到内容，只能回退成通用灰提示。**「要不要保留」被编码成了「有没有记住载荷」这个隐式副作用**，两者本就不该耦合：一张卡在被退休之前随时可能变成决定卡（目录页就是典型——翻页时是纯导航，用户点「用这个目录」那一刻就是决定）。
- **改法**：**载荷永远记住，形态只由退休模式决定**。`CardRef` 新增 `navigation?: boolean`，`sendCard` 一律带 `card`、按需标 `navigation: true`；`supersedePrevious` 的 keep 判定改为按优先级取模式——显式 `'notice'` → 不保留；显式 `'keep'` → 保留（有载荷时）；**未指定** → 导航卡不保留（翻页仍是裸提示，满足「翻页的不保留内容」），其余卡保留。`browse-back` 回工作区选择卡走的正是「未指定 + 上一张是导航页」，行为不变。
- **验证**：新增 `tests/onboarding.spec.ts` 一例（`browse-open` → `browse-enter` → `browse-pick`：断言被冻结的是**目录页 card-2**、含 `✅ 已选择：<workspace>/projects`、仍含目录项 `my-app`、且无任何 `behaviors`）；`tests/card-supersede.spec.ts` 新增两例（导航卡默认收成提示 / 导航卡被显式 `mode:'keep'` 时仍冻结）。**反证过**：把 `sendCard` 那行改回旧写法，onboarding 新例立刻转红，恢复后转绿。全套 **341 passed / 28 files**，typecheck 0 error。

### 修复：新建会话时选的模型/推理等级真正生效（`src/harness.ts`）

- **问题**（2026-09-11 使用者真机报告「新建会话时的模型选择没有生效」）：`/new` 卡片流程里选完 `minimax-cn/MiniMax-M3`，结果卡也明确写着 `🤖 minimax-cn/MiniMax-M3`，但会话实际跑的是全局默认 `deepseek-official/deepseek-flash`。会话日志可证：**没有 `model/selection` 事件**，第一条 `request/header` 就是默认路线，连 system prompt 的 `{{model}}` 也被改写成默认模型。
- **根因**：插件靠 `chatToCreation` → `agents.create({ agentOptions })` 传路线，**但那只是"声明"，不是 DSH 认定的会话选择**。第一个 prompt 经 `sessionController.prompt()` 派发时，`ApiSessionAgentController.selectionFor(agent)` 会装上 `installModelSelection` 的 `agent/request` 监听；而对该会话（尚无 `request/header`）它的 `selection.current` 回退到 `agentDefaultModel.currentSelection()`，于是在 loop 自己解析完路线之后**又覆盖回全局默认**，连 `system-prompt/assemble` 的 `{{provider}}`/`{{model}}` 变量也一起覆盖。
- **改法**：新建 agent 之后走 DSH 自己的写路径 `sessionController.selectModel({ sessionId, provider, model, reasoningEffort })`——它会写入持久的 `model/selection` 会话事件并设置 agent scoped ref（WebUI 选模型走的就是这条路），第一个 prompt 便不再被默认值覆盖。与 WebUI 一致，它同时会把该选择保存为全局默认。`selectModel` 缺失或抛错只记一行日志，不阻断会话（仍跑默认路线）。
- **影响面**：`/new` 卡片流程与 `/new <工作区> <预设> [provider/model[:effort]]` 文本路径都覆盖到（同一条 `chatToCreation` 通路）。
- **验证**：`tests/harness.spec.ts` 新增三例——新建时按 creation 选项调 `selectModel`（含 reasoningEffort）、没带模型时**不**碰路线、`selectModel` 抛错时会话仍可用且打了日志。全套 **331 passed / 27 files**，typecheck 0 error。

### 变更：`/new` 流程收尾重做——决定卡冻结保留 + 最终确认卡（`src/new-session-card.ts` / `src/card-supersede.ts` / `src/feishu-onboarding.ts` / `src/index.ts` / `src/i18n.ts`）

- **问题**（2026-09-11 使用者报告）：交互流程每步发新卡、并把上一张**整张替换**成一句灰色「此卡片已失效」，走一遍 `/new`（开卡 + 工作区选择 + 目录浏览几页 + 预设 + 模型）后聊天里剩下一墙没有内容的灰卡；而且**模型卡的「确认」一按就直接建会话**，没有让使用者看过「这个会话到底配了什么」。
- **改法一：决定卡冻结保留**。`CardRef` 增加可选 `card`（发卡时的原始 JSON），退休时由调用方选模式：
  - `{ mode: 'keep', note }` —— **冻结**：保留原卡全部内容，只递归删掉所有 `behaviors`（Card JSON 2.0 里唯一能触发回调的字段）、header 置灰、末尾追加 `note`。用于**做了决定的卡**：点某一行选定工作区、或点「✅ 用这个目录」确认目录时，那张卡就停在那里显示选择结果，**不可再编辑**（`cardSettledNote(value)`：`✅ 已选择：<值> —— 这张卡片已锁定，不能再修改。`，zh/en）。
  - `{ mode: 'notice' }` —— **不保留**：整张替换成通用灰提示。用于**只是路过的卡**（目录浏览器的翻页、上/家目录）和**纯向导步骤**（预设卡、模型卡），否则翻十页会留下十条没用的目录清单。
- **改法二：最终确认卡**。模型卡按「确认」不再建会话，而是把**所有设置**收进一张新卡（`src/new-session-card.ts`）：📁 工作区 / 🧩 Agent 预设 / 🤖 模型 / 🧠 推理等级 + 「✅ 创建会话 / ✖️ 取消」两个按钮（走 `behaviors`，因为卡片是 CardKit 实例——顶层 `value` 会被静默丢弃）。**确认后才建会话**，确认卡原地变成绿色「✅ 会话已创建」（`commitNewSession` 新增 `repaint` 参数，用卡片实例原地更新而非再发一张）；取消则原地变成灰色「✖️ 已取消新建会话」。pending 状态按 chat 存在 `pendingNewSession`，cardAction 订阅随插件 dispose 释放。
- **验证**：新增 `tests/new-session-card.spec.ts`（4 例：列全设置 / 两个回调走 behaviors 且不带顶层 value / 未选工作区时给默认提示 / 取消卡无按钮）；`card-supersede` 扩到 10 例（含 `mode: 'notice'` 丢弃内容、`mode: 'keep'` 带结算文案且无回调）；`onboarding` 两例改断言「工作区决定卡冻结显示 `/ws-2`」「预设卡退休只剩通用提示」「en 词典」。全套 **338 passed / 28 files**，typecheck 0 error。

### 变更：审批卡结算/失效后保留原有内容（`src/feishu-approvals.ts` / `src/i18n.ts`）

- **问题**：审批卡一旦结算（点允许/拒绝）、本轮中止、或被网页端接管，重画出来的卡就只剩一行结果——`✅ \`bash\` — 已允许一次`。**触发这次审批的原因（reason）和 short code 全没了**，回头翻聊天记录不知道当时批的是什么。
- **改法**（对齐问题卡的做法：问题卡结算后仍保留 `question` 与 `detail`）：抽出 `approvalAskMarkdown()`，把「工具 + 位置提示（short code / 本话题）+ 原因」作为**原样保留的提问块**，三种后续状态都在它**下面追加**结果——结算卡（绿/红）追加 `approvalDecidedLine`、失效卡（灰）追加 `approvalExpiredBody`、被网页端接管的卡也在它后面追加结果。
- **i18n**：`approvalDecidedBody(toolName, approved)` → `approvalDecidedLine(approved)`（不再重复工具名，工具名已在提问块里），中英各改一处。
- **验证**：新增两例——飞书结算后卡片仍含工具名、reason 与结果且无按钮；本轮中止的失效卡同样保留工具名与 reason。全套 **325 passed / 27 files**，typecheck 0 error。



### 变更：败方卡片显示「对方选了什么」（`src/card-supersede.ts` / `feishu-questions.ts` / `feishu-approvals.ts`）

- **诉求**：WebUI 先答时，飞书那张卡虽然会变成灰色「已在网页端处理」，但只说了"作废"，没告诉你在网页端**选了什么**，回头翻聊天记录看不出结论。
- **改法**：两个 surface 的答案本来就在手上（`firstDefined` 返回的 `winner.value`），之前渲染时丢掉了，现在把它带上：
  - **提问卡**：改用 `renderSettledQuestionCard` 渲染（带 `title`/`template`/`note` 覆盖参数），标题为「已在网页端处理」、灰色，正文照旧列出所有选项并**高亮网页端选中的那个**，自定义回答与跳过也照常标注。
  - **审批卡**：`renderAnsweredElsewhereCard` 增加可选 `detail` 行，并在后续改动中把整块提问（工具 + 位置 + 原因）一并带上，于是卡片同时显示「已在网页端处理」和结果行。
- **未做**：反向（飞书先答时让 WebUI 显示飞书选了什么）做不到——那条路径是**中止转发**，只能让浏览器撤卡，无法往对面写内容。
- **验证**：`feishu-questions.spec.ts` 断言败方卡片同时含「已在网页端处理」与 `✅ **No**` 且不含按钮；`feishu-approvals.spec.ts` 断言含工具名与「已拒绝」。全套 **323 passed / 27 files**，typecheck 0 error。**真机已验证（2026-09-11）**：WebUI 先选 → 飞书灰卡标题「✅ 已在网页端处理」、被选项高亮为 `✅ **第二个选项** — 已选择`、其余为 ⬜、卡片无按钮。

### 变更：i18n 词典按 DSH WebUI 的 locale 文件对齐（`src/i18n.ts` / `src/commands-i18n.ts` / `src/feishu-streaming.ts`）

- **背景**：DSH WebUI 自己的中文词表在 `packages/client/ui-*/src/client/locales.ts`，与插件词典长期各写各的，出现了「同一件事两个词」。
- **对齐（以 WebUI 为准，中英都改）**：
  - 审批卡标题 `审批请求`/`Approval needed` → **`等待审批`/`Waiting for approval`**（`ui-approval` `waiting`）；按钮 `批准一次`/`Approve once` → **`允许一次`/`Allow once`**（`allowOnce`）；结算卡随之改为 `✅ 已允许` / `✅ Allowed once`。`/approve` 命令文案同步改用「允许」。
  - 推理档位 `推理强度` → **`推理等级`**（`ui-model-selection` `menu.effort`；英文仍是 reasoning effort）。
  - 会话操作 `派生` / `已 fork` → **`分叉` / `已分叉`**（`ui-workspace` `menu.fork` = `分叉会话`）。
  - Turn Complete 的 `📦 交付物` → **`📦 交付文件`**（`ui-deliverables` `row.title`），英文 `Deliverables` → `Present files`；工具摘要 `交付物：a.txt +2` → `交付文件：a.txt +2`。
  - `/status` 的 `TTFT 平均` → **`首 token 延迟`**（`ui-trajectory` `timing.ttft`；英文仍是 `TTFT`）。
- **验证**：`feishu-approvals` / `feishu-session` / `feishu-streaming` / `channel-footer` 的断言同步更新，其中能取自词典的一律改成引用 `t.deliverablesTitle(...)`，避免以后再改词就红；全套 **323 passed / 27 files**，typecheck 0 error。

### 修复：审批卡双语化 + 本轮中止时作废 + 按钮取值改用共享解码（`src/feishu-approvals.ts` / `src/i18n.ts`）

- **审批卡此前全英文**：`Approval needed` / `Approve once` / `Reject` / `✅ Approved` / `❌ Rejected` / `pending in this thread` 都是写死的英文，`/lang zh` 也不变，与双语的提问卡不一致。现在整张卡（标题、`工具：`/`原因：` 标签、位置提示、两个按钮、结算卡）都走 `i18n.ts` 新增的 `approval*` 一组字段。
- **本轮中止时审批卡不作废**（真 bug）：`/stop`、turn 取消或请求结束时，待审记录被删掉，但卡片原样留着、按钮齐全——点下去找不到 pending 条目，**静默无反应**。现在中止路径会把卡片改写为灰色「⏹️ 审批已失效」并去掉按钮（提问卡此前已有同样处理，这次补齐审批卡）。顺带把 `cardAnsweredElsewhereBody` 的「问题」改成中性的「请求」，因为它现在同时用于提问卡和审批卡。
- **按钮取值改用共享解码**：审批卡自己实现了一套「只接受 JSON 字符串」的解析，与提问卡/其余卡片统一的 `decodeCardValue()`（字符串、双重编码、普通对象都吃）不一致，飞书一旦改投递形态就会静默失灵。已统一。
- **验证**：`tests/feishu-approvals.spec.ts` 新增三例（中文整卡渲染、中止后作废且卡片无按钮、对象形态 `action.value` 可解），全套 **323 passed / 27 files**，typecheck 0 error。

### 变更：提问与审批现在**飞书和 WebUI 同时弹卡**，谁先回答谁生效（`src/dual-answerer.ts` + `feishu-questions.ts` / `feishu-approvals.ts`）

- **问题**：会话一旦绑定到飞书话题，DSH Web UI 就**再也不弹** `ask_user_question` 卡片或审批卡片了。
- **根因**：这两个事件是 Agent 作用域的 Cordis waterfall。`api-remotes` 在 boot 时注册了一个把请求转发给浏览器、并**阻塞等待**的内层监听器；插件为了能渲染飞书卡片，用 `prepend: true` 把自己注册成**最外层**，命中绑定会话就**直接返回答案**——waterfall 就此结束，内层的 WebUI 转发永远不会执行（见旧版关键坑 #6）。
- **改法**：最外层不再"独占"，而是**两个界面都呈现**后再比谁先答：
  1. 飞书照常发卡；同时调用 `next()` 把同一个请求交给内层的 WebUI 转发器，于是浏览器也弹出卡片。
  2. 用 `firstDefined()` 赛跑两个答案，**第一个真正给出答案的一方胜出**；某一边"给不了答案"（没有浏览器连接、客户端委托、发卡失败）只算弃权，不影响另一边。
  3. **飞书先答**时，通过 `installSignalGate()` 把请求的 `signal` 换成一个可主动中止的组合信号再交给转发器——`api-gateway` 把转发卡片的生命周期绑在这个 signal 上，中止时会给浏览器发 `cancel` 帧，**WebUI 卡片随之消失**。这是 DSH 现有 API 下从插件侧关掉另一端卡片的唯一手段（gate 同时跟随调用方原本的 turn signal，所以 turn 中止时两端照常一起取消）。
  4. **WebUI 先答**时，飞书卡片被改写为「✅ 已在网页端处理」的失效卡（不再像还能点）。
- **兼容**：`installSignalGate` 用 `Object.defineProperty` 改写请求对象；若将来 DSH 冻结该对象，则退化为"WebUI 卡片挂在 turn 结束才消失"，不会报错。未绑定飞书的会话行为完全不变（直接 `next()` 走 WebUI）。
- **验证**：新增 `tests/dual-answerer.spec.ts`（赛跑与信号门 8 例）、`feishu-questions.spec.ts` 三例（WebUI 胜 / 飞书胜 / WebUI 弃权）、`feishu-approvals.spec.ts` 三例（同上）；全套 **320 passed / 27 files**，typecheck 0 error、build OK。

### 修复：rc.1 的 `dsh-client-ui-primitives` 打包变更让插件测试加载不了组件库（`vitest.config.ts` / `tests/stubs/ui-primitives.tsx`）

- **现象**：DSH `0.1.5-rc.1` 的全新安装下跑 `npm run test`，`tests/client.spec.ts` 报 `Cannot find package 'clsx' imported from .../dsh-client-ui-primitives/lib/index.js`（Vite 另会报 `Failed to resolve import "clsx"`）。
- **根因**：`dsh-client-ui-primitives` 在 alpha.1 里把 `clsx` / `anser` / `katex` / `shiki` / `micromark-*` / `mdast-util-*` 声明在 `dependencies`，rc.1 把它们**整体降为 `devDependencies`**（发行时这些依赖由宿主 Web 应用提供），但构建产物 `lib/index.js` 仍然静态 `import` 它们。插件独立 `npm install` 不会安装依赖的 devDependencies，于是 vitest 解析 `ui-primitives` 的模块图时找不到这些包。
- **影响面**：**仅单元测试**。`typecheck` / `build` / 线上运行都不受影响——client bundle 早就把该包标为 external，由 DSH Web 运行时提供，插件从不自带这份代码。隐患在于：`package-lock.json` 一旦重新生成（任何一次依赖变更、CI 全新 `npm ci`）就会踩到。
- **改法（采纳 B1，而非"补依赖"）**：既然该包由宿主提供、插件从不需要在自己的 `node_modules` 里拥有它，测试就不应从插件的 node_modules 解析真包。`vitest.config.ts` 加 `resolve.alias` 把 `@deepseek-ai/dsh-client-ui-primitives` 指向 `tests/stubs/ui-primitives.tsx`——按真组件的**可观测契约**实现 `Button` / `Input` / `StateDot` / `Switch`（`role="switch"` + 来自 `label` 的 `aria-label`、原生 `disabled`、受控 `input`、`data-state`）。**原有测试断言一条未删**，零新增依赖。另一条路（把 18 个传递依赖写进 `devDependencies`）被否：依赖清单臃肿，且 DSH 下次给 primitives 加一个依赖就会再红。
- **验证**（真模拟，而不是移走整个 primitives 包）：移走 `node_modules/clsx` 时——无 alias ❌ 报 `Cannot find package 'clsx'`；有 alias ✅ `tests/client.spec.ts` 10 passed。再把整个 primitives 包移走 ✅ 全套 307 passed（26 files）。还原后 `npm run typecheck` 0 error、`npx vitest run` 307 passed。

### 变更：步骤卡 footer 的 token 口径——📥 只报「本步新输入」，不再与上下文重复（`src/feishu-streaming.ts`）

- **问题**：第一行 `📥 in` 用的是**计费输入**（未缓存 + 缓存读 + 缓存写 = 完整 prompt），而第二行 `📊` 的分子也是同一个值（`contextMeta.lastInputTokens` 就是那次请求的计费 prompt）。于是每一步卡片上同一个数字出现两次，看起来像重复统计。
- **原委**：LLM 每次请求都重发整个上下文，所以「本步输入」与「上下文占用」本来就是同一个量的两种说法；📊 唯一多出来的信息是窗口容量与百分比。
- **改法**：📥 改为**本步真正处理的输入** = `inputTokens + cacheWriteTokens`（未命中处理 + 写入缓存），**排除 `cacheReadTokens`**（命中是复用、没有重算）；命中存在时附 `♻️ NN%`（`cacheRead / 全部 prompt`）。上下文总量此后**只**出现在 📊 一处。
- **口径依据**：DeepSeek / OpenAI 系只报「命中 / 未命中」，`inputTokens` 即未命中部分，故 📥 与适配器数值一致；Anthropic 系显式缓存会单独报 cache write，加上它才是"本步新增"。DSH Web UI 的 Trajectory 用量面板把三个桶分行显示（输入 / 缓存读取 / 缓存写入 / 其他），卡片宽度有限，才合成「新输入 + 复用率」。
- **验证**：`tests/feishu-streaming.spec.ts` 新增一例覆盖三种形态（DeepSeek 无 cache write、Anthropic 有 cache write、完全没有缓存活动时不出现 ♻️）。

### 修复：改设置会把整个飞书运行时推倒重建，进而杀掉正在跑的 turn（`src/config.ts` / `src/runtime.ts`）

- **现象**：agent 正在跑时点 `/display` 卡片（或执行 `/display <开关> on|off`、`/lang zh`），聊天里回一条 `处理这条消息时出错：session "…": flush on a closed handle`，**Agent 随即变成空闲**。
- **根因链**（日志证据：点一次卡就出现一对 `[ws] ws client closed manually` → `ws client ready`）：
  1. `index.ts` 的 `settingsScope.watch(...)` 在设置变化时调 `runtime.reconcile()`；
  2. `reconcile()` 用 **`JSON.stringify(config)` 整个 settings 对象**当指纹，而 `resolveRuntimeConfig` 返回的就是 `{ ...config, appSecret }`——于是**改动任意一个设置字段（含四个显示开关、`locale`、`session` 默认值）都会让指纹变化**，被当成「连接配置变了」；
  3. `reconcile()` 于是 `stopCurrent()` → 断开 WebSocket + **`bridge.dispose()`**；
  4. `bridge.dispose()` 会 dispose 掉 `handles` 里的**每一个 agent** → agent-loop 关闭该 session 的写句柄；
  5. 此时若有一个 turn 在跑或有一条消息排在 `await agent.whenIdle()` 上，它的 `sessions.flush(agent.session)` 就打在一个已关闭的句柄上 → `flush on a closed handle`，turn 直接失败、agent 变空闲。
  - 影响面不止新卡片：`/display <开关> on|off`（文本路径）与 `/reasoning show on|off`、`/lang` 从加入起就有同样的问题；WebUI 面板因为外面包了 `beginUpdate`/`endUpdate`（`apiUpdateDepth`）才没暴露。
- **修复**：新增 `connectionFingerprint(config)`，指纹只覆盖**通道构造时真正捕获的字段**（`appId` / `appSecret` / `domain` / `requireMention` / `dmMode` / `groupAllowlist` / `dmAllowlist` / `reactEmoji`），`reconcile()` 改用它比较。显示开关、`locale`、`workspace`/`agentPreset`/`provider`/`model`、`errorMessage` 都不再触发重建——它们要么被其它子系统**实时读取**，要么（`errorMessage`）只是兜底文案、不值得为它重连一次。
- **验证**：`tests/config.spec.ts` 断言「非连接字段不改变指纹、连接字段改变指纹」；`tests/runtime.spec.ts` 新增一例——连续改显示开关/`locale`/`errorMessage`/会话默认值后，`start` 只调用一次且旧运行时**从未被 stop**。`npm run typecheck` / `npm run test`（305 passed）/ `npm run build` 全绿。


### 新增：`/display` 无参改为交互式开关卡片（`src/feishu-display.ts` / `src/index.ts` / `src/i18n.ts`）

- 无参 `/display` 现在发一张 **📇 卡片显示** 卡片：四个开关各一个按钮，文案直接带状态（`✅ 工具调用：开` / `⬜ 结果：关`），点一下取反并立即持久化——不用再记命令语法。带参 `/display <开关> on|off` 保持不变。卡片发送失败时自动回退到原来的文本列表，`/display` 永远有回应。
- **每次点击都发新卡，并把上一张改写成「已失效」提示**（复用 `card-supersede.ts`）。这不是保守选择：飞书对同一条消息的卡片**就地更新约 2–3 次后就不再投递按钮回调**（`im.v1.message.patch` 与 `cardkit.v1.card.update` 同样受限），而这张卡天然会被连点四次。按钮的回调载荷带的是**目标值**而非「切换」标记，因此即使同一次点击被重复投递也不会翻转两次。
- **卡片跟随原话题**：`cardAction` 事件不带话题信息，所以 `open()` 把 `ConversationMessage` 按 `messageId` 记下来，刷新出的新卡仍落在同一话题（与 `feishu-busy.ts` 同一套做法）。
- 写的是和 WebUI 设置面板、`/display` 文本命令**完全相同**的四个配置字段，三处永远一致。
- **首次上线后修掉的两个「点了没反应」**（2026-09-10，真机复现）：
  1. **按钮回调必须用 `behaviors`**。这张卡走 CardKit 卡片实例（`createCardInstance` + `sendCardByReference`），而**实例卡片只认 `behaviors: [{ type: 'callback', value }]`，顶层 `value` 会被静默丢弃**（内嵌卡片两种都吃，所以 `feishu-busy.ts` / `feishu-permission.ts` 的写法在这里不适用）。`value` 传普通对象即可，不需要 `JSON.stringify`。
  2. **写设置必须 `await` 之后再重读**。`settings.mutate()` 是排队的异步写，`settingsScope.get()` 只在它持久化完成后才更新；原先「先 `set` 再 `get` 重渲染」读到的是旧值。为此 `DisplayControl.set` 的返回类型改为 `void | Promise<void>`，`index.ts` 返回 `settings.mutate(...)` 的 promise（并挂一个 detached `.catch`，供忽略返回值的 `/display` 文本路径使用），卡片路径 `await` 它。
- 顺带补了诊断日志：点击命中我方载荷但卡片未知 / 载荷非法时打印一行（`[display] action for unknown card …` / `[display] ignored malformed action …`），下次同类问题不用再靠猜——**没有日志正是这次排查绕了一圈的原因**。
- **验证**：`tests/feishu-display.spec.ts`（11 例：渲染/本地化/幂等目标值/`behaviors` 形态回归/**写落地后才重绘**/发新卡+失效改写/话题保持/非法载荷忽略/stop 后不响应/发送失败不破坏点击）。

### 新增：Turn Complete 卡片列出本轮「交付物」（`src/feishu-streaming.ts` / `src/channel.ts` / `src/i18n.ts`）

- DSH `0.1.5-rc.1` 起，随附 Web 的 `standard` / `ptc` / `cordis` preset 带有 **`present` 工具**，其指引要求模型对用户要接收的文件显式调用它；成功后往会话日志写 `deliverables/presented`（`{ turn, callId, files: [{ path, description? }] }`）。插件此前完全忽略这个事件——**模型声明交付了文件，飞书聊天里却什么都没有**。现在把它收进本轮统计，渲染在 **Turn Complete 卡片的最前面**，其后紧跟一条分隔线，再才是耗时/token 等指标：

  ```
  📦 交付物（2）
  • `reports/summary.md` — 月度汇总
  • `assets/chart.png`
  ─────────────────────
  ⏱ 12.3s · 🧠 LLM 8.1s · 🔧 Tools 2.4s
  ...
  ```

  放在最前是因为**用户可能真的要动手拿文件**，而指标只是读一眼的数字；起初放在 stats 与元信息之间，使用者在真机上指出位置不合理（2026-09-10）后前移。

  ```
  📦 交付物（2）
  • `reports/summary.md` — 月度汇总
  • `assets/chart.png`
  ```

- **只列清单，不推送文件**（⚠️ **已于 2026-10-07 取代**，见「Unreleased」首条「`present` 交付物按类型投递」）。飞书没有工作区浏览器，Web 那套「交付物卡片行 + 点开在侧栏预览」在这里没有等价物；而把文件直接推进聊天既噪音大，又会让模型同时调 `present` 与 `feishu_send_file` 造成重复发送。清单保留了 `present` 的全部价值——**模型筛过的成品 + 描述**——用户真要文件时说一句即可，仍走已有的 `feishu_send_file`。
- 细节：按 `path` 去重、**后声明的描述覆盖先前的**（对齐 Web UI `ui-deliverables`）；单轮上限 16 条；卡片最多列 6 条，其余折成 `…另有 N 个`；路径里的反引号/换行会被压平，避免破坏卡片 markdown；不做图片内联。
- `deriveToolSummary` 为 `present` 增加分支（`交付物：a.txt +2`），不再落到 `present · files` 的兜底文案。
- **验证**：新增 4 例测试（收集与去重、后声明描述优先、非法载荷忽略、跨轮清空）+ `deriveToolSummary` 的 `present` 用例 + `renderFooterCard` 的「交付物在首位、其后是分隔线」用例。

### 文档：DSH 0.1.5-alpha.1 → 0.1.5-rc.1 升级评估（`docs/migration-0.1.5-alpha.1-to-rc.1.md`）

- 记录 279 个 commit 的逐包 API diff（17 个包的 `exports` 零差异、19 个宿主服务名全在、发行说明里的破坏性变更逐条不碰插件）、依赖范围无需修改的原因（同 `0.1.5` tuple），以及 rc.1 暴露的一处**开发/CI 环境坑**（`dsh-client-ui-primitives` 把运行时依赖降为 `devDependencies`，重新生成 lockfile 后 `tests/client.spec.ts` 会解析不到 `clsx`）与改进机会清单。

### 新增：卡片显示粒度开关 + 精简 WebUI 面板（`src/config.ts` / `src/settings-api.ts` / `src/index.ts` / `src/feishu-streaming.ts` / `src/client/*`）

- **新配置（均为布尔，默认 `true`，不写即保持现状）**：`showToolCalls`（工具调用总开关）、`showToolArgs`（参数块）、`showToolResults`（结果预览）。连同已有的 `showReasoning`，四个开关分别对应步骤卡上的思考过程、工具段落、`⚙️ 参数`、`📤 结果`。
- **语义**：`showToolCalls=false` 时步骤卡不显示任何工具信息（含标题的工具状态色，回落到普通回复标题）；**只有工具调用、没有文字/思考的步骤不再发卡**（`stepHasVisibleContent` 门控 `queueStepCardSend`/`updateStepCard`，不产生空壳卡）。`showToolArgs`/`showToolResults` 只在 `showToolCalls=true` 时生效，面板上置灰并提示。文字回复不受任何开关影响，始终完整显示（超出 3000 字仍走溢出续卡）。
- **修复隐藏缺陷**：`settings-api.ts` 的 `SETTINGS_KEYS` 之前漏收 `showReasoning`——面板/接口写这个字段会被 `unknown settings field` 拒绝；本次连同三个新键一起补上。
- **斜杠命令**：新增 `/display [reasoning|tools|args|results] [on|off]`——无参列出四个开关状态，带参切换其中一个（接受 `on/off`、`true/false`、`1/0`、`开/关`，以及 `tool`/`arguments`/`result` 等别名）；与 WebUI 面板写同一批配置字段，两处始终一致。`/reasoning show on|off` 保留为 `showReasoning` 的别名。命令走 `executeSlashCommand` 的 conversation-free 分支，**没有 live agent 时也能用**（与 `/reasoning`、`/lang` 同级），并计入 `/help` 的 chatterbox4dsh 分组。
- **WebUI 面板精简重排**（`src/client/LarkSettingsSection.tsx`）：由「应用凭据 / 访问策略 / Agent 配置」改为 **「应用凭据 / 访问策略 / 卡片显示」** 三卡。移除 Provider、Model、Workspace、Agent Preset、失败提示五项（新会话的模型/工作区/预设由 `/new` 流程在建会话时指定，不再用面板做全局默认）；新增「卡片显示」卡承载四个开关与插件语言 `locale`。布尔改用原生 `Switch`，字段带一行说明；工具参数/结果开关在总开关关闭时置灰。面板不再依赖 `connection` / `llm.models`，客户端 `inject` 相应缩减为 `['slots', 'locale']`。
- **对齐说明**：DSH Web UI 自身只有「对话显示 = Normal/Compact」一个粗粒度开关（`ui-chat` 的 `TranscriptViewRow`），没有按 reasoning/工具/参数/结果分级的设置——这四个开关是本插件为飞书卡片做的扩展，非原生能力。
- **验证**：`npm run typecheck` / `npm run test`（281 passed）/ `npm run build`。

### 修复：卡片顺序——溢出续卡与问题卡不再抢在步骤卡前面（`src/feishu-streaming.ts` / `src/index.ts` / `tests/feishu-streaming.spec.ts`）

- **现象**：① 文本超过 3000 字的溢出续卡（`Reply (continued N/M)`）有时排在**更早的步骤卡**前面；② `ask_user_question` 的问题卡比**同一步的步骤卡**先弹出。
- **根因**：所有出站消息都是各发各的，没有任何顺序约束。步骤卡走 CardKit 两步（`cardkit.v1.card.create` → `im.v1.message.create/reply`），首发还要过 `STEP_CARD_DEBOUNCE_MS = 150` 的合并窗口；而问题卡、溢出续卡都走 `im.v1.message.create` 一步就发出。日志实测（`tool/call ask_user_question` → `[q] card sent` → 才出现 `[send] instance card=…`）确认问题卡的消息先于步骤卡创建，飞书按服务端创建时间排序，于是显示反了。溢出续卡同理：`turn/end` 只 `flushPendingSend` 发起了步骤卡，没等它的 `messageId`，续卡就抢先创建。
- **修复**（三条互相配合）：
  1. **每会话（按 chat）串行链** `lastCardSendByChat`：一张步骤卡的消息必须等前一张的消息创建完成后才创建，快步骤连续出卡也不会倒序（`createCardInstance` 仍并行预取，只串行最后的 message create）。
  2. **发卡前屏障**：streaming 通过新的可选 `channel.registerPendingCardFlush()` 注册 `flushPendingSendsForBarrier(chatId)`——把该 chat 还在合并窗口里的步骤卡立即发出，并等到它的消息存在。`index.ts` 的 `cardChannel.send` 在发任何 card/text 前先 `await` 这个屏障；用 `cardSendDepth` 防重入（非 CardKit 兜底路径下步骤卡自身也会走 `send`，不能等自己）。
  3. **溢出续卡显式等待**：`turn/end` 在 `resetStep` 清引用前先捕获 `lastStepSendPromises`，发续卡前 `await`，覆盖没有注册屏障的通道（含测试桩）。
- **验证**：新增 3 例测试（屏障刷出合并窗口内的步骤卡、同 chat 步骤卡消息串行、步骤卡消息未创建前不发续卡）；`npm run typecheck` / `npm run test`（269 passed）/ `npm run build`；重启后真实聊天确认问题卡已排在步骤卡之后。

### 构建：依赖范围与锁文件对齐 DSH 0.1.5（`package.json` / `package-lock.json`）

- `peerDependencies` / `devDependencies` 的 `@deepseek-ai/dsh-*` 由 **`^0.1.3-alpha.1`** 升到 **`^0.1.5-alpha.1`**（锁文件解析到 `0.1.5-alpha.1`）。
- **原因**：semver 的预发布规则下，带预发布标签的范围只匹配**同一 `major.minor.patch`** 的预发布版本——实测 `semver.satisfies('0.1.5-alpha.1', '^0.1.3-alpha.1') === false`。旧范围虽然「看起来」覆盖 0.1.5，实际不匹配，`npm ci` 仍会装到 `0.1.3-alpha.2`。每次 DSH 预发布版本跳跃都必须同步升这个范围。
- 重新生成 `package-lock.json`，`npm ci` 可直接安装（359 个包）。

### 文档：DSH 0.1.3-alpha.2 → 0.1.5-alpha.1 升级评估（`docs/migration-0.1.3-to-0.1.5.md`）

- 新增升级评估文档，记录 563 个 commit 里的关键变更、插件兼容性核验方法、以及唯一的必改项（依赖范围）。

## 0.2.0 (2026-09-08)

> 首个以 `chatterbox4dsh` 名义独立发布的版本（npm `@starxer/chatterbox4dsh@0.1.0` 之后）。要求 DSH `0.1.3-alpha.x`（`assistant/chunk` 已移除，改由 `assistant/message.stream` 重建；不再向前兼容 0.1.2）。
>
> First independent release as `chatterbox4dsh` (after npm `@starxer/chatterbox4dsh@0.1.0`). Requires DSH `0.1.3-alpha.x`; 0.1.2 compatibility was intentionally dropped.

### 构建：依赖范围与锁文件对齐 DSH 0.1.3（`package.json` / `package-lock.json` / `.github/workflows/ci.yml`）

- `peerDependencies` / `devDependencies` 的 `@deepseek-ai/dsh-*` 由 `^0.1.0-rc.5` / `^0.1.0-rc.7` 统一升到 **`^0.1.3-alpha.1`**（锁文件解析到 `0.1.3-alpha.2`），与代码实际要求一致（`assistant/message.stream`、`FileAttachmentRef` / `saveFileStream`）。旧范围会让 CI 与发布流程装到 rc.8，typecheck 直接失败。
- 重新生成 `package-lock.json`，`npm ci` 可直接安装（429 个包）。
- CI 的 `latest-harness` 矩阵不再手动列包 + `--legacy-peer-deps`，改为删掉锁文件后 `npm install` 重新解析声明的范围；旧的 `dsh-host-apiproxy` 已随 DSH 0.1.2-alpha.1 移除。

### 文档：同步全部文档到当前实现，并重写仓库与 npm 包简介（`README.md` / `docs/*` / `TODO.md` / `package.json`）

- **README**：**改为中英文对照**（每个小节先中文后英文，表格与命令表各出一份），修正指向未公开 `AGENTS.md` 的失效链接（改指 `CHANGELOG.md`）；新增「已知问题」小节（步骤卡标题色带在部分客户端不重绘、审批卡结算颜色）；开发节补上「重启会中断运行中的会话」提示。
- **docs/architecture.md**：`harness.ts` 行注明用户文本原样进入模型（无通道前缀，纯图片/文件消息只带 image/file 块）；技术要点新增「标题色带是客户端渲染，插件只保证数据正确」及其取证方法。
- **docs/feishu-capabilities.md**：刷新「dsh-feishu 现状」列（图片/文件收发、`column_set`、`select_static`、`input` 均已使用），功能规划表补状态列，已知限制表补卡片实体 14 天有效期、JSON 2.0 客户端要求、标题色带重绘问题。
- **docs/feishu-setup.md**：权限表对齐 `FEISHU_PROVISION_SCOPES`（补 `im:message.group_msg`、`im:message.reaction`、`application:application:patch`）。
- **TODO.md**：新增本轮完成项（去掉 `[Feishu] ` 前缀、标题色带定性）；**更正过期结论**——原「`im.v1.message.patch` 不更新卡片 header」不成立，实为部分客户端不重绘；合并重复的 `#18` 小节；修正失效链接与文档查法说明。
- **简介**：GitHub 仓库 About 与 `package.json` 的 `description` 重写为更直白的中英文表述。

### 变更：去掉用户消息的 `[Feishu] ` 来源前缀（`src/harness.ts` / `tests/harness.spec.ts`）

- **背景**：每条从飞书进来的用户消息都会被加上 `[Feishu] ` 前缀，本意是让模型/日志能区分消息来自飞书还是 WebUI。实际使用中这个信息几乎用不上，代价却是每条 turn 都被污染：模型上下文与 session log 里都带前缀，纯图片/文件消息还会多出一个只有 `[Feishu] ` 的空文本块。
- **改动**：`reply()` 与 `steer()` 都不再拼前缀，用户文本原样进入模型（通道归属由 session↔chat 绑定记录，回复路由也由插件决定，与文本无关）；纯图片/文件消息的 content 只剩 image/file 块，不再补空文本块。
- **验证**：更新 5 处测试断言（文本原样、纯图片无 text 块、mixed turn、steer/queue 注入）；`npm run typecheck` / `npm run test`（266 passed）/ `npm run build`。

### 文档：同步 README / 架构文档 / TODO 到当前实现（`README.md` / `docs/architecture.md` / `TODO.md`）

- **README**：per-step 卡片行补上「标题带轮次/步骤、reasoning 带耗时与思考 token、footer 两行、快步骤只发一张卡」；Turn Complete 行注明吞吐量口径对齐 Web UI；入站/接收文件从过期的 `.feishu-inbox/` 改为 **DSH 原生附件库**；busy 段落补上「运行中发普通消息先回纯文本提示、steer 不再单独回卡」。
- **docs/architecture.md**：事件流改为 0.1.3 实际路径（`assistant/chunk` 已移除，改由 `assistant/message.stream` 重建），补上「实例更新必须等消息发出」与「首发防抖合并」两条约束；Step 卡片与 Debounce 小节同步当前 footer/定位信息。
- **TODO**：新增本轮修复/优化条目（卡片更新时序、首发合并、tok/s 口径、每卡 tok/s、footer 两行与定位信息、busy 提示去重）；修正 reasoning 截断的过期描述（3000 → 200 字预览）；`#8 文档一致性` 标记 README/架构文档已同步。

### 变更：reasoning 标题去掉两个指标的 emoji（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **改动**：reasoning 标题由 `💬 **推理** · 🧠 4.3s · 🪙 1.2K tokens` 改为 `💬 **推理** · 4.3s · 1.2K tokens`（只保留「推理」前的 💬，去掉耗时与 token 两处 emoji）。
- **验证**：同步更新 2 例断言；`npm run typecheck` / `npm run test`（266 passed）/ `npm run build`。

### 变更：reasoning 标题同时显示思考耗时与思考 token 数（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **改动**：`StepUsage` 增加 `reasoningTokens`（来自 provider 的 `usage.reasoningTokens`，DeepSeek 适配器由 `completion_tokens_details.reasoning_tokens` 翻译而来）；reasoning 标题拼成 `💬 **推理** · 🧠 4.3s · 🪙 1.2K tokens`，两段各自缺失时自动省略。
- **验证**：改写 2 例测试（`renderStepCard` 直出断言 `🧠 3.2s · 🪙 1.2K tokens`、流式层断言 `🧠 1.0s · 🪙 42 tokens`）；`npm run typecheck` / `npm run test`（266 passed）/ `npm run build`，样张卡已发到真实聊天确认排版。

### 变更：步骤卡显示 reasoning 耗时与轮次/步骤位置（`src/feishu-streaming.ts` / `src/i18n.ts` / `tests/feishu-streaming.spec.ts`）

- **reasoning 耗时**：记录本步第一条/最后一条 reasoning-delta 的时间戳（`assistant/chunk` 与 0.1.3 的 `assistant/message.stream` 重建两条路径都记），思考结束后在 reasoning 标题后追加 `· 🧠 4.3s`；只有一条 delta（时长为 0）时不显示。
- **轮次/步骤**：从 `step/start` 取 DSH 的 1-based `turn` / `step`，拼到卡片标题后面（zh `工具完成 · 第 2 轮 · 第 3 步`，en `Tool Done · Turn 2 · Step 3`）；拿不到时保持原标题。新增 i18n `stepPosition(turn, step)`。
- **验证**：新增 2 例测试（`renderStepCard` 直出断言标题/耗时、流式层 `step/start` + reasoning 流断言卡片带位置与 `🧠 1.0s`）；`npm run typecheck` / `npm run test`（266 passed）/ `npm run build`，并把样张卡发到真实聊天确认排版。

### 变更：步骤卡 footer 改为两行（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **改动**：`renderStepCard` 的 footer 由一行拆成两行 notation 文本——第一行 `⏱ 时长 · 📥 计费输入 → 📤 输出`，第二行 `🚀 tok/s · 📊 上下文占比`。缺少某一段时对应行自动省略（只有一行时不补空行）。溢出续卡的 `🚀 tok/s` 与 Turn Complete 卡片不变。
- **验证**：新增 1 例测试（footer 恰好两个 notation 元素、第一行只有耗时/token、第二行只有速度/上下文）；`npm run typecheck` / `npm run test`（264 passed）/ `npm run build`，并把渲染出的样张卡发到真实聊天确认排版。

### 变更：运行中发普通消息给出纯文本提示 + 插话不再回两张卡（`src/harness.ts` / `src/channel.ts` / `src/i18n.ts` / `tests/`）

- **背景**：agent 运行中发**普通消息**（不是 `/steer`、`/queue` 命令）时，消息会被静默插入当前轮或排队，用户没有任何反馈；而且 steer 模式下这条被插入的消息在本轮结束时还会**再发一张回复卡**，与最初启动本轮的那条消息的回复卡重复（两张卡回答同一个 turn）。
- **改动**：
  - `HarnessConversationService.reply()` 新增 `onBusy?: (mode: 'steer' | 'queue') => void`：运行中被 steer 注入或排队时回调一次；channel 层用它发**纯文本**提示（非卡片）——steer：`🎯 已插入当前运行轮…`，queue：`📥 已排队，当前轮结束后执行…`（zh/en 双语，`i18n.ts` 的 `busySteeredNotice` / `busyQueuedNotice`）。`/steer`、`/queue` 命令本身已有各自的文本回执，不传 `onBusy`，不会重复提示。
  - **steer 分支不再等待本轮结束、也不再返回文本**（返回 `undefined`）：被插入的消息由当前轮的回复卡回答，channel 层遇到 `undefined` 直接返回、不发第二张卡。queue 路径仍等待并返回新轮的答复（排队消息是独立的一轮，理应各自有回复）。
- **验证**：新增 4 例测试（steer 注入返回 undefined 且回调 `onBusy('steer')`、queue 回调 `onBusy('queue')` 并仍返回新轮答复、channel 层排队提示是纯文本、steer 消息不发第二张卡）；同步修正 plugin.spec 的 `bridge.reply` 断言（多了 opts 参数）。`npm run typecheck` / `npm run test`（263 passed）/ `npm run build`。

### 变更：每张助手卡片都显示 token 速度（`src/feishu-streaming.ts` / `src/channel.ts` / `tests/`）

- **背景**：步骤卡片的 footer 一直有 `🚀 tok/s`，但「只调工具、没有思考/文本」的步骤因为没有首 token 锚点而缺失（已由上一条修复）；此外溢出续卡与兜底回复卡没有速度行。
- **改动**：
  - 抽出 `computeStepTps(state)`（步骤级 tok/s），步骤卡与溢出续卡共用；
  - **溢出续卡**（`Reply (continued N/M)`，正文超过 3000 字时产生）也带一行 `🚀 N tok/s`；
  - **兜底回复卡**（`renderReplyCards`，仅在流式模块没有发出步骤卡时使用）footer 增加 `tokensPerSecond`，由 `flushed()` 的 turn 统计经新的 `turnTokensPerSecond()` 注入（与 Turn Complete 同一套配对口径）。
- **验证**：用真实会话日志回放了一个 13 步的 turn（含 5 个「只有工具调用」的步骤），**13 张步骤卡全部带 tok/s**；新增 2 例测试（溢出续卡带速度、兜底回复卡 footer 带速度）。`npm run typecheck` / `npm run test`（260 passed）/ `npm run build`。

### 修复：Turn Complete 的 tok/s 被高估（分子分母未配对）（`src/feishu-streaming.ts` / `src/channel.ts` / `src/harness.ts` / `tests/`）

- **现象**：Turn Complete 卡片上的 `🚀 xxx tok/s` 有时明显高于 Web UI（实测某个 13 步的 turn：卡片 620 tok/s，按 Web UI 口径应为 363）。
- **根因（两个叠加）**：
  1. **首 token 锚点漏了 tool-call-delta**：DSH Web UI 的 `isTokenDelta` 把 `text-delta` / `reasoning-delta` / `tool-call-delta`（带 name 或参数增量）都算作「第一个 token」。插件只在流里找 text/reasoning，于是**只调用工具、没有思考/文本的步骤**（本机日志 565 步里有 76 步，占 13%）`firstTokenTime` 一直是 0。
  2. **分子分母不配对**：`totalOutputTokens` 对这些步骤照加，但 `totalDecodeMs` 因没有锚点而不加 → tok/s 被抬高（含工具调用的 turn 最高被抬 2 倍）。
- **修复**：改用 `@deepseek-ai/dsh-llm` 导出的 **`isTokenDelta`** 作为首 token 判定（与 Web UI 同一份实现，含 `assistant/chunk` 与 `assistant/message.stream` 两条路径）；新增 `TurnStats.totalDecodeTokens`，只在**同一批**计入 decode 时间的步骤里累加输出 token；`renderFooterCard` 用 `totalDecodeTokens / totalDecodeMs` 计算 tok/s（与 Web UI `deriveTurnMetrics` 的配对口径一致）。`📤 out` 仍显示全部输出 token，不受影响。
- **验证**：真实会话日志按新口径重算——整体 88 tok/s（原 89），此前偏差最大的 turn 从 620 → 363，与 Web UI 一致。新增 3 例测试：tool-call-only 步骤仍能锚定并计入、无 token delta 的步骤只计 token 不计 tok/s、footer 用配对 token 计算（20 tokens / 0.5s = 40 tok/s，未配对时不出 tok/s 行）。`npm run typecheck` / `npm run test`（258 passed）/ `npm run build`。

### 优化：步骤卡片首发合并（快模型一步一张卡，不再「先发再更新」）（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **背景**：快模型下 reasoning → tool/call → tool/result 常常在毫秒内完成。原实现只要第一个事件到达就立刻发卡，随后再更新一次，于是一个本来可以一次成型的步骤也要渲染两次（多发一次卡片实体 + 一次 `cardkit.v1.card.update`）。
- **改动**：新增 `STEP_CARD_DEBOUNCE_MS = 150`，把**首发也纳入同一个防抖窗口**（与更新防抖共用一个常量）。`queueStepCardSend` 在第一个有内容的事件时排一个 150ms 定时器并预留卡片身份（`stepCardSent=true`、`stepCardRef` 仍为空），窗口内到达的事件不再触发更新；定时器到点用**当时累积的完整状态**建卡并发送一次。慢工具不受影响——卡片仍在步骤开始约 150ms 后出现并显示 `⏳ running…`，工具结束时再更新一次。
- **边界处理**：步骤在窗口内就结束（`step/start`）或整轮结束（`turn/end`）时，`resetStep` / turn/end 会 `flushPendingSend` 立即把这张卡发出去（否则会丢卡）；`stop()` 清理未触发的定时器。
- **测试**：新增「快步骤只发一张卡」用例（窗口内 reasoning+call+result → 仅 1 次 create + 1 次 send、0 次 update，且卡片内容已含结果）；原「更新必须等消息发出」用例改为在 send 进行中再产生结果，断言更新被推迟到 send resolve 之后。其余涉及发卡时序的用例相应等过 150ms 窗口。
- **验证**：`npm run typecheck` / `npm run test`（255 passed）/ `npm run build`。

### 修复：步骤卡片的卡片实例更新必须等消息发出（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **现象**：部分中间步骤卡片只显示 reasoning（看不出有没有工具调用）；部分卡片的工具行停在 `⏳ running…` 或没有结果。
- **根因（实测确认）**：飞书在**发送引用该卡片实体的消息时对卡片内容做快照**——在消息创建之前调用 `cardkit.v1.card.update` 的更新**不会进入该消息**，消息永远渲染创建时的内容。用 `im.v1.message.list` 的 `card_msg_content_type: 'user_card_content'` 拉回真实渲染内容比对：`[update] seq=1/2` 全部发生在 `[send] message=… via card=…` **之前**的卡片，内容都停在创建那一刻（reasoning-only / 工具 running）；只要有一次更新落在 send 之后，卡片就是正确的 Tool Done + 结果。本机日志里约四成步骤卡片属于前者。
- **修复**：`executeCardUpdate` 的 CardKit 分支在调用 `cardkit.v1.card.update` 前先 `await ref.messageId`（即 `sendCardByReference` 的完成），**所有实例更新都排在消息发出之后**；`sequence` 仍单调递增。消息发送失败（`messageId === undefined`）时跳过更新并打日志。
- **回归测试**：新增 1 例——`sendCardByReference` 挂起时先触发 `tool/call` + `tool/result`，断言 250ms 内**不调用** `updateCardInstance`，resolve 后才调用一次，且更新内容含工具结果（不是创建时的快照）。
- **验证**：`npm run typecheck` / `npm run test`（254 passed）/ `npm run build`。

### 变更：工作区选择也改为可点击行 + 顶部控制按钮窄屏堆叠（`src/feishu-onboarding.ts` / `src/i18n.ts` / `tests/onboarding.spec.ts`）

- **手机端顶部按钮显示不全**：控制行（上一级 / 家目录 / 显示隐藏）用 `column_set` 的 `flex_mode: 'none'`——它是「按比例压缩」，窄屏把三个按钮压到文字被裁。改为 **`flex_mode: 'stretch'`（窄屏变上下堆叠）**，宽屏仍并排；翻页行同款。
- **已有工作区选择改为与目录浏览相同的样式**：每个工作区渲染为一个 **`interactive_container` 可点击行**（无边框、`width: 'fill'`，内容为 `📁 **名字**` + 完整路径，当前工作区带 ✅），**点整行即选中**；删掉 `select_static` 下拉与「✅ 使用这个工作区」提交按钮（先选号再提交的两步操作没了）。新建工作区的输入框 + 创建按钮仍在自己的 form 里（提交按钮必须归属其容器）。
- **兼容**：`parseOnboardingAction` 的 `form_value.workspace` 分支保留——聊天里已发出的旧下拉卡片仍能提交；新增卡片只走 `pick-workspace` 回调。
- **i18n**：删除不再使用的 `onboardingWorkspaceSelectPlaceholder` / `onboardingWorkspaceSelectButton`。
- **验证**：`npm run typecheck` / `npm run test`（253 passed，改写 2 例：工作区是可点击行且带完整路径、长路径不省略；目录浏览断言控制行 `flex_mode: 'stretch'`）/ `npm run build`；工作区选择卡与目录浏览卡各发一张预览到真实话题，`cardkit.v1.card.create` 均 `code=0 success`。

### 变更：目录浏览列表改用 `interactive_container` 整块点击行（`src/feishu-onboarding.ts` / `tests/onboarding.spec.ts`）

- **背景**：上一版把每个目录做成整行按钮，虽然可点，但每行都套一层按钮外观。用户指出飞书有「不是按钮、但可以点击互动」的组件，要求查 SDK 文档。
- **查证**：Card 2.0 的 **`interactive_container`**（整块可点击区域）正是官方给「卡片内的列表项」的组件——`behaviors` 与按钮同款（`callback` / `open_url`），但渲染的是内部子元素（这里放一个 `markdown`），所以**没有按钮外观、整行都能点**，且 `width: 'fill'` 真正撑满。参考：[交互容器 `interactive_container`（larksuite/cli 组件参考）](https://github.com/larksuite/cli/blob/main/skills/lark-im/references/card/components/interactive_container.md)、[配置卡片交互](https://open.feishu.cn/document/feishu-cards/configuring-card-interactions)。
- **改动**：每个目录渲染为一个 `interactive_container`（`width: 'fill'` / `has_border: false` / `padding: '4px 12px'`，子元素 `markdown` 内容 `📁 名字`），`behaviors: [{ type: 'callback', value: { kind: 'browse-enter', value: 绝对路径 } }]`。名字仍**一律不省略**；回调仍走 `parseOnboardingAction` 的 `browse-enter`（按 `action.value` 解析，与元素 tag 无关）。上一级 / 家目录 / 隐藏开关 / 翻页仍是短标签按钮行。
- **验证**：`npm run typecheck` / `npm run test`（253 passed，改写 1 例：条目是 `interactive_container` 且无边框、名字不省略）/ `npm run build`；`cardkit.v1.card.create` 校验 30 项浏览卡 `code=0 success`，并把预览卡发到真实话题（`im.v1.message.reply` + `reply_in_thread`）确认可渲染。

### 变更：目录浏览列表改为可直接点击的整行按钮（`src/feishu-onboarding.ts` / `src/i18n.ts` / `tests/onboarding.spec.ts`）

> ⚠️ 本条的「整行按钮」已被上一条取代——改用 `interactive_container`，保留点击区域但去掉按钮外观。

- **背景**：编号下拉框要「先选号、再点进入」两步，实际操作太绕。用户希望**列表本身就能直接点**。
- **改动**：每个目录渲染成**整行宽按钮**（`width: 'fill'`，文案 `📁 名字`，**名字一律不省略**），点击即进入该目录；删掉 `form` / `select_static` / 「📁 进入这个目录」按钮，以及 `form_value.browse_target` 解析与对应的两个 i18n 键。上一级 / 家目录 / 隐藏开关 / 翻页仍是短标签按钮行（`buttonRow`）。
- **为什么不是「可点击的 markdown 列表」**：卡片没有可点击的列表行组件，markdown 链接只能 `open_url`、无法触发回调；而列内按钮又无法 `width: 'fill'`（这正是之前宫格 / 按宽度分行失败的原因）。所以「可直接点的列表」只能落到**每个条目一个整行按钮**上。
- **验证**：`npm run typecheck` / `npm run test`（253 passed，改写 2 例：每个条目都是整行按钮且名字不省略、点击进入子目录）/ `npm run build`；用 profile 凭据调 `cardkit.v1.card.create` 校验 30 项浏览卡（37 个元素、30 个条目按钮）`code=0 success`。

### 变更：目录浏览也改为编号下拉框（`src/feishu-onboarding.ts` / `src/i18n.ts` / `tests/onboarding.spec.ts`）

> ⚠️ 本条的编号下拉框已被上一条取代——用户反馈「选序号太麻烦」，最终改为**每个目录一个整行按钮**，列表可直接点击。下面这段保留作为取舍记录。

- **背景**：目录浏览器此前把每个子目录渲染成一个按钮，再按标签宽度把它们装进行（`packedRows`）。按钮宽度只能按**内容宽度**给，但飞书**不认列内按钮的 `width: 'fill'`**——按钮永远按自身文字宽度渲染，宽列里多出来的宽度就变成两个按钮之间的空隙（实机表现为 `qwentts.cpp` 与 `R` 相距一大段空白）。同一行要么紧挨着、要么留缝，无法既等宽又贴边，迭代几版都不稳定。
- **改动**：目录浏览器与工作区选择器**统一为同一种交互**——一个编号 `select_static` 下拉框 + 提交按钮：
  - 正文逐行列出 `**1.** 📁 \`目录名\``（30 项一页），**名字一律不省略**；
  - 下拉选项只放**行号**（`1` / `2` …，翻页后编号连续），**绝对路径仍是 option 的 `value`**，选中结果精确；
  - 「📁 进入这个目录」是 form 提交按钮，`parseOnboardingAction` 新增 `form_value.browse_target` 解析（与 `pick-workspace` / `create-workspace` 同一分支）。
  - 上/家目录/隐藏开关、翻页仍是短标签按钮，改用 `buttonRow`（单行 `column_set` + `width: 'auto'` 列）排布；`displayWidth` / `BROWSE_ROW_BUDGET` / `packedRows` / `browseEntryCell` / `plainCell` 全部删除。
- **多语言**：新增 `onboardingBrowseSelectPlaceholder` / `onboardingBrowseEnterButton`（zh/en）。
- **验证**：`npm run typecheck` / `npm run test`（253 passed，改写 1 例、新增 1 例：正文列出全部名字且下拉只含行号与全路径 value、表单提交进入子目录）/ `npm run build`；并用 profile 凭据调 `cardkit.v1.card.create` 校验生成的浏览卡 `code=0 success`。

### 变更：工作区下拉只显示序号 + 目录浏览按内容宽度分行排列（`src/feishu-onboarding.ts` / `tests/onboarding.spec.ts`）

> ⚠️ 本条中「目录浏览按内容宽度分行排列」已被上一条取代——按钮布局无法同时满足等宽与贴边，目录浏览最终也改为编号下拉框。工作区下拉只显示序号的部分仍然有效。

- **长路径在下拉里怎么缩都显示不全**：`select_static` 的选项是**单行且被飞书裁切**，无论截成三级、两级还是一级，目录名一长就只剩省略号。改为**把完整路径移到卡片正文**：
  - 正文按行列出 `**1.** \`/完整/路径\``（当前工作区带 ✅），路径在 markdown 里可换行、**必定完整可读**；
  - 下拉选项只放**行号**（`1` / `2`，当前项 `1 ✅`），**完整路径仍是 option 的 `value`**，选中结果不变；
  - 这与 `ask_user_question` 卡片一贯的做法一致（选项文字放题干、按钮只放序号）。
- **宫格按钮名字被省略得太狠**：等宽三列宫格把每个名字压进 1/3 卡宽，只能 `elideMiddle(…, 12)`，长目录名几乎认不出。**中间试过 `flex_mode: 'flow'`，实测排版炸掉**——飞书把所有列挤在**一行**而不是换行，已回退。
- **最终方案：显式分行 + 按内容宽度分配列宽 + 行尾补空列**（`packedRows`）。按 `displayWidth`（CJK/emoji/全角算 2，其余算 1）估算每个按钮宽度，`BROWSE_ROW_BUDGET = 32` 决定一行放几个等列（由该行**最宽**标签反推），超预算的长名字**独占一行**。每行 `column_set`（`flex_mode: 'none'`，即实测排版正常的写法），`weight = 标签宽度`，**条目名一律不省略**。
  - **行尾补一个占位列**把每行总宽补到 32：否则「短名字恰好独占一行」时会占满整卡宽度，反而显得**比长名字还宽**（用户实测 `R`、`~` 比长目录还宽就是这个问题）。
  - ⚠️ **占位内容必须是「可见」字符（表意空格 `\u3000`）**：先用普通 ASCII 空格时被 markdown 渲染器裁掉、整列被丢弃，短按钮照样被拉伸（实机确认）。
- **实机校验**：用 profile 凭据调飞书 `cardkit.v1.card.create` 验证生成的**工作区选择卡**与**目录浏览卡**，均 `code=0 success`；并检查生成的列结构——控制按钮 1 行 2 列 + 补空、短目录 1 行 4 列 + 补空、`~` 独占 1 行但补了 28 宽的空列（不再撑满）、超长目录独占 1 行。
- **验证**：`npm run typecheck` / `npm run test`（252 passed，改写 2 例：下拉选项只含序号且正文含完整路径、按钮按预算分行且长名字独占一行、名字逐字不省略）/ `npm run build` 全绿。

### 变更：`/new` 工作区选择改为下拉框，只显示最后三级目录（`src/feishu-onboarding.ts` / `src/i18n.ts` / `tests/onboarding.spec.ts`）

- **背景**：工作区越来越多时，工作区卡片按「每个工作区一行 markdown + 一个按钮」渲染，按钮数量随工作区线性增长，卡片越滚越长。
- **改动**：`renderWorkspacePicker` 改为**一个 `select_static` 下拉框 + 「✅ 使用这个工作区」提交按钮**：
  - 下拉项文案只显示**路径最后三级**（更长的路径前缀以 `…` 省略，如 `…/two/three`），**完整路径仍是 option 的 `value`**；当前工作区带 `✅` 并作为默认选中项。
  - 下拉与「🆕 新建工作区」输入框**共用同一个 form**（提交按钮必须归属其容器，卡片只保留一个 form），`parseOnboardingAction` 新增 `pick-workspace` 的 `form_value.workspace` 解析；旧的按钮回调路径保留，聊天里已发出的旧卡片仍可点。
  - **标签自动去重**：两个工作区尾部三级相同（`/a/x/y/z` vs `/b/x/y/z`）时，层级逐级加深直到每个选项唯一（最多到全路径）；单段过长再走 `elideMiddle(48)`，避免下拉行溢出。
  - 「📂 浏览目录…」与「← 取消」按钮不变。
- **验证**：`npm run typecheck` / `npm run test`（251 passed，新增 3 例：下拉标签只留三级且 value 为全路径、表单提交推进到预设步骤、重复尾部自动加深到可区分）/ `npm run build` 全绿。

### 新增：发新卡片时把被替换的旧卡片改写为「已失效」提示（`src/card-supersede.ts` 新增 / `src/feishu-onboarding.ts` / `src/feishu-model-select.ts` / `src/index.ts` / `src/i18n.ts` / `tests/card-supersede.spec.ts` / `tests/onboarding.spec.ts`）

- **背景**：为了绕开「就地更新约 2–3 次后按钮回调失效」的硬上限（见下条），交互卡片流程改成**每一步发一张新卡片**，旧卡片留在聊天里（用户明确不要 recall）。但旧卡片仍显示着看起来能点的按钮，容易误导。
- **实现**：新增 `src/card-supersede.ts`——一个共享的「失效卡」标记器：
  - `renderSupersededCard(t)` 渲染**无按钮**的灰色提示卡（按钮一律不放，避免遗留可点击的旧入口）；
  - `createCardSuperseder({ channel, logger, getTranslations, sequenceByCard })` 按 chat 记住最后发出的卡片，`supersedePrevious(chatId)` 把它改写成提示卡。优先 `cardkit.v1.card.update`（带单调 `sequence`，与调用方共用同一张 `sequenceByCard` 表，避免序号回退被飞书拒绝），通道没有实例方法时回退 `im.v1.message.patch`。**全程 best-effort**：改写失败只 `warn`，绝不影响已经成功的新卡片流程。
  - 改写时机 = **新卡片发出之后**（用户不会看到空窗），顺序为 `send → supersedePrevious(旧卡) → note(新卡)`。
  - 结果/错误卡（`cancel` / `attach` 成功与归档 / 建工作区失败 / 列举失败）标记为 `terminal`，**不进入记忆**，后续流程不会把它们改写成失效提示。
- **接入点**：
  - `feishu-onboarding.ts` 的 `sendCard`：`/new` 工作区卡 → 目录浏览每一步 → 预设卡，每一张都会把上一张改写为失效提示；新增 `supersedePrevious(chatId)` 到 handle。
  - `index.ts` 的 `onModelStep`：模型卡由 `feishu-model-select` 渲染，发完后调用 `onboardingHandle.supersedePrevious(...)` 把预设卡改写为失效提示。
  - `feishu-model-select.ts` 的 `updateCardInstanceOnMessage` 兜底分支：就地更新失败而改发新卡时，把那张旧卡也改写为失效提示。
- **多语言**：新增 `cardSupersededTitle` / `cardSupersededBody`（zh/en 双份，`satisfies` 校验），改写时按**当前 locale** 现读现渲染。
- **验证**：`npm run typecheck` / `npm run test`（248 passed，新增 9 例：失效卡无按钮 + 双语、实例路径单调 sequence、patch 兜底、改写失败只告警、`forget` 不改写、onboarding 连续两次改写、英文文案、terminal 卡不被改写、改写失败不中断流程）/ `npm run build` 全绿。

### 修复：step 卡片丢失工具状态更新 / 只剩 reasoning（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **现象**：部分 step 卡片的工具状态停在 `⏳ running…` 不更新；部分卡片只剩 reasoning 内容、工具根本不出现。
- **根因（两处，均导致"这一步的卡片收不到后续更新"）**：
  1. **`assistant/message` 无条件新发一张卡片**。一个 step 里工具调用可能先到（先开卡），assembled message 后到；此时旧代码又发了一张新卡，于是 `state.stepCardRef` 指向新卡，**旧卡再也不会被更新**——它的工具永远停在 running，而新卡只带 reasoning（如果工具事件已过去）。改为：本 step 已有卡片时走 `updateStepCard`，不再新发。
  2. **防抖表按 session state 键**（`Map<SessionStepState, ...>`）。一个 state 对象服务该会话的所有 step，因此下一步骤的更新会**清掉上一步骤尚未触发的 150ms 定时器**——上一步的卡片就此丢掉工具结果。改为**按卡片 ref 键**（`Map<StepCardRef, ...>`），各卡互不干扰；`flushPendingUpdate` 也按 `state.stepCardRef` 查找。
- **诊断日志**：`[send] instance card=…` / `[send] message=…` / `[update] card=… seq=…` / `[update] skipped: …` / `[message] card already sent … → updating`，便于下次直接从 `journalctl` 定位。
- **验证**：`npm run typecheck` / `npm run test`（239 passed，新增 2 例：工具先开卡后 assembled message 只更新不新发、下一步骤不会取消上一步骤的待更新）/ `npm run build` 全绿。

### 修复：目录浏览器翻几页后按钮失效 → 每次导航发新卡片（`src/feishu-onboarding.ts` / `tests/onboarding.spec.ts`）

- **现象**：`/new` 的目录浏览卡翻到若干页后按钮不再响应（"翻不了了"）。
- **根因**：**飞书对同一条消息的卡片就地更新次数有硬上限**——大约 2–3 次之后就停止投递按钮回调。这一点本仓库在 V1 模型选择器里已经踩过并记录（`git show 6d68a9e`：*"after 2-3 `im.v1.message.patch` calls the card's buttons stop responding entirely"*），当时的解法就是**每次导航发一张新卡片**。本轮误以为 CardKit 卡片实例（`cardkit.v1.card.update`）能绕开这个限制（`src/index.ts` 的注释也这么写），实测**同样会失效**。
- **修复**：`feishu-onboarding.ts` 的 `sendCard` 改为**始终新建卡片实例并发送新消息**（不再 `updateCardInstance`），删掉 `cardByMessage`/`sequenceByCard` 两张映射表；`OnboardingChannel` 接口相应收窄到 `onCardAction` / `createCardInstance` / `sendCardByReference`。每页条目数从 12 提到 **30**（每次翻页都是一条新消息，页数越少越好）。另加一行 `browse <kind> → <path> page=N` 日志便于后续排查。
- **注意**：**无按钮的卡片不受影响**——step 卡只做渲染、没有回调，仍可安全地用卡片实例连续更新（本轮的 step 卡迁移保留）。
- **验证**：`npm run typecheck` / `npm run test`（237 passed，新增 1 例：100 项目录翻 4 页，每页都是新卡片且内容正确、末页无「下一页」）/ `npm run build` 全绿。

### 新增：`/new` 工作区卡片支持「📂 浏览目录」（不知道路径也能从飞书选目录）（`src/feishu-onboarding.ts` / `src/i18n.ts` / `src/index.ts` / `tests/onboarding.spec.ts`）

- **背景**：此前 `/new` 只能选已注册的工作区，或**手输绝对路径/`~` 路径**；人不在电脑前、查不到路径时无解。DSH WebUI 有目录浏览器，插件补上对应能力。
- **实现**：工作区卡片新增「📂 浏览目录…」按钮 → 打开可导航的浏览卡（CardKit 卡片实例，**无 `im.v1.message.patch` 的编辑次数上限**）：显示当前目录 + 面包屑路径、⬆️ 上一级、🏠 家目录、👁 显示/隐藏 dot 目录、每页 12 项分页、📁 点目录进入、**✅ 用这个目录**（`workspaceRegistry.create` 注册后直接进入预设选择）。
- **目录来源**：优先用 DSH `ctx.directoryPicker` 的 **`browse` 能力**；但 `directory-picker-auto` 在"看起来有人值守"的主机（loopback 绑定、非 SSH、有显示会话 + zenity/kdialog）会解析为 **`native`**（在主机屏幕上弹 OS 选择框）——对飞书远程用户无用。故 `native` 或服务缺失时**回退到插件自带的只读列举**（`opendir` 一级子目录、名字排序、dot 目录标 hidden、1000 项上限、symlink 仅当其指向目录），与 `browse` 后端同形。**不新增运行时依赖**（`@deepseek-ai/dsh-host-directory-picker` 仅作类型 peer）。
- **注意**：工作区**不能切换**——DSH 只在新建会话时 `attachSession`，已有会话 `header.cwd` 持久不变。所以浏览器只在 `/new` 流程内，不做独立 `/workspace` 切换命令。
- **验证**：`npm run typecheck` / `npm run test`（236 passed，新增 5 例：浏览入口恒在、隐藏目录过滤、下钻/注册/返回、native 后端回退到自带列举、列举失败带具体原因）/ `npm run build` 全绿。

### 修复：step 卡片改用 CardKit 卡片实例，避开 `im.v1.message.patch` 的编辑次数上限（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **问题**：per-step 卡片一直用 `updateCard`（= `im.v1.message.patch`）。该接口对同一条消息**有约 20 次编辑上限，超限后静默禁用卡片**（本仓库 `src/index.ts` 早在引入 CardKit 时就记录了这一点，`/model`、`/new` 因此迁到卡片实例）。而 step 卡在一次长 step（多轮工具调用 + 长文字，150ms 防抖合并）里可能远超 20 次更新 → 卡片中途停止刷新。
- **修复**：`feishu-streaming.ts` 的 step 卡改走 **CardKit 卡片实例**——`cardkit.v1.card.create` 拿 `card_id` → 按 `card_id` 发送 → `cardkit.v1.card.update` 带**单调递增 `sequence`** 更新（`StepCardRef` 统一持有 messageId/cardId/sequence）。三个新方法在 `FeishuStreamingChannel` 上为**可选**：通道未提供时自动回退 `send` + `updateCard`（旧行为，测试与无 CardKit 的部署照常工作）。
- **验证**：`npm run typecheck` / `npm run test`（236 passed，新增 2 例：有 CardKit 时走实例且 sequence 递增、无 CardKit 时回退 patch）/ `npm run build` 全绿。

### 修复：step 卡 text 超 3000 字不再截断 → 自动拆分溢出卡发送（`src/feishu-streaming.ts` / `tests/feishu-streaming.spec.ts`）

- **问题**：agent 回复正文（text）在 step 卡里被 `slice(0,3000)+'…(truncated)'` 硬截断，超出部分直接丢弃。而 `renderReplyCards` 的 4000 分卡（`CARD_TEXT_MAX`）只在 `intermediateSent=false` 时才走——正常 agent 回复几乎不走这条路，所以用户看到的截断就是 step 卡的 3000 上限。
- **修复**：step 卡 text 超过 `TEXT_STEP_CAP=3000` 时，首屏只展示前 3000 字（不加 `…(truncated)` 标记），**溢出部分在 `turn/end` flush 完成后自动拆成「Reply (continued N/M)」卡发送**（复用 `chunkText` 按段落分段）。不再丢弃任何内容。reasoning（200 字）和工具 args（2000 字 pretty JSON）预算不变。
- **验证**：`npm run typecheck` / `npm run test`（229 passed，新增 1 例：step 卡 text 3000 字截断无标记）/ `npm run build` 全绿。

### 调整：reasoning 只留预览窗口（200 字）+ 工具调用 args 显示更详细（`src/feishu-streaming.ts` / `src/channel.ts` / `tests/feishu-streaming.spec.ts` / `tests/truncation.spec.ts`）

- **reasoning 截断收紧到 200 字**：用户认为 reasoning 内容应截断、且应留得更少——统一三处 reasoning 预览窗口从 `3000/5000/2000` 收紧为 **`REASONING_CAP = 200`**（`feishu-streaming.ts` `renderStepCard`、`channel.ts` `renderReasoningForReply`/`renderReplyCards`）。reasoning 只是"思考概要"预览，不展示完整思维链。
- **工具调用 args 显示更详细**：原 `summarizeValue(tool.arguments, 200)` 只留 200 字、超出即 `…` 省略。改用新 `formatToolArgs()`：**JSON 参数 pretty-print（2 格缩进，逐 key 一行）**，字符串参数尝试 JSON.parse 再格式化，上限放宽到 **`ARGS_DISPLAY_CAP = 2000`**（超限才 `…`）。读者能看清真实参数（路径/命令/flag），不再是压缩摘要。
- **验证**：`npm run typecheck` / `npm run test`（228 passed，新增 3 例：reasoning 200 字截断 ×2、args pretty 打印不截断）/ `npm run build` 全绿。

### 记录：agent 回复过长被飞书截断 → 需自动分段发送（**调研完成，分段实现待后续**）

- **调研结论**：飞书 text 消息请求体上限 **150 KB**、卡片/富文本 **30 KB**，单个卡片 `markdown` 元素另有 ~10k 字符隐式上限，且**超限时 API 返回 200、静默丢弃溢出内容**。本插件 `renderReplyCards`（`chunkText(text, 4000)`）已分段，但 `feishu-streaming.ts` 的 step 卡 text/reasoning 仍是 `slice(0,3000)+…(truncated)` 硬截断（reasoning 已改 200，text 分段待实现）。详见 TODO.md「飞书消息长度限制调研记录」。

### 整理：飞书文件路径收敛到 DSH 原生附件库（不再向前兼容 alpha.4）（`src/channel.ts` / `src/feishu-receive-file.ts` / `src/index.ts` / `tests/plugin.spec.ts` / `tests/feishu-receive-file.spec.ts`）

- **背景**：插件此前对入站文件维护**两条并行路径**——0.1.3 走原生 `attachments.saveFile`（`FileAttachmentRef` + `fileHostPath`），旧版/无 `saveFile` 回退写工作区 `.feishu-inbox/` 并注入 `[文件: name → path]` 文本。既然插件不再向前兼容 alpha.4（DSH 已是 `0.1.3-alpha.2`，`AttachmentStore` 必有 `saveFileStream`/`fileHostPath`），把文件统一收敛到**一条原生路径**。
- **改动**：
  - `channel.ts`：`AttachmentLike` 改为要求 `saveFileStream` + `fileHostPath`（去掉可选的 `saveFile`）；`FileAdmission` 只剩 `{ fileRef, hostPath?, fileName }`（去掉 `path`）；`admitFilesForMessage` 单路径——下载流经新 `downloadStream()`（`AsyncIterable<Uint8Array>`，背压、不整块进内存）直接喂 `attachments.saveFileStream`；删除 `getFallbackInboxDir`/`resolveInboxDir` 与 `[文件: …]` 文本注入；`startChannel` 移除 `resolveWorkspaceRoot` 参数；文件消息无附件服务时像图片一样明确拒绝。
  - `feishu-receive-file.ts`：依赖改为必填原生 `saveFileStream` + `fileHostPath`，删除 `.feishu-inbox` 写盘与 `resolveWorkspaceRoot`，`downloadStream()` 保留空文件/超 30MB 校验；工具输出 schema 去掉 `workspace` 字段。
  - `index.ts`：`startFeishuReceiveFileTool` 直接传 `attachments`（去掉 `as unknown as` 类型转换与 `resolveWorkspaceRoot` 回调），移除 `startChannel` 的 `resolveWorkspaceRoot` 实参；删除未用的 `AttachmentStore` import。
  - **图片路径不变**（`saveImage`/`imageLimits`/`sniffImageMime` 已对齐原生）。
- **验证**：`npm run typecheck` / `npm run test`（225 passed，含重写的文件用例：流式进入原生 store、干净地附 `{ type:'file', attachment }` 块、无 `.feishu-inbox` 遗留）/ `npm run build` 全绿。

### 迁移：兼容 DSH `0.1.3-alpha.1` → `0.1.3-alpha.2`（**P0/P1/P2 全部已实现，DSH 已升级并验证**）

- DSH 远端最新打 tag 的 release 仍为 `dsh-v0.1.3-alpha.1`（2026-09-04），但 `origin/master` 上已有 `0.1.3-alpha.2` 的 release commit（`e379fa8bdd`）——距本插件基线 `dsh-v0.1.2-alpha.4` 共 **449 个 commit**。完整分析见 **[docs/migration-0.1.2-to-0.1.3.md](<https://github.com/Starxer/chatterbox4dsh/blob/main/docs/migration-0.1.2-to-0.1.3.md>)**。**本条目所有迁移项均已实现**：DSH 已升级到 `0.1.3-alpha.2`（`git switch -d e379fa8bdd`），`npm run typecheck`（含 client）/ `npm run test`（225）/ `npm run build` 全绿，实机 `systemctl --user restart dsh` 后干净启动（无 `error|failed|already registered`，插件加载 + 流式卡片 + 工具调用正常）。
- ✅ **可信度**：迁移文档全部 API 签名已对照 **0.1.3 源码**逐条核实（`git show dsh-v0.1.3-alpha.1` + `e379fa8bdd`），不依赖插件 `node_modules` 里链接的旧版（rc.8 级）类型。

#### 已实现（破坏性）

- 🔴 ✅ **流式渲染（方案 B）**：`assistant/chunk` 从 `session/event` **移除**，改为 `assistant/message.stream`（内嵌 `AssistantStreamRecord[]`）+ 新增 `assistant/attempt` + agent-scoped 实时事件 `agent/assistant-stream`（`start/chunk/end`，经 `follow({assistantStream:true})` opt-in）。**已实现方案 B**（2026-09-08 修正；早期「方案A为主」已作废）：结合源码核对发现**现状本就不是逐 token**——`assistant/chunk` 只做内存累积，`sendStepCard` 只在 `assistant/message`/首个 `tool/call` 边界发整卡，方案 B 贴近现状、近乎零回归。方案 A（`agent/assistant-stream` 逐 delta）是今天不存在的能力，降为可选。`src/feishu-streaming.ts` 在 `assistant/message` 分支用 `@deepseek-ai/dsh-llm` 的 `expandAssistantStream(stream)` 重建 text/reasoning，TTFT 从首个 `TimedStreamChunk.time` 取（有偏差，记为退化点）；保留旧版 chunk 累积作兜底。详见迁移文档 §1。
- 🔴 ✅ **`sessionPersistence`**：`readFrom()/prepare()` 移除，改为 `SessionHandle`（`open(id,'read')+handle.read`，用后 `close()`，否则写句柄泄漏所有权）；`list()` 返回 `SessionPersistenceSnapshot[]`（`.id` → `.header.id`）。`src/harness.ts` 新增 `persistedIdOf()`（归一 `.id`/`.header.id`）与 `readColdSession()`（0.1.3 用 `open(id,'read')+handle.read(0)+close()`，**alpha.2 又把 `handle.read()` 返回从 `ReadonlyArray<Event>` 改成 `{ eventState, events }` envelope**——`readColdSession` 改为 `const result = await handle.read(0); const events = result?.events ?? result` envelope-first / array-fallback 双兼容；旧版回退 `readFrom`）。所有 `list().some(item=>item.id)` → `persistedIdOf`。详见迁移文档 §2。

#### 已适配（兼容）

- ✅ `commands` 的 `input.images` → 声明式 `CommandInputDescriptor.attachments?: boolean`（插件传空数组 `[]`，**核对后零改动**）。
- ✅ `admitPromptContent` 从自由函数变 `ctx.attachments` service 方法（插件未用，不改）。
- ✅ 另确认 `@deepseek-ai/dsh-client-file-upload` 是 **host+client**（非纯浏览器），拒绝 subagent；宿主插件直接调 `attachments` 即可，不需要它。
- ✅ **修 3 个 0.1.3 真实契约**：`AgentLike.session.events` 改可选（0.1.3 `Session` 无 `.events`）、`SessionPersistenceSnapshot` 只有 `.header.id`（无顶层 id）、`todo/write` 宽松匹配（运行时仍发射，但不在 `SessionEventMap` 判别联合里，见 `src/feishu-todos.ts`）。

#### 新特性已实现

- ✅ **通用文件附件**：`ctx.attachments.saveFile/saveFileStream/admitEncodedFile` → `FileAttachmentRef`（`{ attachmentId, name(必填), bytes }`），文件块 `{ type:'file', attachment }`，`fileHostPath` 给绝对路径，`projectFilesToText`/`fileHandleText` 投影 handle 文本（永不 raw 上传 provider）。已替换 `.feishu-inbox` 手工路径（`channel.ts`/`feishu-receive-file.ts`/`harness.ts`：`InboundMessage.fileBlocks`、`dispatchPrompt` 对带文件回退直连），旧版无 `saveFile` 时回退 `.feishu-inbox`；**图片路径（`saveImage`/`imageLimits`）不变**。⚠️ `saveFileStream` 的 `data` 是 `AsyncIterable<Uint8Array>`。
- ✅ `/steer`、`/queue`、普通/带图消息可改走 `sessionController.prompt()`（`mode:'queue'|'steer'`，原生图片 admission）。**已实现（版本无关，已实机验证）**：`src/harness.ts` 新增 `dispatchPrompt`（文本派发改走 `prompt()`，带图/带文件与 `prompt` 不可用时回退直连 `agent.steer/followup`），`src/index.ts` 把 `sessionController` 注入桥接 deps；保留 `whenIdle`/running-guard/`TurnDroppedError` 包装，体感不变。**两处适配器坑已修**（`prompt()` 需真实 `AbortSignal`、且必须作为方法调用保持 `this` 绑定，详见迁移文档 §五）。**复核**：0.1.3 的 `SessionPromptRequest`/`PromptContentPart` 与 alpha.4 一致，升级后无需再改；`PromptContentPart` 里 image 是 `{ mediaType, data: base64 }`（与插件预存的 `ImageAttachmentRef` 类型不匹配），故带图走直连是**类型必然**。

### 修复：消息处理触发 `JavaScript heap out of memory` 崩溃——`reply()` 不再整段快照会话历史（`src/harness.ts` / `tests/harness.spec.ts`）

- **现象**：给某一(些)会话发消息后约几十秒，dsh 进程以 `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory` 崩溃并 core dump（`systemd-coredump`，`status=6/ABRT`），`Restart=on-failure` 自动重启，`/session list` 里的会话还在但当前轮丢失。日志显示崩溃紧随 `[msg]` 之后，堆由低快速涨到默认 ~4GB 上限。
- **根因（两层）**：
  1. **会话历史膨胀**：主会话历史解压后达 ~170MB、约 31 万条事件、约 9000 轮，内含多个 100KB–735KB 的大工具结果块；DSH 每轮都要加载整段历史。
  2. **插件放大器**：`reply()`（steer 与 queue 两条路径，`src/harness.ts` 的 `readSessionEvents`）调用 `session.snapshotEvents()` 时**不带范围参数**——DSH 源码的 `snapshotEvents(fromSeq, toSeqExclusive)` 无参默认 `(0, seq)`，并**缓存一份整段历史的冻结副本**（`eventsSnapshot = Object.freeze([...log])`）。每条消息都这么调，等于在 DSH 自身开销之上再整天复读历史并叠加一份常驻副本，堆被推过 4GB → OOM。而 `summarizeTurn()` 本就 `if (event.seq < firstSeq) continue` 只关心本轮事件，全量快照纯属浪费。
- **修复**：`readSessionEvents(agent, fromSeq?)` 接受可选 `fromSeq`；`snapshotEvents` 存在时传 `fromSeq`（`snapshotEvents(fromSeq)`）只拷贝本轮增量事件，而不是整段 log。`reply()` 两条路径改为 `readSessionEvents(agent, firstSeq)`。`/session list` live 路径仍按需全量（需探测 `turn/start` 与 `agent-preset/selected` 覆盖事件，且该项为用户主动调用、非每消息触发）。
- **验证**：`npm run typecheck` / `npm run test`（225 passed，新增 1 例：`snapshotEvents` 被以 `firstSeq` 调用、而非无参全量）/ `npm run build` 全绿。
- **说明**：此修复消除插件侧的全量快照放大。若会话本身已大到 DSH 核心每轮加载仍易触顶，建议对超大会话执行 **DSH 内置的 `compact` 命令**（`@deepseek-ai/dsh-command-compact`，注册 `/compact` 并调 `compaction.compactNow`）或另开新会话，见 TODO。（本插件**从未注册** `compact` 命令——早期曾做过 `/compact`，但与 DSH 自带的 `command-compact` 重名、启动即 `command "compact" is already registered` 冲突，故已作为 fork 分歧移除，见 AGENTS.md「关键坑」第 1 条；压缩功能始终由 DSH 内置命令提供。）

### 修复：`/session`（含 `/session list`）不再误列 subagent 会话（`src/harness.ts` / `tests/harness.spec.ts`）

- **背景**：`listSessions()` 原样列出 `sessionPersistence.list()` 里的所有会话，subagent 生成的子代理会话也混入 `/session`、`/session list`、`/session N`、onboarding 选择卡，与 WebUI 会话树（只展示非子会话）不一致。
- **改动**：`listSessions()` 对每个持久化会话按 session header 的 `origin === 'subagent'` 过滤并跳过。DSH 的子代理会话在创建时即写 durable header `origin: 'subagent'`（`subagent/child-agent.ts`），故仅凭该字段即可精确判别；**fork 会话只有 `parentSession`、无 `origin`，不受影响仍正常显示**。live 会话在持久化 seam 缺失时回退读 `agent.session.header.origin`。
- **覆盖面**：`/session`、`/session list`、`/session N`、onboarding 选择卡均经 `bridge.listSessions()`，一处过滤即全覆盖。
- **验证**：`npm run typecheck` / `npm run test`（222 passed，新增 2 例：subagent 被过滤、fork 保留）/ `npm run build` 全绿。
- **剩余**：单独查看子代理会话的 `subagent` 命令（数据源 `ctx.subagents.listChildren`，只读）仍待动工，记 TODO。

### 移除：`/stream` 命令及 `showIntermediateMessages` 配置（`src/index.ts` / `src/commands.ts` / `src/commands-i18n.ts` / `src/config.ts` / `tests/*`）

- **背景**：用户决定不再做「流式输出」（stream on 状态），但**保留三段式 per-step 卡片更新机制**（stream off/默认行为不变）。经核查 `showIntermediateMessages` 已是死配置——只在 `/stream` toggle 里被写入，无任何渲染路径读取，统一 per-step 卡片本就始终渲染、与开关无关，故移除安全。
- **改动**：
  - 删除 `commands.ts` 的 `/stream` 命令注册、`FEISHU_OWNED_COMMANDS` 里的 `'stream'`、`renderFeishuCommandsOnly` 里的 `/stream` 条目、`CommandTranslations.streamDescription` 字段。
  - 删除 `commands-i18n.ts` 的 zh/en `streamDescription`。
  - 删除 `index.ts` 的 `/stream` 命令 handler（`executeSlashCommand`）、`toggleStream` 参数、`startChannel` 调用处的 toggle 回调。
  - 删除 `config.ts` 的 `showIntermediateMessages` 字段 / `SettingsConfig` 键 / zod schema / 默认值。
  - 同步清理 `tests/commands.spec.ts`（注册名列表、translations 对象）与 `tests/plugin.spec.ts`（config 载荷）。
- **保留**：`feishu-streaming.ts` 三段式 `renderStepCard`/逐卡更新、`assistant/chunk` 逐 delta 累积、`feishu-toolcalls.ts` 原地更新——默认（stream off）行为完全不变。
- **验证**：`npm run typecheck` / `npm run test`（220 passed）/ `npm run build` 全绿。

### 修复：图片判型按真实字节，不再猜 JPEG（非 JPEG 图片接收失败）（`src/channel.ts` / `tests/plugin.spec.ts`）

- **问题**：用户发送**非 JPEG 图片**（PNG/WebP/GIF 等）时，插件报 `图片处理出错：Declared image type does not match its bytes. (code: IMAGE_TYPE_MISMATCH)` 并被拒收。只碰巧收到 JPEG 图才正常。
- **根因**：`pickImageMime` 对入站 image 资源**无文件名**（飞书 `im.v1.messageResource` 只告诉类型、不给内容 MIME，SDK `convertImage` 产出的资源只有 `{ type: 'image', fileKey }`，无 `fileName`），于是总走到兜底分支**默认猜成 `image/jpeg`**。而 DSH `attachment-local` 的 `saveImage` 会用 `detectImage` 按**真实 magic bytes** 校验"声明 vs 实际"，声明 JPEG 实为 PNG/WebP/GIF 时必然抛 `IMAGE_TYPE_MISMATCH`。
- **修复**：改 `admitImagesForMessage` 为**先下载字节、再从真实字节判型**——新增 `sniffImageMime(bytes)` 按 magic bytes 判出 PNG/JPEG/WebP/GIF（`image/png`：`89 50 4E 47 0D 0A 1A 0A`；`image/jpeg`：`FF D8 FF`；`image/webp`：`RIFF....WEBP`；`image/gif`：`GIF87a`/`GIF89a`），作为 `saveImage` 的 `mediaType`；文件后缀仅作兜底，**不再猜 JPEG**。无需改 DSH 源码（DSH 校验本身正确，是插件此前猜型违约）。
- **验证**：`npm run typecheck` / `npm run test` 全绿（217 passed）；`tests/plugin.spec.ts` 新增 PNG magic 字节 → 推导 `image/png` 用例（正是此前必失败的场景），`fakeChannel` 支持按测试注入下载字节。实机发送 PNG（1920x1080）成功接收，归一化副本标 `image/png`。

### 修复：`feishu_send_file` 发图变成文件、需点开才能预览（`src/feishu-send-file.ts` / `src/channel.ts` / `tests/feishu-send-file.spec.ts`）

- **问题**：agent 用 `feishu_send_file` 发图片给用户时，图片变成**文件消息**（`msg_type: 'file'`），用户要点开才能预览，而不是直接内联显示。
- **根因**：工具**一律**走 `channel.send(chatId, { file: {...} })` → SDK `sendFile` → `msg_type: 'file'`。飞书**内联预览**需要走图片消息：`sendImage` → `msg_type: 'image'` + `content.image_key`（经 `im.v1.image.create`，`image_type: 'message'` 上传）。
- **修复**：读文件字节后，用 `sniffImageMime(bytes)`（从 `channel.ts` 导出的 magic-byte 嗅探）判断是否为**真实图片**。是图且 ≤ 10 MB（飞书图片上传上限）→ 发 `{ image: { source: bytes } }` 内联预览；非图 / 图超 10MB → 仍走 `{ file: { source, fileName } }`（保证能落地）。
- **复用**：`sniffImageMime` / `ImageMediaTypeId` 由 `channel.ts` 导出（入站图片判型同一函数），避免两处重复维护 magic-byte 逻辑。
- **验证**：`npm run typecheck` / `npm run test` 全绿（220 passed）；`tests/feishu-send-file.spec.ts` 新增 PNG 字节→image payload、文本→file payload 用例。实机：agent 通过 `feishu_send_file` 发送 PNG（1920x1080）到飞书，**直接内联显示**、无需点开。

### 修复：入站连接自愈（网络静默分区后飞书消息到不了 DSH）（`src/channel.ts`）

- **问题**：插件入站只走 WebSocket 长连接（`channel.on('message')`），出站 `channel.send` 走 HTTP REST（每条消息新建立连接）。所以遇到**网络静默分区**（TCP half-open——数据包被丢弃、socket 不触发干净 `close`）时：出站仍能发（HTTP 每次新连），但入站死掉，飞书消息再也到不了 DSH。
- **根因**：SDK 的 `LarkChannel` 自带 liveness 看门狗，可在 ping 后 `pingTimeout` 秒内无入站帧时 `terminate()` 死连接 → 触发 `close` → `reConnect()` → `tryConnect()`/`communicate()` **重新挂载入站消息 handler**，实现自愈；但该看门狗**默认 `pingTimeout` 为 0（被禁用）**，静默分区下永远等不到 `close` 事件从而不重连。`autoReconnect`/`reconnectCount: -1` 等虽为默认开启，却因找不到死连接而不触发。
- **修复**：向 `createLarkChannel` 工厂选项传 `wsConfig: { pingTimeout: 60 }`，启用 liveness 看门狗（60 秒无入站帧即终止死 socket 触发重连），恢复入站自愈。`pingInterval` 默认 120s，看门狗只在 ping 后武装、任何入站帧都会取消，健康空闲连接不会被误杀。无需改 DSH 源码。
- **验证**：`npm run typecheck` / `npm run test` 全绿；`tests/plugin.spec.ts` 断言工厂收到 `wsConfig: { pingTimeout: expect.any(Number) }`。

### 改进：入站文件落地到会话工作区的 `.feishu-inbox/`（`src/channel.ts` / `src/index.ts`）

- **问题**：用户发送的普通文件经 `admitFilesForMessage` 下载到**全局** `~/.dsh/feishu-inbox/`（跨会话共享），与"文件属于某个会话工作区"的心智不符；不同会话的文件混在一起。
- **修复**：`startChannel` 新增 `resolveWorkspaceRoot(message)` 回调（`index.ts` 里经 `bridge.getSessionMeta(coords).workspace` 解析该消息所属会话的工作区根），`admitFilesForMessage` 优先把文件写到 **`<workspace>/.feishu-inbox/`**（懒创建）；工作区解析不出时回退全局 `~/.dsh/feishu-inbox/`。注入消息内容的 `[文件: <name> → <path>]` 路径随之指向工作区目录。
- **约束**：**转发块**（`forwarded_messages`）不在归一化消息的 `resources[]` 里（SDK `convertMergeForward` 把子消息展开成文本并恒返回 `resources: []`，内层 file_key 被丢弃），因此转发来的文件**不预下载**——要处理必须额外调飞书子消息/消息列表 API 挖内层 key（需 `im:message` 读权限），本期明确不做。普通用户直接发的文件仍正常预下载。

### 新增：`feishu_receive_file` 收文件工具（`src/feishu-receive-file.ts` / `src/index.ts`）

- **背景**：`feishu_send_file` 是"agent 往飞书 push 文件"的出站侧；入站侧 agent 此前只能依赖插件自动预下载，无法**按需/兜底**直接下载某个飞书文件资源。
- **实现**：注册 host 全局 model tool `feishu_receive_file`（`ctx.tools.register(defineTool(...))`，参数 `message_id` + `file_key` 必填 + `file_name` 可选）。执行时：`exec.agent.id` → `bridge.resolveChat(sessionId)` 反查 chat → `channel.rawClient.im.v1.messageResource.get({ type: 'file' })` 拉字节 → 校验（非空/≤30MB）→ 落到 **`<workspace>/.feishu-inbox/`**（`resolveWorkspaceRoot`，无则回退全局收件箱），返回 `{ file_name, path, workspace }`。
- **约束**：与 `feishu_send_file` 一致，转发块的内层 key 拿不到，故对转发文件同样无解；unbound session 执行期返回明确错误。两条路径共用同一工作区收件箱目录，避免 agent 在"预下载落盘"与"工具拉取"之间迷失。

### 改进：模型输出超长不再截断，按卡片分片发送（`src/channel.ts` / `src/feishu-streaming.ts` / `src/text-chunk.ts`）

- **问题**：模型输出较长时，卡片内容会被**截断**（`renderReplyCard` 直接把整段文本塞进一张卡；`renderStepCard` 对 text/reasoning 超过 3000 字符直接 `…(truncated)`），用户看到答案中断。
- **修复**：新增 `src/text-chunk.ts` 的 `chunkText(text, maxLen, maxChunks)`（默认 `CARD_TEXT_MAX = 4000`，最多 30 张卡，超量折叠成 `···（continued）` 标记）——按空白行分段落打包、避免在 `code fence` 中间切分；`renderReplyCard` 改为 `renderReplyCards`，返回**多张卡**（标题标 `Reply (i/N)`，首卡带 reasoning、末卡带 footer meta），`renderReplyCard` 调用点在 `startChannel` 里**串行发送**。
- **注**：关闭流式（`showIntermediateMessages: false`）时走 `renderReplyCards` 多卡路径。流式 step 卡仍是**单张实时更新**（`updateCard` 按一个 messageId patch），多卡拆分与实时修补的交互复杂，本期未对流式 step 卡做多卡化，维持其 3000 字符截断（流式当前默认关闭）。

### 改进：工作区选择卡片长路径溢出（`src/feishu-onboarding.ts`）

- **问题**：`/new` 的工作区选择把完整路径塞进按钮的 `plain_text`，路径过长时按钮内**无法完整显示路径**（飞书按钮单行截断/溢出），看不清选了哪个工作区。
- **修复**：`renderWorkspacePicker` 对每个工作区渲染**两行**——先渲染**完整路径的 `markdown` 行（可换行、必可读）**，再渲染一个**紧凑选择按钮**（按钮文案 = 工作区名，或超长路径用 `elideMiddle` 头尾省略；完整路径放 `behaviors.value` 供切换，选中不受影响）。避免依赖飞书按钮不支持的 `note` 字段（Card JSON 2.0 无 `note` 标签），保证完整路径始终可见。

### 改进：`/session list` 增加 agent 预设与最近活跃列（`src/harness.ts` / `src/feishu-session.ts` / `src/i18n.ts`）

- **问题**：`/session list` 表格只显示 会话 / ID / 占用 / 最近活跃，看不出每个会话用的是哪个 Agent 预设，不便在多会话间辨识。
- **修复**：`harness.listSessions` 现在为每个会话读取**agent 预设**——从会话 header meta 取 `agentPreset` id，并叠加较晚的 `agent-preset/selected`（空白期切换）事件；再经 `agentPresets.list()` 把 id 解析为**显示名**（名缺省回退 id），未知显示 `-`。「最近活跃」仍取最新事件时间（`updatedAt`，相对时间）。
- **表格**：`| 会话 | ID | 预设 | 占用 | 最近活跃 |`（zh）/ `| Session | ID | Preset | In use | Last active |`（en）。
- 测试：`feishu-session.spec.ts` 更新表头断言并校验预设名/`-` 兜底；`harness.spec.ts` 新增「listSessions 显示 agent 预设显示名」。

### 修复：`/permission` 选「完全权限」后 DSH 识别为 Custom（`src/feishu-permission.ts` / `src/index.ts`）

- **根因**：DSH 的权限 preset 是**双 knob 捆绑**——一个 preset 同时带 sandbox 模式**和** approval 策略（`danger-full-access` 的捆绑是 `sandbox: danger-full-access` + `approval: never`）。旧飞书实现只 `session.append('sandbox/mode', ...)` 写 sandbox 这一个 knob，approval  knob 停留原值（如 `ask`），于是投影 `derive` 找不到匹配项——DSH WebUI 显示 "Current sandbox and approval settings do not match a preset."（即 `custom`）。
- **修复**：切换走 DSH 的 `permissionPresets.set(session, preset)` 写路径——它记录 `permission/preset` 意图并写全 `sandbox/mode` + `approval/policy` 两个 knob。读取当前模式用 `permissionPresets.current(session)`（优先），服务不可用时才回退到单 knob `sandbox/mode` append。
  - `feishu-permission.ts`：新增 `PermissionPresets` 依赖，`onCardAction`/`open` 分别走 `set()`/`current()`。
  - `index.ts`：新增 `ctx.get('permissionPresets')`，卡片路径 `startFeishuPermission` 与带参文本路径 `/permission <mode>` 都改用 `set()`。
  - 卡片按钮配色：三个按钮无一再是 `default`（灰），Read Only / Workspace Write 用 `primary`（蓝）、仅 Full access 用 `danger`（红）；当前模式是**唯一**的 `disabled` + 灰色 + `✓` 按钮，不再与「仅可查看」的灰色混淆，也明确了哪个可点。
- 测试：`feishu-permission.spec.ts` 新增「走 permissionPresets.set() 写路径」「服务缺失时回退 sandbox/mode」「无灰按钮、仅当前 disabled」。

### 修复：步骤卡片工具调用输出不可见（`src/feishu-streaming.ts`）

- **根因**：DSH 0.1.2-alpha.2 的 `ToolResultMessage.content` 是 `[ToolResultBlock]`（`{ type: 'tool-result', toolCallId, content, isError }`），**真实结果内容块嵌套在 `content[0].content`**。旧代码在 `tool/result` 处读 `event.data.message.content`（外层数组），然后按 `type === 'text'` 过滤——外层块的类型是 `tool-result` 而非 `text`，于是 `result.content` 恒为空。而 `renderResultPreview` 依赖的 `card` 词汇（`presentResult` 的 `card:'terminal'/'read'/'diff'` 等）在 alpha.2 **已不存在**（工具把私有 `presentationMeta` 放 `event.data.meta`，无 `card` 字段），所以任何分支都不匹配，最后兜底又因 `content === ''` 而空——结果输出完全消失。
- **修复**：
  - `tool/result` 改读 `message.content[0]`（`ToolResultBlock`），从 `.content` 取真实内容块，`isError` 取 `block.isError`（对齐 Web UI `tool.ts`）。
  - `renderResultPreview` 改为**按真实 meta 形状**分发：grep/glob 的 `shape:'paths'/'matches'`、fs/read 的 `lines:[{number,text}]`、fs/edit 的 `diffs:[{path,oldText,newText}]`；保留 `card` 词汇分支作安全网（一般无渲染文本而走内容兜底）。**每个分支都走 `finish()`**，产出空时兜底渲染原始结果文本（`renderRawCode`，上限 1500 字符），保证结果始终可见。
  - 结果内容提取上限从 300 提升到 1500 字符，避免长 bash 输出被截成不可读。

### 修复：Turn Complete 卡片 token 用量与 Web UI 对不上（`src/channel.ts` / `src/feishu-streaming.ts`）

- **根因**：DSH 的 `TokenUsage.inputTokens` **只算未缓存输入**（缓存输入在 `cacheReadTokens`/`cacheWriteTokens` 单独上报）。旧卡片 `📥 uncachedIn in · 📤 out` 未把缓存读/写计入，且没有「本轮总消耗」项；而 Web UI 的 turn-tail pill 显示的是 **总消耗**（`totalTokens` = 未缓存输入 + 缓存读 + 缓存写 + 输出）。多步 turn 里缓存占比高（尤其 reasoning/长上下文），显式对比时卡片数「明显偏少」。
- **修复**：
  - `StepUsage`/`TurnStats` 增加 `totalTokens`/`totalBilledTokens`（每个 assistant/message 的计费总消耗：有 `usage.totalTokens` 用原始值，否则 = 输入 + 缓存读 + 缓存写 + 输出，即 Web UI 推导口径）。
  - Turn Complete 卡片新增 `📦 总消耗 tokens`（= 计费输入 + 输出，匹配 Web UI 的 "consumed"）；`📥 in` 改用**计费输入**（未缓存 + 缓存读 + 缓存写），`💾 cache%` 分母同步用计费输入。
  - per-step 卡 footer 的 `📥 in → 📤 out` 同样改用计费输入。
- 测试：`channel-footer.spec.ts` 新增「billed total + cache-inclusive input like Web UI」；`feishu-streaming.spec.ts` 新增「no-shape 兜底（真实 bash meta 情形）」「read-shaped」「edit-shaped」渲染用例。

### 修复：工具调用两个代码块无小标题（`src/feishu-streaming.ts` / `src/i18n.ts`）

- **问题**：修好工具输出可见后，每个工具调用会渲染**两个裸 fenced 代码块**（参数 / 结果），都没有标题或注释，看不出哪个是输入、哪个是输出。
- **修复**：给两个代码块加**小标题**（随 `/lang` 双语）：
  - 参数块前加 `stepToolArgsHeader`（`⚙️ 参数` / `⚙️ Args`）。
  - 结果块前加 `stepToolResultHeader`（`📤 结果` / `📤 Result`），仅在结果块有产出时出现，避免空标题。
  - `src/i18n.ts` 的 `Translations` 接口 + `zh`/`en` 两份各加这两个键；`feishu-streaming.ts` 在 fenced 块前 push 标题 markdown 元素。
- 测试：`feishu-streaming.spec.ts` 新增「labels both the args and result code blocks」（校验两个标题都出现、结果标题在输出文本之前），并调整 `codeBlocksOf`（改为按 fence 存在匹配，因标题行在 fence 前）。

### `/session` 切换：一律弹确认 + 释放被离开的旧会话（`src/feishu-session.ts` / `src/harness.ts`）

- **切换一律弹确认**（`feishu-session.ts` `handlePanel`）：原来只有「目标被别的 chat 占用」时才弹「接管/取消」确认卡，目标空闲时点「🔀 切换」直接切到新会话（`attachSession`）。改为**任何切换都先弹确认卡**——切换 = 离开当前会话、改绑到另一个，误触会静默丢掉当前进行中的对话。确认后才 `execOp → attachSession`。
- **释放被离开的旧会话**（`harness.ts` `attachSession` + 新 `releaseSessionForChat`）：切换时 chat 原本绑定一个旧会话 S1，改绑到 S2 后 S1 未被释放，其 agent 仍可能把问题/步骤卡片路由回这个 chat（"原会话的卡片仍推到已切换的飞书"的幽灵）。新增 `releaseSessionForChat(S1, key, S2)`：切换前若该 chat 绑定了不同于目标的会话，则清理它——删除该 chat 的 live handle、落盘，使 S1 不再解析回当前 chat（`resolveChat(S1)`/`sessionOwnerKey(S1)` 均返回 undefined）。注意：不用 `detachSession`（那会把 owner 重置到全新空会话、与改绑冲突），只做「断旧会话→chat 关联」。
- 测试：`harness.spec.ts` 新增「attachSession 改绑并释放旧会话（无幽灵）」；`feishu-session.spec.ts` 的「free 会话切换」改为「free 也先弹确认、确认后才 attach」。

### 中英双语 i18n：`locale` 设置 + `/lang` + 命令/卡片层双语（`src/i18n.ts` 等）

- **语言源**：新增插件 `locale` 字段（`auto`/`zh`/`en`，默认 `auto`）。`auto` 时读 DSH host 侧 `settings.get('locale').preference` 的浏览器语言偏好（由 `@deepseek-ai/dsh-client-locale` 注册的 `'locale'` namespace），无值回退 `zh`。`/lang [zh|en|auto]` 切换并持久化（`auto` unset 字段回到跟随 DSH），`/lang` 无参显示当前与来源。
- **命令层**：把原单一英文实现 `larkCommandTranslations` 拆成 `zh`/`en` 两份（`src/commands-i18n.ts`，`CommandTranslations` 接口不变），模块级 `activeCommandTranslations` 随 locale 同步；`/model` `/reasoning` `/help` `/approve` `/deny` `/approvals` `/new` `/session` `/detach` `/status` 等命令文案即时按语言切换。
- **卡片层**：`feishu-busy` / `feishu-permission` / `feishu-model-select` / `feishu-session` / `feishu-onboarding` / `feishu-questions` / `feishu-streaming`（per-step 卡）/ `channel.ts`（Turn Complete footer）/ `renderStatusCard` 的硬编码文案抽成 `Translations` 字典（`src/i18n.ts` 的 `Translations` 接口 + `zh`/`en` 两份，`satisfies` 类型校验两侧键集一致）。
- **卡片层动态 getter（关键）**：卡片层不是把 `t` 作为启动时**值快照**传给 `start*` 工厂（那样 `/lang` 切换后 `/new`/`/busy`/`/session` 等卡不跟随，实测维持值快照时的语言），而是 `getTranslations: () => Translations` **getter**，每次渲染卡时动态读当前语言。命令层用模块级 `activeCommandTranslations` 同步，`/status`/`/model` 每次调用动态取——三者一致，`/lang` 后新发卡片立即切换语言。
- **术语对齐 DSH**：`Agent 预设` / `会话` / `工作区` / `推理强度` / `工具调用` / 权限 `仅可查看`/`可写入工作区`/`完全权限`；模式短标签（`Queue`/`Steer`，权限枚举值、`Enter while busy`/`Permission` 标题）两种语言均保持英文（对齐 WebUI 固定命名）。
- 测试：`npm run test` 191 通过；`npm run typecheck` 干净；`npm run build` 产出 lib/client。

### 兼容 DSH `0.1.2-alpha.2`（`src/index.ts` / `src/feishu-onboarding.ts`）

- **`settingsNamespace` 从 `@deepseek-ai/dsh-settings` 移除**：alpha.2 删掉了 `settingsNamespace`（连同 `installSettingsSection`/`deepEqualJson`），改成内部 `parseSettingsNamespace`，且 `settings.register()` 新签名**直接接受字面量字符串**（内部校验 kebab-case）。原代码 `settingsNamespace(LARK_SETTINGS_NAMESPACE)` 在 alpha.2 会 `TypeError: settingsNamespace is not a function` 导致起不来。
  - **改法**：`settingsNamespace(LARK_SETTINGS_NAMESPACE)` → `LARK_SETTINGS_NAMESPACE as SettingsNamespace`（`register` 直接收字面量；`as SettingsNamespace` 仅补 alpha.1/alpha.2 都需要的 brand），`import { settingsNamespace }` 改为 `import type { SettingsNamespace }`。
  - **双向兼容**：alpha.1 运行时 `register` 把 namespace 当纯字符串 key（brand 仅编译期），传字面量运行时等价；`as` cast 在构建时被编译掉，所以 `lib/index.js` 对 alpha.1/alpha.2 是同一份。alpha.1 启动验证通过，alpha.2 就绪（待升级后实测）。
- **preset 选择卡显示名 `title` → `name`**（`renderPresetPicker`）：`AgentPreset` 类型从未有 `title`（只有 `name?/id`），原代码 `preset.title ?? preset.id` 一直回退到裸 id。改为 `preset.name ?? preset.id`，吃 alpha.2 的 localized shipped preset names。

### 插件更名：`dsh-feishu` → `chatterbox4dsh`（2026-08-30）

- **背景**：生态里已有 13 个同名 `dsh-feishu` 仓库 + 大量 `dsh-lark*` 变体，命名严重饱和、难区分。为跳出同名簇并突出差异化，改用「唠叨话痨」意象的独立品牌名。
- **改名**：`@starxer/dsh-feishu` → `@starxer/chatterbox4dsh`（npm 包名）；GitHub `Starxer/dsh-feishu` → `Starxer/chatterbox4dsh`（旧链接自动重定向）。
- **命名理由**：`chatterbox`（唠叨话痨）= 把 agent 每一步唠叨给你看（对应 step 级过程透明卖点）；`4dsh`（for dsh）保住 DSH 生态搜索词；`dsh-feishu` 簇彻底隔离。
- **范围**：改 npm 包名 + GitHub repo 名/描述/topics + 文档（README/AGENTS/CHANGELOG）+ 用户可见的 `/help` 分组标题。**插件运行 id `lark-channel` 保持不变**（DSH loader 实际读它，改动风险高）；`/dsh-feishu/settings` 内部路由/日志前缀/CSS 类等内部标识不动（与 web.ts/client 需保持一致）。
- **可发现性兜底**：GitHub topics（`dsh`/`feishu`/`lark`/`deepseek-harness`）+ npm `description` 明确「Feishu/Lark plugin for DSH」。

### 工具调用卡片：args 用代码块防溢出 + 结果兜底展示（`src/feishu-streaming.ts`）

- **args 内联代码块破坏格式/溢出**：原来 `> args: \`${args}\`` 用内联代码，args 含换行/反引号或超长单行时会把卡片 markdown 破坏、内容横向溢出。改为在工具名下方用**独立的 fenced 代码块**渲染 args（` ``` `）——自动换行/滚动，且 `sanitizeCodeblock` 折叠连续反引号、剔除控制字符，避免破坏 fence。
- **工具调用结果不展示**：`renderResultPreview` 里多个分支（terminal / web / search / read / diff / generic）匹配到 `resultView.card` 后**提前 `return`**；若该视图缺关键字段（如 terminal 视图无 `output`），会返回空元素且**不再回退到原始结果**。新增 `finish()` 兜底：任一匹配分支产出空、且有原始结果内容时，改为渲染原始结果的代码块，保证结果始终可见。
- 测试：新增 `renderStepCard` 两项（terminal 视图无 output 时回退原始结果；args 含反引号时落在代码块内）。

本仓库基于 [sugarforever/dsh-lark](https://github.com/sugarforever/dsh-lark) HEAD（`ee639df`）独立维护，**不再跟踪 upstream 同步**。所有改动仅修改本仓库文件，**未对 DSH 源码做任何改动**。上游 LICENSE（MIT, Copyright (c) 2026 sugarforever）保留以满足 MIT modified-work 声明。

### `/session` 综合会话管理面板 + `/session list` 表格 + `/help` 卡片（`src/feishu-session.ts` / `src/index.ts`）

- **`/session`（无参）→ 交互式管理卡片**：下拉选择会话（按名称）+ 操作按钮【🔀 切换 / 🔓 detach / 🗄️ 归档 / 🍴 fork / ✏️ 改名】+ 「📋 列表」/「🔄 刷新」。复用 `select_static` + form 提交 + `form_value` 读选中会话 id（同 `feishu-model-select.ts` 模式），走共享 `cardChannel.onCardAction`（跨重连自动重绑）。
  - **切换**（飞书插件能力，`bridge.attachSession` 强制接管）：会话被别的对话占用 → 先弹「接管 / 取消」确认卡；空闲 → 直接 attach。
  - **detach**（飞书插件能力，`bridge.detachSession`）、**归档**（DSH `workspaceRegistry.archiveSession`）、**fork**（DSH `sessionController.fork`）——均先弹「确认 / 取消」卡。
  - **改名走独立卡片**：点「✏️ 改名」弹出专门的改名卡（文本输入新标题 + 确认按钮），提交后执行 `sessionController.rename` 并回结果卡——不再在面板底部放输入框。
  - 结果用绿色结果卡回报；`/detach` 命令撤销（并入面板）。
- **`/session list` → 表格卡片**（会话名 / 短 id / 占用锁 / 最近活跃），原「列 session + 按下标切换」的文本列表被此卡片取代；面板内「📋 列表」按钮复用该表格卡。
- **`/session N`**：保留，按下标快速切换，走同 detach+attach 语义（`bridge.attachSession`）。
- **`/help` → 卡片**：原为文本消息（飞书文本不渲染 markdown），改为把分组帮助内容包进卡片 markdown。
- 归属：切换与 detach 是飞书插件（chat→session 所有权），rename/fork/archive 委派 DSH 既有能力（`sessionController`/`workspaceRegistry`；缺失时给「本部署未启用」提示）。

### `/thread` 命令改名为 `/session`（`src/commands.ts` / `src/index.ts` / `tests/*`）

- **变更**：用户侧命令名 `thread` → `session`（列表会话 / 按 index 切换本 chat 到某个 session）。对应注册名、`executeSlashCommand` 直接分发、`FEISHU_OWNED_COMMANDS`、即帮助渲染的静态元数据一并改为 `session`；内部标识（`threadDescription`/`threadUsage`/`threadList*`/`handleThread*` 等）仍保留 `thread` 前缀以免大范围 churn。
- **用户文案**：`Usage: /thread [N]` → `Usage: /session [N]`；列表头 `reply with \`/thread N\`` → `\`/session N\``。`/help`、即列表、`/detach`（引用列表 index）随之更新。
- **无冲突**：DSH 原生命令只有 `goal`/`feedback`/`compact`，无 `session`/`thread`，改名安全。
- 测试：`commands.spec` 的注册名断言、`item.name === 'session'`、`/session` 文案更新。

### 问题选择卡片：结算后保留问题描述（`src/feishu-questions.ts`）

- **症状**：`ask_user_question` 卡片选择选项（或自定义/跳过）后原地更新，更新后的结算卡片**只显示选项、丢了问题描述**。
- **根因**：`renderSettledQuestionCard` 只重渲 header + `question` + 选项，遗漏了原问题卡片会展示的 `AskUserQuestionItem.detail`（随问题一并展示的支持性描述）。
- **修复**：结算卡片在 `question` 之后补上 `detail`（非空才渲染），与 `renderQuestionCard` 对齐。新增回归测试断言结算卡片 markdown 同时含 detail 与 `✅ **<选项>**`。

### Turn Complete 卡片展示 busy 模式（只读）+ 找回中间步骤卡片的工具调用摘要（`src/channel.ts` / `src/feishu-streaming.ts` / `src/index.ts`）

- **Turn Complete footer 只读 busy**：绿色 Turn Complete 卡片底部 footer 区新增一行 `**Enter while busy:** \`queue\` Queue 📥`（或 `steer` … `🎯`），与 `/status` 一致。`ReplyCardMeta` 新增 `busyMode`，由 `index.ts` 的 `replyCardMeta` 生产者注入 `bridge.busyMode(coords)`。**只读、不放按钮**（按用户澄清）。
- **找回工具调用摘要**：中间步骤卡片（per-step 卡）的工具名上方此前应有的一段「说明要做什么的简短文字」丢失了。经查旧 commit（`046e226`/`f89221b`），旧实现是订阅旧 apiproxy **mux 信封**读 `<frame>.view`（`for==='call'` → `presentCall` 的 `callView`；`for==='result'` → `resultView`）。迁移到 DSH `0.1.2-alpha.1` seam（`8e75f02`）后 mux 信封改为直接 `ctx.on('session/event')`——**`resultView` 半块幸存**（现走 `tool/result` 的 `event.data.meta`），**`callView` 半块丢失**：`presentCall` 在当下 DSH 只被定义、从未被发射（`agent-loop`/`session`/`api/*` 均无发射点），故无法直接复活 `frame.view` 钩子。
- **对齐当下 Web UI**：Web UI 已不再依赖 `presentCall`，改为**从调用 `arguments` 推导摘要**（`packages/client/ui-tool/.../tool-call-model.ts` 的 `classifyTool`+`deriveSummary`）。本插件在 `feishu-streaming.ts` 本地复刻这一纯逻辑为 `deriveToolSummary(toolName, argsRaw)`：按工具名分类（bash/pwsh→bash、read/web_fetch→read、web_search/grep/glob→search、write/edit、run_code→code、cordis_* 等），再按 variant 提取 `description`/`command`/`query`/`path` 等、`search` 多 `queries[]` 取各 query 首行 join、未知工具取第一个字符串字段并回退 args 首行、`others` 且非专属标题时前缀 `工具名 · `。`renderStepCard` 的摘要槽位优先级改为 `callView.description ?? callView.title ?? deriveToolSummary(...)`（保留 `callView`/`resultView` 路径，若上游将来恢复 view 则自动生效）。

### 免会话命令修复：重启后不再要求「先发一条消息」＋真正免会话命令直接可用（`src/index.ts` / `src/commands.ts` / `src/harness.ts`）

- **背景**：`executeSlashCommand` 末尾对未特殊处理的命令统一 `resolveAgent`，拿不到 live agent 就报「needs an existing conversation」。而 DSH 重启后，会话在磁盘（persistence）里、但 live agent 未水合，直到下一次消息才被拉起——于是 `/help`、`/model`、`/reasoning`、`/approvals`、`/approve`、`/deny` 等会话级命令在重启后全部误报「需要对话」。
- **修复**：
  - **恢复冷会话**：`bridge` 新增 `resolveAgentOrResume(message)`——有 live agent 直接返回；否则若该 chat 有持久化会话就**懒恢复**（复用 `createAgent` 的 `resume` 分支），此时才返回 agent；完全没有会话才返回 `undefined`。`executeSlashCommand` 的兜底改用该方法，于是所有「本就有会话」的命令重启后立即可用（`/help`、`/model`、`/reasoning`、`/compact` 等）。
  - **真正免会话命令直接拦截**：`/model list`、`/model <route>`、`/reasoning`、`/approvals`、`/approve`、`/deny`、`/help` 属于部署/持久化层，根本不需要 live agent——在 `resolveAgent` 兜底**之前**直接调用对应 handler（用派生 sessionId 构造极简 invocation）。于是它们**连会话都不需要**（全新 chat 也能用）：`/model list` 列目录、`/reasoning` 读写部署默认、`/approvals`/`/approve`/`/deny` 读/结 pending（无则提示）、`/help` 有 agent 列全量、无 agent 列本插件命令（`renderFeishuCommandsOnly`）。
  - **保持需会话**：`/steer`、`/permission`（落点在 DSH 会话日志）、DSH 原生（`compact`/`goal` 等）仍需会话，兜底未命中时清晰提示；但因为有 `resolveAgentOrResume`，已有持久化会话时它们重启后也能用。
- **实现**：`commands.ts` 导出 `handleHelpCommand`/`handleModelCommand`/`handleReasoningCommand`/`handleApprovalCommand`/`handleListApprovalsCommand`（+`LlmDirectoryLike`/`SessionControllerLike`/`FEISHU_OWNED_COMMANDS`/`FEISHU_INTERCEPTED_COMMANDS`/`renderFeishuCommandsOnly`）；`index.ts` 在 `apply()` 提升 `approvalControl`/`showReasoningControl` 供命令运行时与免会话拦截共用。新增 harness `resolveAgentOrResume` 单测（live/冷会话恢复/无会话三态）。

### `/help` 命令分类：dsh-feishu 插件 / DSH 内置（`src/commands.ts` / `src/index.ts`）

- **背景**：`/help` 原先把 `commands.list()` 的所有命令平铺列出，无法区分哪些来自本插件、哪些是 DSH（或其它插件）自带的。
- **实现**：`handleHelpCommand` 改为分两组渲染：
  - **🔹 dsh-feishu 插件：**按 `FEISHU_OWNED_COMMANDS` 名称集合从 `commands.list()` 中挑出本插件注册的命令。
  - **💠 DSH 内置：**其余（如 `compact`/`goal`/`export`/`feedback` 等 DSH 原生命令）。
  - **补充被拦截的命令**：`busy`/`steer`/`queue`/`permission`/`stop` 是在 `executeSlashCommand` 里直接拦截处理的（不注册、不在 `commands.list()` 里），此前从不出现在 `/help`；现在用 `FEISHU_INTERCEPTED_COMMANDS`（含描述/输入提示）把它们补进 Feishu 组，并对命令 runtime 列出的 Feishu 命令去重（registered 优先）。
  - 组内按名称排序；两组都无条目时才回 `helpEmpty`。翻译新增 `helpFeishuHeader` / `helpNativeHeader`（替换原 `helpHeader`）。

### 移除「Node SDK 过滤 `MessageType.CARD`」补丁（经对照实验证伪）（`package.json` / `scripts/patch-sdk-card-action.sh`）

- **背景**：早期为解决飞书卡片回调，往 `@larksuiteoapi/node-sdk` 打了一个 `postinstall` sed 补丁（`patch-sdk-card-action.sh`），把 WS `handleEventData` 的过滤从 `type !== MessageType.event` 改成也放行 `type === MessageType.card`。
- **纠错**：该补丁的判断（卡片回调以 `type='card'` 到达会被丢弃）**经对照实验证伪**。还原 pristine SDK（`type !== MessageType.event`）后重启，`card.action.trigger` 仍以 `type='event'`（带 `event_type`）到达插件，`/busy`、`/permission`、`/model` 卡片点选全部正常——**帧过滤并不拦它**。真正导致卡片点选无反应的是 `action.value` 双编码解析问题（见下方 `decodeCardValue` 修复）。
- **处置**：删除 `scripts/patch-sdk-card-action.sh`、移除 `package.json` 的 `postinstall`，SDK 还原为官方原版 `1.73.0`（不再改动 gitignored 的 node_modules）。对应 issue（`larksuite/node-sdk` #98/#156/#128/#64）均为「事件名类型缺失」用泛型注册可绕过，未涉及帧过滤。
- **版本**：`@larksuiteoapi/node-sdk` 保持 `^1.73.0`（最新版仍是 1.73.0）。

### `action.value` 双编码修复：`/permission`、`/busy` 卡片点选无反应（`src/card-action.ts` / `src/feishu-permission.ts` / `src/feishu-busy.ts`）

- **症状**：`/permission` 与 `/busy` 的交互式选择卡片，点击按钮**没有任何反应**（卡片不刷新、模式不切换）。
- **根因**：飞书按钮 `action.value` 是**双重编码**的——真实 payload 先 `JSON.stringify`，再作为 JSON 字符串包一层（实测 `value` 形如 `"{\"p\":\"busy\",\"mode\":\"steer\"}"`）。busy/permission 只 `JSON.parse` 一次得到的是字符串，`parsed.p !== 'busy'` 恒成立 → 处理器直接返回。web 端的 model-select 处理器用**多层 parse 循环**已处理此情况，故它正常工作。
- **修复**：新增 `src/card-action.ts` 的 `decodeCardValue(value)`——解包为对象（多层 `JSON.parse`，深度上限 4），在 `feishu-busy.ts` 与 `feishu-permission.ts` 的 `onCardAction` 中统一使用。`decodeCardValue` 导出以便单测（含双编码、更深嵌套、非 JSON 等用例）。

### `/busy` 交互式选择卡片 + `/queue` 命令（`src/feishu-busy.ts` / `src/index.ts` / `src/harness.ts`）

- **`/busy` 卡片**：`/busy` 无参原本只回文本列出 Queue/Steer 选项。新增 `feishu-busy.ts`（仿 `feishu-permission.ts`），复用共享 `cardChannel.onCardAction` 多订阅者 + 跨重连自动重绑。无参改为发送 **交互式卡片**（header "Enter while busy"，turquoise）：body 展示当前模式（`✓` + `disabled`），下方两个按钮 `Queue · 当前轮结束后作为新轮运行（默认）` / `Steer · 注入当前运行轮立即响应`。点击按钮 → `bridge.setBusyMode(chat, mode)` 持久化 → `updateCard` 原地刷新重新标记。`/busy queue|steer` 文本快捷路径保留。`renderBusyCard` 导出以便单测。
- **`/queue <内容>` 命令**：`/steer` 的共轭——即使聊天处于 steer 模式，也**强制走 queue 路径**（等当前 turn 结束、作为新一轮运行），而不是注入当前轮。`bridge.reply` 新增 `opts.forceQueue`（默认为按 chat busy 模式），`/queue` 传 `{ forceQueue: true }`。命令**立即回执**（`📥 已把消息排队为该聊天下一轮运行：\`<内容>\`...`），实际排队在后台进行（`bridge.reply` 内部本就等 idle 后 followup）；排队结果的输出仍经 per-step 流式卡片渲染。排队期间 `/stop` 会递增代际 → `TurnDroppedError`（静默丢弃，不视为失败）。`/queue` 内容为空返回用法报错。**模式已匹配时短接**：若聊天已在 queue 模式，`/queue` 是冗余（普通消息本就排队）——不再实际提交，返回提示「已在 queue 模式，直接发消息即可」「想注入用 `/steer` 或 `/busy steer`」。
- **`/steer` 模式已匹配短接**：若聊天已在 steer 模式，`/steer` 是冗余（普通消息本就注入）——不再实际提交，返回提示「已在 steer 模式，直接发消息即会注入」「想排队用 `/queue` 或 `/busy queue`」。其他情况（queue 模式下用 `/steer` 强制注入）仍在成功时立即回执 `🎯 已注入运行中的 turn：...`。

### `/steer` 立即回执反馈（`src/index.ts`）

- **症状**：`/steer <内容>` 注入运行中 turn 成功后原来返回 `{ kind: 'consumed' }`，飞书端**没有任何反馈**——只有被注入内容经 per-step 卡片流式渲染才算有反应，用户难以确认 `/steer` 是否被接收、注入的是什么。
- **修复**：`/steer` 成功改返回 `{ kind: 'success', text }`，立即回执一条确认消息：`🎯 已注入运行中的 turn：\`<内容>\`\n\nAgent 会把它作为下一步指令继续执行。若想中止，发送 \`/stop\`。`；失败仍返回带原因的报错文本。`bridge.steer` 仍不 `whenIdle`（注入即返回），回执与后续 per-step 流式卡片互不冲突，不会重复回执卡片。

### 权限模式选择（`/permission`，对齐 WebUI）+ `/status` 显示权限模式（`src/index.ts`）

- **背景**：DSH Web UI 用 `ui-permission-presets` 插件把这个能力命名为 **Permission（权限）**，命令是 **`/permission <预设>`**，预设显示名 `Read Only` / `Workspace Write` / `Full access`（`danger-full-access` 的产物文案）。最初我用 `/sandbox` 命名，与 Web UI 不一致。
- **实现**：
  - 命令改为 **`/permission [模式]`**（保留 `/sandbox` 作为隐藏别名）：无参时展示当前**有效模式**（`sandboxPolicy.resolve({ session }).mode`，优先级 = 显式授权 grant > 会话 `sandbox/mode` 事件 > 部署默认）与可选模式列表（显示名对齐 WebUI：`Read Only` / `Workspace Write` / `Full access`）；带参时切换（复用 DSH `setSandboxMode` 的写路径——向会话日志追加一条 **log-only** `sandbox/mode` 事件，下一次受限调用 bash/fs 即生效）。
  - 模式词表 `SANDBOX_MODES` 与 `PERMISSION_LABELS`（kebab→title，`danger-full-access`→`Full access`）在插件内定义；`dsh-sandbox-policy` 未作为插件依赖（node_modules 无此包），故不 import，改用 `ctx.get('sandboxPolicy')` 服务 + 直接 `session.append('sandbox/mode', { mode })` 复刻写路径。
  - `/status` 卡片新增 `**Permission:** \`<mode>\` <Label>（如 \`workspace-write\` Workspace Write ✍️）` 行。

### `/permission` 交互式选择卡片（`src/feishu-permission.ts` / `src/index.ts`）

- **背景**：`/permission` 无参时原来是纯文本列出当前模式与选项，无法像 WebUI 的 picker 那样点选切换。
- **实现**：新增 `feishu-permission.ts`，复用 shared `cardChannel.onCardAction`（多订阅者、跨重连自动重绑，见 `index.ts` 的 `cardActionHandlers` Set）。`/permission` 无参改为发送 **交互式卡片**：header "Permission"（turquoise），body 展示当前模式（`✓` 标记、active 按钮 `disabled`），下方三个按钮 `Read Only`（default）/ `Workspace Write`（primary）/ `Full access`（danger）。点击按钮 → 解析 `{ p: 'permission', mode }` → `session.append('sandbox/mode', { mode })` 切换 → `updateCard` 原地刷新、重新标记当前项。`/permission <模式>` 文本路径保留（对齐 WebUI 直接打 `/permission <预设>` 的直接切换）。`renderPermissionCard` 导出以便单测（4 用例：当前模式/标记/类型、点击切换、忽略无关action/未知卡片）。

### 审批卡片：按钮顺序 + 显示原因（`src/feishu-approvals.ts`）

- **症状**：审批卡片上「Reject」按钮排在「Approve once」上方（违反确认在前、危险在后的惯例）；卡面只有 Tool 名和 id，没有展示审批原因，用户不知道工具要做什么。
- **修复**：`renderApprovalCard` 按钮改为「Approve once（primary）」在上、「Reject（danger）」在下；卡面新增 `**Reason:** <request.reason>` 一行（`ApprovalRequest.reason` 为空时省略该行）。`PendingApproval` 增加 `reason` 字段，仅在存在时注入（`exactOptionalPropertyTypes`）。`renderApprovalCard` 导出以便单测。

### `/steer <内容>` 运行中注入（`src/harness.ts` / `src/index.ts`）

- **背景**：DSH 消息队列有 `queue`（排入 `next-turn`，当前 turn 结束后开新轮）与 `steer`（注入 `next-step`，**当前进行中的 turn** 在下一步边界立即消费）两种模式。飞书 bridge 恒走 `agent.followup`（queue），所以运行中发消息永远排队成新轮，无法像 WebUI 那样在中途注入。
- **实现**：
  - `HarnessConversationService.steer(message)`（`harness.ts`）：解析已有 agent（不创建），校验 `agent.status === 'running'`，构造带 `[Feishu] ` 标记的用户消息并调 `agent.steer(...)`，立即返回（不 `whenIdle`，注入由运行中的 turn 消费，step 卡片经 feishu-streaming 渲染）。
  - 新增 `/steer <内容>` 斜杠命令（`index.ts`）：取 `parsed.rawInput` 作为注入内容；成功返回 `{ kind: 'consumed' }`（避免多余回执卡片），失败（无会话 / 未运行 / 内容为空）返回带原因的错误文本。
- **注意**：`/steer` 是显式 opt-in。运行中直接发**普通消息仍走 queue**（对齐 WebUI 默认行为）；只有 `/steer` 才注入当前 turn。

### `/stop` 丢弃排队消息，对齐 WebUI 停止语义（`src/index.ts`）

- **症状**：agent 运行中从飞书又发了一条新消息（进入 agent inbox 排队），此时 `/stop` 只终止了当前循环，排队的新消息又立即开启新一轮循环；而 WebUI 的停止按钮会终止所有运行（包括队列里的）。两者体验不一致。
- **根因**：`sessionController.cancel({ sessionId })` 内部硬编码 `agent.cancel({ kind: 'user' }, { keepInbox: true })`——只中止当前 turn、**保留 inbox**。于是被中止后，排队消息被兑现，重启一轮。
- **修复**：`/stop` 改为直接取 live agent（`agents.get(sessionId)`）并调用 `agent.cancel({ kind: 'user' }, { keepInbox: false })`——同时**清空 pending inbox**（丢弃排队消息）并中止当前 turn，对齐 WebUI 停止按钮。无 live agent 时返回「该 session 当前没有运行中的 agent，无需停止。」。插件新增注入 `agents`（host `AgentRegistry`）并透传给 `executeSlashCommand`。
- **⚠️ 已知限制（未完全生效）**：agent 运行中你从飞书发新消息时，该消息**不在 agent inbox 里**——`bridge.reply`（`harness.ts`）先 `await agent.whenIdle()` 等当前 turn 结束，**之后**才 `agent.followup(...)` 入队。所以 `/stop` 的 `keepInbox:false` 清空的是（当时为空的）inbox；当前 turn 被中止后 `whenIdle()` 立即 resolve，等待中的 `bridge.reply` 继续 followup 该消息 → **仍会开启新 turn**。这与 WebUI（prompt RPC 立即 `agent.followup` 入队，故 `keepInbox:false` 能丢弃）的路径不同。**根因在 Feishu 的"先等 idle 再入队"延迟提交，而非 `keepInbox`。** 彻底修法是在 `/stop` 时给会话标记一次停止代际（generation），`bridge.reply` 在 `whenIdle` 后若检测到代际变化则丢弃该消息不 followup。**→ 已由下方「busy 消息行为持久化 + /stop 真正丢弃排队消息」实现解决。**

### 术语对齐 WebUI + 修复 latest-harness CI typecheck（`src/index.ts`）

- **术语对齐**：把 `/status` 的 `Queue mode:` 改为 **`Enter while busy:`**（WebUI `ui-conversation` 设置名「Enter behavior while busy」），值显示为 `Queue` / `Steer`（WebUI 选项文案）；`/busy` 无参/切换文案也改用「运行中（busy）的 Enter 行为」「排队发送 / 插话发送」的说法。命令 `/busy` 与机器值 `queue`/`steer` 保持（与 DSH 内部 `busyEnter`/`BusyEnterBehavior` 概念一致）。
- **CI 修复**：`ci.yml` 的 **latest-harness** 矩阵在 typecheck 报 `'credentials/updated'` 不属于 `keyof Events`——新 Harness 把凭据变更事件从 `credentials/updated` 改名为 **`credentials/reference-updated`**。插件改为用宽松 cast 同时注册两个事件名（`ctx.on` 对不存在的事件只是永不触发，无副作用），typecheck 在 locked(rc.7)/latest 两个矩阵都通过，且 latest 下凭据变更触发 reconcile 的功能恢复（之前静默失效）。

### `/status` 显示队列模式（`src/index.ts`）

- **背景**：`/status` 已显示权限模式，但看不到当前 busy（队列）行为。用户在飞书切了 `/busy queue|steer` 后想在 `/status` 一眼确认。
- **实现**：`/status` 解析 `bridge.busyMode(chatMessage)`，卡片新增 `**Queue mode:** \`queue\` 📥 / \`steer\` 🎯 行。

### busy 消息行为（`queue`/`steer`）持久化 + `/stop` 真正丢弃排队消息（`src/harness.ts` / `src/channel.ts` / `src/index.ts`）

- **背景**：上一节把 `/stop` 记为了"丢弃排队消息未完全生效"的已知限制，根因是飞书 `bridge.reply` 先 `await whenIdle()` 再 `followup`，消息在等待期间不在 inbox，`keepInbox:false` 清不掉。同时用户希望能在飞书把"运行中发消息"的行为切为 **steer（注入当前 turn）** 并持久化，而非总是排队。
- **实现**：
  - **持久化 per-chat busy 模式**：`HarnessConversationService` 新增 `chatToBusyMode: Map<chatKey, 'queue'|'steer'>`（默认 `queue`），随 `chatToSession` 一起存进 `lark-session-map.json`（`saveSessionMap`/`loadSessionMap` 读写 `busyMode` 字段），重启后保留。方法：`busyMode(message)` 查询、`setBusyMode(message, mode)` 设置并持久化。
  - **`bridge.reply` 按模式分支**：`busyMode==='steer'` 且 agent 运行中 → 立即 `agent.steer(msg)` 注入当前 turn，`whenIdle` 等运行轮（含 steered step）结束再汇总；否则走 queue 路径（先等 idle 再 followup）。
  - **`/stop` 真正丢弃排队消息**：`stopSession(message)` 先把该 chat 的**停止代际+1**，再 `agent.cancel({kind:'user'},{keepInbox:false})`。`bridge.reply` 的 queue 路径在 `await whenIdle()` 后检查代际——若 `/stop` 在等待期间发生则丢消息、抛 `TurnDroppedError`（不再 followup 开新 turn）。channel 对 `TurnDroppedError` 静默丢弃（不报错卡片）。**`/stop` 已知限制已解决。**
  - **新增 `/busy [queue|steer]` 命令**（`index.ts`）：无参显示当前 busy 行为，带参切换并持久化；一次性注入仍用 `/steer <内容>`。

### `/stop` 命令报 "no code" 修复（`src/index.ts`）

- **症状**：执行 `/stop` 恒失败，飞书回 `⚠️ 停止失败: unknown error (no code)`。
- **根因**：`sessionController.cancel` 成功时返回 `{ accepted: true }`，失败路径**直接 throw**（`TypertRemoteFailure`，如 `session-not-found`），而非旧 apiproxy `sessions.cancel` 那种 `{ ok: boolean; error: { code, message } }` 包。插件却按 `{ ok, error }` 解析——`response.ok` 恒为 `undefined`（真值判断为 false），于是永远落进错误分支，`response.error?.code` 也是 `undefined`，拼出 `(no code)`。
- **修复**：改为检查 `response.accepted === true` 判成功；失败改由 `catch` 捕获，`session-not-found` 单独映射为"该 session 当前没有运行中的 agent，无需停止"，其余用 `errorText(error, ...)` 带出具体原因与错误码（复用上一条改动）。

### 报错消息带具体原因/错误码（`src/error-text.ts` / `src/channel.ts` / `src/feishu-send-file.ts`）

- **症状**：插件任何环节出错（agent turn 失败、图片拉取失败、斜杠命令执行失败、发文件失败）都在飞书回一条**统一道歉文案** `errorMessage`（"抱歉，处理这条消息时遇到了问题，请稍后重试。"），用户不知道到底哪里出了问题。
- **修复**：
  - 新增 `src/error-text.ts` 的 `errorText(error, fallback)`：提取 `error.message`（非 Error 则 `String(error)`），错误带数字 `code` 时追加 `(code: N)`（并去重——消息里已含 code 就不再重复），无可用信息时回退 `fallback`，超 600 字符截断。
  - `src/channel.ts` 的 4 处统一道歉改为带前缀的具体原因：`命令执行出错：<原因>`、`图片处理出错：<原因>`、`处理这条消息时出错：<原因>`（×2，覆盖 agent turn 失败与 dispatch 同步失败）。`errorMessage` 仅作为确实无原因时的兜底。
  - `src/feishu-send-file.ts` 的 caption 与文件 `ch.send` 包上 `.catch` 重抛：`Failed to send "<file>" via Feishu: <原因> (code: N)`，让飞书 API 错误码（如 230021 超过大小上限）直接透传给 agent 汇报。

### 问题/审批卡片不显示修复（`src/feishu-questions.ts` / `src/feishu-approvals.ts`）

- **症状**：模型调 `ask_user_question` 时飞书侧收不到问题卡片，agent 一直等到信号中断返回「ASK_ABORTED」（approval 卡片同理）。
- **根因**：0.1.2-alpha.1 的 `user-questions/request` / `approval/request` 是 **agent-scoped waterfall**。`api-remotes`（WebUI BFF）在 boot 时对这两个事件也注册了 waterfall listener，且是**先注册**（最外层）。它在 `forwardWaterfall` 里把请求推给 WebUI 客户端并**阻塞等待 WebUI 回答**；飞书 listener 是**后注册**（内层），只有当外层调用 `next()` 时才会执行——而 WebUI 一直没回答，`next()` 从未被调用，飞书 listener 永远到不了，卡片自然不渲染。旧 apiproxy mux 是**并行广播**（WebUI 与飞书同时收到、先答先赢），迁移成 waterfall 后变成顺序链路，飞书被卡在 WebUI 之后。
- **修复**：飞书 listener 改用 `ctx.on(event, handler, { prepend: true })` 注册，成为 waterfall **最外层**，先于 `api-remotes` 认领。`handleRequest` 只在 session 绑定到当前飞书 chat 时才认领（`resolveChat` 命中）；未绑定的 session 照常 `next()` 回退给 WebUI answerer，两个 UI 按实际使用入口各司其职。

### `ask_user_question` 多问题顺序迭代（`src/feishu-questions.ts`）

- **症状**：一次 `ask_user_question` 传多个问题时，飞书只渲染并回答了**第一个**问题，其余被静默丢弃（返回答案只含第 1 问）。
- **根因**：`presentQuestions` 写死了 `const question = questions[0]!`，答完第一问就返回整个批次，注释声称"iterates sequentially"但实现从未迭代。
- **修复**：`presentQuestions` 改为**逐个问题顺序渲染**——答完一题自动出下一题卡片，跳过也产出空选择项，最终返回 `{ answers: [q1, q2, ...] }` 整批答案（与 WebUI 的整批编码对齐）。请求中止或卡片发送失败时中断并返回已累积部分。
- **调试**：`[q]` 系列日志从 `logger.info`（被 DSH 日志级别过滤、journal 看不到）改为 `console.log`（直出 stdout/journal），便于验证渲染路径。

### 文件接收（`src/channel.ts`）

- **收文件**：飞书聊天发送文件（`msg_type: 'file'`，标准化后资源 `type === 'file'`）时，插件通过 `im.v1.messageResource.get({ params: { type: 'file' }, path: { message_id, file_key } })` 下载文件字节，并写入 `~/.dsh/feishu-inbox/`（`DSH_HOME`）下的持久目录。
- **注入消息内容**：下载成功后，把 `[文件: <fileName> → <absPath>]` 追加进 `inboundMessage.content`，让 agent 能通过文件工具读取该路径。下载失败仅记日志、不阻断消息（agent 仍收到原始 `<file .../>` 标签）。
- **为什么不用 `/tmp`**：channel service 与 agent 工具沙箱的 `/tmp` 是隔离的 mount，插件写入 `/tmp` 的文件 agent 读不到；`~/.dsh/feishu-inbox`（`DSH_HOME`）是真实磁盘目录，两侧都能访问。下载目录懒创建。
- **依赖**：新增 `node:fs/promises`（`mkdir`/`writeFile`）、`node:os`（`homedir`）。

### agent 主动发文件工具 `feishu_send_file`（`src/feishu-send-file.ts`）

- **背景**：DSH 本身没有"agent 往客户端 push 二进制文件"的原语——agent 只是把文件写进工作区，WebUI 靠 `ui-deliverables` 自动检测 `write`/`edit`/`str_replace_editor` 产出并渲染成可点击链接；飞书此前没有等价物，agent 写的产物文件在飞书侧只能靠回复文本里的路径让用户自己去翻。
- **实现**：注册 host 全局 model tool `feishu_send_file`（`ctx.tools.register(defineTool(...))`，参数 `path` 必填 + `caption` 可选）。执行时：`exec.agent.id` → `bridge.resolveChat(sessionId)` 反查所属 chat（复用 `feishu-questions.ts` 的同一反向映射）→ 本地校验（存在/常规文件/非空/≤30MB）→ `channel.send(chatId, { file: { source, fileName } }, opts)` 由 SDK 内部走 `im.v1.file.create`（`file_type: 'stream'` 通用桶）+ file 消息，话题回复复用 `replyTo`/`replyInThread`。
- **未绑定会话降级**：WebUI 直接创建的 session 调 `resolveChat` 返回 `undefined`，工具返回明确错误，提示 agent 改用文本告诉用户路径。
- **约束**：Feishu 文件消息上限 30MB、不允许空文件；`file_type` 固定 `stream`（SDK `send({file})` 路径行为），任意扩展名可发，但超大文件/目录需先压缩拆分。
- **依赖**：新增 `@deepseek-ai/dsh-tools`（peerDep + devDep）；`inject` 数组加 `'tools'`。

### 适配 DSH 0.1.2-alpha.1（`@deepseek-ai/dsh-api-session-controller` 等新 capability seam）

- **删除 apiproxy 依赖**：`@deepseek-ai/dsh-host-apiproxy` 整包在 0.1.2-alpha.1 删除（`refactor(api): remove ApiProxy package`），所有 `ctx.apiProxy.events.mux()` / `apiProxy.respond()` / `apiProxy.sessions.selectModel()` 调用全部替换：
  - **events 订阅**（5 个文件：`feishu-todos.ts` / `feishu-streaming.ts` / `feishu-toolcalls.ts` / `feishu-questions.ts` / `feishu-approvals.ts`）：从 `for await (const envelope of apiProxy.events.mux(...))` 改为 `ctx.on('session/event', (session, event) => { ... })`。`(session, event)` 直接给 session 和 event 对象，无需拆 envelope / frame。
  - **user-questions 答案**：从 `apiProxy.respond({ type: 'client-response', rpcId, result })` 改为 `ctx.on('user-questions/request', async (req, next) => { ... return answer })` listener，listener 内部 await cardAction 回调后 return 答案；plugin 在 `apply()` 时注册 listener，return 答案即 claim 请求（默认 tool-ask-user provider 不会看到）。
  - **approval 答案**：从 `apiProxy.respond({ ... outcome })` 改为 `ctx.on('approval/request', async (req, next) => { ... return 'allowed-once' | 'rejected' })` listener，return outcome 即 claim。`scopeTarget(req.agent, req.agent)` 由 user-approval service 内部限定，plugin 不需要 scope 逻辑。
  - **selectModel**（`feishu-model-select.ts` + `commands.ts`）：从 `apiProxy.sessions.selectModel({ payload })` + `agentDefaultModel.saveSelection` + `bridge.setCurrentSelection` 三步法改为 `ctx.sessionController.selectModel({ sessionId, provider, model, reasoningEffort? })` 一站式——`sessionController` 内部 `resolveAgent`（恢复 session）+ `resolveCallConfig`（校验）+ `agents.selectForNextRequest(agent, ref)`（写 agent scoped ref，WebUI 立即看到）+ `agentDefaultModel.saveSelection`（持久化）一次性完成。
- **删除 plugin 自己的 selection 缓存**（`harness.ts`）：`selections: Map<string, LiveSelection>`、`setCurrentSelection()`、`currentSelectionFor()`、`installModelSelection()` 调用、`LiveSelection` interface 全部删除——`ApiSessionAgentController` 内部 `WeakMap<Agent, InstalledSelection>` 已经替它做，plugin 不再需要 mutable ref。`getSessionMeta` 改用 `request/header` 事件（更权威的源）+ `agentDefaultModel.currentSelection()` fallback。
- **inject 数组**（`index.ts`）：`'apiProxy'` 替换为 `'sessionController'`, `'userQuestions'`, `'approval'`；`/stop` 命令改用 `sessionController.cancel({ sessionId })`。
- **依赖变化**（`package.json`）：删 `@deepseek-ai/dsh-host-apiproxy` peerDep / devDep；加 `@deepseek-ai/dsh-api-session-controller` + `@deepseek-ai/dsh-user-approval` peerDep / devDep。
- **测试**：mock `apiProxy.events.mux()` 异步迭代器改为 mock `ctx.on('user-questions/request', listener)` 同步注册 + `ctx.on('session/event', ...)` 同步 trigger；新增 `fakeSessionController()` 测试 helper。132 tests pass。
- **已知降级**（可接受）：
  - `tool/result` 事件的 `event.data.meta` 是 tool-private 呈现数据（对应之前的 `frame.view?.for === 'result'`），plugin 用它作 resultView。`tool/call` 事件没有 view 字段，callView 永远 undefined（`renderStepCard` fallback 到工具名 + args）。
  - `ctx.sessionController.selectModel` 内部走 `commands.selectModel` → `resolveAgent`（force resume）。对**未聊过**的 session 调 `/model` 会**强制创建 agent**（`resolveAgent` 在 `sessionPersistence.list()` 找到该 sessionId 时会 resume；找不到时 reject）。这是接口语义变化——之前 plugin 调 `setCurrentSelection` 不会创建 agent；现在会。如果想保持旧行为，未来可拆分为"createSessionController vs selectModel"两套 API。

### 工具调用展示（`src/feishu-toolcalls.ts`）

### 工具调用展示（`src/feishu-toolcalls.ts`）

- 订阅 apiproxy mux 的 `tool/call` + `tool/result` 事件，在飞书侧展示模型的工具调用过程。
- **原地更新**：`tool/call` 发送卡片后保存 `messageIdPromise`，`tool/result` 等待 `messageId` 后用 `updateCard` 更新同一张卡片（蓝色→绿色/红色），不再发两张独立卡片。
- 消除竞态：`tool/call` 直接发送（不走批量队列），确保 `messageId` 在 `tool/result` 到达前可用。
- 使用 Card JSON 2.0 格式，内联代码（反引号）正常渲染。

### Todo 展示（`src/feishu-todos.ts`）

- 订阅 apiproxy mux 的 `todo/write` 事件，展示 agent 的任务进度。
- 绿色卡片，含进度条（完成数/总数）和状态图标（⬜ 待办 / 🔄 进行中 / ✅ 完成）。
- 500ms debounce。

### 回复卡片消息（`src/channel.ts`）

- 每轮最终结果渲染为飞书 interactive card（蓝色 header "Assistant"），替代原来的纯文本消息。
- **全面迁移到 Card JSON 2.0**（`schema: '2.0'` + `body.elements`），原生支持表格、标题、内联代码（反引号）、代码块等完整 markdown 语法。
- 不再需要 `needsPlainTextFallback()` 降级逻辑——所有回复统一走卡片。
- `note` 标签（2.0 不支持）替换为 `markdown` + `text_size: 'notation'`，footer 视觉效果保持一致。
- 底部 footer 自动注入当前 session 的 workspace + preset + model + reasoning + context 信息。
- 空回复显示 `(empty response)` 占位。

### Session 映射持久化（`src/harness.ts`）

- `/new` 和 `/thread` 的 chat→session 映射现在持久化到 `~/.dsh/lark-session-map.json`，dsh 重启后自动恢复。
- 之前映射仅存内存，重启后 `/new` 创建的新 session 会丢失，回退到确定性 hash（旧 session）。
- 使用 `os.homedir()` + `/.dsh` 作为 `DSH_HOME` 的 fallback，解决 systemd 用户服务不继承 shell 环境变量的问题。

### `/status` 命令

- 新增 `/status` 命令，直接在 `executeSlashCommand` 中处理（不需要 live agent），返回飞书 interactive card。
- 显示字段：session id、title、workspace、preset、model、activity（turns/steps/tool calls）、tokens（input/output）、context 使用率。
- 数据从 `sessionPersistence.readFrom()` 读取 session header + events，不经过 LLM。

### `/new` 和 `/thread` 不再依赖已有对话

- `/new` 和 `/thread` 现在可以在没有 live agent 的情况下使用（直接在 `executeSlashCommand` 中处理）。
- 之前需要先发一条普通消息创建 session 才能用 `/new`，现在可以直接用。

### 卡片结构修复

- **所有飞书卡片**全面迁移到 **Card JSON 2.0** 格式（`schema: '2.0'` + `body.elements`），原生支持表格、标题、内联代码等完整 markdown 语法。
- `note` 标签（2.0 不支持）替换为 `markdown` + `text_size: 'notation'`。
- `feishu-approvals.ts` 审批卡片同步修复。

### `harness.ts` — persisted session 跳过 `attachSession`

- 已持久化的 session（在 `sessionPersistence.list()` 中）resume 时跳过 `workspace.attachSession()`。
- 之前 `attachSession` 会因 session 的 `cwd` 与当前 workspace 不匹配而失败（例如旧 session 在父 workspace 下创建），导致整个 `bridge.reply()` 崩溃。

### `conversation.ts` — `summarizeTurn` 健壮性

- turn 成功完成但只有 tool calls 没有文本时，返回 `{ text: '(no text response)', ok: true }` 而非失败。
- `event.data?.message` 和 `event.data?.reason` 增加 null safety。

### 定位与范围（2026-08-23）

- **定位变更**：从"飞书 channel 插件"改为 **"把 DSH 的原生特性接入飞书，而非再造一个 agent 平台/助手"**（详见 AGENTS.md「定位」）。不做 openclaw / hermes 式 24h 常驻助手；DSH 才是 agent 本体，本插件只做"DSH 原生特性 → 飞书聊天"这层接入。
- **本轮需求决策**（对应 TODO.md「本轮需求决策」）：
  - workspace / agent preset **只在创建新 session 时设定**（`/new --workspace / --preset`，persisted），不运行时热切，全部按 WebUI 原生行为。
  - **每轮最终结果渲染为飞书卡片**，底部注明当前 session 的 workspace + preset；该 footer **不调用 LLM**，插件从 session meta 自动注入。
  - 工作区选择用 **cd 式候选补全**（列子目录候选供选，只目录不文件）。
  - 新增 **`/status`** 命令，展示 WebUI 的 session 全部状态。

### `ask_user_question` 飞书卡片支持

之前模型调 `ask_user_question` 时，问题只在 WebUI 弹出，飞书聊天完全看不到，体验像是“卡住了”。本次让飞书侧也能看见选项并选择：

- 新增 `src/feishu-questions.ts`：订阅 `ctx.apiProxy.events.mux()` 的 `question/requested` 帧，给持有该 session 的飞书 chat 发一张 interactive card（header + 问题正文 + 每条 option 一个 button），收到 `cardAction` 回调后通过 `apiProxy.respond()` 把答案打回 apiproxy 的 `pendingQuestions`。WebUI 与飞书同时看到同一个问题，谁先答谁赢（共享同一份 `pendingQuestions`）。
- 走 mux 订阅而不是 `ctx.userQuestions.registerProvider()`：DSH 的 user-questions seam 是单例 provider slot，apiproxy 已经注册了；走 mux 订阅是 apiproxy 文档化的 fan-out 路径，与 WebUI 客户端用的是同一条，无需修改 DSH。
- `bridge.resolveChat(sessionId)` 反向查表：把 session id 映射回 chat 坐标（含 `/new` / `/thread` 覆盖）。`startChannel` 现在返回 `{stop, channel}`，`LarkRuntime` 暴露 `onChannelChange` 回调，让 questions listener 在 channel reconcile 后自动重新挂 `cardAction`。
- `inject` 数组新增 `'apiProxy'`；`peerDependencies` / `peerDependenciesMeta` / `devDependencies` 增加 `@deepseek-ai/dsh-host-apiproxy` 和 `@deepseek-ai/dsh-user-questions`（`rc.5`/`rc.7`）。CI workflow 的 `latest-harness` 步骤同步加入两个新包。

### `ask_user_question` 自定义回答 + 跳过（Card JSON 2.0 form 容器）

- **Card JSON 2.0 迁移**：所有问题卡片和审批卡片迁移到 v2 格式。v2 不支持 `action` 容器标签，按钮直接放在 `body.elements` 中，使用 `behaviors` 代替顶层 `value`。
- **Form 容器自定义回答**：用 `form` 容器 + `input` + `submit` 按钮实现卡片内自定义输入，替代之前的消息拦截方案。form 按钮使用 `form_action_type: "submit"` + `name`，通过 `includeRawEvent: true` 从 `evt.raw.action.form_value` 读取输入值。
- **跳过按钮**：卡片底部新增「⏭️ 跳过本题」按钮，提交空答案。
- **Settled 卡片**：选中选项用 ✅ 标记（无删除线），自定义回答显示「✅ 自定义回答：xxx」，跳过显示「⏭️ 已跳过」。
- **提示文字**：输入框上方显示「以上选项都不满意？在下方输入你的自定义回答：」引导用户。
- **`includeRawEvent: true`**：channel.ts 启用原始事件传递，使 `form_value` 可用。
- 删除 `messageInterceptors`、`onMessageInterceptor`、`pendingCustomInputs` 等消息拦截相关代码。

### `/model` 同步到 WebUI

- **问题**：飞书 `/model` 切换后，飞书侧 `/status` 和 Turn Complete 卡片显示新模型，但 WebUI 显示旧模型，实际生效的也是旧模型。
- **根因**：WebUI 通过 `apiProxy.selections`（`WeakMap<Agent, WebModelSelectionRef>`，由 `apiProxy` 的 `selectionFor()` 维护）读取当前模型；飞书插件用自己的 `bridge.selections`（`Map<sessionId, LiveSelection>`）读取模型。飞书 `/model` 只更新了 `bridge.selections` 和全局 settings，没有调用 `apiProxy.sessions.selectModel(...)` 同步更新 WebUI 的 selections Map。
- **修复**：`handleModelCommand` 在调用 `agentDefaultModel.saveSelection()` 和 `bridge.setCurrentSelection()` 之后，额外调用 `apiProxy.sessions.selectModel({ payload: { sessionId, provider, model, reasoningEffort? } })`，让 `selectionFor(agent).current = selected` 同步生效。
- `bridge.resolveSessionIdFor` 和 `bridge.resolveAgent` 暴露给 commands；`registerLarkCommands` 新增可选 `apiProxy` 参数，未配置 apiProxy 的部署自动降级到原有行为（settings + bridge selections 仍生效）。
- 调用 `apiProxy.sessions.selectModel` 失败时不影响主流程（model 已落 settings + bridge selections，下次 assemble 会生效）。
- **同 bug 复现于 `/reasoning`**：`/think`、`/reasoning high` 等切换 reasoning effort 也有同样的问题（飞书侧切换成功，WebUI 不变，实际也不生效）。`handleReasoningCommand` 同样在 `saveSelection` + `setCurrentSelection` 后调用 `apiProxy.sessions.selectModel({ payload: { sessionId, provider, model, reasoningEffort: level } })`，保持 `selectionFor(agent).current.reasoningEffort` 同步。

### 测试

- `tests/feishu-questions.spec.ts` 新增 6 个用例：点选项后 answer 经 `apiProxy.respond` 上报、自定义回答从 `form_value` 读取、空输入忽略、忽略不匹配的 rpcId、跨 chat session（不是本插件持有的 chat）跳过渲染、`stop()` 清掉 `cardAction` handler。
- `tests/runtime.spec.ts` 适配 `LarkRuntimeStart` 返回值（`{stop, channel}`），所有 reconcile / dispose / credential-change 用例继续过。
- `tests/plugin.spec.ts` 适配 `startChannel` 新返回值（`const { stop } = await startChannel(...)`）。
- `tests/plugin.spec.ts` 的 `IMAGE_LIMITS` 增加 `maxImageDimension`（DSH attachment rc.8 必填）。

### 兼容性

- 适配 DeepSeek Harness `0.1.0-rc.7`（2026-08-18 升级）：移除对 host-plane `compaction` 服务的依赖（rc.7 的 preset 架构把 `compaction-basic` 移进了 per-session preset realm，host 平面不再有全局 `compaction`）。

### 命令注册

- 移除 `/compact` 命令（飞书聊天内）：与 DSH 自带 `command-compact` 插件同名（`name: "compact"`），DSH 启动时两个注册会抛 `command "compact" is already registered` 导致插件崩溃、boot 失败。DSH web UI 仍可通过 DSH 自带 `command-compact` 使用 `/compact`。
- `/model`、`/stop` 保留。
- `inject` 数组去掉 `'compaction'`；`apply()` 中不再 `ctx.get('compaction')`；`executeSlashCommand` 不再传 `_compaction` 参数。

### dsh 启动必需配置

- `~/.dsh/profiles/web/cordis.patch.yml` 必须启用 `compaction-basic` + `command-compact`（拉回 host plane），否则 DSH 自带 `/compact` 命令在 web UI 上也不可用。
- 启用 `lark-channel`（无特殊要求，前提是上方 `command-compact` 已启用）。

### 命名与仓库迁移

- GitHub 仓库：`Starxer/dsh-feishu`（fork）→ `Starxer/dsh-feishu`（独立仓库）
- npm 包名：`@starxer/ds-feishu` → `@starxer/dsh-feishu`
- 本地目录保留 `workspace/dsh-feishu`（不改名，避免影响 `~/.dsh/profiles/web/package.json` 的 pnpm link 路径）
- 与上游分叉：移除 `/compact` 命令与上游设计哲学冲突，无法反向合并回 upstream

### Bug 修复

- 备份与临时文件清理：删除了 `src/commands.ts.bak.*` 和 `src/index.ts.bak.*`（编译时调试产物，已 gitignore 防止再次产生）。

## 早期开发记录（原 Unreleased，历史存档）

> 以下 API 与命令是当时形态，不是当前使用说明。

- Add an emoji reaction (`reactEmoji`, default `THUMBSUP`) to each inbound message as an immediate acknowledgement; set it to an empty string to disable. A failed reaction logs a warning without blocking the reply.
- Register three chat-side slash commands that bridge into the Harness command plane: `/model` (show, list, fuzzy-search by keyword, or switch the active default model through Harness Settings), `/compact` (call `ctx.compaction.compactNow()` against the chat's existing Agent), and `/stop` (call `agent.cancel({ kind: 'user' })` to abort the running turn). `/model` and `/compact` require that the chat has sent at least one ordinary message first so a session already exists.

## 早期开发记录 — 飞书 slash 命令与 session 切换（历史存档）

### 新增命令

- `/new`：在当前 chat 内创建一个全新的 session，下次普通消息落到新会话；旧 session 保留在 agents registry。
- `/thread`：列出本 workspace 所有 persisted sessions（按 `session/title` 显示最新标题、`updatedAt` 粗粒度相对时间 + session id），并支持 `/thread N` 切到第 N 个。session id 来源：`sessionPersistence.list()` + live agents events。
- `/thread` 列表与 WebUI 行为对齐：
  - 隐藏 `workspaceRegistry.archivedSessionIds` 里的归档 session；
  - 隐藏 live blank session（DSH 自动创建、从未发过 user message）；
  - cold session 通过 `readFrom(id, 0)` 读 `session/title` 与 `turn/start` 事件，避免重复标题误读；
  - `/thread N` 命中归档 session 时返回 `threadArchived` 错误，提示用户在 web UI 取消归档。
- `/help`：通过 `ctx.commands.list(agent)` 列出该 agent 当前可用的所有 slash 命令（包括 DSH 自带的 `compact` / `goal` / `feedback` / `export` 与本插件注册的 `model` / `new` / `thread`），每条命令附 description 与可选 input hint（`[<hint>]`）。DSH 自带的命令无需在本插件二次注册即可被飞书用户发现与触发。

### `/model` 命令行为变更

- 切换成功后区分 `modelLiveApplied`（chat 已有 live agent，立即生效）和 `modelPersisted`（仅落 settings，下次创建 session 时生效）。
- `harness.ts` 的 reuse 路径 bug 修复：dsh 重启后 `selections` 缓存丢失，原本无法再次挂 `installModelSelection` 到 live agent 的 ctx；现在 reuse 时若 `selections.get(sessionId) === undefined` 会重新挂一次 ref，`/model` 切换真正生效。
- `commands.execute` 修复：`commands.execute(agent, line, images, signal)` 四参数签名，之前少传了 `images: []` 导致 4 参错位（controller.signal 被当成 images 数组）。

### 测试

- `tests/commands.spec.ts` 从 8 个用例扩到 18 个，覆盖 `/model` live/persisted 切换、`/new`、`/thread` 列表（含 archived + blank 过滤）、`/thread N` 切换（合法/越界/非数字/archived）、相对时间桶（just now / Nm / Nh / Nd / unknown）。
- `tests/harness.spec.ts` 从 7 个用例扩到 11 个，覆盖 reuse-path 挂 selection ref、`/thread` archived 过滤、`switchToSession` 拒绝归档、`/model` 切换写入 ref.current。
- `tests/commands.spec.ts` 新增 4 个 `/help` 用例：列表所有 descriptor、带 input hint 的渲染、空列表、忽略多余 rawInput。
- `tests/plugin.spec.ts` 新增 3 个图片消息用例：下载 image 资源 + 注入 ImageBlock、缺 attachment service 时拒绝、保存失败走 safe fallback。
- `tests/harness.spec.ts` 新增 5 个用例：文本+图片 mixed turn、纯图片 turn、空消息拒绝、`[Feishu]` 前缀对纯文本 / mixed / image-only 三种 turn 的覆盖。

### 飞书图片消息支持

- `inject` 数组新增 `'attachments'`；启动时 `ctx.get('attachments')` 必填，部署未带 `dsh-attachment-local` 时启动失败。
- `channel.ts` 在消息处理前先把 `resources` 里的 image 资源经 `channel.rawClient.im.v1.messageResource.get({message_id, file_key})` 下载成字节（注意：`LarkChannel.downloadResource` 走的是 `im.v1.image`，那是机器人自己上传的 key，用户消息里的资源走 `im.v1.messageResource`，两者 API 不同），再调 `attachments.saveImage()` 拿到 `ImageAttachmentRef[]`，交给 bridge。
- `harness.ts` 的 `reply` 接受可选 `imageBlocks` 字段，构建 user-turn content 时按顺序追加 `{type:'text', text}` + `{type:'image', attachment}`，符合 `ContentBlockMap` 合并扩展约定。
- 缺图片附件服务或图片 admission 失败时，回复一条用户可见错误文本（不动 bridge，不把空消息当成普通 turn）。
- 每条 user turn 的文本前面自动加 `[Feishu] ` 前缀，让模型（和 session log）能区分消息来自 Lark channel 还是 webui 客户端；纯图片消息把 `[Feishu] ` 单独作为一个 text 块放在 image 块之前（而不是塞到 caption 里），保证 LLM 一定能看到来源 tag。

---

> **以下为 fork 前上游 `sugarforever/dsh-lark` 的历史记录**（版本号 0.1.0–0.2.2 属于上游，与本仓库的 `0.2.0` 无关；本仓库的版本从 `0.1.0` 重新起算）。保留仅供追溯。
>
> The sections below are the pre-fork history of upstream `sugarforever/dsh-lark`. Their 0.1.0–0.2.2 numbers belong to upstream and are unrelated to this repository's `0.2.0`; this fork restarted versioning at `0.1.0`. Kept for reference only.

## 0.2.2

- Restore npm 12 lockfile entries required for clean Linux CI installs.

## 0.2.1

- Mark Harness-provided peer dependencies as optional for package-manager resolution, avoiding misleading missing-peer warnings in DSH Profiles.
- Keep the supported Harness range starting at `0.1.0-rc.6` while validating development and release builds against `0.1.0-rc.7`.
- Add continuous compatibility checks against the latest published Harness packages.

## 0.2.0

- Contribute an embedded **Feishu & Lark** section to Harness Settings through the plugin web client.
- Require same-origin browser requests for settings and credential mutations.
- Store application credentials through Harness Credentials using `DSH_LARK_APP_SECRET` by default.
- Apply Settings and credential changes by replacing the Lark channel without restarting Harness.
- Keep the plugin active but idle until required application credentials are configured.
- Show explicit configured and missing credential states without returning the credential value to the browser.
- Populate linked Provider and Model selectors from the current Harness model catalog.
- Resume persisted Lark sessions after restart and reuse an already-live Agent when available.
- Print initial connection, channel, and message-handling failures to the terminal as well as the Harness logger, with application credential redaction.
- Remove the generic configuration-file action from the Lark-focused Settings experience.

## 0.1.1

- Mount the Harness default or configured Agent Preset for Lark sessions.
- Associate Lark sessions with an explicit Workspace or the first registered Workspace.
- Start corrected sessions with a v2 identity so legacy uncomposed sessions are not reused.

## 0.1.0

- Initial Feishu/Lark WebSocket Channel integration for DeepSeek Harness.
- Stable chat/thread to Harness Session mapping.
- Official SDK policy, deduplication, stale-event filtering, and per-chat queue reuse.
