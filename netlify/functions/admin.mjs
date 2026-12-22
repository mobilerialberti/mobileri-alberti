import {getUser,login,logout,verifyRequestOrigin} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';
import {validate,imagePaths,renderFiles,esc} from '../../admin/catalog-engine.mjs';

const REPO='mobilerialberti/mobileri-alberti',OWNER_EMAIL='mobilerialberti21@gmail.com';
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}});
class HttpError extends Error{constructor(message,status=400){super(message);this.status=status}}
function token(){const t=Netlify.env.get('ALBERTI_GITHUB_TOKEN');if(!t)throw new HttpError('Lidhja e sigurt me GitHub nuk është konfiguruar ende.',503);return t}
async function gh(path,{method='GET',body}={}){
 const r=await fetch('https://api.github.com/repos/'+REPO+path,{method,headers:{Authorization:'Bearer '+token(),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Mobileri-Alberti-CMS',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 if(!r.ok){if(r.status===409||r.status===422)throw new HttpError('GitHub nuk pranoi ndryshimin. Mund të ketë një version më të ri; rifresko dhe provo përsëri.',409);throw new HttpError('GitHub nuk është i disponueshëm ose lejet nuk janë të mjaftueshme ('+r.status+').',502)}
 return r.json()
}
async function current(){const head=(await gh('/git/ref/heads/main')).object.sha;const commit=await gh('/git/commits/'+head);const catalog=await readFile('admin/catalog-data.json',head);return {head,tree:commit.tree.sha,catalog:JSON.parse(catalog)}}
async function readFile(path,sha){const r=await gh('/contents/'+path+'?ref='+encodeURIComponent(sha));if(r.encoding!=='base64'||!r.content)throw new HttpError('Skedari i katalogut nuk mund të lexohet.',502);return Buffer.from(r.content,'base64').toString('utf8')}
function production(context){return context?.deploy?.context==='production'&&context?.deploy?.published===true}
async function authorize(){const u=await getUser();if(!u)throw new HttpError('Kërkohet identifikim.',401);if(u.email?.toLowerCase()!==OWNER_EMAIL||!u.roles?.includes('admin'))throw new HttpError('Kjo llogari nuk ka akses administrativ.',403);return u}
const mediaStore=()=>getStore({name:'alberti-admin-media',consistency:'strong'});
const uploadPath=/^\/images\/admin\/[a-f0-9]{64}\.webp$/;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const key=(u,p)=>u.id+'/'+p.split('/').pop();
const webp=bytes=>bytes.length>=16&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
async function upload(req,user){
 const p=req.headers.get('x-image-path')||'';if(!uploadPath.test(p))throw new HttpError('Adresa e fotografisë nuk është e vlefshme.');
 if(req.headers.get('content-type')!=='image/webp')throw new HttpError('Pranohen vetëm fotografitë WebP.');
 const bytes=Buffer.from(await req.arrayBuffer());if(bytes.length>2_000_000||!webp(bytes)||p!=='/images/admin/'+hash(bytes)+'.webp')throw new HttpError('Fotografi e pavlefshme ose tepër e madhe.');
 await mediaStore().set(key(user,p),new Uint8Array(bytes).buffer,{metadata:{uploadedAt:new Date().toISOString()},onlyIfNew:true});return response({ok:true})
}
async function publish(req,user){
 const body=await req.json();const d=body.catalog;
 if(!d||typeof body.revision!=='string')throw new HttpError('Kërkesë e pavlefshme.');
 if(JSON.stringify(d).length>1_600_000)throw new HttpError('Katalogu është shumë i madh për një publikim.');
 const state=await current();if(state.head!==body.revision)throw new HttpError('Ka një version më të ri në GitHub. Ruaj një kopje të ndryshimeve dhe rifresko panelin para riprovimit.',409);
 const errors=validate(d,{publish:true,existing:state.catalog});if(errors.length)throw new HttpError(errors.slice(0,25).join('\n'));
 const templates=JSON.parse(await readFile('admin/templates.json',state.head));
 const files=renderFiles(d,templates);
 const tree=await gh('/git/trees/'+state.tree+'?recursive=1');if(tree.truncated)throw new HttpError('Lista e skedarëve është shumë e madhe.',502);
 const existing=new Set(tree.tree.filter(t=>t.type==='blob').map(t=>'/'+t.path));
 const oldRoutes=new Set(state.catalog.categories.flatMap(c=>[c.slug+'.html','en/'+c.enSlug+'/index.html']));
 for(const c of d.categories){for(const p of [c.slug+'.html','en/'+c.enSlug+'/index.html'])if(existing.has('/'+p)&&!oldRoutes.has(p))throw new HttpError('Adresa '+p+' përdoret nga një faqe tjetër.')}
 // Existing privacy pages retain their content and use the updated contact address.
 for(const p of ['privatesia.html','en/privacy/index.html']){
  const old=state.catalog.settings;const original=await readFile(p,state.head);files[p]=original.replaceAll(esc(old.email),esc(d.settings.email))
 }
 const entries=Object.entries(files).map(([path,content])=>({path,mode:'100644',type:'blob',content}));
 const staged=[...new Set(imagePaths(d))].filter(p=>!existing.has(p));if(staged.length>40)throw new HttpError('Publiko më pak se 40 variante fotografish në një herë.');
 for(let i=0;i<staged.length;i+=4){
  const part=await Promise.all(staged.slice(i,i+4).map(async p=>{
   if(!uploadPath.test(p))throw new HttpError('Fotografia nuk ekziston: '+p);
   const raw=await mediaStore().get(key(user,p),{type:'arrayBuffer',consistency:'strong'});if(!raw)throw new HttpError('Fotografia nuk është ngarkuar: '+p);
   const b=Buffer.from(raw);if(!webp(b)||p!=='/images/admin/'+hash(b)+'.webp')throw new HttpError('Fotografi e pavlefshme.');
   const blob=await gh('/git/blobs',{method:'POST',body:{content:b.toString('base64'),encoding:'base64'}});return {path:p.slice(1),mode:'100644',type:'blob',sha:blob.sha}
  }));entries.push(...part)
 }
 // All public output is prepared before updating the production ref.
 const nextTree=await gh('/git/trees',{method:'POST',body:{base_tree:state.tree,tree:entries}});
 const commit=await gh('/git/commits',{method:'POST',body:{message:'Përditëso katalogun nga paneli administrativ',tree:nextTree.sha,parents:[state.head]}});
 await gh('/git/refs/heads/main',{method:'PATCH',body:{sha:commit.sha,force:false}});
 return response({ok:true,revision:commit.sha})
}
export default async function handler(req,context){
 try{
  const action=new URL(req.url).searchParams.get('action');
  if(!production(context))return response({error:'Publikimi dhe hyrja reale nuk janë aktive në versionin testues.'},403);
  if(req.method==='POST')verifyRequestOrigin(req);
  if(action==='login'&&req.method==='POST'){
   const {email,password}=await req.json();if(typeof email!=='string'||email.toLowerCase()!==OWNER_EMAIL||typeof password!=='string'||password.length>300)return response({error:'Email ose fjalëkalim i pasaktë.'},401);
   try{await login(email,password);return response({ok:true})}catch{return response({error:'Identifikimi dështoi. Kontrollo të dhënat ose prit para riprovimit.'},401)}
  }
  if(action==='logout'&&req.method==='POST'){await logout();return response({ok:true})}
  const user=await authorize();
  if(action==='state'&&req.method==='GET'){const s=await current();return response({email:user.email,catalog:s.catalog,revision:s.head})}
  if(action==='upload'&&req.method==='POST')return await upload(req,user);
  if(action==='publish'&&req.method==='POST')return await publish(req,user);
  return response({error:'Veprim i panjohur.'},404)
 }catch(e){if(e instanceof HttpError)return response({error:e.message},e.status);console.error('Admin request failed:',e?.name||'Error');return response({error:'Veprimi nuk u krye. Kontrollo konfigurimin dhe provo përsëri.'},500)}
}
export const config={path:'/api/admin',method:['GET','POST']};
