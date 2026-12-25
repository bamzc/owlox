# 扩展包

[English](packs.md)

扩展包把你团队或领域的经验接进 owlox，不用改 owlox 本身。它就是一个文件夹加一份 `PACK.md`，写清适用范围、规则、高风险区域、检查方法和踩过的坑。

```
~/.owlox/packs/
├── web-frontend/PACK.md
└── my-company/PACK.md
```

从模板或示例开始：

```bash
mkdir -p ~/.owlox/packs
cp -R ~/owlox/packs/template ~/.owlox/packs/my-team
```

`/owlox:team` 会读取扩展包，只用和任务相关的，并告诉你用了哪些。相关内容会写进任务说明，Codex 也会照着做。

- **可以指定 skill**：写清哪类任务用哪个，公共的和公司自己的都行。skill 本身还放在原来的安装位置。见[示例公司的扩展包](../examples/dot-owlox/packs/acme/PACK.md)。
- **只能加要求，不能放松。** 扩展包不能跳过方案确认、越界检查和必做的审查，也不能允许自动提交或推送。
- **长内容**放在 `PACK.md` 旁边，写上链接，需要时才读。
- **公司的包放私有仓库**，克隆到 `~/.owlox/packs/`。不要写密码和密钥。
- **只装你信得过的包。** agent 会照着里面的话做，装之前先读一遍。

想分享通用的包，提一个 PR，在 `packs/` 下加一个文件夹。不要带公司名、内部地址和客户数据。
