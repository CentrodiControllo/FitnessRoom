import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import {
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
} from "firebase/firestore";
import { get, set } from "idb-keyval";
function returnLocal(){
  localStorage.removeItem("fitness-account-mode");
  location.reload();
}
export async function connect(config) {
  const main=document.querySelector("main");
  main.innerHTML='<section><p>Verifica account…</p><button>Torna ai dati locali</button></section>';
  main.querySelector("button").onclick=returnLocal;
  const app = initializeApp(config),
    auth = getAuth(app);
  await auth.authStateReady();
  if (!auth.currentUser) {
    document.querySelector("main").innerHTML =
      '<section><h1>Accesso personale</h1><form><input type=email placeholder="Email" required><input type=password placeholder="Password" required><button>Accedi</button><button type=button>Recupera password</button></form><button id="local">Torna ai dati locali</button></section>';
    document.querySelector("#local").onclick=returnLocal;
    const form = document.querySelector("form");
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await signInWithEmailAndPassword(auth, form[0].value, form[1].value);
        location.reload();
      } catch (error) {
        alert(["auth/configuration-not-found","auth/operation-not-allowed"].includes(error.code)?"Accesso email non ancora abilitato su Firebase.":"Accesso non riuscito. Controlla email, password e connessione.");
      }
    };
    form[3].onclick = async () => {
      try {
        await sendPasswordResetEmail(auth, form[0].value);
        alert("Controlla la posta");
      } catch {
        alert("Verifica email e connessione");
      }
    };
    return new Promise(() => {});
  }
  if(import.meta.env.VITE_ENABLE_SYNC!=="true"){
    main.innerHTML='<section><h1>Accesso effettuato</h1><p>Sincronizzazione in attesa della verifica delle regole di sicurezza. Nessun dato trasferito dall’archivio locale.</p><button>Esci e torna ai dati locali</button></section>';
    main.querySelector("button").onclick=async()=>{await signOut(auth);returnLocal()};
    return new Promise(()=>{});
  }
  const uid = auth.currentUser.uid,
    key = "fitness-user-" + uid,
    ref = doc(getFirestore(app), "users", uid);
  auth.onAuthStateChanged((user) => {
    if (user?.uid !== uid) location.reload();
  });
  let record = (await get(key)) || { rev: 0 },
    sending = false,
    conflict = false;
  const status = (s) => (document.querySelector("#status").textContent = s);
  const payload = (data) =>
    JSON.stringify({
      ...data,
      plans: data.plans.map((list) => list.map((p) => ({ ...p, pdf: "" }))),
    });
  async function flush() {
    if (conflict || sending || !record.pending) return;
    if (!navigator.onLine) {
      status("Offline · in attesa");
      return;
    }
    sending = true;
    try {
      while (record.pending) {
        const body = payload(record.data),
          rev = record.rev;
        const id = crypto.randomUUID();
        await runTransaction(ref.firestore, async (tx) => {
          const snap = await tx.get(ref);
          if ((snap.data()?.rev || 0) !== rev) {
            conflict = true;
            throw Error("Conflitto");
          }
          tx.set(ref, { body, rev: rev + 1, id });
        });
        record.rev++;
        record.pending = body !== payload(record.data);
        await set(key, record);
      }
      status("Sincronizzato · PDF locali");
    } catch {
      status(
        conflict ? "Conflitto · esporta la copia locale" : "Errore · in attesa",
      );
    } finally {
      sending = false;
    }
  }
  function remote(snap) {
    if (snap.metadata.hasPendingWrites || snap.metadata.fromCache || sending)
      return;
    const server = snap.data();
    if (!server || server.rev === record.rev) {
      if (!record.pending) status("Sincronizzato · PDF locali");
      else flush();
      return;
    }
    if (record.pending || server.rev < record.rev) {
      conflict = true;
      status("Conflitto · esporta la copia locale");
      return;
    }
    const data = JSON.parse(server.body);
    data.plans.forEach((list, k) =>
      list.forEach(
        (p) =>
          (p.pdf = record.data?.plans[k].find((a) => a.id === p.id)?.pdf || ""),
      ),
    );
    record = { rev: server.rev, data };
    set(key, record).then(() => location.reload());
  }
  onSnapshot(ref, { includeMetadataChanges: true }, remote, () =>
    status("Errore di accesso"),
  );
  window.addEventListener("online", flush);
  setInterval(flush, 30000);
  return {
    key,
    initial: record.data,
    async save(data) {
      if (JSON.stringify(record.data) === JSON.stringify(data)) return;
      record.data = structuredClone(data);
      record.pending = true;
      await set(key, record);
      status("In attesa");
      flush();
    },
    async logout() {
      if (record.pending || sending) throw Error("Attendi la sincronizzazione");
      await signOut(auth);
      location.reload();
    },
  };
}
