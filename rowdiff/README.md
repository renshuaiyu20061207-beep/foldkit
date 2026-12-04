# RowDiff · 表格差异对比

![库存对比示例，黑色墨水数量由 8 变为 10](media/preview.png)

核对库存、报名名单或订单清单。将两版表按同一列唯一编号对齐，行序和列序都可以改变。

## 试用

1. 打开 `index.html` 查看库存示例。也可以分别选择 [原表](examples/before.csv) 和 [新表](examples/after.csv)，或从表格软件复制后粘贴。
2. 选择唯一标识列，例如「编号」，再点击「比较两张表」。
3. 选「新增」「修改」或「删除」查看字段明细。「下载差异 CSV」会导出全部差异。

| 示例行 | 核对结果 |
| --- | --- |
| A-102 黑色墨水 | 数量由 8 变为 10 |
| A-103 牛皮纸袋 | 已从新表移除 |
| A-105 文件夹 | 新增，数量为 6 |

## 命令行

进入本项目目录，无需安装依赖。

~~~sh
node cli.cjs examples/before.csv examples/after.csv 编号 > changes.csv
~~~

命令把 UTF-8 CSV 写到标准输出。输入错误写到标准错误并以非零状态退出。可对照[示例导出结果](examples/changes.csv)。

## 匹配与导出规则

- 支持 UTF-8 CSV、TSV、带 BOM 文件、CRLF、双引号转义和引号内换行。单个文件的浏览器导入上限为 4 MiB。
- 列名、行编号会去除首尾空白，编号始终按文本比较，因此 `001` 与 `1` 可同时存在。普通字段按原文逐字比较。
- 重名表头、空或重复的编号、列数不一致会给出提示。新增或移除整列时，该列会参与逐行比较。
- 导出为每个变动字段一条记录。「原值存在」「新值存在」区分空字符串和缺失值。对可能被电子表格当作公式的文本加前置单引号。
- 两张表都只存在于当前页面，刷新后重新载入示例。

## 展示与测试

用浏览器打开本项目的 `index.html`。在本项目目录运行 `node --test test/core.test.cjs` 验证计算结果，需 Node.js 22 或以上版本。

若使用独立源码包，解压后把含 `index.html` 的这层文件放在 GitHub 仓库根目录，在 **Settings → Pages** 选择 **Deploy from a branch**、实际分支和 **/(root)**。[GitHub Pages 配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
