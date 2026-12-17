# 商店信息

在开发者后台「商品详情」页填写。

## 基本信息

| 项目 | 内容 |
|---|---|
| 名称 | Post Views for X · 帖子浏览量（读取自 manifest） |
| 摘要 | 在 X 网页版帖子底部显示浏览量，点击可打开分析。非官方扩展，与 X Corp. 无关。（读取自 manifest） |
| 类别 | 社交网络 |
| 语言 | 中文（简体） |
| 交易者声明 | 非交易者（个人免费发布） |

## 详细描述（中文）

```text
在 X（Twitter）网页版的时间线上，把帖子的浏览量显示在点赞按钮旁边。

功能
• 时间线上直接显示浏览量，悬停可看完整数字
• 点击数字打开 X 自带的帖子分析
• 在同一标签页看过帖子详情后返回，时间线显示详情里的最新浏览量
• 只显示页面里已有的准确数字，没有数据就不显示，不会猜测
• 支持深色模式和窄屏

隐私
• 不读取账号信息、Cookie 或登录令牌
• 不发送任何网络请求，没有后台脚本
• 不申请任何权限，不使用浏览器存储
• 看过的详情数字只保存在当前页面内存中，刷新即清空

说明
• 数字在页面加载时读取，停留在时间线时不会自动刷新
• X 改版后，部分帖子可能暂时不显示数字
• 本扩展是非官方工具，与 X Corp. 无关，也未获得其认可
```

## 详细描述（English）

在后台添加英文语言后填写。

```text
Shows each post's view count next to the Like button on the X (Twitter) web timeline.

Features
• See view counts right on the timeline; hover for the exact number
• Click the count to open X's own post analytics
• Open a post and go back in the same tab, and the timeline shows the latest count from the post page
• Only shows exact numbers already on the page. No data, no number, no guessing
• Works in dark mode and narrow layouts

Privacy
• Does not read account details, cookies or login tokens
• Sends no network requests and has no background script
• Requests no permissions and uses no browser storage
• Counts seen on post pages stay in the current page's memory and are cleared on reload

Notes
• Counts are read when posts load and do not refresh while you stay on the timeline
• After X changes its site, some posts may temporarily show no count
• This is an unofficial extension, not affiliated with or endorsed by X Corp.
```

## 图片

由 `npm run store` 生成，在 [images](./images) 目录。

| 文件 | 用途 | 尺寸 |
|---|---|---|
| `screenshot-1-timeline.png` | 截图 1：时间线显示浏览量 | 1280×800 |
| `screenshot-2-dark.png` | 截图 2：深色模式与详情返回更新 | 1280×800 |
| `screenshot-3-privacy.png` | 截图 3：隐私承诺 | 1280×800 |
| `promo-small.png` | 小宣传图 | 440×280 |
| [`../extension/icons/128.png`](../extension/icons/128.png) | 商店图标 | 128×128 |

截图里的帖子和用户都是虚构的，浏览量由扩展本身在模拟页面上实时生成。
