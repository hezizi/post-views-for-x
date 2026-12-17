<div align="right">

**简体中文** | [English](./README.en.md)

</div>

# Post Views for X · v1.3.0

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview-dark.png">
  <img src="./docs/preview.png" width="100%" alt="同一条 X 帖子安装前后对比。安装后，点赞按钮旁显示 1.2 万次浏览，悬停可见完整数字 12,846。">
</picture>

在 X（Twitter）网页版的帖子底部显示浏览量的 Chrome 扩展，非官方工具，与 X 无关。

## 功能

- 在时间线帖子的点赞按钮旁显示浏览量，悬停可看完整数字
- 点击数字打开 X 自带的分析弹窗
- 在同一标签页看过帖子详情后返回，时间线显示详情里的最新浏览量
- 只显示页面里已有的准确数字，没有数据就不显示

## 安装

需要 Chrome 111 或更高版本。

1. 从 [Releases](https://github.com/hezizi/post-views-for-x/releases/latest) 下载以 `post-views-for-x-` 开头的安装包并解压
2. 打开 `chrome://extensions`，开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择直接包含 `manifest.json` 的文件夹。使用源码安装时，选择 [`extension`](./extension) 文件夹
4. 刷新 X 页面

更新时，覆盖原文件夹后在扩展页点「重新加载」，再刷新 X 页面。手动加载的扩展不会自动更新。

## 隐私与安全

- 不读取账号信息、Cookie 或登录令牌，不使用浏览器存储，不绑定账号
- 不发送任何网络请求，没有后台脚本，也没有申请任何权限
- 看过的详情数字只存在当前页面内存中，刷新后清空

## 账号风险

扩展不做自动化操作，不抓取数据，也不发请求，只是在本地多显示一个数字，X 可以检测到页面被修改，且政策可能变化，无法保证没有风险。

## 已知限制

- 依赖 X 的页面结构，X 改版后可能有帖子不显示数字
- 从页面文字读取数字只认中英文写法
- 不跨标签页同步。只支持在 Chrome 中打开的 X 网页版，不支持 X 的 App

## 开发

需要 Node.js 22 或更高版本。

```sh
npm ci
npx playwright-core install chromium
npm test
npm run package
```

测试使用模拟页面和数据，不涉及真实账号，会检查扩展没有发出网络请求。打包结果为 `post-views-for-x.zip`。

## 打赏

如果这个小工具用着顺手，欢迎请我喝杯咖啡 ☕

自愿打赏，所有功能都可以免费使用。

| 微信支付 | 支付宝 |
| :---: | :---: |
| [<img src="./docs/donate/wechat-pay.jpg" width="262" alt="微信支付打赏二维码">](./docs/donate/wechat-pay.jpg) | [<img src="./docs/donate/alipay.jpg" width="237" alt="支付宝打赏二维码">](./docs/donate/alipay.jpg) |