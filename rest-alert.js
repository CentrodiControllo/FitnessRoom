import { Bell, BellOff, createElement } from "lucide";

const key = "fitness-room-rest-alerts";
let enabled = localStorage.getItem(key) === "on";
let audio,
  failure = false,
  armed = 0;
const supported = () =>
  "Notification" in window && "serviceWorker" in navigator;
function unlock() {
  if (!enabled) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    /* Audio may not be available in embedded browsers. */
  }
}
function chime() {
  if (!audio || audio.state !== "running") return;
  for (const [offset, hz] of [
    [0, 660],
    [0.22, 880],
  ]) {
    const start = audio.currentTime + offset;
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.3);
  }
}
export function alertControl() {
  const phone =
    supported() && Notification.permission === "granted" && !failure;
  const hint = phone
    ? "Notifiche consentite. Il sistema può ritardarle a schermo bloccato."
    : "Avviso in app. Per le notifiche abilita il permesso del sito su un dispositivo compatibile.";
  return `<div class="restAlert"><button type="button" id="restAlert" aria-pressed="${enabled}">${createElement(enabled ? Bell : BellOff).outerHTML} ${enabled ? "Avviso recupero attivo" : "Attiva avviso recupero"}</button>${enabled ? "<small>" + hint + "</small>" : ""}</div>`;
}
function refresh() {
  const panel = document.querySelector(".restAlert");
  if (panel) panel.outerHTML = alertControl();
}
document.addEventListener("click", async (e) => {
  if (!e.target.closest("#restAlert")) {
    unlock();
    return;
  }
  enabled = !enabled;
  failure = false;
  localStorage.setItem(key, enabled ? "on" : "off");
  unlock();
  if (enabled && supported() && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch {
      failure = true;
    }
  }
  refresh();
});
async function alertPhone(end) {
  if (document.visibilityState === "visible") {
    chime();
    navigator.vibrate?.([180, 80, 180]);
  }
  if (!supported() || Notification.permission !== "granted") return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!enabled || armed || Date.now() - end > 60000) return;
    if (!registration?.active) throw Error();
    await registration.showNotification("Fitness Room", {
      body: "Recupero terminato. Puoi iniziare la prossima serie.",
      tag: "fitness-room-rest",
      renotify: document.visibilityState !== "visible",
      icon: new URL("./weights-192.png", document.baseURI).href,
      timestamp: end,
      silent:
        document.visibilityState === "visible" && audio?.state === "running",
    });
  } catch {
    failure = true;
    refresh();
  }
}
export function checkRest(session) {
  const end = session?.paused == null ? session?.end : 0;
  if (!end) {
    armed = 0;
    return;
  }
  const remaining = end - Date.now();
  if (remaining > 0) {
    armed = end;
    return;
  }
  if (armed !== end) return;
  armed = 0;
  if (enabled && remaining >= -60000) alertPhone(end);
}
