(() => {
  'use strict';
  const gaId = 'G-D0HWTCVH3T';
  const pixelId = '1163301759753861';
  const key = 'alberti_privacy_choice_v2';
  const duration = 180 * 24 * 60 * 60 * 1000;
  const banner = document.getElementById('alberti-consent');
  if (!banner) return;
  const analytics = banner.querySelector('[data-consent-analytics]');
  const marketing = banner.querySelector('[data-consent-marketing]');
  if (!analytics || !marketing) return;
  const deny = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  let googleStarted = false, metaStarted = false, reloadNeeded = false, returnFocus = null;
  const blocked = () => ({analytics:false,marketing:false});
  function readChoice() {
    for (const name of ['localStorage','sessionStorage']) {
      try {
        const record = JSON.parse(window[name].getItem(key));
        if (record && typeof record.analytics === 'boolean' && typeof record.marketing === 'boolean' &&
            Number.isFinite(record.expires) && record.expires > Date.now()) return record;
      } catch (_) {}
    }
    return null;
  }
  const saved = readChoice();
  let choice = saved || blocked();
  function saveChoice(next) {
    choice = {...next,expires:Date.now()+duration};
    const record = JSON.stringify(choice);
    for (const name of ['localStorage','sessionStorage']) {
      try { window[name].setItem(key, record); } catch (_) {}
    }
  }
  function clearCookies(pattern) {
    for (const name of document.cookie.split(';').map(c=>c.trim().split('=')[0]).filter(n=>pattern.test(n))) {
      const expired = name+'=; Max-Age=0; Path=/; SameSite=Lax';
      document.cookie = expired;
      const parts=location.hostname.split('.');
      for (let i=0;i<parts.length-1;i++) document.cookie=expired+'; Domain='+parts.slice(i).join('.');
    }
  }
  function loadScript(src) {
    const script = document.createElement('script');
    script.async=true; script.src=src; document.head.append(script);
  }
  function startAnalytics() {
    window['ga-disable-'+gaId] = false;
    if (googleStarted) {
      window.gtag('consent','update',{...deny,analytics_storage:'granted'});
      return;
    }
    googleStarted=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',deny);
    window.gtag('consent','update',{...deny,analytics_storage:'granted'});
    window.gtag('js',new Date());
    window.gtag('config',gaId,{
      allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_expires:duration/1000,cookie_update:false,send_page_view:true
    });
    loadScript('https://www.googletagmanager.com/gtag/js?id='+gaId);
  }
  function metaEvent(name,params={}) {
    if (choice.marketing && metaStarted && typeof window.fbq==='function')
      window.fbq('trackSingle',pixelId,name,params);
  }
  function startMeta() {
    if (metaStarted) { window.fbq('consent','grant'); return; }
    if (!window.fbq) {
      const fbq=window.fbq=function(){
        if(fbq.callMethod) fbq.callMethod.apply(fbq,arguments);
        else fbq.queue.push(arguments);
      };
      if (!window._fbq) window._fbq=fbq;
      fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
    }
    metaStarted=true;
    window.fbq('consent','grant');
    window.fbq('set','autoConfig',false,pixelId);
    window.fbq('init',pixelId);
    metaEvent('PageView');
    loadScript('https://connect.facebook.net/en_US/fbevents.js');
  }
  function applyChoice() {
    if(choice.analytics) startAnalytics();
    else {
      window['ga-disable-'+gaId]=true;
      if(googleStarted){window.gtag('consent','update',deny);reloadNeeded=true;}
      clearCookies(/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/);
    }
    if(choice.marketing) startMeta();
    else {
      if(metaStarted){window.fbq('consent','revoke');reloadNeeded=true;}
      clearCookies(/^_fb[pc]$/);
    }
  }
  function updateControls() {
    analytics.checked=choice.analytics;
    marketing.checked=choice.marketing;
  }
  function openSettings(trigger) {
    returnFocus=trigger;updateControls();banner.hidden=false;
    banner.querySelector('[data-consent-action="reject"]').focus();
  }
  function closeSettings() {
    banner.hidden=true;
    if(returnFocus?.isConnected) returnFocus.focus();
    returnFocus=null;
  }
  updateControls();
  applyChoice();
  banner.hidden=!!saved;
  document.querySelectorAll('[data-privacy-settings]').forEach(b=>b.addEventListener('click',()=>openSettings(b)));
  banner.querySelectorAll('[data-consent-action]').forEach(b=>b.addEventListener('click',()=>{
    const action=b.dataset.consentAction;
    saveChoice(action==='accept'?{analytics:true,marketing:true}:action==='reject'?blocked():{analytics:analytics.checked,marketing:marketing.checked});
    reloadNeeded=false;applyChoice();closeSettings();
    if(reloadNeeded && readChoice()) location.reload();
  }));
  function validCode(raw) {
    const code=(raw||'').trim();return /^[A-Z]{2,8}-[0-9]{1,8}$/.test(code)?code:'';
  }
  document.addEventListener('click',event=>{
    const target=event.target;
    if(!target?.closest) return;
    const open=target.closest('[data-product]');
    if(open && choice.marketing) {
      try {
        const code=validCode(JSON.parse(open.dataset.product).code);
        if(code) metaEvent('ViewContent',{content_ids:[code],content_type:'product'});
      } catch (_) {}
    }
    const link=target.closest('a[href]');
    if(!link) return;
    let url;
    try {url=new URL(link.href,location.href);} catch (_) {return;}
    if(!['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(url.hostname)) return;
    const product=link.closest('.product'),gallery=link.closest('#gallery');
    const code=validCode(product?product.querySelector('.product-code')?.textContent:
      gallery?gallery.querySelector('#gallery-code')?.textContent:'');
    const linkLocation=gallery?'gallery':product?'product':link.classList.contains('floating')?'floating':
      link.closest('#kontakt')?'contact':link.closest('.hero')?'hero':'other';
    if(choice.analytics && googleStarted && typeof window.gtag==='function'){
      const params={link_location:linkLocation};
      if(code) params.product_code=code;
      window.gtag('event','whatsapp_click',params);
    }
    const metaParams={contact_method:'whatsapp',link_location:linkLocation};
    if(code){metaParams.content_ids=[code];metaParams.content_type='product';}
    metaEvent('Contact',metaParams);
  });
})();