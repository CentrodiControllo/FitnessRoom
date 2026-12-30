import config from './firebase-config.js';
import rosy from './firebase-rosy-config.js';
export const protectedMode=location.hostname==='fitnessroom-protected.pasquale-lmpsrl.workers.dev';
export const projectChoice=()=>localStorage.getItem('fitness-protected-project')==='rosy'?'rosy':'fitness';
export const selectedConfig=()=>projectChoice()==='rosy'?rosy:config;
export async function serverSession(user){
 const token=await user.getIdToken();
 const r=await fetch('/api/session',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});
 if(!r.ok)throw Error(r.status===403?'Account non autorizzato.':'Verifica accesso non riuscita.');
}
export async function clearSession(){
 const r=await fetch('/api/logout',{method:'POST',cache:'no-store'});
 if(!r.ok)throw Error('Uscita non confermata: riprova.');
}
