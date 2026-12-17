(() => {
  'use strict';

  const LIKE = '[data-engagement-action="like"], [data-testid="like"], [data-testid="unlike"]';
  const POST = 'article, [data-testid="tweet"], [data-navigation-stop]';
  const NATIVE = 'a[href*="/analytics"]:not(.xpv-link), [data-engagement-action="view"], [data-testid="viewCount"], use[href="#icon-bar-chart"], [data-icon="icon-bar-chart"]';
  const STATUS = /^\/(?:i\/web|[\w]+)\/status\/(\d{1,22})\/?$/;
  const ID = /^\d{1,22}$/;
  // Only posts opened in this document have overrides. No account or persistent storage.
  const details = new Map();
  let detailId = STATUS.exec(location.pathname)?.[1];
  let detailSource;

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

  function detailCount(container, id, timestamp) {
    // Read X's own view control, never the post body, a quote or our inserted link.
    for (const el of container.querySelectorAll('a[href*="/analytics"], [data-testid="viewCount"], [data-engagement-action="view"], button, [role="button"]')) {
      if (el.closest(POST) !== container || el.closest('.xpv-slot, [data-testid="tweetText"]')) continue;
      if (el.matches('a') && !el.pathname.endsWith('/status/' + id + '/analytics')) continue;
      const text = el.textContent.trim();
      const count = labeledCount(text) ?? labeledCount(el.getAttribute('aria-label'));
      if (count !== null) return count;
      if (el.matches('a, [data-testid="viewCount"], [data-engagement-action="view"]') && /^[\d,\u00a0\u202f]+$/.test(text)) {
        const value = labeledCount(text + ' views');
        if (value !== null) return value;
      }
    }
    // Some layouts put plain text next to the timestamp, without a button.
    for (let el = timestamp?.parentElement; el && el !== container; el = el.parentElement) {
      if (el.querySelector('[data-testid="tweetText"], [role="group"], article, .xpv-slot')) break;
      const value = labeledCount(el.textContent);
      if (value !== null) return value;
    }
    return null;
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

  function openAnalytics(event) {
    event.stopPropagation();
    const link = event.currentTarget;
    const row = link.parentElement.parentElement;
    const time = statusLink(row.closest(POST));
    // A virtualized row may have been reassigned since the last render.
    if (time) link.setAttribute('href', analyticsPath(time, time.id));
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    const path = link.pathname;
    if (!/^\/[\w]+\/status\/\d{1,22}\/analytics$/.test(path)) return;

    // X maps this route to its own modal and keeps the feed mounted. A full
    // document navigation to the same URL would lose the current background.
    let legacy;
    const fiber = currentFiber(row) ?? currentFiber(row.querySelector(LIKE)) ?? currentFiber(time?.a);
    for (let node = fiber; node; node = node.return) {
      const props = node.memoizedProps;
      if (!props) continue;
      const router = props.router ?? props.value;
      if (typeof router?.navigate === 'function' && typeof router.buildLocation === 'function') {
        event.preventDefault();
        const before = location.href;
        const fallback = () => {
          if (link.isConnected && location.href === before) location.assign(path);
        };
        try {
          Promise.resolve(router.navigate({ to: path, resetScroll: false })).catch(fallback);
        } catch { fallback(); }
        return;
      }
      const history = props.history ?? props.value?.history ?? props.value?.navigator;
      if (typeof history?.push === 'function' && typeof history.listen === 'function') legacy ??= history;
    }
    // Older X clients expose React Router history. Otherwise let the browser
    // follow the analytics link, including for modified clicks and new tabs.
    if (legacy) {
      try {
        legacy.push(path);
        event.preventDefault();
      } catch { /* The link still works when the router is unavailable. */ }
    }
  }

  function createCounter() {
    const slot = document.createElement('div');
    slot.className = 'xpv-slot';
    const link = document.createElement('a');
    link.className = 'xpv-link';
    link.setAttribute('aria-haspopup', 'dialog');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const bars = document.createElementNS(svg.namespaceURI, 'path');
    bars.setAttribute('d', 'M3 11h2.3v10H3zM8.25 3h2.3v18h-2.3zM13.5 7.5h2.3V21h-2.3zM18.75 13H21v8h-2.25z');
    svg.append(bars);
    link.append(svg, document.createElement('span'));
    link.addEventListener('click', openAnalytics);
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
    // Once displayed, leave a card alone until a detail visit or row replacement.
    const inFeed = time && time.id !== detailId;
    const saved = inFeed ? details.get(time.id) : undefined;
    const exact = time && !inFeed ? detailCount(container, time.id, time.a) : null;
    const sameCard = inFeed && slot?.dataset.post === time.id;
    const label = saved ?? exact ?? (sameCard ? Number(slot.dataset.count) : labeledCount(row?.getAttribute('aria-label')));
    const needsProps = !time || label === null;
    const { post, focal, native } = like && needsProps ? actionProps(like) : {};
    const id = time?.id ?? post?.id;
    if (!id) return slot?.remove();
    const value = label ?? (!post?.id || post.id === id ? post?.count : null);
    if (id === detailId) {
      const control = time ? exact : detailCount(container, id);
      const count = control ?? value;
      // The old card can stay mounted behind the detail or reappear before Back.
      // A fallback label must never replace an explicit detail control on teardown.
      const priority = control !== null ? 3 : focal ? 2 : 1;
      if (slot && priority === 1 && !detailSource) {
        detailSource = { container, priority: 0, initial: count };
      }
      const unchanged = detailSource?.container === container && detailSource.priority === 0 &&
        priority === 1 && detailSource.initial === count;
      if (count != null && !unchanged && priority >= (detailSource?.priority ?? 0)) {
        detailSource = { container, priority };
        details.delete(id);
        details.set(id, count);
        if (details.size > 100) details.delete(details.keys().next().value);
      }
      return slot?.remove();
    }
    if (!row || focal || native || row.querySelector(NATIVE)) return slot?.remove();
    const count = details.get(id) ?? value;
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
    // Read once on exit in case only the component data changed before Back.
    if (detailSource?.container.isConnected) update(detailSource.container);
    detailSource = undefined;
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
      if (record.type === 'characterData' && !detailId) continue;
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
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['href', 'data-testid', 'data-engagement-action', 'aria-label', 'lang']
  });
  render();
})();
