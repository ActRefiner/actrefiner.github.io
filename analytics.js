'use strict';

// Keep previews and forks out of the project's reports.
(() => {
  const id = document.currentScript.dataset.measurementId;
  if (!id || location.origin !== 'https://actrefiner.github.io') return;

  const key = 'actrefiner:analytics';
  const notice = document.getElementById('analytics-notice');
  const settings = document.getElementById('privacy-settings');
  const panel = document.getElementById('privacy-dialog');
  const state = document.getElementById('privacy-state');
  let choice = null;
  let started = false;

  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window['ga-disable-' + id] = false;
    if (started) {
      gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('set', {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    gtag('js', new Date());
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.append(tag);
  }

  function stop() {
    window['ga-disable-' + id] = true;
    if (started) gtag('consent', 'update', { analytics_storage: 'denied' });
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure';
    }
  }

  function apply(value) {
    choice = value;
    notice.hidden = choice === 'granted' || choice === 'denied';
    state.textContent = choice === 'granted' ? 'Analytics is on.' : 'Analytics is off.';
    if (choice === 'granted') start();
    else if (started || choice === 'denied') stop();
  }

  settings.hidden = false;
  for (const button of [settings, document.getElementById('privacy-details')]) {
    button.addEventListener('click', () => panel.showModal());
  }
  document.querySelectorAll('[data-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const value = button.dataset.choice;
      try { localStorage.setItem(key, value); } catch { /* Remember only for this page. */ }
      if (panel.open) panel.close();
      apply(value);
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  document.addEventListener('click', event => {
    if (choice !== 'granted') return;
    const link = event.target.closest('[data-event]');
    if (link) gtag('event', link.dataset.event);
  });
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--notice-height', notice.offsetHeight + 'px');
  }).observe(notice);

  let saved = null;
  try { saved = localStorage.getItem(key); } catch { /* Ask on this visit. */ }
  apply(saved);
})();
