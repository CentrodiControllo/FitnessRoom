import {createPublicKey,verify} from 'node:crypto';
import {publicAssets} from './public-assets.mjs';
const APP_HOST='fitnessroom-protected.pasquale-lmpsrl.workers.dev';
const OWNER='zYibNd78QVMg7AO3LAxpiMBjmnv2', ROSY='9RufQ5FxofYf2CWvrD6ZElKdFbf2';
const PROJECTS={'fitnessroom-aae40':'AIzaSyAVH_50U1963ovG3Ng0blNekNEiYh46vLk','fitnessrosy-f68cc':'AIzaSyD2PzBH3Lh8xR5Zeob8XaQy_uRGhC_OAbk'};
const COOKIE='__Host-fitness-session';
const CERTS='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
const reply=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const clear=COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0';
let cache={until:0,keys:{}};
async function cert(kid,send){
 if(Date.now()>=cache.until||!Object.hasOwn(cache.keys,kid)){
  const r=await send(CERTS,{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error();
  cache={keys:await r.json(),until:Date.now()+Math.min(Number(r.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||0),3600)*1000};
 }
 if(!Object.hasOwn(cache.keys,kid))throw Error();
 return createPublicKey(cache.keys[kid]);
}
export async function identity(token,send,now=Math.floor(Date.now()/1000)){
 try{
  if(typeof token!=='string'||token.length>3500)return null;
  const p=token.split('.');if(p.length!==3||!p.every(x=>/^[A-Za-z0-9_-]+$/.test(x)))return null;
  const h=JSON.parse(Buffer.from(p[0],'base64url')),d=JSON.parse(Buffer.from(p[1],'base64url'));
  if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||h.kid.length>128||!Object.hasOwn(PROJECTS,d.aud)||d.iss!=='https://securetoken.google.com/'+d.aud||typeof d.sub!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(d.sub)||!Number.isSafeInteger(d.exp)||d.exp<=now||!Number.isSafeInteger(d.iat)||d.iat>now||!Number.isSafeInteger(d.auth_time)||d.auth_time>d.iat)return null;
  if(!verify('RSA-SHA256',Buffer.from(p[0]+'.'+p[1]),await cert(h.kid,send),Buffer.from(p[2],'base64url')))return null;
  return {project:d.aud,uid:d.sub,exp:d.exp};
 }catch{return null;}
}
async function permitted(i,token,send){
 if(i.project==='fitnessroom-aae40'&&i.uid===OWNER)return true;
 if(i.project==='fitnessroom-aae40'&&i.uid==='PkpKxMGbPTSAMpexsX5pF15hyS62')return false;
 if(i.project==='fitnessrosy-f68cc'&&i.uid!==ROSY)return false;
 const r=await send('https://firestore.googleapis.com/v1/projects/'+i.project+'/databases/(default)/documents/fitnessAccess/'+i.uid,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)return false;
 const f=(await r.json()).fields;
 return f?.enabled?.booleanValue===true&&f?.fitness?.booleanValue===true;
}
async function lookup(i,token,send){
 const r=await send('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+PROJECTS[i.project],{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)return false;const users=(await r.json()).users;
 return users?.length===1&&users[0].localId===i.uid&&users[0].disabled!==true;
}
const fromCookie=r=>r.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
const authToken=r=>r.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];
export function makeWorker({authenticate=identity,fetcher=fetch,allowlist=publicAssets}={}){
 const publicSet=new Set(allowlist);
 async function asset(env,url,request,path){
  const u=new URL(path,url);const r=await env.ASSETS.fetch(new Request(u,{method:request.method}));
  const h=new Headers(r.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);
  return new Response(r.body,{status:r.status,headers:h});
 }
 return {async fetch(request,env){
  const url=new URL(request.url);
  if(url.hostname!==APP_HOST)return reply('Accesso non disponibile',403);
  const path=url.pathname;
  if(path==='/api/session'||path==='/api/logout'){
   if(request.method!=='POST'||request.headers.get('Origin')!==url.origin)return reply('Accesso non consentito',403);
   if(path==='/api/logout')return reply('OK',200,{'Set-Cookie':clear});
   const token=authToken(request);const i=await authenticate(token,fetcher);
   if(!i)return reply('Accesso non consentito',401,{'Set-Cookie':clear});
   try{
    if(!await lookup(i,token,fetcher)||!await permitted(i,token,fetcher))return reply('Accesso non consentito',403,{'Set-Cookie':clear});
    const ttl=Math.max(0,Math.min(3600,i.exp-Math.floor(Date.now()/1000)));
    return reply('OK',200,{'Set-Cookie':COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+ttl});
   }catch{return reply('Servizio non disponibile',503,{'Set-Cookie':clear});}
  }
  if(!['GET','HEAD'].includes(request.method))return reply('Metodo non consentito',405);
  if(publicSet.has(path))return asset(env,url,request,path);
  const t=fromCookie(request);
  let allowed=false;
  try{const i=await authenticate(t,fetcher);allowed=!!i&&await permitted(i,t,fetcher);}catch{}
  if(!allowed){
   if(path==='/'||path==='/index.html')return asset(env,url,request,'/gate.html');
   return reply('Accesso riservato',403);
  }
  if(path.startsWith('/api/')||path.startsWith('/.')||/\.map$/i.test(path))return reply('Non trovato',404);
  return asset(env,url,request,path==='/'?'/index.html':path);
 }};
}
export default makeWorker();
