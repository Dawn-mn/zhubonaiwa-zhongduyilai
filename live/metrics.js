// The game has no dependency on this optional, asynchronous counter.
(() => {
  'use strict';
  const queue = window.frogEvents || [];
  window.frogEvents = { push() {} };
  const endpoint = document.currentScript?.dataset.collector;
  if (location.origin !== 'https://dawn-mn.github.io' || !endpoint ||
      !/^\/zhubonaiwa-zhongduyilai\/live\/(index\.html)?$/.test(location.pathname)) return;

  const $ = id => document.getElementById(id);
  const info = $('metricsInfo'), toggle = $('metricsToggle'), panel = $('metricsPanel');
  const offKey = 'naiwa:skip', visitorKey = 'naiwa:daily';
  const random = () => crypto.randomUUID().replaceAll('-', '');
  const privacy = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const params = new URL(location.href);
  const fromCard = params.searchParams.get('src') === 'qr';
  const testing = params.searchParams.get('counter') === 'test';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  let enabled = !privacy && read(offKey) !== 'yes';
  let state = null, retry = 0, sent = '', pending = 0, controller;
  if (!globalThis.crypto?.randomUUID || !globalThis.fetch) return;

  function visitor() {
    const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10);
    const key = visitorKey + (testing ? ':test' : '');
    const existing = read(key);
    if (existing?.startsWith(day + '/') && /^[a-f0-9]{32}$/.test(existing.slice(11))) return existing.slice(11);
    try {
      const id = random();
      localStorage.setItem(key, day + '/' + id);
      return id;
    } catch { return ''; } // No storage: count a view, omit this browser from UV.
  }

  function setLabel() {
    info.hidden = false;
    info.textContent = enabled ? '统计' : '统计已关';
    $('metricsNote').textContent = privacy ? '已按浏览器的隐私设置停用统计。' :
      (enabled ? '统计开启中。由 Sites 接收计数。关闭后不再发送，已计入的汇总会保留。' :
        '统计已关闭。重新开启后，从下次打开游戏时开始计数。');
    toggle.hidden = privacy;
    toggle.textContent = enabled ? '关闭统计' : '下次打开时启用';
  }
  setLabel();
  info.onclick = () => panel.showModal();
  function stop() {
    enabled = false;
    state = null;
    clearTimeout(pending);
    controller?.abort();
    setLabel();
  }
  toggle.onclick = () => {
    const wasOn = enabled;
    stop();
    try {
      if (wasOn) {
        localStorage.setItem(offKey, 'yes');
        localStorage.removeItem(visitorKey);
        localStorage.removeItem(visitorKey + ':test');
      } else {
        localStorage.removeItem(offKey);
        $('metricsNote').textContent = '下次打开游戏时会重新开始统计。';
      }
    } catch {
      $('metricsNote').textContent = '本页已暂停统计。浏览器未允许保存偏好。';
    }
  };
  addEventListener('storage', e => { if (e.key === offKey && e.newValue === 'yes') stop(); });
  if (!enabled) return;

  // Cumulative snapshots let the receiver ignore retries and late responses.
  // Send one request at a time except on page exit, when the latest snapshot wins.
  async function flush(exiting = false) {
    clearTimeout(pending);
    if (!state || (controller && !exiting)) return;
    const body = JSON.stringify(state);
    if (body === sent) return;
    const owned = new AbortController();
    controller = owned;
    const timeout = setTimeout(() => owned.abort(), 8500);
    try {
      const res = await fetch(endpoint, {
        method:'POST', mode:'cors', credentials:'omit', referrerPolicy:'no-referrer',
        keepalive:true, redirect:'error', body, signal:owned.signal
      });
      if (res.status !== 204) throw Error('unavailable');
      if (controller === owned) { sent = body; retry = 0; }
    } catch { if (controller === owned) retry++; }
    finally {
      clearTimeout(timeout);
      if (controller === owned) {
        controller = null;
        if (state && !exiting && retry < 3 && JSON.stringify(state) !== sent) {
          pending = setTimeout(flush, retry ? retry * 3000 : 50);
        }
      }
    }
  }
  function event(type) {
    if (!state) return;
    switch (type) {
      case 'start':
        if (state.submitted) state.replayed = 1;
        state.started = 1;
        break;
      case 'fail': case 'pass':
        if (!state.submitted && type === 'pass') state.first = 1;
        if (type === 'pass') state.passed = 1;
        state.submitted = 1;
        break;
      case 'preview': state.preview = Math.min(500, state.preview + 1); break;
      case 'save': state.save = Math.min(500, state.save + 1); break;
      default: return;
    }
    clearTimeout(pending);
    pending = setTimeout(flush, 100);
  }
  function begin() {
    if (!enabled || state || document.visibilityState !== 'visible') return;
    if (fromCard) {
      params.searchParams.delete('src');
      try { history.replaceState(history.state, '', params); } catch {}
    }
    state = { test:+testing, page:random(), visitor:visitor(), qr:+fromCard,
      started:0, submitted:0, first:0, passed:0, replayed:0, preview:0, save:0 };
    window.frogEvents = { push:event };
    queue.forEach(event);
    flush();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush(true);
    else { begin(); flush(); }
  });
  addEventListener('online', () => { retry = 0; flush(); });
  addEventListener('pagehide', () => flush(true));
  begin();
})();
