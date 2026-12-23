import {guides} from './seo-content.mjs';
export const SITE='https://mobilerialberti.netlify.app';
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const slugify=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64).replace(/-$/,'');
const slugOK=s=>typeof s==='string'&&s.length<=64&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const reserved=new Set(['admin','index','privatesia','privacy','en','images','cms','api','netlify','robots','sitemap','favicon','googleef44e2b9c7d71ad8','products','produkte']);
export const routes=c=>({sq:'/'+c.slug+'.html',en:'/en/'+c.enSlug+'/'});
// The persistent ID, not the editable code or category, keeps public links stable.
export const productRoutes=p=>({sq:'/produkte/'+p.id.toLowerCase()+'/',en:'/en/products/'+p.id.toLowerCase()+'/'});
export const activeProducts=c=>c.products.filter(p=>p.visible);
export const productCount=d=>d.categories.reduce((n,c)=>n+c.products.length,0);
export const imagePaths=d=>[d.settings.hero,...d.categories.flatMap(c=>[c.cover,...c.products.flatMap(p=>p.images)])].filter(Boolean).flatMap(i=>[i.src,...(i.srcset||'').split(',').map(s=>s.trim().split(/\s+/)[0]).filter(Boolean)]);
export function nextCode(data,category){
 const used=new Set(data.categories.flatMap(c=>c.products.map(p=>p.code)));
 let n=0;for(const c of used){if(c.startsWith(category.prefix+'-')&&/^\d+$/.test(c.slice(category.prefix.length+1)))n=Math.max(n,Number(c.slice(category.prefix.length+1)));}
 do{n++}while(used.has(category.prefix+'-'+String(n).padStart(3,'0')));
 return category.prefix+'-'+String(n).padStart(3,'0');
}
const validImagePath=s=>typeof s==='string'&&/^\/images\/[a-zA-Z0-9_./-]+\.(webp|jpe?g|png)$/i.test(s)&&!s.includes('..')&&!s.includes('//');
export function validate(data,{publish=false,existing=null}={}){
 const errs=[],check=(ok,msg)=>{if(!ok)errs.push(msg)};
 if(!data||data.version!==1||!Array.isArray(data.categories)||!data.settings)return ['Struktura e katalogut nuk është e vlefshme.'];
 const text=(v,max=2500)=>typeof v==='string'&&v.length<=max;
 const pair=(v,required=false,max=2500)=>v&&['sq','en'].every(l=>text(v[l],max)&&(!required||v[l].trim().length>0));
 const ids=new Set(),codes=new Set(),pids=new Set(),sq=new Set(),en=new Set(),prefixes=new Set();
 check(data.categories.length>0&&data.categories.length<=40,'Lejohen 1–40 kategori.');
 check(productCount(data)<=1000,'Maksimumi 1000 produkte.');
 const checkImage=(i,where)=>{
  check(i&&validImagePath(i.src),where+': fotografi e pavlefshme.');
  if(!i)return;
  check(pair(i.alt,false,240),where+': përshkrimi i fotos nuk është i vlefshëm.');
  check(Number.isInteger(i.width)&&i.width>0&&i.width<=6000&&Number.isInteger(i.height)&&i.height>0&&i.height<=6000,where+': përmasat e fotos.');
  check(typeof i.srcset==='string'&&i.srcset.length<=1000&&(!i.srcset||i.srcset.split(',').every(s=>{let [p,w,...rest]=s.trim().split(/\s+/);return validImagePath(p)&&/^\d{2,4}w$/.test(w||'')&&!rest.length})),where+': srcset i pavlefshëm.');
 };
 for(const c of data.categories){
  if(!c||!Array.isArray(c.products)){errs.push('Kategori e pavlefshme.');continue}
  check(slugOK(c.id)&&!ids.has(c.id),'ID kategorie jo unike.');ids.add(c.id);
  check(slugOK(c.slug)&&!reserved.has(c.slug)&&!sq.has(c.slug),'Adresa shqip e kategorisë nuk është unike ose është e rezervuar.');sq.add(c.slug);
  check(slugOK(c.enSlug)&&!reserved.has(c.enSlug)&&!en.has(c.enSlug),'Adresa anglisht e kategorisë nuk është unike ose është e rezervuar.');en.add(c.enSlug);
  check(/^[A-Z0-9]{2,8}$/.test(c.prefix)&&!prefixes.has(c.prefix),'Prefiksi i kodeve duhet të jetë unik (2–8 shkronja/numra).');prefixes.add(c.prefix);
  check(pair(c.name,true,100),'Kategoria kërkon emër në shqip dhe anglisht.');
  check(pair(c.description,publish&&c.visible,2000),'Kategoria kërkon përshkrim në të dyja gjuhët.');
  check(pair(c.seoTitle,false,150)&&pair(c.seoDescription,false,320),'Fushat SEO nuk janë të vlefshme.');
  check(typeof c.visible==='boolean','Status kategorie i pavlefshëm.');
  if(c.cover)checkImage(c.cover,c.name?.sq||c.slug);
  if(publish&&c.visible)check(!!c.cover||activeProducts(c).some(p=>p.images?.length),c.name?.sq+': shto një foto kopertine ose produkt para publikimit.');
  for(const p of c.products){
   check(typeof p.id==='string'&&p.id.length<=80&&/^[a-zA-Z0-9-]+$/.test(p.id)&&!pids.has(p.id.toLowerCase()),'ID produkti jo unike.');pids.add(String(p.id).toLowerCase());
   check(typeof p.code==='string'&&/^[A-Z0-9]{2,8}-[A-Z0-9]{1,12}$/.test(p.code)&&!codes.has(p.code),'Kodi jo unik ose i pavlefshëm: '+p.code);codes.add(p.code);
   check(pair(p.name,true,150),'Produkti '+p.code+' kërkon emrin në të dyja gjuhët.');
   check(pair(p.description,false,3000)&&pair(p.material,false,200)&&text(p.dimensions,150),'Teksti i produktit '+p.code+' nuk është i vlefshëm.');
   check(['','order','showroom'].includes(p.availability)&&typeof p.featured==='boolean'&&typeof p.visible==='boolean','Status produkti i pavlefshëm.');
   check(Array.isArray(p.images)&&p.images.length<=12&&(!publish||!c.visible||!p.visible||p.images.length>0),p.code+': kërkohet të paktën një foto (maksimumi 12).');
   if(Array.isArray(p.images))for(const i of p.images)checkImage(i,p.code);
  }
 }
 if(existing)for(const c of existing.categories){const n=data.categories.find(x=>x.id===c.id);check(n&&n.slug===c.slug&&n.enSlug===c.enSlug,'Adresat e kategorive ekzistuese nuk ndryshohen. Fshihi në vend që t’i heqësh.');}
 const s=data.settings;check(typeof s.email==='string'&&s.email.length<=120&&/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s.email),'Email i pavlefshëm.');
 check(typeof s.phone==='string'&&/^\+\d{8,15}$/.test(s.phone),'Telefon i pavlefshëm. Përdor formatin +355...');
 check(text(s.address,200)&&s.address.trim().length>0,'Adresa është e detyrueshme.');checkImage(s.hero,'Kopertina');
 return errs
}
const replace=(template,values)=>template.replace(/%%([A-Z_]+)%%/g,(m,k)=>{if(!(k in values))throw Error('Missing template token '+k);return values[k]});
const langText={
 sq:{home:'Kryefaqja',view:'Shiko fotot',more:'Shiko koleksionin',quote:'Kërko ofertë',pic:n=>n===1?'1 foto':n+' foto',count:n=>n===1?'1 model':n+' modele',viewLabel:n=>'Shiko fotot e '+n,lead:(n,c)=>'Përshëndetje! Jam i interesuar për '+n+' ('+c+'). Mund të më jepni më shumë informacion dhe një ofertë?',material:'Materiali',dimensions:'Përmasat',order:'Me porosi',showroom:'Gjendje në showroom',empty:'Modelet e reja do të shtohen së shpejti.',unavailable:'Ky koleksion nuk është i disponueshëm aktualisht.'},
 en:{home:'Home',view:'View photos',more:'Explore collection',quote:'Request a quote',pic:n=>n===1?'1 photo':n+' photos',count:n=>n===1?'1 model':n+' models',viewLabel:n=>'View photos of '+n,lead:(n,c)=>'Hello! I am interested in '+n+' ('+c+'). Could you please provide more information and a quote?',material:'Material',dimensions:'Dimensions',order:'Made to order',showroom:'Available in showroom',empty:'New models will be added soon.',unavailable:'This collection is currently unavailable.'}
};
function image(i,l,type,idx=0,media=x=>x){
 if(!i)return '';
 const dims=type==='product'?[600,480]:type==='cover'?[600,600]:[i.width,i.height];
 const sizes={detail:'(max-width: 850px) calc(100vw - 40px), (max-width: 1432px) 50vw, 700px',product:'(max-width: 520px) calc(100vw - 32px), (max-width: 850px) calc((100vw - 58px) / 2), (max-width: 1432px) 30vw, 424px',cover:'(max-width: 520px) calc((100vw - 44px) / 2), (max-width: 850px) calc((100vw - 64px) / 2), (max-width: 1150px) calc((100vw - 112px) / 3), (max-width: 1432px) calc((100vw - 160px) / 3), 424px',splash:'(max-width: 520px) calc(100vw - 32px), (max-width: 850px) calc(100vw - 40px), (max-width: 1432px) 45vw, 610px',hero:'(max-width: 520px) max(100vw, calc(154.7svh - 124px)), max(100vw, calc(177.8svh - 164px))'};
 const srcset=i.srcset?i.srcset.split(',').map(s=>{const [p,w]=s.trim().split(/\s+/);return media(p)+' '+w}).join(', '):'';
 const klass=type==='hero'?' class="hero-image"':type==='splash'?' class="collection-photo"':'';
 return '<img'+klass+' src="'+esc(media(i.src))+'" alt="'+esc(i.alt[l])+'" width="'+dims[0]+'" height="'+dims[1]+'" '+(type==='hero'||type==='splash'||type==='detail'?'fetchpriority="high"':('loading="'+(idx<3?'eager':'lazy')+'" fetchpriority="'+(idx<3?'auto':'low')+'" decoding="async"'))+(srcset?' srcset="'+esc(srcset)+'" sizes="'+esc(sizes[type])+'"':'')+'>';
}
const cover=c=>c.cover||activeProducts(c).find(p=>p.images.length)?.images[0]||null;
function card(p,l,settings,idx,media){
 const t=langText[l],name=p.name[l],json=esc(JSON.stringify({name,code:p.code,images:p.images.map(i=>media(i.src)),alts:p.images.map(i=>i.alt[l]||'')}));const tel=settings.phone.replace('+','');const link='https://wa.me/'+tel+'?text='+encodeURIComponent(t.lead(name,p.code));
 const details=[p.description[l],p.material[l]?t.material+': '+p.material[l]:'',p.dimensions?t.dimensions+': '+p.dimensions:'',t[p.availability]||''].filter(Boolean);
 return '<article class="product"><button type="button" class="product-open" data-product="'+json+'" aria-label="'+esc(t.viewLabel(name))+'">'+image(p.images[0],l,'product',idx,media)+'<span class="photo-count">'+esc(t.pic(p.images.length))+'</span></button><div class="product-body"><div><div class="product-code">'+esc(p.code)+'</div><h2 class="product-title"><a href="'+productRoutes(p)[l]+'">'+esc(name)+'</a></h2><a class="product-detail-link" href="'+productRoutes(p)[l]+'">'+(l==='sq'?'Shiko detajet →':'View details →')+'</a>'+details.map(z=>'<p style="font-size:.85rem;color:var(--muted);margin:.35rem 0">'+esc(z)+'</p>').join('')+'</div><div class="product-actions"><button type="button" class="btn btn-outline" data-product="'+json+'">'+t.view+'</button><a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+t.quote+'</a></div></div></article>'
}
function settingsReplace(template,s){
 // Template substitutions only, never interpret user text as markup.
 const spaced=s.phone==='+355682074142'?'+355 68 207 4142':s.phone;
 return template.replaceAll('mobilerialberti21@gmail.com',esc(s.email)).replaceAll('+355 68 207 4142',esc(spaced)).replaceAll('+355682074142',esc(s.phone)).replaceAll('wa.me/355682074142','wa.me/'+s.phone.slice(1)).replaceAll('Rruga Nacionale Tiranë – Fushë Krujë, Nikël',esc(s.address)).replaceAll('Tirana–Fushë Krujë National Road, Nikël',esc(s.address))
}
function renderGuide(key,l){
 const g=guides[key]?.[l];if(!g)return '';
 const contact=(l==='sq'?'/':'/en/')+'#kontakt', faq=l==='sq'?'Pyetje të shpeshta':'Frequently asked questions';
 const cta=l==='sq'?'Kontaktoni për ofertë':'Contact us for a quote';
 return '<section class="seo-guide" aria-labelledby="seo-guide-title"><div class="wrap seo-guide-inner"><div><h2 id="seo-guide-title">'+esc(g.title)+'</h2><p>'+esc(g.intro)+'</p><a class="btn btn-outline" href="'+contact+'">'+esc(cta)+'</a></div><div class="seo-questions"><h3>'+esc(faq)+'</h3>'+g.faq.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')+'</div></div></section>';
}
export function renderHome(data,templates,l,media=x=>x){
 const cards=data.categories.filter(c=>c.visible&&cover(c)).map((c,i)=>'<a class="category-card" href="'+routes(c)[l]+'">'+image(cover(c),l,'cover',i,media)+'<div class="category-caption"><h3>'+esc(c.name[l])+'</h3><span>'+langText[l].more+'</span></div></a>').join('');
 return replace(settingsReplace(templates['home_'+l],data.settings),{CATEGORY_CARDS:cards,HOME_HERO:image(data.settings.hero,l,'hero',0,media),HOME_GUIDE:renderGuide('home',l)}).replaceAll(SITE+'/images/kopertina/kopertina-1.webp',SITE+data.settings.hero.src);
}
export function renderCategory(data,templates,c,l,media=x=>x){
 const t=langText[l],path=routes(c),canonical=SITE+path[l];const p=c.visible?activeProducts(c).filter(x=>x.images.length).sort((a,b)=>Number(b.featured)-Number(a.featured)):[];
 const seoTitle=c.seoTitle[l]||c.name[l]+' | Mobileri Alberti',seoDesc=c.seoDescription[l]||c.description[l]||c.name[l]+' – Mobileri Alberti';
 const tabs=data.categories.filter(x=>x.visible&&cover(x)).map(x=>'<a href="'+routes(x)[l]+'"'+(x.id===c.id?' class="active" aria-current="page"':'')+'>'+esc(x.name[l])+'</a>').join('');
 const breadcrumb=JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:t.home,item:SITE+(l==='sq'?'/':'/en/')},{'@type':'ListItem',position:2,name:c.name[l],item:canonical}]}).replace(/</g,'\\u003c');
 let output=replace(settingsReplace(templates['category_'+l],data.settings),{SEO_TITLE:esc(seoTitle),SEO_DESCRIPTION:esc(seoDesc),OG_IMAGE:esc(SITE+(cover(c)||data.settings.hero).src),CANONICAL:esc(canonical),ALT_SQ:SITE+path.sq,ALT_EN:SITE+path.en,PATH_SQ:path.sq,PATH_EN:path.en,BREADCRUMB_JSON:breadcrumb,CATEGORY_NAME:esc(c.name[l]),CATEGORY_DESCRIPTION:esc(c.description[l]),CATEGORY_HERO:image(cover(c)||data.settings.hero,l,'splash',0,media),CATEGORY_TABS:tabs,CATEGORY_GUIDE:c.visible?renderGuide(c.id,l):'',PRODUCT_COUNT:t.count(p.length),PRODUCTS:p.length?p.map((x,i)=>card(x,l,data.settings,i,media)).join(''):'<p>'+esc(c.visible?t.empty:t.unavailable)+'</p>'});
 if(!c.visible)output=output.replace('index,follow,max-image-preview:large','noindex,follow');
 // Dynamic gallery WhatsApp phone is read from the same page by the gallery script.
 return output.replace('<head>','<head><link rel="stylesheet" href="/product-detail.v1.css"><meta name="contact-phone" content="'+esc(data.settings.phone)+'">')
}
// One statically generated page for each published product and language.
function detailThumbnails(p,l,media){
 if(p.images.length<2)return '';
 const label=l==='sq'?'Fotografi të tjera të modelit':'More photos of this model';
 return '<div class="detail-thumbnails" aria-label="'+esc(label)+'">'+p.images.slice(1).map(i=>{
  const src=esc(media(i.src)),alt=esc(i.alt[l]||p.name[l]);
  const srcset=i.srcset?i.srcset.split(',').map(s=>{const [path,w]=s.trim().split(/\s+/);return media(path)+' '+w}).join(', '):'';
  return '<a href="'+src+'" target="_blank" rel="noopener noreferrer"><img src="'+src+'" alt="'+alt+'" width="'+i.width+'" height="'+i.height+'" loading="lazy" decoding="async" fetchpriority="low"'+(srcset?' srcset="'+esc(srcset)+'" sizes="112px"':'')+'></a>';
 }).join('')+'</div>';
}
export function renderProduct(data,templates,c,p,l,media=x=>x){
 const t=langText[l],sq=l==='sq',paths=productRoutes(p),canonical=SITE+paths[l],categoryPath=routes(c)[l],home=sq?'/':'/en/';
 const name=p.name[l],desc=p.description[l].trim();
 const fallback=sq?('Shikoni fotografitë e modelit '+name+' ('+p.code+') nga Mobileri Alberti në Nikël. Na kontaktoni për detaje dhe ofertë.'):('Explore photos of '+name+' ('+p.code+') from Mobileri Alberti in Nikël. Contact us for details and a quote.');
 const title=name+' – '+p.code+' | Mobileri Alberti';
 const details=[p.material[l]?[t.material,p.material[l]]:null,p.dimensions?[t.dimensions,p.dimensions]:null,t[p.availability]?[sq?'Disponueshmëria':'Availability',t[p.availability]]:null].filter(Boolean);
 const gallery=esc(JSON.stringify({name,code:p.code,images:p.images.map(i=>media(i.src)),alts:p.images.map(i=>i.alt[l]||name)}));
 const quote='https://wa.me/'+data.settings.phone.slice(1)+'?text='+encodeURIComponent(t.lead(name,p.code));
 const schema={'@context':'https://schema.org','@graph':[
 {'@type':'BreadcrumbList',itemListElement:[{ '@type':'ListItem',position:1,name:t.home,item:SITE+home},{'@type':'ListItem',position:2,name:c.name[l],item:SITE+categoryPath},{'@type':'ListItem',position:3,name,item:canonical}]},
 {'@type':'WebPage',name,url:canonical,inLanguage:l,description:desc||fallback,primaryImageOfPage:{'@type':'ImageObject',url:SITE+p.images[0].src},image:p.images.map(i=>({'@type':'ImageObject',contentUrl:SITE+i.src,caption:i.alt[l]||name}))}
 ]};
 const related=activeProducts(c).filter(x=>x.id!==p.id&&x.images.length).slice(0,3);
 const body='<section class="detail-section"><div class="wrap"><nav class="breadcrumb" aria-label="'+(sq?'Rruga e navigimit':'Breadcrumb')+'"><a href="'+home+'">'+t.home+'</a><span>/</span><a href="'+categoryPath+'">'+esc(c.name[l])+'</a><span>/</span><span aria-current="page">'+esc(name)+'</span></nav><div class="detail-grid"><div class="product detail-media"><button class="product-open detail-photo" type="button" data-product="'+gallery+'" aria-label="'+esc(t.viewLabel(name))+'">'+image(p.images[0],l,'detail',0,media)+'<span class="photo-count">'+esc(t.pic(p.images.length))+'</span></button><button type="button" class="btn btn-outline detail-gallery" data-product="'+gallery+'">'+t.view+'</button>'+detailThumbnails(p,l,media)+'</div><div class="detail-copy"><a class="detail-category" href="'+categoryPath+'">'+esc(c.name[l])+'</a><div class="product-code">'+esc(p.code)+'</div><h1>'+esc(name)+'</h1><p class="detail-description">'+esc(desc||fallback)+'</p>'+(details.length?'<dl class="detail-specs">'+details.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+'<a class="btn detail-quote" href="'+esc(quote)+'" target="_blank" rel="noopener noreferrer">'+t.quote+' · WhatsApp</a><a class="detail-back" href="'+categoryPath+'">'+(sq?'← Kthehu te koleksioni':'← Back to collection')+'</a></div></div></div></section>'+
 (related.length?'<section class="detail-related"><div class="wrap"><h2>'+(sq?'Modele të tjera nga ky koleksion':'More models from this collection')+'</h2><div class="products">'+related.map((x,i)=>card(x,l,data.settings,i+3,media)).join('')+'</div></div></section>':'');
 const template=settingsReplace(templates['category_'+l],data.settings)
  .replace(/<section class="collection-hero">[\s\S]*?%%CATEGORY_GUIDE%%/,'%%PRODUCT_DETAIL_BODY%%')
  .replace('property="og:type" content="website"','property="og:type" content="product"')
  .replaceAll('href="privatesia.html"','href="/privatesia.html"');
 return replace(template,{PRODUCT_DETAIL_BODY:body,SEO_TITLE:esc(title),SEO_DESCRIPTION:esc((desc||fallback).slice(0,300)),OG_IMAGE:esc(SITE+p.images[0].src),CANONICAL:esc(canonical),ALT_SQ:SITE+paths.sq,ALT_EN:SITE+paths.en,PATH_SQ:paths.sq,PATH_EN:paths.en,BREADCRUMB_JSON:JSON.stringify(schema).replace(/</g,'\\u003c')}).replace('<head>','<head><link rel="stylesheet" href="/product-detail.v1.css"><meta name="contact-phone" content="'+esc(data.settings.phone)+'">');
}
export function renderProductPages(data,templates){
 const out={};
 for(const c of data.categories.filter(c=>c.visible))for(const p of activeProducts(c).filter(p=>p.images.length))for(const l of ['sq','en'])out[productRoutes(p)[l].slice(1)+'index.html']=renderProduct(data,templates,c,p,l);
 return out;
}
export function renderSitemap(data,date=new Date().toISOString().slice(0,10)){
 const urls=[];const add=(paths,images,includeDate=true)=>{const uris=[...new Set(images.filter(Boolean).map(i=>i.src))];for(const l of ['sq','en'])urls.push('<url><loc>'+SITE+paths[l]+'</loc>'+(includeDate?'<lastmod>'+date+'</lastmod>':'')+['sq','en','x-default'].map(k=>'<xhtml:link rel="alternate" hreflang="'+k+'" href="'+SITE+paths[k==='en'?'en':'sq']+'"/>').join('')+uris.map(p=>'<image:image><image:loc>'+esc(SITE+p)+'</image:loc></image:image>').join('')+'</url>')};
 const cats=data.categories.filter(c=>c.visible&&cover(c));add({sq:'/',en:'/en/'},[data.settings.hero,...cats.map(cover),{src:'/images/dhoma-gjumi/dhoma-239.webp'}]);for(const c of cats){add(routes(c),[cover(c),...activeProducts(c).flatMap(p=>p.images)]);for(const p of activeProducts(c).filter(p=>p.images.length))add(productRoutes(p),p.images,false);}
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+urls.join('\n')+'\n</urlset>\n'
}
export function renderFiles(data,templates){
 const errs=validate(data,{publish:true});if(errs.length)throw Error(errs.join('\n'));
 const out={'index.html':renderHome(data,templates,'sq'),'en/index.html':renderHome(data,templates,'en'),'sitemap.xml':renderSitemap(data),'admin/catalog-data.json':JSON.stringify(data,null,2)+'\n','catalog.json':JSON.stringify(data.categories.filter(c=>c.visible).map(c=>({slug:c.slug,name:c.name.sq,cover:(cover(c)||data.settings.hero).src.slice(1),products:activeProducts(c).map(p=>({name:p.name.sq,code:p.code,images:p.images.map(i=>i.src.slice(1))}))})),null,2)+'\n'};
 for(const c of data.categories){out[c.slug+'.html']=renderCategory(data,templates,c,'sq');out['en/'+c.enSlug+'/index.html']=renderCategory(data,templates,c,'en')}
 return out;
}

