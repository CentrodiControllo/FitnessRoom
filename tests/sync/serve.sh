#!/bin/bash
# Run only against the local demo Firestore emulator (port 8897).
set -eu
cd "$(dirname "$0")/../.."
dest=$(mktemp -d)
mkdir -p "$dest/site/ControlRoom"
if [ -n "${CONTROLROOM_HTML:-}" ]; then
  cp "$CONTROLROOM_HTML" "$dest/site/ControlRoom/index.html"
else
  cat >"$dest/site/ControlRoom/index.html" <<'HTML'
<a class="app-tab--fitness" href="../FitnessRoom/" onclick="document.body.innerHTML='<iframe title=FitnessRoom allow=fullscreen width=600 height=800 src=../FitnessRoom/></iframe>';return false">Fitness</a>
HTML
fi
ln -s ../dist "$dest/site/FitnessRoom"
cp *.js *.mjs *.webp *.css index.html package*.json "$dest"
cp -R public "$dest/"
[ -e "$dest/node_modules" ] || ln -s "$PWD/node_modules" "$dest/node_modules"
cd "$dest"
cat >firebase-config.js <<'CONFIG'
export default {projectId:"demo-fitness",apiKey:"fake-demo-key",appId:"demo-fitness"};
CONFIG
sed -i '1i import {connectFirestoreEmulator} from "firebase/firestore";' cloud.js
sed -i '/export async function connect(config) {/a\  const demoUID=localStorage.getItem("test-uid"); const dbTest=getFirestore(initializeApp(config));connectFirestoreEmulator(dbTest,"127.0.0.1",8897,{mockUserToken:{sub:demoUID}}); return startSync(dbTest,demoUID,()=>location.reload());' cloud.js
npm run build
cd site
python -m http.server 4217 --bind 127.0.0.1
