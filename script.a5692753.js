(() => {
  'use strict';
  const nav=document.querySelector('.nav'),toggle=document.querySelector('.menu-toggle');
  if(nav&&toggle){
    const close=()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');};
    toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
    window.addEventListener('resize',()=>{if(window.innerWidth>850)close();});
  }
  if('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.documentElement.classList.add('reveal-ready');
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');observer.unobserve(e.target);}}),{threshold:0.08});
    document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
  }
  const map = document.querySelector('iframe[data-map-src]');
  if (map) {
    const loadMap = () => { map.src = map.dataset.mapSrc; map.removeAttribute('data-map-src'); };
    if ('IntersectionObserver' in window) {
      const mapObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          loadMap();
          mapObserver.disconnect();
        }
      }, { rootMargin: '180px 0px' });
      mapObserver.observe(map);
    } else { loadMap(); }
  }
  const dialog=document.querySelector('#gallery');
  if(!dialog)return;
  let current=null,index=0,origin=null;
  const title=dialog.querySelector('#gallery-title'),code=dialog.querySelector('#gallery-code'),photo=dialog.querySelector('#gallery-image'),counter=dialog.querySelector('#gallery-counter'),thumbs=dialog.querySelector('#gallery-thumbs'),offer=dialog.querySelector('#gallery-offer'),prev=dialog.querySelector('.gallery-prev'),next=dialog.querySelector('.gallery-next');
  function render(){
    photo.src=current.images[index];photo.alt=current.name+' – pamja '+(index+1);
    counter.textContent=(index+1)+' / '+current.images.length;
    prev.hidden=next.hidden=current.images.length<2;
    prev.style.display=next.style.display=current.images.length<2?'none':'';
    thumbs.querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-current',String(n===index)));
  }
  function go(delta){index=(index+delta+current.images.length)%current.images.length;render();}
  document.querySelectorAll('[data-product]').forEach(btn=>btn.addEventListener('click',()=>{
    const product=JSON.parse(btn.dataset.product);current=product;index=0;origin=btn;
    title.textContent=product.name;code.textContent=product.code;
    offer.href='https://wa.me/355682074142?text='+encodeURIComponent('Përshëndetje! Jam i interesuar për '+product.name+' ('+product.code+'). Mund të më jepni më shumë informacion dhe një ofertë?');
    thumbs.replaceChildren();
    product.images.forEach((src,n)=>{
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Pamja '+(n+1));
      const i=document.createElement('img');i.src=src;i.alt='';b.append(i);b.addEventListener('click',()=>{index=n;render();});thumbs.append(b);
    });
    render();dialog.showModal();document.body.style.overflow='hidden';dialog.querySelector('.gallery-close').focus();
  }));
  prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
  dialog.querySelector('.gallery-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(-1);}if(e.key==='ArrowRight'){e.preventDefault();go(1);}});
  dialog.addEventListener('close',()=>{document.body.style.overflow='';if(origin)origin.focus();});
})();
