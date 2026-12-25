# Examples / 示例

Acme is a made-up company. Nothing here describes a real one. / Acme 是虚构的公司。

| Folder | What it shows | 说明 |
|---|---|---|
| [`dot-owlox/`](dot-owlox) | A filled-in `~/.owlox`: personal settings and a company pack | 填好的 `~/.owlox`：个人设置和公司扩展包 |
| [`shop/`](shop) | A small project ready for agents: gate, agent interface, knowledge base | 一个准备好的小项目：门禁、工作接口、知识库 |

## Try it / 试一试

```bash
cp -R ~/owlox/examples/shop ~/owlox-shop && cd ~/owlox-shop
git init && git add -A && git commit -m "Start"
claude
```

```
/owlox:team Add CSV export for orders
```

The knowledge base holds two rules that the request does not mention. A good run finds them, puts them in the plan and tests them.

知识库里有两条需求没提到的规则。跑得好的话，Claude 会自己找到，写进方案并要求测试。

## Where things go / 东西放哪

| | Public / 可公开 | Private / 不公开 |
|---|---|---|
| Your habits and models / 个人习惯和模型 | | `~/.owlox/team.md` |
| Company rules / 公司规范 | | `~/.owlox/packs/<company>/`, in a private repository / 用私有仓库管理 |
| Company skills / 公司 skill | | Your skill folders; the pack only names them / 放 skill 目录，扩展包里只写名字 |
| Public skills / 公共 skill | Install from the source and link to it / 从原仓库安装，写上来源 | |
| Project facts / 项目知识 | | The project's own repository / 项目自己的仓库 |
