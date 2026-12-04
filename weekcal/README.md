# WeekCal · 课表转日历

![第 2 周课表示例，整个学期共有 12 次课](media/preview.png)

把上课频率、时间与地点变成手机或电脑日历能导入的 ICS 文件。适合按教学周安排、常有单双周课的课表。

## 试用

1. 打开 `index.html`，先看看示例课表。要录入自己的学期，点击「新建空课表」并设置**第一周的周一**。
2. 填写课程名称、上课地点、星期、时间和周次。周次可以写作 `1-8,10,12`，再选择每周、单周或双周。
3. 在「日历预览」切换周次。时间有重叠时，页面会标出对应的课。核对后下载 ICS，并用日历应用的导入功能打开。

| 示例课程 | 规则 | 生成课次 |
| --- | --- | --- |
| 数据可视化 | 第 1–8 周，每周二 10:00–11:35 | 8 |
| 交互设计 | 第 1–8 周，双周四 14:00–15:35 | 4 |

示例第一周从 2026-09-07 开始。[下载示例日历](examples/semester.ics)

## 日期与兼容性

- 支持第 1–32 周。周次区间可混用和交叠，先去重，再筛选单双周。
- 所有输入都是北京时间（UTC+8）。导出时换算为 UTC 时间戳，其他时区的日历会按自己的显示时区呈现。
- 每次课生成单独的 `VEVENT`。同一课程、同一日期保留相同 UID。重新导入时如何处理重复事件取决于日历客户端。
- 文本会转义，行尾使用 CRLF，长行按 UTF-8 字节折行。格式依据 [iCalendar RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545)。
- 重叠检查只标记同一天时间相交的课，相邻的两节课可以首尾相接。节假日调课可通过拆分周次或导入后编辑单个事件处理。

## 展示与测试

用浏览器打开本项目的 `index.html`。在本项目目录运行 `node --test test/core.test.cjs` 验证计算结果，需 Node.js 22 或以上版本。

若使用独立源码包，解压后把含 `index.html` 的这层文件放在 GitHub 仓库根目录，在 **Settings → Pages** 选择 **Deploy from a branch**、实际分支和 **/(root)**。[GitHub Pages 配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
