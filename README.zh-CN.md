# owlox

[English](README.md)

猫头鹰看路，牛马干活。Claude 是猫头鹰，Codex 是牛马。

一个 Claude Code 插件：**Claude 出方案和验收，Codex 写代码，你来拍板。**

只有几个 Markdown 文件和两个小脚本，没有服务器，也没有后台程序。

```mermaid
flowchart LR
  You[你] -- 需求 --> Claude
  Claude -- 方案 --> You
  You -- 确认 --> Claude
  Claude -- 任务说明 --> Codex
  Codex -- 交付 --> Scope[越界检查]
  Scope --> Verify[Claude 验收]
  Verify -- 高风险或大任务 --> Review[独立审查]
  Review -- 问题 --> Verify
  Verify -- 返工，最多两次 --> Codex
  Verify -- 汇报 --> You
```

## 它多做了什么

- **先定方案**：中等以上的任务，你确认方案后才开始写代码。
- **越界检查**：用脚本对比 Codex 实际改的文件和允许改的文件。你原有的未提交改动不算在内，Codex 自己提交了也查得到。
- **独立审查**：高风险或大任务，由没参与写代码的 agent 再查一遍。
- **知道停**：返工两次还不合格，Claude 就停下来问你。
- **Git 由你控制**：你不要求，它就不提交、不推送、不合并。

## 安装

需要 Claude Code、git、Node.js 18.18 以上，以及 ChatGPT 账号或 OpenAI API key。然后在终端运行：

```bash
git clone https://github.com/bamzc/owlox.git ~/owlox && bash ~/owlox/install.sh
```

脚本会装好 Codex 命令行工具、OpenAI 官方的 [Codex 插件](https://github.com/openai/codex-plugin-cc)和 owlox，已有的会跳过，需要时会打开 Codex 登录。它不改你的规则、skill 和模型设置。装完别删这个目录，Claude Code 要从这里读取插件。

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

卸载：`/plugin uninstall owlox@owlox`。快照存在 `~/.cache/owlox`，可以直接删掉。`~/.owlox` 里你自己的文件不会动。

## 使用

```
/owlox:team 给订单页加 CSV 导出
```

只有你输入命令才会启动，说「退出派活模式」就停止。它会用你的语言回复。完整过程见[示例](docs/example.md)（英文）。

任务说明和报告存在项目的 `.owlox/<任务>/` 里，git 会忽略它，换个对话也能接着干。

可选设置写在 `~/.owlox/team.md`，直接用自然语言：

```markdown
- Codex 模型：<模型名>，推理强度 high
- 最多同时 3 个任务
- src/billing/ 下的改动都要独立审查
```

项目里最好有一条能检查全部内容的命令（类型、lint、测试），并写在 `AGENTS.md` 或 `CLAUDE.md` 里。

## 体检

```
/owlox:tidy
```

检查你的 Claude Code 和 Codex 全局规则与 skill，报告重复、矛盾、失效的软链接和找不到的引用。只读，不改任何东西，也不打开设置和登录文件。

## 局限

- 越界检查是脚本，但要由 Claude 去运行。这是一套工作流程，不是安全边界。
- 查不到被 git 忽略的文件、仓库以外的文件，以及子模块内部的改动。
- 会同时消耗 Claude 和 Codex 的额度。
- 支持 macOS 和 Linux，Windows 没有测试过。
- 早期版本：脚本有测试，但完整流程的实际使用还不多。

## 开发

```bash
bash tests/scope-check.test.sh
node --test tests/audit.test.mjs
claude --plugin-dir .
```

MIT 许可证。与 Anthropic、OpenAI 无隶属关系。
