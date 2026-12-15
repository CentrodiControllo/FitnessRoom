import { build } from "vite";
import { readdirSync, writeFileSync } from "node:fs";
await build({ base: "./" });
const assets = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map((x) => x.parentPath.replace(/^dist/, ".") + "/" + x.name);
writeFileSync(
  "dist/sw.js",
  `const key='fitness-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./',...${JSON.stringify(assets)}])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fitness-')&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request,{ignoreVary:true})||fetch(e.request)))}
`,
);
