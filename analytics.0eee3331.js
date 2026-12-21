(() => {
  'use strict';
  const id = 'G-D0HWTCVH3T';
  const key = 'alberti_analytics_choice_v1';
  const duration = 180 * 24 * 60 * 60 * 1000;
  const banner = document.getElementById('alberti-consent');
  if (!banner) return;
  const choices = document.querySelectorAll('[data-analytics-choice]');
  const settings = document.querySelectorAll('[data-privacy-settings]');
  let active = false;
  let returnFocus = null;
  let preference;
  const deny = {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  };
  const grant = { ...deny, analytics_storage: 'granted' };
  function readChoice() {
    for (const storageName of ['localStorage', 'sessionStorage']) {
      try {
        const stored = JSON.parse(window[storageName].getItem(key));
        if (stored && ['accepted', 'rejected'].includes(stored.value) &&
            Number.isFinite(stored.expires) && stored.expires > Date.now()) return stored.value;
      } catch (_) {}
    }
    return null;
  }
  function saveChoice(value) {
    const record = JSON.stringify({ value, expires: Date.now() + duration });
    for (const storageName of ['localStorage', 'sessionStorage']) {
      try { window[storageName].setItem(key, record); } catch (_) {}
    }
    preference = value;
  }
  function clearAnalyticsCookies() {
    const names = document.cookie.split(';').map(c => c.trim().split('=')[0])
      .filter(n => /^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(n));
    for (const name of names) {
      const expired = name + '=; Max-Age=0; Path=/; SameSite=Lax';
      document.cookie = expired;
      const parts = location.hostname.split('.');
      for (let i = 0; i < parts.length - 1; i++) {
        document.cookie = expired + '; Domain=' + parts.slice(i).join('.');
      }
    }
  }
  function enableAnalytics() {
    if (active || preference !== 'accepted') return;
    active = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', deny);
    window.gtag('consent', 'update', grant);
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: duration / 1000,
      cookie_update: false,
      send_page_view: true
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function openSettings(trigger) {
    returnFocus = trigger;
    banner.hidden = false;
    banner.querySelector('[data-analytics-choice="rejected"]').focus();
  }
  function closeSettings() {
    banner.hidden = true;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
    returnFocus = null;
  }
  preference = readChoice();
  window['ga-disable-' + id] = preference !== 'accepted';
  if (preference === 'accepted') enableAnalytics();
  else clearAnalyticsCookies();
  banner.hidden = preference !== null;

  settings.forEach(button => button.addEventListener('click', () => openSettings(button)));
  choices.forEach(button => button.addEventListener('click', () => {
    const value = button.dataset.analyticsChoice;
    saveChoice(value);
    closeSettings();
    if (value === 'accepted') {
      enableAnalytics();
    } else {
      window['ga-disable-' + id] = true;
      clearAnalyticsCookies();
      if (active) {
        active = false;
        // Restart without the analytics script after withdrawing consent.
        // If browser storage is unavailable, keep the disable flag in memory.
        if (readChoice() === 'rejected') location.reload();
      }
    }
  }));

  document.addEventListener('click', event => {
    if (!active || preference !== 'accepted' || typeof window.gtag !== 'function') return;
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (_) { return; }
    if (!['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname)) return;
    const product = link.closest('.product');
    const gallery = link.closest('#gallery');
    const rawCode = product ? product.querySelector('.product-code')?.textContent :
                    gallery ? gallery.querySelector('#gallery-code')?.textContent : '';
    const code = (rawCode || '').trim();
    const linkLocation = gallery ? 'gallery' : product ? 'product' :
      link.classList.contains('floating') ? 'floating' :
      link.closest('#kontakt') ? 'contact' : link.closest('.hero') ? 'hero' : 'other';
    const params = { link_location: linkLocation };
    if (/^[A-Z]{2,8}-[0-9]{1,8}$/.test(code)) params.product_code = code;
    window.gtag('event', 'whatsapp_click', params);
  });
})();
