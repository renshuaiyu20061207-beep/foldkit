# 折页工具箱 · Foldkit

[在线试用折页工具箱](https://renshuaiyu20061207-beep.github.io/foldkit/)

![三个工具的实际示例输出：一行库存修改、十二次课、两笔结算转账](assets/showcase.png)

三款能离线使用的中文小工具。下载并解压，直接用浏览器打开 `index.html`。首页的工作单可以切换示例，三个工具都可以编辑数据并导出结果。

| 项目 | 适合做什么 | 可以带走什么 |
| --- | --- | --- |
| [RowDiff · 表格差异对比](rowdiff/README.md) | 两版库存或名单行序不同，按唯一编号逐格对比 | 带原值、新值及存在标记的 CSV，另附命令行 |
| [WeekCal · 课表转日历](weekcal/README.md) | 把单双周、跨周区间和教室排进一个学期，查看时间重叠 | 每次课一条事件的 ICS 日历 |
| [SplitTab · 多人分账](splittab/README.md) | 一趟旅行有不同垫付人，每笔又有不同的人参加 | 谁转给谁、每人的账目和逐笔分摊明细 |

## 用一分钟试一遍

- **对表**　打开 RowDiff。示例的黑色墨水从 8 变为 10，另外有一行新增和一行删除。改动右侧表格后，重新比较即可查看新的结果。
- **排课**　打开 WeekCal，切到第 2 周。每周二的数据可视化与双周四的交互设计都在本周出现。整个示例学期会生成 12 次课。
- **分账**　打开 SplitTab。三人的总开销为 ¥195.00，小川转给小林 ¥40.00，阿禾转给小林 ¥25.00。试着编辑「返程打车」的参与人，右侧结算单会更新。

## 作为 GitHub 作品展示

将解压后包含 `index.html`、`assets/` 和三个工具目录的这一层放在仓库根目录。打开仓库的 **Settings → Pages**，选择 **Deploy from a branch**，再选实际使用的分支和 **/(root)** 后保存。发布成功后，把 Pages 显示的地址填入仓库的 **About → Website**，访客便可从仓库首页打开演示。[GitHub Pages 发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

也可以把三个项目分别放进自己的仓库。运行下面的打包命令，`dist/standalone/` 下的每个目录都是独立仓库的完整内容，含本地页面、中文说明、示例、测试与 GitHub Actions 配置。

## 开发与验证

浏览器使用原生 HTML、CSS、JavaScript，无需安装包。开发脚本使用 Node.js 22 或以上版本，以下命令在仓库根目录运行。

~~~sh
npm test
npm run bundle
~~~

打包会生成可直接带走的单文件 `dist/foldkit-demo.html`，以及 `dist/standalone/rowdiff/`、`dist/standalone/weekcal/`、`dist/standalone/splittab/`。打包只读取项目自带示例与源码，不会读取浏览器草稿。

每个工具的 `core.js` 实现计算规则，`ui.js` 连接输入、结果与下载。浏览器和 Node.js 测试使用同一份核心逻辑，RowDiff 的命令行也复用该实现。测试覆盖行列换序、中文日历折行和跨日时区换算，并用 250 组可重现的账本检查分摊守恒。

## 数据保存

表格对比只保存在当前页面。课表和账本在浏览器允许时保存到当前页面的本机存储。清理浏览器数据、更换浏览器或移动本地文件可能使旧草稿无法恢复。需要留存时，可以下载对应结果。
