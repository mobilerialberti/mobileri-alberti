import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate,renderFiles,productCount,nextCode,renderCategory,imagePaths,renderProductPages,productRoutes,SITE} from '../admin/catalog-engine.mjs';
const sitemapCount=d=>2*(1+d.categories.filter(c=>c.visible&&(c.cover||c.products.some(p=>p.visible&&p.images.length))).length+d.categories.filter(c=>c.visible).flatMap(c=>c.products.filter(p=>p.visible&&p.images.length)).length);
const seed=JSON.parse(fs.readFileSync(new URL('../admin/catalog-data.json',import.meta.url))),templates=JSON.parse(fs.readFileSync(new URL('../admin/templates.json',import.meta.url)));
test('preserves published products and original category routes',()=>{assert.ok(productCount(seed)>=48);assert.ok(seed.categories.length>=6);assert.deepEqual(validate(seed,{publish:true}),[]);const out=renderFiles(seed,templates);assert.ok(out['minibare.html'].includes('MB-12'));assert.ok(out['en/tv-units/index.html'].includes('Painted MDF'));assert.ok(out['kuzhina.html'].includes('KUZ-007'));assert.ok(out['en/kitchens/index.html'].includes('Kitchen 07'));assert.equal((out['sitemap.xml'].match(/<url>/g)||[]).length,sitemapCount(seed));assert.ok(!Object.values(out).some(x=>/%%[A-Z_]+%%/.test(x)));});
test('editing a product is bilingual and updates gallery, quote, and description',()=>{const d=structuredClone(seed),p=d.categories[0].products[0];p.name={sq:'Kuzhinë e re',en:'New kitchen'};p.description={sq:'MDF me lyerje',en:'Painted MDF'};const f=renderFiles(d,templates);assert.ok(f['kuzhina.html'].includes('Kuzhinë e re'));assert.ok(f['en/kitchens/index.html'].includes('New kitchen'));assert.ok(f['en/kitchens/index.html'].includes('Painted MDF'));assert.ok(f['kuzhina.html'].includes('KUZ-001'));});
test('adds a wardrobe category in both languages with unique codes',()=>{const d=structuredClone(seed),c={id:'dollape-rrobash',slug:'dollape-rrobash',enSlug:'wardrobes',prefix:'DR',name:{sq:'Dollapë rrobash',en:'Wardrobes'},description:{sq:'Me porosi',en:'Custom made'},seoTitle:{sq:'',en:''},seoDescription:{sq:'',en:''},visible:true,cover:seed.categories[1].cover,products:[]};d.categories.push(c);assert.equal(nextCode(d,c),'DR-001');c.products.push({...structuredClone(seed.categories[1].products[0]),id:'new-wardrobe',code:'DR-001',name:{sq:'Dollap 01',en:'Wardrobe 01'}});assert.equal(nextCode(d,c),'DR-002');assert.deepEqual(validate(d,{publish:true,existing:seed}),[]);const f=renderFiles(d,templates);assert.ok(f['index.html'].includes('/dollape-rrobash.html'));assert.ok(f['en/index.html'].includes('/en/wardrobes/'));assert.ok(f['en/wardrobes/index.html'].includes('Wardrobe 01'));assert.ok(f['kuzhina.html'].includes('/dollape-rrobash.html'));assert.equal((f['sitemap.xml'].match(/<url>/g)||[]).length,sitemapCount(d));});
test('hidden products do not appear in either public page',()=>{const d=structuredClone(seed);d.categories[0].products[0].visible=false;const f=renderFiles(d,templates);assert.ok(!f['kuzhina.html'].includes('KUZ-001'));assert.ok(!f['en/kitchens/index.html'].includes('KUZ-001'));});
test('duplicate codes, reserved slugs and invalid photos rejected',()=>{const d=structuredClone(seed);d.categories[0].products[1].code=d.categories[0].products[0].code;d.categories[1].slug='admin';d.categories[0].products[0].images[0].src='/images/../admin/index.html';assert.ok(validate(d,{publish:true,existing:seed}).length>=3);});
test('input text is escaped; no user HTML becomes active',()=>{const d=structuredClone(seed),p=d.categories[0].products[0];p.name.sq='<img src=x onerror=alert(1)>';const html=renderCategory(d,templates,d.categories[0],'sq');assert.ok(!html.includes('<img src=x'));assert.ok(html.includes('&lt;img src=x'));});
test('every original photo is retained by migration',()=>{const local=new URL('../../source/catalog.json',import.meta.url), repo=new URL('../catalog.json',import.meta.url);const original=JSON.parse(fs.readFileSync(fs.existsSync(local)?local:repo));for(const c of original)for(const p of c.products){const n=seed.categories.flatMap(x=>x.products).find(x=>x.code===p.code);assert.deepEqual(n.images.map(i=>i.src.slice(1)),p.images)}assert.ok(imagePaths(seed).length>90)});

test('SEO guidance is bilingual and follows visibility rules',()=>{const d=structuredClone(seed);let out=renderFiles(d,templates);assert.match(out['index.html'],/Mobilje me porosi për çdo ambient/);assert.match(out['en/index.html'],/Custom furniture for every room/);assert.match(out['kuzhina.html'],/Si të zgjidhni kuzhinën me porosi/);assert.match(out['en/kitchens/index.html'],/How to choose a custom kitchen/);assert.ok(out['kuzhina.html'].includes('data-product=')&&out['kuzhina.html'].includes('alts'));assert.ok(!Object.values(out).some(x=>/%%[A-Z_]+%%/.test(x)));d.categories[0].visible=false;out=renderFiles(d,templates);assert.ok(!out['kuzhina.html'].includes('seo-guide-title'));assert.match(out['kuzhina.html'],/noindex,follow/);assert.ok(!out['sitemap.xml'].includes('/kuzhina.html'));});


test('every public product has reciprocal bilingual canonical URLs, local links, images and valid breadcrumbs',()=>{
 const f=renderFiles(seed,templates),pages=renderProductPages(seed,templates);
 assert.equal(Object.keys(pages).length,2*seed.categories.filter(c=>c.visible).flatMap(c=>c.products.filter(p=>p.visible&&p.images.length)).length);
 for(const c of seed.categories.filter(c=>c.visible))for(const p of c.products.filter(p=>p.visible&&p.images.length)){
  const paths=productRoutes(p);
  for(const l of ['sq','en']){
   const path=paths[l].slice(1)+'index.html',html=pages[path];
   assert.ok(html.includes('rel="canonical" href="'+SITE+paths[l]+'"'));
   assert.ok(html.includes('hreflang="sq" href="'+SITE+paths.sq+'"'));
   assert.ok(html.includes('hreflang="en" href="'+SITE+paths.en+'"'));
   assert.ok(html.includes('href="'+paths[l]+'"'));
   assert.ok(html.includes(p.images[0].src)&&html.includes(p.code)&&html.includes('wa.me/'));
   assert.ok(html.includes('data-product=')&&html.includes('analytics.0eee3331.js'));
   assert.ok(!/%%[A-Z_]+%%/.test(html));
   assert.equal((html.match(/<h1>/g)||[]).length,1);
   const json=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
   assert.equal(json['@graph'][0].itemListElement[2].item,SITE+paths[l]);
   assert.equal(json['@graph'][1].url,SITE+paths[l]);
   assert.ok(f['sitemap.xml'].includes('<loc>'+SITE+paths[l]+'</loc>'));
   assert.ok(f[l==='sq'?c.slug+'.html':'en/'+c.enSlug+'/index.html'].includes('href="'+paths[l]+'"'));
  }
 }
});
test('new products and edits generate dynamically and retain stable routes; hidden/deleted products disappear',()=>{
 const d=structuredClone(seed),c=d.categories[0],p=c.products[0],path=productRoutes(p);
 p.code='KUZ-NEW';p.name.sq='Model i klientit';p.description.sq='Përshkrim i ri';p.material.sq='MDF';
 const q={...structuredClone(p),code:'KUZ-TEST',id:'new-product-test'};c.products.push(q);
 let pages=renderProductPages(d,templates);
 assert.ok(pages[path.sq.slice(1)+'index.html'].includes('Model i klientit'));
 assert.ok(pages[path.sq.slice(1)+'index.html'].includes('KUZ-NEW'));
 assert.ok(pages['produkte/new-product-test/index.html']);
 p.visible=false;c.products.pop();pages=renderProductPages(d,templates);
 assert.ok(!pages[path.sq.slice(1)+'index.html']);assert.ok(!pages['produkte/new-product-test/index.html']);
 assert.ok(!renderFiles(d,templates)['sitemap.xml'].includes('<loc>'+SITE+path.sq+'</loc>'));
 c.visible=false;assert.ok(!Object.keys(renderProductPages(d,templates)).some(k=>k===productRoutes(c.products[1]).en.slice(1)+'index.html'));
});
test('product detail escapes user text and does not fabricate stock, price or reviews',()=>{
 const d=structuredClone(seed),p=d.categories[0].products[0];p.name.sq='<script>alert(1)</script>';p.description.sq='%%SEO_TITLE%%';p.availability='';p.material.sq='';p.dimensions='';
 const h=renderProductPages(d,templates)[productRoutes(p).sq.slice(1)+'index.html'];
 assert.ok(!h.includes('<script>alert(1)</script>'));assert.ok(h.includes('&lt;script&gt;'));
 assert.ok(!h.includes('"offers"')&&!h.includes('"aggregateRating"')&&!h.includes('detail-specs'));
});
