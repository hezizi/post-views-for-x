// Renders the Chrome Web Store screenshots and promo tile.
// Posts and users are fictional; view counts are inserted by the extension itself.
import { chromium } from 'playwright-core';
import { dirname, resolve } from 'node:path';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ext = resolve(root, 'extension');
const out = resolve(root, 'store/images');
const icon = readFileSync(resolve(root, 'icon.svg'), 'utf8');
mkdirSync(out, { recursive: true });

const posts = [
  { id: '2000000000000000101', name: '林舟', handle: 'linzhou', time: '2小时', color: '#4f8cc9',
    text: '周末去山里走了一圈，秋天的颜色比照片里好看。', counts: [12, 26, 189], views: 12846 },
  { id: '2000000000000000102', name: '阿乔做设计', handle: 'qiao_design', time: '5小时', color: '#d9825b',
    text: '分享一个小技巧：做图标时先在 24×24 的网格上画，再放大检查细节。', counts: [48, 131, 1024], views: 86213 },
  { id: '2000000000000000103', name: '晚风读书', handle: 'wanfeng_reads', time: '1天', color: '#6a9f6e',
    text: '今天读完一本讲城市历史的书，最喜欢介绍老街名字由来的那一章。', counts: [3, 5, 47], views: 2391 }
];

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICONS = {
  reply: 'M4 12a8 7 0 1 1 4 6l-4 2 1-4a7 7 0 0 1-1-4z',
  retweet: 'M3 8l4-4 4 4M7 5v10a3 3 0 0 0 3 3h4M21 16l-4 4-4-4M17 19V9a3 3 0 0 0-3-3h-4',
  like: 'M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  share: 'M4 14v6h16v-6M12 15V3M7 8l5-5 5 5'
};

function article(p) {
  const [replies, reposts, likes] = p.counts;
  const button = (type, n) => `<div><button data-testid="${type}">${svg(ICONS[type])}<span>${n.toLocaleString('en')}</span></button></div>`;
  return `<article data-testid="tweet" id="p${p.id}">
    <div class="avatar" style="background:${p.color}">${p.name[0]}</div>
    <header><b>${p.name}</b> <span>@${p.handle} · <a href="/${p.handle}/status/${p.id}"><time>${p.time}</time></a></span></header>
    <p>${p.text}</p>
    <div role="group" aria-label="${replies} replies, ${reposts} reposts, ${likes} likes, ${p.views} views">
      ${button('reply', replies)}${button('retweet', reposts)}${button('like', likes)}
      <div class="tools"><button aria-label="Bookmark">${svg(ICONS.bookmark)}</button><button aria-label="Share">${svg(ICONS.share)}</button></div>
    </div></article>`;
}

const base = `
* { box-sizing: border-box }
body { margin: 0; overflow: hidden; font-family: -apple-system, "PingFang SC", "Helvetica Neue", Arial, sans-serif }
.slide { width: 1280px; height: 800px; display: flex; align-items: center; gap: 56px; padding: 0 64px }
.copy { width: 380px; flex: none }
.copy .logo { width: 72px; height: 72px; margin-bottom: 32px }
.copy .logo svg { width: 100%; height: 100% }
h1 { font-size: 46px; line-height: 1.25; margin: 0 0 20px; letter-spacing: -0.5px }
.copy p { font-size: 22px; line-height: 1.6; margin: 0 }
.feed { width: 600px; flex: none; border-radius: 24px; overflow: hidden; zoom: 1.15 }
article { position: relative; padding: 16px 20px 14px 80px }
article + article { border-top: 1px solid var(--line) }
.avatar { position: absolute; left: 20px; top: 16px; width: 44px; height: 44px; border-radius: 50%;
  color: #fff; font-size: 19px; font-weight: 600; display: grid; place-items: center }
header { font-size: 15px } header span, header a { color: var(--muted); text-decoration: none }
article p { font-size: 15px; line-height: 1.5; margin: 4px 0 0 }
[role=group] { display: flex; align-items: center; height: 20px; margin-top: 12px; color: var(--muted) }
[role=group] > div:not(.tools) { flex: 1 1 0%; min-width: 0 }
.tools { display: flex; gap: 14px }
button { background: none; color: inherit; border: 0; padding: 0; display: inline-flex; align-items: center;
  gap: 4px; font: 13px/20px inherit; font-family: inherit }
button svg { width: 18px; height: 18px }
.tip { position: fixed; transform: translateX(-50%); padding: 6px 10px; border-radius: 6px; font-size: 13px;
  background: #0f1419; color: #fff; white-space: nowrap }`;

const light = `body { background: #eaf0f5; color: #0f1419; --muted: #536471; --line: #eff3f4 }
.feed { background: #fff; box-shadow: 0 12px 40px rgb(15 20 25 / 10%) } .copy p { color: #536471 }`;
const dark = `body { color: #e7e9ea; --muted: #71767b; --line: #2f3336 }
.feed { background: #000; border: 1px solid #2f3336 } .copy p { color: #8b98a5 } .tip { background: #e7e9ea; color: #0f1419 }`;

function page({ css, title, text, feed = true, bodyStyle = '' }) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${base}${css}</style>
  <body style="${bodyStyle}"><main class="slide">
    <div class="copy"><div class="logo">${icon}</div><h1>${title}</h1><p>${text}</p></div>
    ${feed ? `<div class="feed">${posts.map(article).join('')}</div>` : ''}
  </main></body></html>`;
}

const privacy = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${base}${light}
.card { width: 690px; flex: none; background: #fff; border-radius: 24px; padding: 40px 48px;
  box-shadow: 0 12px 40px rgb(15 20 25 / 10%) }
.card li { list-style: none; display: flex; gap: 18px; align-items: center; font-size: 24px; padding: 20px 0 }
.card li + li { border-top: 1px solid #eff3f4 }
.card ul { margin: 0; padding: 0 }
.card i { flex: none; width: 36px; height: 36px; border-radius: 50%; background: #e8f5fe; color: #1d9bf0;
  display: grid; place-items: center; font-style: normal; font-size: 20px; font-weight: 700 }
</style><body><main class="slide">
  <div class="copy"><div class="logo">${icon}</div><h1>只显示，<br>不收集</h1>
    <p>数字只在你的浏览器里读取和显示，不会离开这台设备。</p></div>
  <div class="card"><ul>
    <li><i>✓</i>不读取账号信息、Cookie 或登录令牌</li>
    <li><i>✓</i>不发送任何网络请求</li>
    <li><i>✓</i>不申请任何权限，没有后台脚本</li>
    <li><i>✓</i>不使用浏览器存储，刷新页面即清空</li>
  </ul></div>
</main></body></html>`;

const promo = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
body { margin: 0; width: 440px; height: 280px; overflow: hidden; background: #101820; color: #fff;
  font-family: -apple-system, "PingFang SC", "Helvetica Neue", Arial, sans-serif;
  display: flex; flex-direction: column; justify-content: center; padding: 0 40px; box-sizing: border-box }
.logo { width: 64px; height: 64px; margin-bottom: 22px } .logo svg { width: 100%; height: 100% }
h1 { font-size: 32px; margin: 0 0 10px; letter-spacing: -0.3px } p { font-size: 18px; margin: 0; color: #9fb0c0 }
</style><body><div class="logo">${icon}</div><h1>Post Views for X</h1><p>在时间线上直接看到帖子浏览量</p></body></html>`;

const shots = [
  { file: 'screenshot-1-timeline.png', hover: posts[0].id,
    html: page({ css: light, title: '时间线上<br>直接看浏览量', text: '浏览量显示在点赞旁边。悬停看完整数字，点击打开 X 自带的分析。' }) },
  { file: 'screenshot-2-dark.png', hover: posts[1].id,
    html: page({ css: dark, bodyStyle: 'background-color: rgb(0, 0, 0)', title: '看过详情，<br>返回就更新',
      text: '在同一标签页打开详情再返回，时间线显示最新的数字。支持深色模式。' }) },
  { file: 'screenshot-3-privacy.png', html: privacy },
  { file: 'promo-small.png', html: promo, size: { width: 440, height: 280 } }
];

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  headless: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`]
});
let html = '';
await context.route('**/*', route => route.request().isNavigationRequest()
  ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
  : route.abort());

for (const shot of shots) {
  html = shot.html;
  const tab = await context.newPage();
  await tab.setViewportSize(shot.size ?? { width: 1280, height: 800 });
  await tab.goto('https://x.com/home');
  if (shot.html.includes('data-testid="tweet"')) {
    await tab.locator('.xpv-link').nth(posts.length - 1).waitFor();
  }
  if (shot.hover) {
    const link = tab.locator(`#p${shot.hover} .xpv-link`);
    await link.hover();
    // The native title tooltip is not captured in screenshots, so draw the same text.
    await link.evaluate(el => {
      const box = el.getBoundingClientRect();
      const tip = document.createElement('div');
      tip.className = 'tip';
      tip.textContent = el.getAttribute('aria-label');
      tip.style.left = box.left + box.width / 2 + 'px';
      tip.style.top = box.bottom + 12 + 'px';
      document.body.append(tip);
    });
  }
  await tab.waitForTimeout(200);
  await tab.screenshot({ path: resolve(out, shot.file) });
  await tab.close();
  console.log('store/images/' + shot.file);
}
await context.close();
