# PMO 前沿 · 2026 AI 个人年度使用报告

给 PM 和 PMO 社区成员的个人 AI 年报。在自己的电脑上查看各工作台的用量、活跃日、常用模型和年度协作人格，导出 PDF 或分享海报。

## 复制给 WorkBuddy 或 Codex

在有工作记录的电脑上新建本地任务。把“小禾”换成自己的昵称，复制整段发送。

```text
请从 https://github.com/hml000amber-creator/pmo-wrapped 获取 v1.1.0 版到本次任务的新目录，阅读根目录 SKILL.md 并直接在本机运行 node scripts/run.mjs --year 2026 --nickname "小禾"，统计 2026 年 1 月 1 日至 12 月 27 日（含首尾两天），生成 PMO 前沿 2026 AI 个人年度使用报告。只统计本机已授权、可核验的用量，生成后打开 report.html，告诉我如何导出 PDF 和横竖海报。不上传数据，不启用排行榜。没有有效记录时说明原因，不编造数据。
```

不用手动下载安装包，也不用提前把技能加入技能库。首次获取代码需要 GitHub 网络访问。客户端可能会询问是否允许读取本地日志、写入文件或执行命令。请先核对来源与操作范围。

## 统计范围

2026 年社区版统一统计本机当地时间 1 月 1 日至 12 月 27 日，含首尾两天。提前生成仅含运行时已有的记录。12 月 28 日起重新生成可补齐 27 日全天。首末记录日只表示可核验用量的覆盖范围，活跃日只计有正用量的日期。其他年份按自然年统计。

自动读取有可核验用量的 WorkBuddy、Codex、Antigravity、Claude Code、Gemini CLI、Cursor、OpenCode、ZCode、DeepSeek CLI、Qoder、OpenClaw、QClaw、Goose、Cline / Roo Code 日志及支持的 CC Switch 记录。豆包、Kimi、通义、ChatGPT 网页版等可通过带日期与 Token 数的导出文件补充。

## 本地运行

使用 Node.js 18.7 或更高版本、Python 3.9 或更高版本。脚本使用标准库，无需 npm 或 pip 安装依赖。在空白工作目录执行以下命令。

```sh
git clone --depth 1 --branch v1.1.0 https://github.com/hml000amber-creator/pmo-wrapped.git
node pmo-wrapped/scripts/run.mjs --year 2026 --nickname "小禾"
```

- 没有 Git 时，可让助手自行获取 [GitHub 的版本归档](https://github.com/hml000amber-creator/pmo-wrapped/archive/refs/tags/v1.1.0.zip)，解压后从包含 `SKILL.md` 的目录运行脚本。
- 每次生成都会新建目录。双击 `report.html` 查看交互报告，点击封面可修改署名、导出 PDF、前往海报区。保管好同目录的 `data.json`，它包含个人使用统计。
- 如只想统计部分工作台，可加 `--source workbuddy,codex`。云端用量可通过 `--usage "用量.csv"` 补充，列为「日期、平台、模型、总用量」，总用量单位为 Tokens。请使用真实导出数据。
- 仅统计有用量的来源。按平台、按模型是同一批用量的两个视角，请勿叠加。项目数依据可识别的目录名统计。详见[统计口径](references/data-schema.md)。

## 隐私与授权

默认在本地生成，使用随包价格数据。脚本会分析受支持的本机日志，工作台自身如何处理对话和工具结果取决于其设置。分享前请检查海报中的昵称、关键词与用量。排行榜是单独的可选功能，需要本人预览和确认。上方提示词不会启用该功能。

本项目改编自 [yaojingang / yao-wrapped-skill](https://github.com/yaojingang/yao-open-skills/tree/main/skills/yao-wrapped-skill)。原作和第三方组件许可见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。PMO 前沿标志归原权利人所有，不包含在代码许可中。
