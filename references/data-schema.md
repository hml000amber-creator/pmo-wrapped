# 多工作台数据说明

## 统计期

2026 年社区版统一统计本机当地时间 1 月 1 日至 12 月 27 日，含首尾两天。提前生成仅含运行时已有的记录。12 月 28 日起重新生成可补齐 27 日全天。首末记录日只表示可核验用量的覆盖范围，活跃日只计有正用量的日期。其他年份按自然年统计。meta.period.start 和 meta.period.end 表示统计边界，totals.firstDay 和 totals.lastDay 保留实际用量日期。按明细时间或已归档日期筛选，已知跨统计边界且无法拆分的会话汇总不计入。旧汇总无法安全裁切时须重新扫描。

## 默认模式 ai-wrapped/multi-v3

默认输出保留 meta、totals、daily、models、projectStats，增加 quality 以及每个来源的 daily、models、projectStats、tools、quality、errors。仅保留有正用量的工作台。只在当前用户的已知目录匹配文件，平台路径和版本变化可能导致遗漏。

| --source 标识 | 读取位置与规则 |
| --- | --- |
| workbuddy | ~/.workbuddy/projects 下的原生日志。按消息与请求步骤去重，只计三组分项一致的单次请求，跳过导入历史和内部压缩，可能遗漏其他版本。 |
| codex | ~/.codex/sessions 与 archived_sessions 的 JSONL，以及 state_*.sqlite 中版本最高的 threads。优先取每轮累计值增量，其次取独立 usage 记录。缺失或不完整的线程使用索引 tokens_used，同一线程只取一套用量。子线程用量计入总数并单独列示。 |
| antigravity | ~/.gemini/antigravity 系列及 T3 对应的 brain/*/.system_generated/logs。优先 transcript.jsonl，缺失时用 transcript_full.jsonl。同一会话的相同步骤计一次，包含 PLANNER_RESPONSE 和 CHECKPOINT，合并直接输入、缓存和输出。不解析私有二进制格式。 |
| claude | ~/.claude/projects。按 message.id 对各 Token 字段取增量。包含子代理。桌面端指向同一批日志时只读一份。 |
| gemini | ~/.gemini/tmp/*/chats 中有时间和用量的 Gemini CLI 消息。优先 total。无用量的 a2a-server 占位记录忽略。 |
| cursor | Cursor 的 globalStorage/state.vscdb，读取 bubbleId 的输入输出计数，缺时间的消息仅允许起止日期均在统计期内的同年会话归档。 |
| zcode / opencode | ~/.zcode/cli/db/db.sqlite 和 ~/.local/share/opencode 下的数据库或旧消息目录。按消息 ID 去重，优先 tokens.total。OpenCode 旧格式分列缓存和推理。ZCode 输入包含缓存。 |
| deepseek / goose | ~/.deepseek/sessions 或 ~/.local/share/goose/sessions 中带时间的会话总量。 |
| qoder / cline | Qoder 的 local.db 消息计数，Cline 或 Roo Code 任务的 API 请求用量。 |
| qclaw / openclaw | 各自 agents/*/sessions/*.jsonl 中按回复 ID 去重的 usage。 |
| api | 显式导入的文件及本机 CC Switch 中标记为 openai、gpt、chatgpt 的用量。只在读到可核验的 Token 时纳入。 |
| t3 / vscode / craft / codepilot | T3 Code、VS Code Agent Host、Craft Agents、CodePilot 的活动记录。只含活动记录时不进入报告。 |

CC Switch 本机 usage_daily_rollups 只补 Claude Code 和 Gemini CLI 缺失用量的日期。Claude 输入与缓存分列，Gemini 的缓存归入输入。Codex 和 API 读取日汇总及成功的代理请求，按应用和日期优先日汇总。工具自身的计数口径可能不同，合计用于用量回顾，不用于核账。

## 国内外分类

按平台统计工作台品牌或导入文件自报的平台。按模型统计可识别的模型系列。两组数字共用 Token 总量，归属与用户位置、数据存放位置无关。平台名和别名见 assets/platforms.json。未收录或无法确认的值单列为未归类，不用模型反推平台。旧汇总缺少 API 平台字段时，重扫并导入带平台的文件才能细分。

## 导入用量

主入口可重复追加 `--usage 文件`。默认与已选工作台核对。只看接口渠道可用 `--source api`，这也会读取 CC Switch 的 API 行。`--no-codex-proxy` 沿用旧版 Codex Token 口径，保留代理计价。仅在已确认文件与其他记录相互独立时使用 `--independent-usage 文件`。

```csv
日期,平台,模型,总用量
2026-06-14,豆包,doubao-pro,1200
2026-06-16,OpenAI,gpt-4o,2400
```

以上为格式示例，不用于实际年报。也可用英文列名 date,platform,model,total_tokens。平台列可选，建议使用平台官方名称。

- UTF-8 CSV 首行为列名，JSON 支持单条、数组、data 列表和 [OpenAI Usage API](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/usage) 的 completions 分桶 `data[].results[]`，JSONL 每行一个请求。可把多个分页分别导入。请先去除总计行，避免一份文件同时含明细和汇总。
- 日期用 `date`、`timestamp`、`created_at` 或 `start_time`。日期按原日，带时区时间和秒、毫秒时间戳按本机时区，时间戳优先于单独的日期列。分桶按起始日归档，end_time 为不含端点的结束时间，跨统计边界的整桶跳过。跨时区或跨日汇总可能错位。支持 `model`、`model_name`，缺失或不识别时合并为「模型未标明」。
- 用量填写 `total_tokens` 或 `input_tokens` 与 `output_tokens`，也支持 `prompt_tokens` 与 `completion_tokens`、嵌套 usage。OpenAI 输入已含缓存，`input_cached_tokens` 不再相加。Anthropic 分列的 `cache_read_input_tokens` 和 `cache_creation_input_tokens` 单独计入。优先明确总量。可选 `cost_usd`、`total_cost_usd`，只有完整计入的行保留原始金额。差额缺少分项，按缺价规则估算。
- 同一批文件先按内容去重，再在同一平台内按 `request_id` 或 `response_id` 去重，冲突时停止。无请求编号的文件内部按行求和。多个默认文件存在相同平台、日期和模型系列的汇总，取较大一份与已去重的请求合计比较，取较大值。分批导出时建议保留请求编号。无有效行的文件会中止提取。有效但在统计期外的记录只计入 outOfRange。
- Codex 先按天扣除本机明细，再用同年缺少逐日用量的会话汇总抵扣剩余量。全部按 Codex 应用维度核对，防止模型别名导致重复。其他 API 记录依次核对网关和文件，按同日模型系列抵扣已选工作台及先前纳入的用量。未标明模型时保守匹配当天余量。独立文件不做这一步。汇总只能近似去重，不同来源的真实独立用量可能被抵扣，跨日记录也可能重复。
- 本机「覆盖」和 `meta.reconciliation` 展示文件去重后读到、可能重叠及新增的 Tokens。公开页仅接收计入后的汇总及补差、独立用量数字。账号、请求 ID、导入路径、原始行和被抵扣金额均不随报告分享。导入不会补造会话、指令、项目或关键词。ChatGPT 网页及桌面版对话导出和仅含金额的账单不能直接用于 Token 统计。

## 用量范围

- quality 明细按消息、请求或步骤归日。历史日汇总沿用本机记录日期。会话汇总按创建日及索引模型归档，年内跨日会话会影响月度分布。2026 年仅有会话汇总、缺少明细时，跳过跨期或缺少结束日期的汇总。
- totals.activeDays 是有正用量记录的日期数。若全部来源均无可核验的用量，停止生成并提示检查年份、日志权限或导入文件。主会话只统计可辨识的独立 ID，历史日汇总缺少会话数。项目按目录末级名称合并，同一工作区可能含多个项目。未标明目录的会话计入用量，排除在项目数之外。
- 仅在内存中做本机分词，词云只保留同一工作台至少两条指令出现过的词，来源内按频次取前 300 个。任务类型沿用关键词规则。成本卡按下方规则核算。按已知结构解析元数据，不读取密钥或上传文件。仅本机来源，工作台被清理、转接、迁移或仅云端保留的区间可能不全。
- 新增工作台时注册独立 reader，明确时间、主键、缓存语义和复用关系。用隔离的 --home 夹具验证活动、缺失、重复记录和跨年。

## 多工作台成本

按工作台分别统计，再合计可核算的美元金额。先完成用量核对，再按代理记录、导入行金额和分项计算成本，计价环节不改变 Token 总量。没有价格依据的来源显示为缺失。计价结果无法替代订阅、实付或完整年度账单。

- nativeUSD 来自 Claude Code 主会话的累计 cost-state 最大值，或 OpenCode、ZCode 有用量且已去重的消息金额。
- historyUSD 来自 Claude Code 和 Gemini CLI 已纳入的 CC Switch 历史日汇总。日期、模型和 Token 分布必须吻合。工具原生日志优先。
- proxyUSD 来自 Codex 用量起止日内本机 CC Switch 的代理金额。同日优先归档汇总，原始成功请求只补缺失日期。两边的归档日期可能不同，计价过程不再额外叠加 Token。
- estimateUSD 单独汇总补算金额。保留正金额，按消息、会话树或历史记录确定缺价范围。Claude 主会话有正金额时跳过对应子代理。跨设备旧快照无法拆分已付会话时保留原生金额。明确标为 free 的免费路由跳过。
- PMO 前沿版仅使用随包快照与本地价格。按标准文本、短上下文、每百万 Token 计算，缓存写取最短档，DeepSeek 采用非高峰档。思考量已含在输出。按直接输入、输出、缓存读、缓存写分别乘单价。缺少写价按输入价。PMO 前沿版固定使用离线价格。
- 优先精确匹配，去除渠道、日期及推理档位后匹配正式名称。优先随包快照和本机 CC Switch，再尝试同系列同档位。GLM X 预览版取最新标准 GLM，Codex 自动审查取 GPT-5.3 Codex，未标明模型时参考同工作台主要模型，Cursor 默认参考 Composer 标准版。无可靠同系价格时保留缺失。
- Codex 代理行中金额为空或为零的部分按代理分项补算。工作台模型总量减去同名代理量后仅计正差，全部差额受工作台总量减全部代理量的正差限制。先计有分项明细，再按比例分配剩余汇总量。对仅有总量的记录依次借用同模型代理、同模型明细、同工作台整体分项比例。均缺失时暂按输入 80%、输出 20% 估算，缓存为零。比例只用于估值。
- 官方来源：[gpt](https://developers.openai.com/api/docs/pricing.md)、[claude](https://platform.claude.com/docs/en/about-claude/pricing.md)、[gemini](https://aistudio.google.com/docs/pricing.md)、[glm](https://docs.z.ai/guides/overview/pricing.md)、[deepseek](https://api-docs.deepseek.com/quick_start/pricing/)、[composer](https://docs.grok.com/build/agents-window/models-and-pricing)。
- 旧版跨设备数据若仅能提供指令长度分组，将基于分组和已有分位点估算合并分位数。跨设备缺少项目标识时只合并分组计数并标识限制。

## 导出隐私

提取和构建都会调用 scripts/privacy.mjs。全局及分来源的 projectStats 仅含去重数量 count、记录天数分组 bins 和每月去重数 monthly。分组依次为 1 天、2–3 天、4–7 天、8–14 天、15–30 天、31 天以上。项目名、会话标题、项目日期映射在写盘前删除。关键词只保留通用词，工具、命令、技能、连接器、代理与文件类型按通用名单归类。旧数据重新构建时同样处理，原文件保持不变。

## 多工作台九章

- 每个来源的 detail 提供各图独立的样本。terms 存任务分类、语言、字数和高频词。hourWeek 只计有时间的用户指令，hourTurns 只计带时间的回复。Codex 已无明细的历史线程只提取首条指令参与分类和分词，DeepSeek 无单条时间的指令同样排除出作息。子线程指令不参与词云。
- 行动均值与每条指令用量限于同时有指令、轮次和用量的主会话。会话总量排行只显示工作台、日期与统计。活跃时长按会话内相邻明细间隔小于十分钟累加，并行会话可能重叠。子线程单列，日历按归档日期。
- Token 拆分只纳入分项与总量一致的记录。缓存读取占比的分母包含直接输入与两类缓存。思考量是输出中可识别的部分。模型排行使用全部用量，回复轮次和输出仅取明细。成功率仅使用有返回状态的工具调用。文件数在各来源内部去重，同一文件可能由多个工作台操作。
- 画像保留强度、持续、广度、深度、夜战。多样性按八类任务的样本占比 p 计算归一化信息熵，得分为 −100 × Σ(p × ln p) / ln 8，跳过零占比并四舍五入。单一类型得 0 分，八类等量得 100 分。维度缺失显示横线，不参与最高维度判断。可用维度不足四个或不足两个活跃日时显示「节奏探索者」，说明样本有限。年度人格取可用维度最高分，平分采用上列维度顺序，仅作趣味解读。徽章判定基于所选样本。跨工作台的同名项目可能被合并。
- 工作台对比和月度表随选择刷新。覆盖说明仅展示当前所选且计入总量的来源。年轮从 1 月 1 日顺时针排列，亮线表示有用量的日期，超出底环的长度按当日用量与年度峰值之比的平方根缩放。

