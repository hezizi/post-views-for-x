<div align="right">

[简体中文](./README.md) | **English**

</div>

# Post Views for X · v1.3.0

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview-dark.png">
  <img src="./docs/preview.png" width="100%" alt="The same X post before and after installing, shown in the Chinese interface. After installing, the view count appears next to the like button, and hovering over it shows the exact number, 12,846.">
</picture>

A Chrome extension that shows view counts at the bottom of posts on X (Twitter) for the web. Unofficial, and not affiliated with X.

## Features

- Shows the view count next to the like button on timeline posts; hover to see the exact number
- Click the number to open X's own analytics dialog
- After you open a post and come back in the same tab, the timeline shows the latest view count from the post page
- Only shows exact numbers already present on the page; if there's no data, nothing is shown

## Installation

Requires Chrome 111 or later.

1. Download the package whose name starts with `post-views-for-x-` from [Releases](https://github.com/hezizi/post-views-for-x/releases/latest) and unzip it
2. Open `chrome://extensions` and turn on **Developer mode**
3. Click **Load unpacked** and select the folder that directly contains `manifest.json`. If you're installing from source, select the [`extension`](./extension) folder
4. Refresh the X page

To update, replace the old folder with the new files, click **Reload** on the extensions page, then refresh the X page. Extensions loaded manually don't update automatically.

## Privacy and security

- Doesn't read account information, cookies or login tokens, doesn't use browser storage, and doesn't link to any account
- Makes no network requests, has no background script, and requests no permissions
- Counts seen on post pages are kept only in the current page's memory and are cleared on refresh

## Account risk

The extension doesn't automate anything, scrape data or send requests; it only displays one extra number locally. Still, X can detect that the page has been modified, and its policies may change, so it can't be guaranteed to be risk-free.

## Known limitations

- Relies on X's page structure; after a redesign, some posts may not show a count
- When reading counts from page text, only Chinese and English formats are recognized
- Doesn't sync across tabs. Only supports X on the web in Chrome, not the X app

## Development

Requires Node.js 22 or later.

```sh
npm ci
npx playwright-core install chromium
npm test
npm run package
```

Tests use mock pages and data, never a real account, and check that the extension sends no network requests. The package is written to `post-views-for-x.zip`.

## Support

If you find this little tool handy, feel free to buy me a coffee ☕

Donations are entirely optional; every feature is free to use.

| WeChat Pay | Alipay |
| :---: | :---: |
| [<img src="./docs/donate/wechat-pay.jpg" width="262" alt="WeChat Pay donation QR code">](./docs/donate/wechat-pay.jpg) | [<img src="./docs/donate/alipay.jpg" width="237" alt="Alipay donation QR code">](./docs/donate/alipay.jpg) |
