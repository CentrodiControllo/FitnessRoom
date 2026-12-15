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
function returnLocal() {
  localStorage.removeItem("fitness-account-mode");
  location.reload();
}
export async function connect(config) {
  const main = document.querySelector("main");
  main.innerHTML =
    "<section><p>Verifica account…</p><button>Torna ai dati locali</button></section>";
  main.querySelector("button").onclick = returnLocal;
  const app = initializeApp(config),
    auth = getAuth(app);
  await auth.authStateReady();
  if (!auth.currentUser) {
    document.querySelector("main").innerHTML =
      '<section><h1>Accesso personale</h1><form><input type=email placeholder="Email" required><input type=password placeholder="Password" required><button>Accedi</button><button type=button>Recupera password</button></form><button id="local">Torna ai dati locali</button></section>';
    document.querySelector("#local").onclick = returnLocal;
    const form = document.querySelector("form");
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await signInWithEmailAndPassword(auth, form[0].value, form[1].value);
        location.reload();
      } catch (error) {
        alert(
          [
            "auth/configuration-not-found",
            "auth/operation-not-allowed",
          ].includes(error.code)
            ? "Accesso email non ancora abilitato su Firebase."
            : "Accesso non riuscito. Controlla email, password e connessione.",
        );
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
  const uid = auth.currentUser.uid;
  const exit = async () => {
    localStorage.removeItem("fitness-account-mode");
    await signOut(auth);
    returnLocal();
  };
  auth.onAuthStateChanged((user) => {
    if (user?.uid !== uid) location.reload();
  });
  try {
    return await startSync(getFirestore(app), uid, exit);
  } catch (error) {
    main.innerHTML =
      "<section><p></p><button>Esci e torna ai dati locali</button></section>";
    main.querySelector("p").textContent =
      error.code === "permission-denied"
        ? "Account non autorizzato. Verifica utente e regole Firestore."
        : "Archivio non raggiungibile. Controlla la rete e ricarica la pagina.";
    main.querySelector("button").onclick = exit;
    return new Promise(() => {});
  }
}

import { getDocFromServer } from "firebase/firestore";
async function encode(data) {
  const json = JSON.stringify({
    ...data,
    plans: data.plans.map((list) => list.map((p) => ({ ...p, pdf: "" }))),
  });
  if (!globalThis.CompressionStream) return json;
  const bytes = new Uint8Array(
    await new Response(
      new Blob([json]).stream().pipeThrough(new CompressionStream("gzip")),
    ).arrayBuffer(),
  );
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return "gz:" + btoa(binary);
}
async function decode(body, local) {
  if (body.startsWith("gz:")) {
    const bytes = Uint8Array.from(atob(body.slice(3)), (c) => c.charCodeAt(0));
    body = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text();
  }
  const data = JSON.parse(body);
  data.plans.forEach((list, k) =>
    list.forEach((p) => {
      p.pdf = local?.plans[k].find((old) => old.id === p.id)?.pdf || "";
    }),
  );
  return data;
}

export async function startSync(db, uid, exit) {
  const key = "fitness-user-" + uid,
    ref = doc(db, "users", uid);
  const status = (s) => (document.querySelector("#status").textContent = s);
  let record = await get(key);
  if (!record) {
    const first = (await getDocFromServer(ref)).data();
    record = first
      ? { rev: first.rev, data: await decode(first.body) }
      : { rev: 0 };
    await set(key, record);
  }
  let sending = false,
    conflict = false,
    closed = false,
    timer,
    deferred;
  const warn = () => {
    conflict = true;
    status("Conflitto · apri Altro");
  };
  const offline = () =>
    status(record.pending ? "Offline · in attesa" : "Offline");
  const ok = () =>
    status(navigator.onLine ? "Sincronizzato · PDF locali" : "Offline");
  async function flush() {
    if (closed || sending || conflict || !record.pending) return;
    if (!navigator.onLine) return offline();
    sending = true;
    try {
      while (record.pending && !closed) {
        const { pending: id, rev, data } = record;
        const body = await encode(data);
        if (new TextEncoder().encode(body).length >= 700000) {
          status("Spazio esaurito · esporta il backup");
          return;
        }
        await runTransaction(db, async (tx) => {
          const server = (await tx.get(ref)).data();
          if (server?.id === id) return;
          if ((server?.rev ?? 0) !== rev) {
            warn();
            throw Error("Conflitto");
          }
          tx.set(ref, { body, rev: rev + 1, id });
        });
        record.rev = rev + 1;
        if (record.pending === id) delete record.pending;
        await set(key, record);
      }
      ok();
    } catch (error) {
      if (!conflict)
        status(
          error.code === "permission-denied"
            ? "Accesso negato · copia locale"
            : "Errore · modifiche in attesa",
        );
    } finally {
      sending = false;
      if (deferred) {
        const latest = deferred;
        deferred = null;
        remote(latest);
      }
    }
  }
  async function remote(snap) {
    if (
      closed ||
      conflict ||
      snap.metadata.hasPendingWrites ||
      snap.metadata.fromCache
    )
      return;
    if (sending) {
      deferred = snap;
      return;
    }
    const server = snap.data();
    if ((server?.rev ?? 0) === record.rev) {
      if (record.pending) flush();
      else ok();
      return;
    }
    if (server?.id && record.pending === server.id) return flush();
    if (record.pending || !server || server.rev < record.rev) return warn();
    try {
      const data = await decode(server.body, record.data);
      if (record.pending || sending) return warn();
      if (server.rev <= record.rev) return;
      if (document.querySelector("input:focus,textarea:focus,#draft,#confirm0"))
        return warn();
      closed = true;
      await set(key, { rev: server.rev, data });
      location.reload();
    } catch {
      closed = false;
      status("Errore di lettura · copia locale conservata");
    }
  }
  status(navigator.onLine ? "Connessione…" : "Offline");
  const stop = onSnapshot(ref, { includeMetadataChanges: true }, remote, () =>
    status("Accesso negato · verifica le regole"),
  );
  window.addEventListener("offline", offline);
  window.addEventListener("online", flush);
  setInterval(flush, 30000);
  return {
    key,
    initial: record.data,
    get empty() {
      return record.rev === 0 && !record.pending;
    },
    get conflict() {
      return conflict;
    },
    async reloadServer() {
      const server = (await getDocFromServer(ref)).data();
      if (!server) throw Error("Copia remota assente");
      const data = await decode(server.body, record.data);
      await set(key + "-precedente", record.data);
      closed = true;
      await set(key, { rev: server.rev, data });
      location.reload();
    },
    async save(data) {
      if (closed || JSON.stringify(record.data) === JSON.stringify(data))
        return;
      record.data = structuredClone(data);
      record.pending = crypto.randomUUID();
      await set(key, record);
      if (conflict) return warn();
      if (!navigator.onLine) return offline();
      status("In attesa");
      clearTimeout(timer);
      timer = setTimeout(flush, 600);
    },
    async logout() {
      if (
        record.pending &&
        !confirm(
          "Modifiche non sincronizzate. Resteranno sul dispositivo fino al prossimo accesso con questo account. Uscire?",
        )
      )
        throw Error("Uscita annullata");
      closed = true;
      stop();
      await exit();
    },
  };
}
