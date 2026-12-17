import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const path = resolve('extension');
const id = '2000000000000000051';
const reply = '2000000000000000052';
const other = '2000000000000000053';
const requests = [];
const errors = [];
let context;

const pageHTML = `<!doctype html>
<html lang="zh-CN"><meta charset="UTF-8">
<style>
* {box-sizing:border-box}
body{font-family:system-ui;margin:0}
article{margin:auto;padding:16px 16px 14px 64px;max-width:600px;border-bottom:1px solid #eff3f4}
a{text-decoration:none;color:#536471}
[role=group]{display:flex;justify-content:space-between;align-items:center;height:20px;margin-top:16px;color:#536471}
[role=group]>div:not(:last-child){flex:1 1 0%;min-width:0}
button{background:none;color:inherit;border:0;display:inline-flex;align-items:center;gap:4px;padding:0 6px;cursor:pointer}
h3{font-size:15px;margin:0}
time{font-weight:400}
svg{width:18px;height:18px}
</style><body><main></main></body></html>`;

function article(postId, { modern = false, native = false, text = '这里是一条测试帖子。' } = {}) {
  const like = modern ? 'data-engagement-action="like"' : '';
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${d}"/></svg>`;
  return `<article data-testid="tweet" id="p${postId}">
    <h3>林舟 <a href="/demo/status/${postId}"><time>· 2 分钟</time></a></h3>
    <p>${text}</p>
    <div role="group" aria-label="3 Replies, 7 Reposts, 18 Likes">
      <div><button data-testid="reply">${icon('M6 18H10L6 22V18Q2 16 2 11C2 0 22 0 22 11Q22 19 13 19H10')}3</button></div>
      <div><button data-testid="retweet">${icon('M2 8L6 4L10 8M6 5V16Q6 19 9 19H13M22 16L18 20L14 16M18 19V8Q18 5 15 5H11')}7</button></div>
      <div ${like}><button ${modern ? '' : 'data-testid="like"'}>${icon('M12 21 C-9 7 8 -2 12 6 C16 -2 33 7 12 21Z')}18</button></div>
      ${native ? `<a href="/demo/status/${postId}/analytics">123 Views</a>` : ''}
      <div class="tools"><button aria-label="Grok">${icon('M3 21L21 3M6 16A8 8 0 1 1 8 18')}</button><button aria-label="Bookmark">${icon('M5 3H19V21L12 16L5 21Z')}</button><button aria-label="Share">${icon('M3 14V20H21V14M12 15V2M6 8L12 2L18 8')}</button></div>
    </div></article>`;
}

async function openPage(t, body, pathname = '/home') {
  const page = await context.newPage();
  t.after(() => page.close());
  page.setDefaultTimeout(3500);
  page.on('pageerror', error => errors.push(error));
  await page.goto('https://x.com' + pathname);
  await page.locator('main').evaluate((main, html) => main.innerHTML = html, body);
  return page;
}

async function loadRows(page, ...rows) {
  await page.evaluate(rows => {
    for (const [id, count] of rows) {
      document.querySelector('#p' + id + ' [role=group]').setAttribute('aria-label', '18 likes, ' + count + ' views');
    }
  }, rows);
}

async function openDetail(page, postId, html) {
  await page.evaluate(({ postId, html }) => {
    const link = document.querySelector('#p' + postId + ' time').parentElement;
    link.onclick = e => {
      e.preventDefault();
      history.pushState(null, '', link.href);
      if (html) document.querySelector('main').innerHTML = html;
    };
  }, { postId, html });
  await page.locator('#p' + postId + ' time').first().click();
  await page.waitForURL('**/status/' + postId);
}

async function expectCount(page, postId, label) {
  const counter = page.locator('#p' + postId + ' .xpv-link');
  await page.locator(`#p${postId} .xpv-link[aria-label="${label} 次浏览"]`).waitFor();
  assert.equal(await counter.count(), 1);
  assert.equal(await counter.getAttribute('aria-label'), label + ' 次浏览');
}

before(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`]
  });
  await context.route('**/*', async route => {
    if (route.request().isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: pageHTML });
    requests.push(route.request().url());
    await route.abort();
  });
});

after(async () => {
  await context?.close();
  assert.deepEqual(requests, [], 'no extra requests from the extension');
  assert.deepEqual(errors, [], 'no uncaught browser errors');
});

test('the extension has no timer, request hooks, account access or storage', () => {
  const manifest = JSON.parse(readFileSync(resolve(path, 'manifest.json')));
  assert.equal(manifest.background, undefined);
  assert.equal(manifest.permissions, undefined);
  assert.deepEqual(manifest.content_scripts[0].js, ['views.js']);
  const source = readFileSync(resolve(path, 'views.js'), 'utf8');
  assert.doesNotMatch(source, /setInterval|setTimeout|requestAnimationFrame|fetch|XMLHttpRequest|WebSocket|sendBeacon|BroadcastChannel|postMessage|cookie|localStorage|sessionStorage|indexedDB|chrome\./i);
});

test('read only existing values, including zero, without duplicating X’s own controls', async t => {
  const page = await openPage(t, article(id) + article(reply) + article(other) + article('42', { native: true }));
  await loadRows(page, [id, 12638], [reply, 0], [other, '2.4K'], ['42', 123]);
  await expectCount(page, id, '12,638');
  await expectCount(page, reply, '0');
  assert.equal(await page.locator('.xpv-link').count(), 2);
  assert.equal(await page.locator('#p' + id + ' .xpv-link').innerText(), '1.2万');
  assert.equal(await page.locator('a[href$="/analytics"]:not(.xpv-link)').count(), 1);
  assert.equal(await page.locator('#p' + id + ' [aria-label=Grok]').count(), 1);
});

test('idle timeline never polls React and does not replace a displayed count on unrelated changes', async t => {
  const page = await openPage(t, article(id, { modern: true }));
  await page.evaluate(() => {
    const like = document.querySelector('[data-engagement-action=like]');
    window.reads = 0;
    window.value = '90';
    const tweet = { views: { get count() { window.reads++; return window.value; } } };
    like.__reactFiber$test = { memoizedProps: { tweet } };
    like.setAttribute('aria-label', 'Like');
  });
  await expectCount(page, id, '90');
  const reads = await page.evaluate(() => {
    window.value = '301';
    document.querySelector('p').textContent = 'changed';
    return window.reads;
  });
  await page.waitForTimeout(1300);
  assert.equal(await page.evaluate(() => window.reads), reads);
  await expectCount(page, id, '90');
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
});

test('297 on timeline, 315 in detail, then Back restores 315 even on a recreated stale card', async t => {
  const feed = article(id) + article(reply);
  const page = await openPage(t, feed);
  await loadRows(page, [id, 297], [reply, 33]);
  await expectCount(page, id, '297');
  const detail = article(id, { text: '<span data-testid="tweetText">12345 views</span><a href="/demo/status/' + id + '/analytics"><span>300</span> Views</a>' });
  await openDetail(page, id, detail + article(reply));
  assert.equal(await page.locator('.xpv-link').count(), 0);
  await page.locator('p a span').evaluate(el => el.firstChild.data = '315');
  await page.goBack();
  await page.locator('main').evaluate((el, html) => el.innerHTML = html, feed);
  await loadRows(page, [id, 297], [reply, 33]);
  await expectCount(page, id, '315');
  await expectCount(page, reply, '33');
  await page.reload();
  await page.locator('main').evaluate((el, html) => el.innerHTML = html, feed);
  await loadRows(page, [id, 297]);
  await expectCount(page, id, '297');
});

test('same mounted timeline, multiple visits and downward correction use the latest detail only', async t => {
  const page = await openPage(t, article(id) + article(reply));
  await loadRows(page, [id, 12], [reply, 32]);
  await expectCount(page, id, '12');
  for (const count of ['1,254', '1,249', '0']) {
    await openDetail(page, id);
    await page.locator('#p' + id + ' .xpv-link').waitFor({ state: 'detached' });
    await page.locator('#p' + id + ' p').evaluate((el, value) => {
      el.innerHTML = '<button><span>' + value + '</span><span> 次查看</span></button>';
    }, count);
    await page.goBack();
    await page.locator('#p' + id + ' p button').evaluate(el => el.remove());
    await expectCount(page, id, count);
    await expectCount(page, reply, '32');
  }
});

test('detail without a visible timeline value can supply it on return, ignoring quotes and text', async t => {
  const page = await openPage(t, article(id));
  assert.equal(await page.locator('.xpv-link').count(), 0);
  await openDetail(page, id);
  await page.locator('p').evaluate((el, nested) => {
    el.innerHTML = '<span data-testid="tweetText"><button>234 views</button></span>' + nested +
      '<div data-testid="viewCount">1,205</div>';
  }, article(other, { native: true }));
  await page.goBack();
  await expectCount(page, id, '1,205');
});

test('detail in a different tab does not affect this tab', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 12]);
  await expectCount(page, id, '12');
  const detail = await openPage(t, article(id, { text: '<button>15 Views</button>' }) + article(reply), '/demo/status/' + id);
  await loadRows(detail, [id, 15], [reply, 5]);
  await expectCount(detail, reply, '5');
  await page.bringToFront();
  await expectCount(page, id, '12');
});

test('stale timeline behind detail cannot overwrite the native detail number', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 127]);
  await expectCount(page, id, '127');
  await openDetail(page, id);
  await page.locator('main').evaluate((main, html) => main.insertAdjacentHTML('beforeend', html),
    article(id, { text: '<div role="button" aria-label="138 views"></div>' }).replace('id="p' + id + '"', 'id="detail"'));
  await loadRows(page, [id, 129]);
  await page.locator('#detail').evaluate(el => el.remove());
  await page.goBack();
  await expectCount(page, id, '138');
});

test('the native Views label can unmount before the old card returns', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 297]);
  await expectCount(page, id, '297');
  await openDetail(page, id);
  await page.locator('h3').evaluate(el => {
    el.insertAdjacentHTML('beforeend', '<span> · 2,045 Views</span>');
  });
  await page.locator('h3 span').evaluate(el => el.remove());
  await page.goBack();
  await expectCount(page, id, '2,045');
});

test('same row can change in React only between entering detail and going back', async t => {
  const page = await openPage(t, article(id));
  await page.locator('[data-testid=like]').evaluate(el => {
    el.__reactFiber$test = { memoizedProps: { tweet: { views: { count: 10 } } } };
    el.setAttribute('aria-label', 'Like');
  });
  await expectCount(page, id, '10');
  await openDetail(page, id);
  await page.locator('[data-testid=like]').evaluate(el => {
    el.__reactFiber$test.memoizedProps.tweet.views.count = 19;
  });
  await page.goBack();
  await expectCount(page, id, '19');
  await page.locator('main').evaluate((main, html) => main.innerHTML = html, article(id));
  await loadRows(page, [id, 10]);
  await expectCount(page, id, '19');
});

test('a reused row loses its old value and gains only the matching new post’s value', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 180]);
  await expectCount(page, id, '180');
  await page.locator('article').evaluate((el, next) => {
    el.querySelector('time').parentElement.href = '/demo/status/' + next;
    el.querySelector('[role=group]').removeAttribute('aria-label');
  }, other);
  await page.locator('.xpv-link').waitFor({ state: 'detached' });
  await loadRows(page, [id, 899]);
  await expectCount(page, id, '899');
  assert.equal(await page.locator('.xpv-link').getAttribute('href'), '/demo/status/' + other + '/analytics');
});

test('server-rendered action rows, nested quotes, native icons and accessible labels', async t => {
  const page = await openPage(t, `
    <div data-navigation-stop><article id="p${id}">
      <a href="/demo/status/${id}" id="outer-time">Dec 17</a>
      <article><a href="/quoted/status/${reply}" id="quote-time">Dec 15</a></article>
      <div role="group" aria-label="10 replies, 1189832 views">
        <div data-engagement-action="like"><button>12</button></div>
        <div data-engagement-action="generic"><button><svg><use href="#icon-bar-chart"></use></svg></button></div>
        <div><button>Grok</button></div>
      </div>
    </article></div>`);
  const row = page.locator('[role=group]');
  await page.waitForTimeout(150);
  assert.equal(await row.locator('.xpv-link').count(), 0);
  await row.locator('[data-engagement-action=generic]').evaluate(el => el.remove());
  await expectCount(page, id, '1,189,832');
  assert.equal(await row.locator('.xpv-link').getAttribute('href'), '/demo/status/' + id + '/analytics');
  await row.evaluate(el => el.setAttribute('aria-label', '10 条回复、1189839 次浏览'));
  await expectCount(page, id, '1,189,832');
});

test('compact labels stay separate from adjacent buttons in a narrow or wide feed', async t => {
  const page = await openPage(t, article(id, { modern: true }));
  await loadRows(page, [id, 12485870]);
  await expectCount(page, id, '12,485,870');
  await page.locator('html').evaluate(el => el.lang = 'en');
  await page.locator('.xpv-link[aria-label="12,485,870 views"]').waitFor();
  assert.equal(await page.locator('.xpv-link').textContent(), '12.4M');
  for (const width of [600, 390, 360]) {
    await page.setViewportSize({ width, height: 550 });
    const bounds = await page.locator('[role=group]').evaluate(row => {
      const slot = row.querySelector('.xpv-slot');
      const target = slot.querySelector('a').getBoundingClientRect();
      const before = slot.previousElementSibling.querySelector('button').getBoundingClientRect();
      const after = slot.nextElementSibling.getBoundingClientRect();
      return [before.right, target.left, target.right, after.left];
    });
    const [left, x, right, next] = bounds;
    assert.ok(left <= x && right <= next, width + 'px · ' + bounds);
  }
});

test('icon and digits share a centerline and a symmetric hover target', async t => {
  const page = await openPage(t, article(id, { modern: true }) + article(reply, { modern: true }));
  await loadRows(page, [id, 297], [reply, 27100]);
  await expectCount(page, id, '297');
  await expectCount(page, reply, '27,100');
  for (const postId of [id, reply]) {
    const link = page.locator('#p' + postId + ' .xpv-link');
    const [dy, dx] = await link.evaluate(el => {
      const icon = el.firstElementChild.getBoundingClientRect();
      const text = el.lastElementChild.getBoundingClientRect();
      const target = el.getBoundingClientRect();
      return [
        Math.abs(icon.top + icon.height / 2 - text.top - text.height / 2),
        Math.abs((icon.left + text.right) / 2 - target.left - target.width / 2)
      ];
    });
    assert.ok(dy < 0.5 && dx < 0.5, 'vertical and horizontal offsets: ' + [dy, dx]);
  }
});

test('a recycled timestamp never borrows a previous React post or its quoted count', async t => {
  const page = await openPage(t, article(id, { modern: true }));
  const like = page.locator('[data-engagement-action=like]');
  await like.evaluate((el, postId) => {
    el.setAttribute('aria-label', 'Like');
    el.__reactFiber$test = {
      memoizedProps: { tweet: { __id: btoa('Tweet:' + postId), views: { count: '1702' } } }
    };
  }, id);
  await expectCount(page, id, '1,702');
  await page.locator('time').evaluate((el, next) => el.parentElement.href = '/demo/status/' + next, other);
  await page.locator('.xpv-link').waitFor({ state: 'detached' });
  await like.evaluate((el, next) => {
    el.__reactFiber$test.memoizedProps.tweet = { rest_id: next, view_count_info: { count: 31 } };
    el.setAttribute('aria-label', 'Unlike');
  }, other);
  await expectCount(page, id, '31');
});

test('read detail component once more on exit without polling', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 70]);
  await expectCount(page, id, '70');
  await openDetail(page, id, article(id, { modern: true }));
  await page.locator('[data-engagement-action=like]').evaluate((el, postId) => {
    el.__reactFiber$test = { memoizedProps: { isFocal: true, tweet: { rest_id: postId, views: { count: 75 } } } };
    el.setAttribute('aria-label', 'Like');
  }, id);
  await page.locator('[data-engagement-action=like]').evaluate(el => {
    el.__reactFiber$test.memoizedProps.tweet.views.count = 83;
  });
  await page.goBack();
  await page.locator('main').evaluate((el, html) => el.innerHTML = html, article(id));
  await loadRows(page, [id, 70]);
  await expectCount(page, id, '83');
});

test('icon and keyboard use X’s modal router, leaving the feed and scroll position intact', async t => {
  const page = await openPage(t, '<div style="height:1100px"></div>' +
    article(id, { modern: true }) + article(reply, { modern: true }) +
    '<div style="height:1300px"></div>', '/search?q=demo');
  await page.evaluate(() => {
    scrollTo(0, 900);
    const dialog = document.body.appendChild(document.createElement('dialog'));
    window.routes = [];
    const router = {
      buildLocation({ to }) { return { pathname: to }; },
      async navigate(options) {
        window.routes.push(options);
        dialog.textContent = options.to;
        history.pushState(null, '', options.to);
        if (options.resetScroll !== false) scrollTo(0, 0);
        dialog.showModal();
      }
    };
    dialog.onclose = () => history.back();
    const root = { memoizedProps: { router } };
    for (const row of document.querySelectorAll('[role=group]')) {
      // The router provider is above the action bar and article components.
      row.__reactFiber$test = { return: { return: root } };
      row.closest('article').onclick = () => { window.openedArticle = true; };
    }
  });
  await loadRows(page, [id, 123], [reply, 456]);
  await expectCount(page, id, '123');
  await expectCount(page, reply, '456');
  const dialog = page.locator('dialog');
  for (const postId of [id, reply]) {
    const link = page.locator('#p' + postId + ' .xpv-link');
    const path = '/demo/status/' + postId + '/analytics';
    assert.equal(await link.getAttribute('href'), path);
    assert.equal(await link.getAttribute('aria-haspopup'), 'dialog');
    if (postId === id) await link.locator('svg').click();
    else await link.press('Enter');
    await dialog.waitFor();
    assert.equal(await dialog.textContent(), path);
    assert.equal(await page.evaluate(() => window.openedArticle), undefined);
    assert.equal(await page.evaluate(() => scrollY), 900);
    await page.keyboard.press('Escape');
    await page.waitForURL('**/search?q=demo');
    assert.equal(await page.evaluate(() => scrollY), 900);
    await expectCount(page, id, '123');
  }
  assert.equal(await page.evaluate(() => window.routes.length), 2);
});

test('classic X uses history.push for the current row without clicking the timestamp', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 100]);
  await expectCount(page, id, '100');
  const href = '/demo/status/' + reply + '/analytics';
  await page.evaluate(next => {
    const button = document.querySelector('[data-testid=like]');
    const history = { listen() {}, push(path) { window.analyticsPath = path; } };
    button.__reactFiber$test = { return: { memoizedProps: { value: { history } } } };
    const link = document.querySelector('time').parentElement;
    link.href = '/demo/status/' + next;
    link.onclick = () => { window.openedArticle = true; };
    document.querySelector('.xpv-link span').click();
  }, reply);
  assert.equal(await page.evaluate(() => window.analyticsPath), href);
  assert.equal(await page.evaluate(() => window.openedArticle), undefined);
  assert.equal(page.url(), 'https://x.com/home');
});

test('an unknown router still links directly to X analytics', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 8]);
  await expectCount(page, id, '8');
  await page.locator('.xpv-link').click();
  await page.waitForURL('**/demo/status/' + id + '/analytics');
});

test('different exact detail counts with the same abbreviation update the hover number', async t => {
  const page = await openPage(t, article(id));
  await loadRows(page, [id, 12100]);
  await expectCount(page, id, '12,100');
  const link = page.locator('.xpv-link');
  assert.equal(await link.textContent(), '1.2万');
  assert.equal(await link.getAttribute('title'), '12,100 次浏览');
  await openDetail(page, id);
  await loadRows(page, [id, 12700]);
  await loadRows(page, [id, 12900]);
  await page.goBack();
  await loadRows(page, [id, 12100]);
  await expectCount(page, id, '12,900');
  assert.equal(await link.textContent(), '1.2万');
  assert.equal(await link.getAttribute('title'), '12,900 次浏览');
});
