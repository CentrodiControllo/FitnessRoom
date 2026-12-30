import {initializeApp,getApps} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence,signInWithEmailAndPassword,sendPasswordResetEmail,signOut,getAuth} from 'firebase/auth';
import {selectedConfig,projectChoice,serverSession} from './protected-auth.js';
// Installation is available from the public sign-in screen; this worker
// deliberately never caches authenticated content.
if(navigator.serviceWorker)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
const $=s=>document.querySelector(s), form=$('#login'), profile=$('#profile'), message=$('#message');
profile.value=projectChoice();
let busy=false;
function authFor(){
 const config=selectedConfig(),name='[DEFAULT]';
 const old=getApps().find(a=>a.name===name);
 if(old&&old.options.projectId!==config.projectId)throw Error('Cambia account e riprova.');
 if(old)return getAuth(old);
 return initializeAuth(initializeApp(config),{persistence:[indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence]});
}
const note=text=>message.textContent=text;
profile.onchange=()=>{localStorage.setItem('fitness-protected-project',profile.value);location.reload();};
async function run(action){if(busy)return;busy=true;for(const btn of document.querySelectorAll('button,select'))btn.disabled=true;try{await action();}catch(e){note(e.code?'Accesso non riuscito. Verifica le credenziali e la connessione.':e.message||'Accesso non riuscito.');}finally{busy=false;for(const btn of document.querySelectorAll('button,select'))btn.disabled=false;}}
async function enter(auth,user){try{await serverSession(user);}catch(e){await signOut(auth);throw e;}location.replace('/');}
form.onsubmit=e=>{e.preventDefault();void run(async()=>{note('Verifica account…');const auth=authFor();const result=await signInWithEmailAndPassword(auth,$('#email').value,$('#password').value);$('#password').value='';await enter(auth,result.user);});};
$('#recover').onclick=()=>void run(async()=>{if(!$('#email').reportValidity())return;await sendPasswordResetEmail(authFor(),$('#email').value);note('Se l’account esiste, controlla la posta.');});
// Reopen installed app with the existing Firebase session after cookie expiry.
void run(async()=>{const auth=authFor();await auth.authStateReady();if(auth.currentUser)await enter(auth,auth.currentUser);});
