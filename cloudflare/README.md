# Fitness Room protetta — 30 dicembre 2026

Ramo separato: non sostituisce subito GitHub Pages. Cloudflare Worker `fitnessroom-protected`.
- Build: `npm ci && FITNESS_PROTECTED=1 npm run build`
- Deploy: `npx wrangler deploy --config cloudflare/wrangler.jsonc`
- Non abilitare Cloudflare Access riservato ai membri dell'account: la pagina iniziale è un accesso Firebase individuale. Il Worker verifica i JWT firmati, il progetto e l'UID; controlla i permessi prima di distribuire i file protetti. Nessun segreto Firebase server nel client.
- Il proprietario Fitness conserva il suo UID e progetto. I nuovi account hanno bisogno di fitnessAccess/{uid} attivo e Fitness abilitato. Il vecchio account Rosy mantiene Firebase e dati separati; è **bloccato** prima di aggiungere il grant e le regole del suo progetto, e prima della verifica della compatibilità del suo archivio. Il vecchio amministratore Rosy non può accedere mediante il nuovo Worker.
- Gli asset della pagina login, manifest, icone e service worker minimale sono pubblici; il codice necessario all'esecuzione delle funzioni è trasmesso solo dopo accesso. Non esiste protezione assoluta contro un utente autorizzato che copia JavaScript ricevuto dal browser.
- Nessun caching offline del codice protetto. L'archivio locale e i PDF non passano automaticamente al nuovo dominio. Prima del passaggio esportare il backup e controllare il database sincronizzato. Non cancellare i precedenti siti/repository prima del collaudo.
- L'IA deve essere autorizzata anche dal server centrale: abilitare la nuova origine CORS. Il progetto Rosy richiede ancora l'integrazione dei suoi permessi. Nessuna chiamata IA pagata nei test.
- Eseguire `node --test cloudflare/worker.test.mjs`; build completa da verificare su Cloudflare.

Dopo il collegamento Git: controllare il primo build su Cloudflare e aggiungere i domini autorizzati nelle impostazioni Authentication dei progetti Firebase, se richiesto.

Collegamento corretto confermato dall'utente: CentrodiControllo/FitnessRoom, Worker fitnessroom-protected. Non usare il repository FinanceRoom per questo Worker.

Ramo di produzione confermato dopo salvataggio: `migrazione/cloudflare-20261230`.
