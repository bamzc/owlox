<p align="center"><img src="assets/banner.svg" alt="owlox：猫头鹰看路，牛马干活" width="100%"></p>

<p align="center"><b>Claude 出方案和验收，Codex 写代码，你来拍板。</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-f2a33a" alt="MIT license">
  <img src="https://img.shields.io/badge/Claude_Code-plugin-23345a" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/macOS_%7C_Linux-lightgrey" alt="macOS and Linux">
</p>

<p align="center"><a href="README.md">English</a> · <b>中文</b></p>

猫头鹰看路，牛马干活。Claude 是猫头鹰，负责定方向和把关；Codex 是牛马，埋头写代码。owlox 是一个小巧的 Claude Code 插件，让它们搭档干活。没有服务器，也没有后台程序。

<p align="center"><a href="assets/demo.zh-CN.mp4"><img src="assets/demo.zh-CN.gif" alt="演示：先定方案，Codex 写代码，越界检查，独立审查发现漏测并返工" width="100%"></a></p>
<p align="center"><sub>根据一次真实运行整理，等待时间已剪掉。点击画面看完整的 78 秒视频</sub></p>

## 快速开始

需要 Claude Code、git、Node.js 18.18 以上，以及 ChatGPT 账号或 OpenAI API key。

```bash
git clone https://github.com/bamzc/owlox.git ~/owlox && bash ~/owlox/install.sh
```

重启 Claude Code，打开你的项目，输入：

```
/owlox:team 给订单页加 CSV 导出
```

## 怎么运作

<img src="assets/architecture.zh-CN.svg" alt="owlox 架构图" width="100%">

**看蓝线就行**：你的需求到 Claude，任务说明到 Codex，交付经过越界检查再回来。蓝色的框是 owlox 自带的，黄色的由你自己加。

| | |
|---|---|
| 🦉 **先定方案** | 中等以上的任务，你确认方案后才开始写代码 |
| 🚧 **越界检查** | 用脚本对比 Codex 实际改的文件和允许改的文件 |
| 🔍 **独立审查** | 高风险或大任务，由没参与写代码的 agent 再查一遍 |
| ✋ **知道停** | 返工两次还不合格，Claude 就停下来问你 |
| 🔒 **Git 归你管** | 你不要求，它就不提交、不推送、不合并 |

## 命令

| 命令 | 作用 |
|---|---|
| `/owlox:team` | 在当前对话开启派活模式，之后照常说需求 |
| `/owlox:team <需求>` | 开启并直接开始这个任务 |
| `/owlox:tidy` | 给 Claude Code 和 Codex 的全局规则、skill 做体检，查重复、矛盾和失效的链接，只看不改 |
| `/owlox:tidy fix` | 动手整理：你来选，先看预览，备份后再改 |
| `/owlox:tidy undo` | 把上一次整理改动的内容恢复原样 |

你不输入命令，它不会自己启动。说「退出派活模式」就停止。完整过程见[示例](docs/example.md)（英文）。

## 准备你的项目

项目里有这两样，效果差别最大：

- **[Agent 工作接口](docs/playbook.zh-CN.md#agent-工作接口)**：`AGENTS.md` 里的一张小表，写清哪条命令必须通过、哪里风险高、哪里不能碰。
- **[知识库](docs/playbook.zh-CN.md#知识库)**：代码里看不出来的东西，比如业务口径和踩过的坑。Claude 定方案前先读相关的，做完再提议补充。

没有也能用，只是 Claude 要多猜一些。两样都可以看[示例项目](examples/shop/AGENTS.md)。

## 整理全局环境

规则和 skill 越攒越乱？`/owlox:tidy fix` 可以：

- **合并规则**：Claude Code 和 Codex 都要遵守的规则只留一份，放在 `~/.owlox/rules/`
- **去掉重复的 skill**：只留一份，其他位置改成链接
- **清掉失效的链接**
- **加一句提醒（可选）**：写进全局 `CLAUDE.md`，遇到较大的任务时，Claude 会问你要不要用 `/owlox:team`，不会自己启动。只想开关这句提醒，用 `/owlox:tidy on` 和 `off`

规则互相矛盾时由你决定。插件、从别人仓库克隆的 skill、密钥和模型设置都不动；如果规则已经由别的方式管理（比如链接到 dotfiles），你同意后它才接管。

整理之后，规则在 `~/.owlox/rules/` 里改，改完运行 `/owlox:tidy sync`，Codex 那边才会更新。

## 变成你自己的

```
~/.owlox/                  你个人的，跨项目（按需自己建）
├── team.md                派活设置，用自然语言写
├── packs/<名称>/PACK.md    你团队或领域的经验
├── rules/、skills/         Claude Code 和 Codex 共用，由 /owlox:tidy fix 生成
└── backups/               /owlox:tidy undo 用的备份

<项目>/.owlox/<任务>/       每个任务自动建，git 会忽略
├── brief.md               交给 Codex 的任务说明
├── delivery-1.md          Codex 交回的报告
└── report.md              验收结果
```

**设置**：比如在 `team.md` 里写：

```markdown
- Codex 模型：<模型名>，推理强度 high
- 最多同时 3 个任务
- src/billing/ 下的改动都要独立审查
```

**[扩展包](docs/packs.zh-CN.md)**：把团队规范、高风险区域和踩过的坑接进来，不用改 owlox。公司的包放私有仓库。可以从[模板](packs/template/PACK.md)或[前端示例](packs/web-frontend/PACK.md)开始。

**[示例](examples/README.md)**：一家虚构公司的完整配置，加一个能马上拿来试的小项目。

**[实战手册](docs/playbook.zh-CN.md)**：owlox 背后的架构，讲怎么让项目适合 agent 干活、怎么用知识库积累经验，以及该放手到什么程度。

**助理（可选）**：[Pi](https://github.com/earendil-works/pi) 可以帮忙做杂活，比如整理日志、校对文档，用什么模型你来选。它没有任何工具，只能看到交给它的文件，这些内容会发给你选的模型服务商。运行 `bash ~/owlox/install.sh --with-pi` 加装，然后说「让 Pi 整理一下这些报错」。

## 安装说明

脚本会装好 Codex 命令行工具、OpenAI 官方的 [Codex 插件](https://github.com/openai/codex-plugin-cc)和 owlox。已有的会跳过，需要时会打开 Codex 登录。安装脚本不改你的规则、skill 和模型设置。装完别删 `~/owlox`，Claude Code 要从这里读取插件。

<details>
<summary>手动安装</summary>

先用 `npm install -g @openai/codex` 装 Codex 命令行工具，再在 Claude Code 里运行：

```
/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
/reload-plugins
/codex:setup
```

再装这个插件：

```
/plugin marketplace add bamzc/owlox
/plugin install owlox@owlox
/reload-plugins
```

</details>

卸载：用过 `/owlox:tidy fix` 或 `on` 的话，先运行 `/owlox:tidy undo` 恢复原样（整理过几次就运行几次）；想保留整理结果，就只用 `/owlox:tidy off` 去掉提醒。然后运行 `/plugin uninstall owlox@owlox`。`~/.cache/owlox` 里的快照可以直接删掉，`~/.owlox` 不会动。如果保留了整理结果，别删 `~/.owlox`，你的规则和 skill 就在里面。

## 使用前须知

- **越界检查不是安全边界**：它要由 Claude 去运行，也查不到被 git 忽略的文件（比如 `.env`）、仓库以外的文件和子模块内部的改动。
- **会同时消耗 Claude 和 Codex 的额度。**
- **目前是早期版本**：只在 macOS 上用过；Linux 应该能用，但还没实测；Windows 没有测试过。

## 一起改进

用它跑过真实任务？写一份[使用反馈](https://github.com/bamzc/owlox/issues/new?template=field-report.yml)，下一步做什么由它决定。另见[路线图](ROADMAP.md)和[参与方式](CONTRIBUTING.md)（英文），欢迎贡献扩展包。

## 开发

```bash
bash tests/scope-check.test.sh
bash tests/run-pi.test.sh
bash tests/run-codex.test.sh
node --test tests/audit.test.mjs tests/tidy.test.mjs
claude --plugin-dir .
```

[MIT 许可证](LICENSE)。与 Anthropic、OpenAI 无隶属关系。
