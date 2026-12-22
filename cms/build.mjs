import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {dirname} from 'node:path';
import {SITE,renderFiles,renderProductPages} from '../admin/catalog-engine.mjs';
await fs.rm('dist',{recursive:true,force:true});await fs.mkdir('dist',{recursive:true});
for(const entry of await fs.readdir('.',{withFileTypes:true})){
 if(entry.isDirectory()&&['admin','images','en'].includes(entry.name))await fs.cp(entry.name,'dist/'+entry.name,{recursive:true});
 if(entry.isFile()&&(/\.(html|css|js|svg|xml)$/.test(entry.name)||['_headers','robots.txt','catalog.json'].includes(entry.name)))await fs.copyFile(entry.name,'dist/'+entry.name);
}
// Derive public pages from the same catalogue the admin edits. Product pages
// are build artifacts, not extra commits or runtime functions.
const data=JSON.parse(await fs.readFile('admin/catalog-data.json','utf8'));
const templates=JSON.parse(await fs.readFile('admin/templates.json','utf8'));
const generated={...renderFiles(data,templates),...renderProductPages(data,templates)};
for(const [path,body] of Object.entries(generated)){
 if(path.startsWith('admin/'))continue;
 await fs.mkdir(dirname('dist/'+path),{recursive:true});
 await fs.writeFile('dist/'+path,body);
}
// Optional future domain migration: set PUBLIC_SITE_URL on Netlify after DNS
// and HTTPS are ready. Never use a Deploy Preview hostname for canonicals.
const configuredUrl=process.env.PUBLIC_SITE_URL?.trim();
if(configuredUrl){
 const url=new URL(configuredUrl);
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash||url.hostname.includes('--'))throw Error('PUBLIC_SITE_URL must be the production HTTPS origin');
 async function updateOrigin(dir){
  for(const e of await fs.readdir(dir,{withFileTypes:true})){
   const p=dir+'/'+e.name;
   if(e.isDirectory()&&!['admin','images'].includes(e.name))await updateOrigin(p);
   else if(e.isFile()&&(/\.(html|xml)$/.test(e.name)||e.name==='robots.txt')){
    const body=await fs.readFile(p,'utf8');await fs.writeFile(p,body.replaceAll(SITE,url.origin));
   }
  }
 }
 await updateOrigin('dist');
}
if(process.env.CONTEXT==='deploy-preview'||process.env.CONTEXT==='branch-deploy'){
 await fs.appendFile('dist/_headers','\n/*\n  X-Robots-Tag: noindex, nofollow\n');
}
// Upgrade public pages at deploy time, including category pages created by the admin.
async function upgradeConsent(dir) {
  for (const entry of await fs.readdir(dir,{withFileTypes:true})) {
    const path=dir+'/'+entry.name;
    if(entry.isDirectory() && entry.name!=='images' && entry.name!=='admin') {
      await upgradeConsent(path);
    } else if(entry.isFile() && entry.name.endsWith('.html')) {
      let html=await fs.readFile(path,'utf8');
      if(!html.includes('analytics.0eee3331.js')) continue;
      const en=/<html\b[^>]*\blang=["']en\b/i.test(html);
      const copy=en?{
        title:'Privacy settings',description:'Choose whether to allow website statistics (Google Analytics) and advertising measurement and remarketing (Meta Pixel). Both are optional. You can change your choice at any time.',
        analytics:'Website statistics',marketing:'Advertising (Meta Pixel)',reject:'Decline all',accept:'Accept all',save:'Save choices',more:'Learn more about privacy',privacy:'/en/privacy/',
        heading:'Advertising and Meta Pixel',
        policy:'With separate advertising consent, Meta Pixel measures page visits, product gallery openings and clicks to WhatsApp to evaluate Facebook and Instagram ads and build remarketing audiences. Meta may receive device and browser information, page URLs, cookie identifiers and product codes. We do not intentionally send message contents or customer contact details. A click does not confirm a completed enquiry or order. See <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta’s privacy policy</a>.',
        choiceHeading:'Your choices',choicePolicy:'Your separate statistics and advertising choices are stored in your browser for up to 180 days. Change them at any time using Privacy settings. Declining does not restrict catalogue browsing or contact. On withdrawal we stop the relevant tracking and attempt to remove its first-party cookies. This does not automatically delete previously collected data.'
      }:{
        title:'Cilësimet e privatësisë',description:'Zgjidhni nëse lejoni statistikat e faqes (Google Analytics) dhe matjen e reklamave e rimarketingun (Meta Pixel). Të dyja janë opsionale. Mund ta ndryshoni zgjedhjen kurdo.',
        analytics:'Statistikat e faqes',marketing:'Reklamat (Meta Pixel)',reject:'Refuzoj të gjitha',accept:'Pranoj të gjitha',save:'Ruaj zgjedhjet',more:'Më shumë për privatësinë',privacy:'/privatesia.html',
        heading:'Reklamat dhe Meta Pixel',
        policy:'Me pëlqim të veçantë për reklamat, Meta Pixel mat vizitat, hapjen e galerive të produkteve dhe klikimet drejt WhatsApp për të vlerësuar reklamat në Facebook e Instagram dhe për të krijuar audienca rimarketingu. Meta mund të marrë informacion teknik rreth pajisjes dhe shfletuesit, adresat e faqeve, identifikues cookie dhe kodet e produkteve. Nuk dërgojmë qëllimisht përmbajtje mesazhesh apo të dhëna kontakti të klientëve. Një klikim nuk konfirmon një kërkesë ose porosi të përfunduar. Shihni <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">politikën e privatësisë së Meta</a>.',
        choiceHeading:'Zgjedhjet tuaja',choicePolicy:'Zgjedhjet e veçanta për statistikat dhe reklamat ruhen në shfletues deri në 180 ditë. Mund t’i ndryshoni kurdo te Cilësimet e privatësisë. Refuzimi nuk pengon shfletimin apo kontaktin. Në rast tërheqjeje të pëlqimit, ndalim matjen përkatëse dhe përpiqemi të heqim cookie-t e saj të vendosura nga faqja. Kjo nuk fshin automatikisht të dhënat e mbledhura më parë.'
      };
      const banner='<section id="alberti-consent" class="alberti-consent" aria-labelledby="alberti-consent-title" hidden><h2 id="alberti-consent-title">'+copy.title+'</h2><p>'+copy.description+' <a href="'+copy.privacy+'">'+copy.more+'</a>.</p><div style="display:grid;gap:8px;margin-bottom:16px"><label><input type="checkbox" data-consent-analytics> '+copy.analytics+'</label><label><input type="checkbox" data-consent-marketing> '+copy.marketing+'</label></div><div class="alberti-consent-actions"><button type="button" data-consent-action="reject">'+copy.reject+'</button><button type="button" data-consent-action="accept">'+copy.accept+'</button><button type="button" data-consent-action="save" style="grid-column:1/-1">'+copy.save+'</button></div></section>';
      if(!/<section id="alberti-consent"[\s\S]*?<\/section>/.test(html)) throw new Error('Missing consent banner: '+path);
      html=html.replace(/<section id="alberti-consent"[\s\S]*?<\/section>/,banner)
        .replace(/(?:\/)?analytics\.0eee3331\.js/g,'/analytics-meta.v1.js');
      if(path==='dist/privatesia.html' || path==='dist/en/privacy/index.html') {
        const pattern=en?/<h2>Your choice<\/h2><p>[\s\S]*?<\/p>/:/<h2>Zgjedhja juaj<\/h2><p>[\s\S]*?<\/p>/;
        if(!pattern.test(html)) throw new Error('Missing privacy choice section: '+path);
        html=html.replace(pattern,'<h2>'+copy.heading+'</h2><p>'+copy.policy+'</p><h2>'+copy.choiceHeading+'</h2><p>'+copy.choicePolicy+'</p>');
      }
      await fs.writeFile(path,html);
    }
  }
}
await upgradeConsent('dist');
// Redirect Identity email callbacks to the admin before analytics loads.
for(const page of ['dist/index.html','dist/en/index.html']){
 const content=await fs.readFile(page,'utf8');
 await fs.writeFile(page,content.replace('<head>','<head><script src="/admin/identity-redirect.js"></script>'));
}
await build({entryPoints:['cms/identity-client.mjs'],bundle:true,format:'esm',platform:'browser',minify:true,outfile:'dist/admin/identity-client.js'});
console.log('Mobileri Alberti: public catalog and admin assets prepared; backend sources excluded from publish directory.');

