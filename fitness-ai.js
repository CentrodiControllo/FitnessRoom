import {askFitnessAI, promptFor} from "./fitness-ai-client.js";
const esc = s => String(s ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
export const fitnessAIButton = (kind,context) =>
  `<button type="button" class="fitness-ai-button" data-fitness-ai="${kind}" data-ai-context="${esc(context)}">${kind==="exercise"?"Spiegazione IA":"Preparazione IA"}</button>`;
export function fitnessAIPanel(user) {
  return `<section><h2>Assistente IA</h2><p>Modello GPT-6 Luna · autorizzazioni e budget gestiti da ControlRoom.</p>${user?'<label>Codice utente per autorizzazione<input readonly id="fitnessAiUid" value="'+esc(user.uid)+'"></label><button type="button" data-fitness-ai="copy">Copia codice utente</button>':'<small>Accedi con Firebase per usare l’assistente IA.</small>'}<small>Le risposte non cambiano piani o dati personali.</small></section>`;
}
export function configureFitnessAI(getUser,getApp=()=>"fitness") {
  let dialog, allowed=false, checkedUid=null, generation=0;
  const apply=()=>document.querySelectorAll("button[data-fitness-ai]:not([data-fitness-ai=copy])").forEach(button=>{
    button.disabled=!allowed;button.title=allowed?"":"IA non abilitata o non disponibile";
  });
  async function check(){
    const n=++generation,user=getUser();checkedUid=user?.uid||null;allowed=false;apply();
    if(!user)return;
    try{
      const token=await user.getIdToken();
      const r=await fetch("https://controlroom-ai.pasquale-lmpsrl.workers.dev/v1/fitness/capability",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(10000)});
      const result=r.ok?await r.json():null;
      if(n===generation&&getUser()?.uid===checkedUid){allowed=result?.enabled===true;apply();}
    }catch{}
  }
  // Also cover buttons added by ordinary application rerenders.
  const observer=new MutationObserver(apply);
  observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener("focus",()=>void check());
  setInterval(()=>{if(!document.hidden)void check();},60000);
  void check();
  document.addEventListener("click", async event => {
    const button = event.target.closest("button[data-fitness-ai]");
    if (!button) return;
    if(button.dataset.fitnessAi==="copy"){
      const field=document.querySelector("#fitnessAiUid");
      if(!field)return;
      try{await navigator.clipboard.writeText(field.value);button.textContent="Codice copiato";}
      catch{field.focus();field.select();button.textContent="Copia il testo selezionato";}
      return;
    }
    if(dialog?.open||!allowed||button.disabled)return;
    const user=getUser();
    if(!user){alert("Accedi con Firebase in Altro per utilizzare l’IA.");return;}
    const kind=button.dataset.fitnessAi, context=button.dataset.aiContext;
    try{promptFor(kind,context);}catch(e){alert(e.message);return;}
    dialog=document.createElement("dialog");dialog.className="fitness-ai-dialog";
    const title=document.createElement("h2");title.textContent=kind==="exercise"?"Spiegazione esercizio":"Preparazione ricetta";
    const preview=document.createElement("p");preview.textContent=context;
    const note=document.createElement("small");
    note.textContent="Verranno inviati solo i nomi mostrati sopra, senza scheda, misure o quantità. La richiesta usa il budget condiviso di ControlRoom.";
    const output=document.createElement("p");output.className="fitness-ai-output";output.setAttribute("role","status");output.setAttribute("aria-live","polite");
    const send=document.createElement("button");send.type="button";send.className="primary";send.textContent="Chiedi a GPT-6 Luna";
    const close=document.createElement("button");close.type="button";close.textContent="Chiudi";
    const row=document.createElement("div");row.className="row";row.append(send,close);
    dialog.append(title,preview,note,row,output);
    document.body.append(dialog);
    let sending=false;
    close.onclick=()=>{if(!sending)dialog.close();};
    dialog.addEventListener("cancel",e=>{if(sending)e.preventDefault();});
    dialog.addEventListener("close",()=>{dialog.remove();dialog=null;},{once:true});
    send.onclick=async()=>{
      if(sending||!allowed||!getUser()||getUser().uid!==user.uid)return;
      if(!navigator.onLine){output.textContent="Sei offline: l’IA richiede una connessione.";return;}
      sending=true;send.disabled=true;close.disabled=true;output.textContent="Richiesta in corso…";
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),60000);
      try{
        const result=await askFitnessAI({kind,context,user,app:getApp(),signal:controller.signal});
        output.textContent=(result.complete?"":"Risposta parziale.\n")+result.text+(result.costNusd===null?"":"\n\nCosto stimato: $ "+(result.costNusd/1e9).toFixed(6));
      }catch(e){output.textContent=e.message+" "+ "Nessun nuovo invio automatico.";}
      finally{clearTimeout(timer);sending=false;close.disabled=false;send.hidden=true;}
    };
    dialog.showModal();
  });
}

