import fs from 'node:fs/promises';
import {build} from 'esbuild';
await fs.rm('dist',{recursive:true,force:true});await fs.mkdir('dist',{recursive:true});
for(const entry of await fs.readdir('.',{withFileTypes:true})){
 if(entry.isDirectory()&&['admin','images','en'].includes(entry.name))await fs.cp(entry.name,'dist/'+entry.name,{recursive:true});
 if(entry.isFile()&&(/\.(html|css|js|svg|xml)$/.test(entry.name)||['_headers','robots.txt','catalog.json'].includes(entry.name)))await fs.copyFile(entry.name,'dist/'+entry.name);
}
// Redirect Identity email callbacks to the admin before analytics loads.
for(const page of ['dist/index.html','dist/en/index.html']){
 const content=await fs.readFile(page,'utf8');
 await fs.writeFile(page,content.replace('<head>','<head><script src="/admin/identity-redirect.js"></script>'));
}
await build({entryPoints:['cms/identity-client.mjs'],bundle:true,format:'esm',platform:'browser',minify:true,outfile:'dist/admin/identity-client.js'});
console.log('Mobileri Alberti: public catalog and admin assets prepared; backend sources excluded from publish directory.');
