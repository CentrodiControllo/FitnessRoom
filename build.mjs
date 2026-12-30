import { build } from "vite";
import {
  readdirSync,
  writeFileSync,
  copyFileSync,
  readFileSync,
} from "node:fs";
const protectedBuild=process.env.FITNESS_PROTECTED==="1";
await build({ base: "./", ...(protectedBuild?{build:{manifest:true,sourcemap:false,rollupOptions:{input:{app:"index.html",gate:"gate.html"}}}}:{}) });
for (const [path, name] of [
  ["tesseract.js/dist/worker.min.js", "ocr.js"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "ocr-core.js"],
  [
    "@tesseract.js-data/ita/4.0.0_best_int/ita.traineddata.gz",
    "ita.traineddata.gz",
  ],
])
  copyFileSync("node_modules/" + path, "dist/" + name);
const licenses = [
  "tesseract.js",
  "tesseract.js-core",
  "lucide",
  "pdfjs-dist",
  "idb-keyval",
].map((pkg) => {
  const root = "node_modules/" + pkg + "/";
  return (
    pkg +
    "\n" +
    readFileSync(
      root + readdirSync(root).find((f) => /^licen[cs]e/i.test(f)),
      "utf8",
    )
  );
});
writeFileSync(
  "dist/licenses.txt",
  "Italian language data from @tesseract.js-data/ita (MIT), Tesseract tessdata (Apache 2.0)\n" +
    licenses.join("\n"),
);
const assets = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map((x) => x.parentPath.replace(/^dist/, ".") + "/" + x.name);
if(protectedBuild){
 const manifest=JSON.parse(readFileSync("dist/.vite/manifest.json","utf8"));
 const gate=new Set(["/gate.html","/app.webmanifest","/weights-48.png","/weights-180.png","/weights-192.png","/weights-512.png","/weights-maskable.png","/sw.js"]);
 const seen=new Set();
 function visit(id){if(seen.has(id))return;seen.add(id);const entry=manifest[id];if(!entry)throw Error("Missing gate manifest: "+id);for(const file of [entry.file,...(entry.css||[]),...(entry.assets||[])])if(file)gate.add("/"+file);for(const dep of entry.imports||[])visit(dep);}
 visit("gate.html");
 if(gate.has("/"+manifest["index.html"]?.file))throw Error("App entry exposed in gate");
 writeFileSync("cloudflare/public-assets.mjs","export const publicAssets="+JSON.stringify([...gate])+";\n");
 // Never cache private bundles or user data for offline use in the protected app.
 writeFileSync("dist/sw.js",`self.oninstall=e=>e.waitUntil(self.skipWaiting());self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fitness-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));self.onmessage=e=>{if(e.data==="activate-fitness")e.waitUntil(self.skipWaiting())};self.onnotificationclick=e=>{if(e.notification.tag!=="fitness-room-rest")return;e.notification.close();e.waitUntil((async()=>{const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});const app=tabs.find(tab=>tab.url.startsWith(self.registration.scope));if(app)return app.focus();return self.clients.openWindow(self.registration.scope)})())}`);
}else writeFileSync(
  "dist/sw.js",
  `const key='fitness-${Date.now()}'
self.onnotificationclick=e=>{
  if(e.notification.tag!=="fitness-room-rest")return;
  e.notification.close();
  e.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const app=tabs.find(tab=>tab.url.startsWith(self.registration.scope));
    if(app)return app.focus();
    return self.clients.openWindow(self.registration.scope);
  })());
}
self.onmessage=e=>{if(e.data==="activate-fitness")e.waitUntil(self.skipWaiting())}
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./',...${JSON.stringify(assets)}].map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fitness-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request,{ignoreVary:true})||fetch(e.request)))}
`,
);

