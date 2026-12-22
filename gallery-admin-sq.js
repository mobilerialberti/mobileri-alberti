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
  const dialog=document.querySelector('#gallery');
  if(!dialog)return;
  let current=null,index=0,origin=null;
  const title=dialog.querySelector('#gallery-title'),code=dialog.querySelector('#gallery-code'),photo=dialog.querySelector('#gallery-image'),counter=dialog.querySelector('#gallery-counter'),thumbs=dialog.querySelector('#gallery-thumbs'),offer=dialog.querySelector('#gallery-offer'),prev=dialog.querySelector('.gallery-prev'),next=dialog.querySelector('.gallery-next');
  let coverPreview='',renderVersion=0;
  photo.fetchPriority='high';
  function render(){
    const version=++renderVersion,src=current.images[index];
    photo.alt=current.alts?.[index] || (current.name+' – pamja '+(index+1));
    const original=new URL(src,document.baseURI).href;
    if(index===0 && coverPreview && coverPreview!==original){
      // Reuse the already downloaded catalogue image, then show the full original.
      photo.src=coverPreview;
      const full=new Image();
      full.fetchPriority='high';
      full.onload=()=>{if(version===renderVersion && dialog.open)photo.src=original;};
      full.src=original;
    }else{
      photo.src=original;
    }
    counter.textContent=(index+1)+' / '+current.images.length;
    prev.hidden=next.hidden=current.images.length<2;
    prev.style.display=next.style.display=current.images.length<2?'none':'';
    thumbs.querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-current',String(n===index)));
  }
  function go(delta){index=(index+delta+current.images.length)%current.images.length;render();}
  document.querySelectorAll('[data-product]').forEach(btn=>btn.addEventListener('click',()=>{
    const product=JSON.parse(btn.dataset.product);current=product;index=0;origin=btn;
    const cardImage=btn.closest('.product')?.querySelector('.product-open img');
    const candidate=cardImage?.currentSrc || cardImage?.getAttribute('srcset')?.trim().split(/\s+/)[0] || product.images[0];
    coverPreview=new URL(candidate,document.baseURI).href;
    title.textContent=product.name;code.textContent=product.code;
    offer.href='https://wa.me/'+((document.querySelector('meta[name=contact-phone]')?.content||'+355682074142').replace(/[^0-9]/g,''))+'?text='+encodeURIComponent('Përshëndetje! Jam i interesuar për '+product.name+' ('+product.code+'). Mund të më jepni më shumë informacion dhe një ofertë?');
    thumbs.replaceChildren();
    dialog.showModal();
    render();
    product.images.forEach((src,n)=>{
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Pamja '+(n+1));b.setAttribute('aria-current',String(n===0));
      const i=document.createElement('img');i.fetchPriority='low';i.decoding='async';i.loading='lazy';i.src=n===0?coverPreview:src;i.alt='';b.append(i);b.addEventListener('click',()=>{index=n;render();});thumbs.append(b);
    });
    document.body.style.overflow='hidden';dialog.querySelector('.gallery-close').focus();
  }));
  prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
  dialog.querySelector('.gallery-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(-1);}if(e.key==='ArrowRight'){e.preventDefault();go(1);}});
  dialog.addEventListener('close',()=>{++renderVersion;document.body.style.overflow='';if(origin)origin.focus();});
})();
