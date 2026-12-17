(() => {
  'use strict';

  const LIKE = '[data-engagement-action="like"], [data-testid="like"], [data-testid="unlike"]';
  const POST = 'article, [data-testid="tweet"], [data-navigation-stop]';
  const NATIVE = 'a[href*="/analytics"]:not(.xpv-link), [data-engagement-action="view"], [data-testid="viewCount"], use[href="#icon-bar-chart"], [data-icon="icon-bar-chart"]';
  const STATUS = /^\/(?:i\/web|[\w]+)\/status\/(\d{1,22})\/?$/;
  const ID = /^\d{1,22}$/;
  let detailId = STATUS.exec(location.pathname)?.[1];

  // Keep IDs as strings. Neither a missing count nor an unavailable view is zero.
  function number(value) {
    if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  function readTweet(tweet) {
    if (!tweet || (tweet.__typename && tweet.__typename !== 'Tweet')) return;
    let id = tweet.rest_id ?? tweet.id_str ?? tweet.legacy?.id_str ?? tweet.permalink?.restId ?? tweet.id;
    if (typeof id !== 'string' || !ID.test(id)) id = undefined;
    // Relay's actionsBar fragment selects views, but may only expose the
    // post ID on a parent fragment or on the timestamp link.
    if (!id && typeof tweet.__id === 'string') {
      const relay = tweet.__id;
      id = /^(?:Tweet:)?(\d{1,22})$/.exec(relay)?.[1];
      if (!id && relay.startsWith('VHdlZXQ6')) {
        try { id = /^Tweet:(\d{1,22})$/.exec(atob(relay))?.[1]; } catch {}
      }
    }
    const views = tweet.views ?? tweet.view_count_info;
    if (views?.state === 'Unavailable') return;
    return { id, count: number(views?.count) };
  }

  // React alternates between two trees. Use the currently committed branch.
  function currentFiber(element) {
    if (!element) return;
    const key = Object.keys(element).find(k => k.startsWith('__reactFiber$'));
    const node = key && element[key];
    if (!node?.alternate) return node;
    let root = node;
    while (root.return) root = root.return;
    return root.alternate && root.stateNode?.current === root.alternate ? node.alternate : node;
  }

  // Some rows have no view label but already carry the count in the post component.
  function actionProps(like) {
    let node = currentFiber(like);
    let post, focal, native = false;
    for (let i = 0; node && i < 24; i++, node = node.return) {
      const props = node.memoizedProps;
      if (!props) continue;
      if (props.isFocal === true) focal = true;
      if (props.view && props.like && props.reply) native = true;
      const candidate = readTweet(props.tweet) ?? readTweet(props.status);
      if (candidate && (!post?.id || !candidate.id || candidate.id === post.id)) {
        post ??= candidate;
        post.id ??= candidate.id;
        post.count ??= candidate.count;
      }
      if (node.type === 'article') break;
    }
    return { post, focal, native };
  }

  function statusLink(container) {
    if (!container) return;
    for (const a of container.querySelectorAll('a[href*="/status/"]')) {
      if (a.closest(POST) !== container || a.classList.contains('xpv-link')) continue;
      if (!a.id.endsWith('-time') && !a.querySelector('time') && a.getAttribute('aria-current') !== 'page') continue;
      const id = STATUS.exec(a.pathname)?.[1];
      if (id && a.origin === location.origin) return { id, a };
    }
  }

  // Accept whole counts only. "1.2K" and "1.2万" are not exact numbers.
  function labeledCount(label) {
    const digits = /(?:^|[^\d.,])(\d{1,3}(?:[,\u00a0\u202f]\d{3})+|\d+)\s*(?:views?\b|次(?:浏览|查看|观看|觀看|檢視|瀏覽|表示))/i.exec(label ?? '')?.[1];
    return number(digits?.replace(/[,\u00a0\u202f]/g, ''));
  }

  let format;
  function formatters() {
    const lang = document.documentElement.lang || navigator.language;
    if (lang !== format?.lang) {
      let locale;
      try { locale = Intl.getCanonicalLocales(lang)[0]; } catch { locale = 'en'; }
      format = {
        lang,
        compact: new Intl.NumberFormat(locale, {
          notation: 'compact', maximumFractionDigits: 1, roundingMode: 'trunc'
        }),
        exact: new Intl.NumberFormat(locale),
        chinese: /^zh/i.test(lang)
      };
    }
    return format;
  }

  function analyticsPath(time, id) {
    const path = time?.a.pathname.replace(/\/$/, '') ?? '/i/status/' + id;
    return path.replace(/^\/i\/web\/status\//, '/i/status/') + '/analytics';
  }

  function createCounter() {
    const slot = document.createElement('div');
    slot.className = 'xpv-slot';
    const link = document.createElement('a');
    link.className = 'xpv-link';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const bars = document.createElementNS(svg.namespaceURI, 'path');
    bars.setAttribute('d', 'M3 11h2.3v10H3zM8.25 3h2.3v18h-2.3zM13.5 7.5h2.3V21h-2.3zM18.75 13H21v8h-2.25z');
    svg.append(bars);
    link.append(svg, document.createElement('span'));
    slot.append(link);
    return slot;
  }

  function paint(slot, id, count, href) {
    const f = formatters();
    const link = slot.firstChild;
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    if (slot.dataset.post === id && slot.dataset.count === String(count) && slot.lang === f.lang) return;
    slot.dataset.post = id;
    slot.dataset.count = count;
    slot.lang = f.lang;
    const label = f.exact.format(count) + (f.chinese ? ' 次浏览' : count === 1 ? ' view' : ' views');
    link.title = label;
    link.setAttribute('aria-label', label);
    link.lastChild.textContent = f.compact.format(count);
  }

  function update(container) {
    if (!container.isConnected) return;
    const time = statusLink(container);
    const like = [...container.querySelectorAll(LIKE)].find(el => el.closest(POST) === container);
    const modern = like?.closest('[data-engagement-action="like"]');
    const row = modern?.parentElement ?? like?.parentElement?.closest('[role="group"]');
    const slot = row?.querySelector(':scope > .xpv-slot');
    const sameCard = time && slot?.dataset.post === time.id;
    const label = sameCard ? Number(slot.dataset.count) : labeledCount(row?.getAttribute('aria-label'));
    const needsProps = !time || label === null;
    const { post, focal, native } = like && needsProps ? actionProps(like) : {};
    const id = time?.id ?? post?.id;
    if (!id) return slot?.remove();
    if (!row || id === detailId || focal || native || row.querySelector(NATIVE)) return slot?.remove();
    const count = label ?? (!post?.id || post.id === id ? post?.count : null);
    if (count == null) return slot?.remove();

    let position = modern ?? like;
    while (position.parentElement !== row) position = position.parentElement;
    const counter = slot ?? createCounter();
    paint(counter, id, count, analyticsPath(time, id));
    if (position.nextElementSibling !== counter) position.after(counter);
  }

  function render() {
    document.querySelectorAll(POST).forEach(update);
  }

  function routeChanged() {
    const next = STATUS.exec(location.pathname)?.[1];
    if (next === detailId) return;
    detailId = next;
    render();
  }

  // X navigates within the same document. Leave its history and requests alone.
  if (window.navigation) {
    navigation.addEventListener('currententrychange', routeChanged);
  } else {
    window.addEventListener('popstate', routeChanged);
  }

  // Process only new or changed posts. Ignore mutations from inserting our link.
  new MutationObserver(records => {
    const changed = new Set();
    for (const record of records) {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!target || target.closest('.xpv-slot')) continue;
      if (record.attributeName === 'lang' && target === document.documentElement) return render();
      if (record.type === 'childList') {
        const nodes = [...record.addedNodes, ...record.removedNodes];
        if (nodes.every(el => el.classList?.contains('xpv-slot'))) continue;
        for (const el of record.addedNodes) {
          if (el.nodeType !== 1) continue;
          if (el.matches(POST)) changed.add(el);
          el.querySelectorAll(POST).forEach(post => changed.add(post));
        }
      }
      const post = target.closest(POST);
      if (post) changed.add(post);
    }
    changed.forEach(update);
  }).observe(document, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['href', 'data-testid', 'data-engagement-action', 'aria-label', 'lang']
  });
  render();
})();
