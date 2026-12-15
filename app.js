import { get, set } from "idb-keyval";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
if (import.meta.env.PROD) navigator.serviceWorker?.register("./sw.js");
const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const pages = ["Home", "Allenamento", "Alimentazione", "Progressi", "Altro"],
  icons = [House,Dumbbell,Utensils,ChartColumn,Ellipsis];
let jump;
let page = 0,
  actions = [],
  focus = 0,
  kind = 0,
  draft = "",
  pdf = "",
  preview = 1,
  source = [],
  busy = false;
const config = import.meta.env.VITE_FIREBASE_CONFIG;
const cloud = config
  ? await (await import("./cloud.js")).connect(JSON.parse(config))
  : null;
const db = cloud?.key || "fitness-room-local-v1",
  now = () => Date.now(),
  date = (t) => new Date(t).toLocaleDateString("it-IT");
let d = (cloud ? structuredClone(cloud.initial) : await get(db)) ?? {
  plans: [[], []],
  history: [],
  checks: [],
  menu: [],
  cart: {},
  steps: {},
  excluded: "",
};
const active = (k) => d.plans[k].at(-1),
  btn = (label, fn, c = "") =>
    `<button class="${c}" data-i="${actions.push(fn) - 1}">${esc(label)}</button>`;
const go = (n) => {
  page = n;
  scrollTo(0, 0);
};
const save = () => (cloud ? cloud.save(d) : set(db, d));
document.onclick = async (e) => {
  const b = e.target.closest("button[data-i]");
  if (!b || busy) return;
  busy = true;
  try {
    await actions[b.dataset.i]();
    await save();
    render();
  } catch (error) {
    alert(error.message);
  } finally {
    busy = false;
  }
};
function week(t) {
  const a = new Date(t);
  a.setHours(0, 0, 0, 0);
  a.setDate(a.getDate() - ((a.getDay() + 6) % 7));
  return +a;
}
function days() {
  return [1, 2, 3]
    .map((day) =>
      btn("Giorno " + day, () => {
        if (!active(0)) {
          kind = 0;
          go(5);
          return;
        }
        const items = structuredClone(active(0).rows.filter((x) => x.day === day));
        d.session = {
          day,
          items,
          start: now(),
          version: active(0).id,
          log: [],
          end: 0,
        };
        focus = 0;
        go(1);
      }),
    )
    .join("");
}
import {createElement,House,Dumbbell,Utensils,ChartColumn,Ellipsis,CalendarDays,ChefHat,ShoppingCart,TrendingUp,Scale,Salad,CalendarRange} from "lucide"
const icon=a=>createElement(a).outerHTML
document.querySelector("strong").innerHTML=icon(Dumbbell)+' Fitness <em>Room</em>'
function home() {
 const n=d.history.filter(h=>week(h.finish)===week(now())).length
 const shopping=unique(d.menu.map(foodKey))
 const check=d.checks.at(-1)
 const last=d.history.at(-1)
 const target=(action)=>{go(2);jump=action}
 const tile=(a,label,action)=>`<button data-i="${actions.push(action)-1}">${icon(a)}${label}</button>`
 return `<div class="welcome"><h1>${new Date().getHours()<18?'Buongiorno':'Buonasera'}${d.nickname?', '+esc(d.nickname):''} 👋</h1>Pronto per il tuo allenamento?</div>
 <div class="board"><section class="lift"><h2>${icon(Dumbbell)} Allenamento di oggi</h2>
 ${d.session?`<b>Giorno ${d.session.day}</b>${btn('Riprendi allenamento',()=>go(1),'primary')}`:`<p>${active(0)?'Scegli il giorno':'Importa la scheda per iniziare'}</p><div class="day">${days()}</div>`}</section>
 <section><h2>${icon(CalendarDays)} Obiettivo settimanale</h2><small>Da lunedì</small><b>${n} di 3 completati</b><progress max="3" value="${n}"></progress><div class="row">${[1,2,3].map(i=>`<small>${i<=n?'🟢':'○'} Sessione ${i}</small>`).join('')}</div></section>
 <section class="food wide"><h2>${icon(Utensils)} Alimentazione</h2><div class="tiles">${tile(Salad,'Genera pasto',()=>target('single'))}${tile(CalendarDays,'Genera giornata',()=>target('day'))}${tile(CalendarRange,'Genera settimana',()=>target('week'))}${tile(ChefHat,'Meal Prep',()=>target('prep'))}</div></section>
 <section class="shopping"><h2>${icon(ShoppingCart)} Lista della spesa</h2>${shopping.slice(0,3).map(k=>`<small>${d.cart[k]?'✓':'○'} ${esc(k)}</small>`).join('')}${btn(shopping.length?shopping.length+' articoli ›':'Pianifica il menu ›',()=>target('shopping'))}</section>
 <section><h2>${icon(TrendingUp)} Progressi recenti</h2>${last?last.items.slice(0,2).map((x,i)=>`<small>${esc(x.name)} · ${Math.max(...logs(last,i).map(a=>a.kg))} kg</small>`).join(''):'Completa il primo allenamento.'}<br>${btn('Storico esercizi ›',()=>{go(3);jump='library'})}</section>
 <section class="wide"><h2>${icon(Scale)} Check personale</h2><div class="row">${check?`<small>${esc(check.Data)}</small>${[measures[0],measures[2],measures[6]].map(k=>`<div>${k}<br><b>${esc(check[k]||'—')}</b></div>`).join('')}`:'Registra peso e misure quando vuoi.'}${btn('Vedi progressi ›',()=>go(3),'on')}</div></section></div>`
}
const logs = (s, i) => s.log.filter((l) => l.i === i);
function previous(name) {
  return d.history
    .slice()
    .reverse()
    .flatMap((s) =>
      s.items.flatMap((x, i) =>
        x.name === name ? [{ x, s, sets: logs(s, i) }] : [],
      ),
    );
}
function summary(name) {
  return previous(name)
    .slice(0, 3)
    .map(
      ({ s, x, sets }) =>
        `<small>${date(s.finish)} · ${x.count} × ${esc(x.reps)} · ${sets.map((l) => l.kg + " kg" + (l.rep ? " × " + esc(l.rep) : "")).join(", ")}</small>`,
    )
    .join("");
}
function train() {
  const s = d.session;
  if (!s)
    return `<section>${active(0) ? "Seleziona il giorno" : "Importa la scheda per iniziare"}<p>${days()}</p></section>${archive(0)}`;
  const i = focus,
    x = s.items[i],
    n = logs(s, i).length,
    step = d.steps[x.name] || 2.5;
  const kg = x.kg ?? previous(x.name)[0]?.sets.at(-1)?.kg ?? 0;
  const adjust = (v) => (x.kg = Math.max(0, +(+$("#kg").value + v).toFixed(2)));
  return `<article>Giorno ${s.day} · ${s.log.length}/${s.items.reduce((a, b) => a + b.count, 0)} serie <small id="duration"></small><p>${s.items.map((a, j) => btn((logs(s, j).length === a.count ? "✓ " : "") + a.name, () => (focus = j), i === j ? "on" : "")).join("")}</p></article>
 <section><h2>${esc(x.name)}</h2>${x.count} × ${esc(x.reps)} · Recupero ${x.rest}s · ${esc(x.notes)}${summary(x.name)}
 <p>Serie completate ${n}/${x.count}</p><label>Carico in kg ${x.kg == null ? "(proposta)" : ""}</label>
 <div class="row">${btn("−", () => adjust(-step))}<input style="width:45%" id="kg" type=number min=0 step=any value="${kg}">${btn("+", () => adjust(step))}</div>
 Passo ${[1, 2.5, 5].map((a) => btn(a, () => (d.steps[x.name] = a), step === a ? "on" : "")).join("")}
 <label>Ripetizioni effettive<input id="rep" type=number min=0 placeholder="${esc(x.reps)}" value="${esc(x.rep)}"></label><label>Note<input id="memo" value="${esc(x.memo)}"></label></section>
 <div class="sticky"><center id="timer"></center>${
   n < x.count
     ? btn(
         "Serie completata",
         () => {
           if (
             !$("#kg").value ||
             !$("#kg").checkValidity() ||
             !$("#rep").checkValidity()
           )
             throw Error("Controlla i valori");
           adjust(0);
           s.log.push({ i, kg: x.kg, rep: $("#rep").value, time: now() });
           x.rep = "";
           s.end = now() + x.rest * 1000;
           if (n + 1 === x.count) {
             focus = s.items.findIndex((a, j) => logs(s, j).length < a.count);
             if (focus < 0) {
               s.finish = now();
               d.history.push(s);
               delete d.session;
               focus = 0;
               go(0);
             } else scrollTo(0, 0);
           }
         },
         "primary",
       )
     : ""
 }</div>${
   s.log.length
     ? btn("Annulla ultima serie", () => {
         focus = s.log.pop().i;
         s.end = 0;
       })
     : ""
 } ${btn("Interrompi", () => {
   if (confirm("Terminare senza contare la sessione?")) {
     (d.interrupted ??= []).push(s);
     delete d.session;
   }
 })}`;
}
function tick() {
  if (!$("#timer") || !d.session) return;
  $("#timer").textContent =
    "Recupero · " +
    Math.max(0, Math.ceil((d.session.end - now()) / 1000)) +
    " s";
  $("#duration").textContent =
    "Durata " + Math.floor((now() - d.session.start) / 60000) + " min";
}
setInterval(tick, 500);
document.oninput = (e) => {
  const x = d.session?.items[focus],
    id = e.target.id;
  if (id === "draft") {
    draft = e.target.value;
    return;
  }
  if (page === 1 && x && ["kg", "rep", "memo"].includes(id)) {
    x[id] = id === "kg" ? +e.target.value : e.target.value;
    save();
  }
};
function archive(k) {
  return d.plans[k]
    .slice()
    .reverse()
    .map(
      (p, i) =>
        `<section>${i ? "Archivio" : "Attiva"} · ${date(p.id)} ${p.pdf ? `<a href="${p.pdf}" download="originale.pdf">PDF</a>` : ""}<details><summary>Dettagli</summary><pre>${esc(p.text)}</pre></details></section>`,
    )
    .join("");
}
const formats = [
  "Giorno (1–3) | Esercizio | Serie | Ripetizioni | Recupero (s) | Note facoltative",
  "Pasto | Gruppo | Alimento | Quantità | Unità | Crudo/cotto/NA | Kcal | Proteine | Carboidrati | Grassi",
];
function parse() {
  const rows = draft
    .trim()
    .split("\n")
    .filter((a) => a.trim())
    .map((line, i) => {
      const a = line.split("|").map((v) => v.trim());
      const num = (j) => Number(a[j]?.replace(",", "."));
      if (
        a.length >= (kind ? 10 : 5) &&
        a.length <= (kind ? 10 : 6) &&
        a.slice(0, kind ? 10 : 5).every(Boolean)
      ) {
        if (
          !kind &&
          [1, 2, 3].includes(num(0)) &&
          Number.isInteger(num(2)) &&
          num(2) > 0 &&
          Number.isFinite(num(4)) &&
          num(4) >= 0
        )
          return {
            day: num(0),
            name: a[1],
            count: num(2),
            reps: a[3],
            rest: num(4),
            notes: a[5],
          };
        if (
          kind &&
          num(3) > 0 &&
          Number.isFinite(num(3)) &&
          [6, 7, 8, 9].every((j) => Number.isFinite(num(j)) && num(j) >= 0)
        )
          return {
            meal: a[0],
            group: a[1],
            name: a[2],
            qty: num(3),
            unit: a[4],
            state: a[5],
            macros: [6, 7, 8, 9].map(num),
          };
      }
      throw Error("Riga " + (i + 1) + " incompleta o non valida");
    });
  if (
    !rows.length ||
    (!kind && [1, 2, 3].some((day) => !rows.some((x) => x.day === day)))
  )
    throw Error(kind ? "Inserisci la dieta" : "Inserisci tutti e tre i giorni");
  return rows;
}
function editor() {
  return `<h2>${kind ? "Dieta" : "Allenamento"} · Verifica</h2><label>PDF locale<input type=file accept="application/pdf" id="file"></label><div class="grid">${pdf ? `<section>Pagina ${preview}/${source.length} ${btn("‹", () => (preview = Math.max(1, preview - 1)))}${btn("›", () => (preview = Math.min(source.length, preview + 1)))}<canvas></canvas></section>` : ""}<section>Una riga per voce, separa i campi con |<p>${formats[kind]}</p>${kind ? "Macro in grammi e kcal per porzione. Stesso pasto e gruppo = alternative. Solo dieta giornaliera ripetibile senza vincoli aggiuntivi o frequenze." : ""}
 <textarea id="draft" rows=11>${esc(draft)}</textarea><small>${source.length ? "Testo non verificato. Correggi ordine, omissioni e formato. Scansioni da trascrivere." : "Inserimento manuale disponibile."}</small><label><input id="ok" type=checkbox> Ho verificato ogni riga e tutti i vincoli del piano.</label>${btn(
   "Conferma e attiva",
   () => {
     const rows = parse();
     if (!$("#ok").checked) throw Error("Conferma la verifica");
     if (!kind && d.session)
       throw Error("Concludi la sessione prima di cambiare scheda");
     d.plans[kind].push({ id: now(), pdf, text: draft, rows });
     if (kind) {
       d.menu = [];
       d.cart = {};
     }
     draft = pdf = "";
     source = [];
     go(kind + 1);
   },
   "primary",
 )}</section></div>`;
}
let doc;
async function readPDF(file) {
  const lib = await import("pdfjs-dist");
  lib.GlobalWorkerOptions.workerSrc = worker;
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-")
    throw Error("PDF non valido");
  doc = await lib.getDocument({ data, isEvalSupported: false }).promise;
  source = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    source.push(
      content.items.map((t) => t.str + (t.hasEOL ? "\n" : " ")).join(""),
    );
  }
  pdf = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(new Blob([file], { type: "application/pdf" }));
  });
  draft = source.join("\n");
  preview = 1;
  render();
}
const unique = (a) => [...new Set(a)];
const foodKey = (x) => [x.name, x.unit, x.state].join(" · ");
const totals = (rows) =>
  ["kcal", "g proteine", "g carboidrati", "g grassi"]
    .map(
      (u, i) => +rows.reduce((n, x) => n + x.macros[i], 0).toFixed(2) + " " + u,
    )
    .join(" · ");
function nutrition() {
  const plan = active(1);
  if (!plan)
    return btn(
      "Inserisci dieta",
      () => {
        kind = 1;
        go(5);
      },
      "primary",
    );
  const meals = unique(plan.rows.map((x) => x.meal));
  function generate(days, only) {
    const excluded = $("#excluded")
      .value.toLowerCase()
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
    const menu = [];
    for (let day = 1; day <= days; day++)
      for (const meal of only ? [only] : meals) {
        const rows = plan.rows.filter((x) => x.meal === meal);
        for (const group of unique(rows.map((x) => x.group))) {
          const choices = rows.filter(
            (x) =>
              x.group === group &&
              !excluded.some((v) => x.name.toLowerCase().includes(v)),
          );
          if (!choices.length) throw Error("Nessuna alternativa per " + group);
          menu.push({
            ...choices[(day - 1 + (d.offset || 0)) % choices.length],
            day,
            choices,
          });
        }
      }
    d.offset = (d.offset || 0) + 1;
    d.menu = menu;
    d.cart = {};
    d.excluded = $("#excluded").value;
  }
  const list = new Map();
  for (const x of d.menu)
    list.set(foodKey(x), (list.get(foodKey(x)) || 0) + x.qty);
  return `<section><label>Escludi nomi separati da virgola<input id="excluded" value="${esc(d.excluded)}"></label><small>Filtro testuale. Non verifica allergeni o ingredienti nascosti. Rigenera dopo ogni modifica.</small>
 ${btn("Giornata", () => generate(1))}${btn("Settimana", () => generate(7))}<p id="single">Singolo pasto</p>${meals.map((m) => btn(m, () => generate(1, m))).join("")}</section>
 ${unique(d.menu.map((x) => x.day))
   .map((day) => {
     const rows = d.menu.filter((x) => x.day === day);
     return `<section><h2>Giorno ${day}</h2>${unique(rows.map((x) => x.meal))
       .map((m) => {
         const meal = rows.filter((x) => x.meal === m);
         return `<h3>${esc(m)}</h3>${meal
           .map(
             (x) =>
               `<p>${esc(x.name)} · ${x.qty} ${esc(x.unit)} (${esc(x.state)}) ${
                 x.choices.length > 1
                   ? btn("Sostituisci", () => {
                       Object.assign(
                         x,
                         x.choices[
                           (x.choices.findIndex((a) => a.name === x.name) + 1) %
                             x.choices.length
                         ],
                       );
                       d.cart = {};
                     })
                   : ""
               }</p>`,
           )
           .join("")}<small>${totals(meal)}</small>`;
       })
       .join("")}<p>Totale pianificato · ${totals(rows)}</p></section>`;
   })
   .join("")}
 ${
   list.size
     ? `<section><h2 id="shopping">Lista spesa</h2>${[...list].map(([key, q]) => `<label><input type=checkbox data-key="${esc(key)}" ${d.cart[key] ? "checked" : ""}> ${esc(key)} × ${+q.toFixed(3)}</label>`).join("")}</section><section><h2 id="prep">Meal Prep</h2>Sessioni ${[1, 2, 3].map((n) => btn(n, () => (d.prep = n), (d.prep || 2) === n ? "on" : "")).join("")}${Array.from(
         { length: d.prep || 2 },
         (_, i) => {
           const group = d.menu.filter(
             (x) =>
               Math.floor(((x.day - 1) * (d.prep || 2)) / d.menu.at(-1).day) ===
               i,
           );
           return group.length
             ? `<p>Giorni ${unique(group.map((x) => x.day)).join(", ")}</p>${unique(
                 group.map(foodKey),
               )
                 .map((key) => {
                   const parts = group.filter((x) => foodKey(x) === key);
                   return `<small>${esc(key)} · ${parts.length} porzioni · totale ${+parts.reduce((n, x) => n + x.qty, 0).toFixed(3)}</small>`;
                 })
                 .join("")}`
             : "";
         },
       ).join("")}</section>`
     : ""
 }${archive(1)}`;
}
const measures = [
  "Peso (kg)",
  "Torace",
  "Vita",
  "Braccio",
  "Coscia",
  "Fianchi",
  "Massa grassa (%)",
];
function progress() {
  return `<section><h2>Check personale</h2>Circonferenze in cm<form><label>Data<input name="Data" type=date required value="${new Date().toLocaleDateString("sv-SE")}"></label><div class="grid">${measures.map((m) => `<label>${m}<input name="${m}" type=number min=0 step=any></label>`).join("")}</div><label>Note<input name="Note"></label></form>${btn(
    "Salva check",
    () => {
      const form = $("form");
      if (!form.reportValidity()) return;
      d.checks.push(Object.fromEntries(new FormData(form)));
    },
    "primary",
  )}</section>${measures
    .map((m) => {
      const rows = d.checks
        .filter((r) => r[m])
        .sort((a, b) => a.Data.localeCompare(b.Data));
      return rows.length
        ? `<section>${m}${rows.map((r) => `<small>${esc(r.Data)} · ${esc(r[m])}</small><progress max="${Math.max(...rows.map((a) => +a[m])) || 1}" value="${+r[m]}"></progress>`).join("")}</section>`
        : "";
    })
    .join(
      "",
    )}${d.checks.map((r) => esc(r.Data + " " + r.Note)).join("<br>")}<h2 id="library">Biblioteca esercizi</h2>${unique(
    d.plans[0].flatMap((p) => p.rows.map((x) => x.name)),
  )
    .map((name) => `<section>${esc(name)}${summary(name)}</section>`)
    .join("")}`;
}
async function hash(text) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
async function backup() {
  const data = JSON.stringify(d),
    a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, data, hash: await hash(data) })]),
  );
  a.download = "fitness-" + now() + ".backup";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function more() {
  return `<section><label>Nome sulla dashboard<input id="nickname" value="${esc(d.nickname)}"></label>${btn("Salva nome",()=>d.nickname=$("#nickname").value.trim())}</section><section><h2>Documenti</h2>${["Scheda allenamento", "Dieta"]
    .map(
      (label, k) =>
        btn(label, () => {
          kind = k;
          draft = pdf = "";
          source = [];
          go(5);
        }) + archive(k),
    )
    .join(
      "",
    )}</section><section><h2>Archivio locale</h2>Prototipo per dati di prova. Dati e PDF rimangono nel browser su questo dispositivo. ${cloud ? btn("Esci", () => cloud.logout()) + " Archivio persistente per dispositivo personale." : "Nessun accesso protetto o sincronizzazione."} Conserva le copie in uno spazio privato, il file non è cifrato.<p>${btn("Esporta backup", backup)}</p><label>Ripristina copia personale<input type=file id="restore" accept=".backup"></label></section>`;
}
function render() {
  actions = [];
  $("main").innerHTML =
    (page?`<h1>${pages[page] || "Importazione"}</h1>`:"") +
    [home, train, nutrition, progress, more, editor][page]();
  $("nav").innerHTML = pages
    .map(
      (p, i) =>
        `<button data-i="${actions.push(() => go(i)) - 1}" class="${page === i ? "on" : ""}"><span>${icon(icons[i])}</span>${p}</button>`,
    )
    .join("");
  if (!cloud)
    $("#status").textContent =
      "Solo locale · " + (navigator.onLine ? "Online" : "Offline");
  if(jump){
 const dest=jump;jump=null;
 if(page===2&&active(1)&&['week','day'].includes(dest))setTimeout(()=>[...document.querySelectorAll('main button')].find(b=>b.textContent===(dest==='week'?'Settimana':'Giornata'))?.click(),0)
 else document.getElementById(dest)?.scrollIntoView()
 }
 tick();
  if ($("canvas")) {
    const canvas = $("canvas");
    doc.getPage(preview).then((p) => {
      const viewport = p.getViewport({ scale: 1.3 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      p.render({ canvas, viewport });
    });
  }
}
document.onchange = async (e) => {
  const t = e.target;
  try {
    if (t.id === "file" && t.files.length) await readPDF(t.files[0]);
    if (t.dataset.key) {
      d.cart[t.dataset.key] = t.checked;
      await save();
    }
    if (t.id === "restore" && t.files.length) {
      const obj = JSON.parse(await t.files[0].text());
      if (obj.version !== 1 || (await hash(obj.data)) !== obj.hash)
        throw Error("Copia non valida");
      const next = JSON.parse(obj.data);
      if (
        !Array.isArray(next.history) ||
        !Array.isArray(next.checks) ||
        next.plans.length !== 2 ||
        next.plans
          .flat()
          .some(
            (p) =>
              p.pdf &&
              !/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(p.pdf),
          )
      )
        throw Error("Formato non valido");
      if (
        confirm(
          "Ripristinare " +
            next.history.length +
            " sessioni e " +
            next.checks.length +
            " check sostituendo i dati locali?",
        )
      ) {
        await set(db + "-precedente", d);
        d = next;
        await save();
        go(0);
        render();
      }
    }
  } catch (err) {
    alert(err.message);
  }
};
if (!cloud)
  window.ononline = window.onoffline = () =>
    ($("#status").textContent =
      "Solo locale · " + (navigator.onLine ? "Online" : "Offline"));
render();
