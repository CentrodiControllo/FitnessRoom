# FitnessRoom

[Apri Fitness Room](https://centrodicontrollo.github.io/FitnessRoom/)

PWA italiana per allenamenti, pianificazione dei pasti e progressi. Modalità locale e accesso personale. In **Altro** scegli **Scheda allenamento** oppure **Dieta** e premi **Esempio fittizio** per provare le funzioni. Controlla ogni riga prima di attivare un piano.

In modalità locale i dati rimangono nel browser. Dopo l’accesso i dati strutturati si sincronizzano su Firestore. I PDF originali restano sul dispositivo. Conserva le esportazioni in uno spazio privato. La cancellazione dei dati del sito rimuove anche le copie locali. L'OCR può commettere errori. La pianificazione supporta esclusivamente giornate ripetibili con alternative esplicite e nutrienti forniti per porzione. Non verifica allergeni, frequenze o vincoli clinici.

## Sviluppo

Con Node 24 eseguire `npm ci`, `npm run build` e `npm run preview`. Aprire http://localhost:4173/. La build include il worker PDF, OCR italiano e service worker. Con Playwright Python e Chromium in /usr/bin/chromium, eseguire `python tests/smoke.py` e `python tests/documents.py` mentre il server è avviato. GitHub Pages serve la radice del ramo gh-pages, con il solo contenuto di dist e .nojekyll.

## Sincronizzazione

In Altro scegli Accedi con Firebase. Al primo accesso con archivio vuoto, puoi scegliere Copia dati locali nel mio account in Altro oppure importare i piani da un file .fitness. Attendi Sincronizzato prima di cambiare dispositivo. La modalità locale resta indipendente. L'accesso offline richiede un primo accesso online sullo stesso browser. Il logout conserva la copia locale dell'account sul dispositivo personale.

Dopo l’accesso, ogni salvataggio passa prima da IndexedDB. Senza rete puoi continuare sullo stesso browser. Al ritorno online il client riprova e riceve gli aggiornamenti di Firestore. Se chiudi tutte le finestre prima dell’invio, la coda riparte alla successiva apertura. I campi in compilazione e le importazioni non provocano un ricaricamento della pagina. Un aggiornamento visivo può attendere l’uscita dal campo o il completamento del modulo.

La copia condivisa contiene solo dati strutturati. I PDF restano in locale e vengono riassociati tramite il tipo di piano e il suo ID. Non cancellare i dati del sito. La sincronizzazione non sostituisce un backup. Al primo avvio della nuova versione viene conservata una copia preventiva del record disponibile in IndexedDB con suffisso `-before-sync-v2`. Per una copia portabile usa **Altro → Esporta backup**.

### Conflitti e più finestre

L’app confronta l’ultima base comune con le due modifiche. Unisce modifiche indipendenti e confronta le serie per sessione, esercizio e posizione. Una stessa serie con gli stessi valori viene contata una volta, anche con orari di salvataggio diversi. In caso di valori incompatibili, menu alternativi inconciliabili o vecchie copie senza base affidabile, **Conflitto · apri Altro** protegge le versioni. Esporta le copie prima di decidere. **Carica versione del server** sostituisce i dati locali dopo conferma e backup preventivo. Se due finestre locali si sono sovrapposte, **Mantieni copia locale** conserva la copia corrente e riprende il confronto con Firebase.

Il sito autonomo e l’iframe di ControlRoom possono condividere IndexedDB se usano lo stesso profilo e la stessa origine. Le modifiche locali usano transazioni atomiche. BroadcastChannel avvisa le altre finestre, Web Locks coordina gli invii dove disponibile e Firestore verifica sempre la revisione in transazione. Profili separati si coordinano tramite Firestore. In modalità Solo locale l’archivio rimane separato dall’account.

Il documento per account ha un limite applicativo di 700.000 byte sul campo body dopo codifica. Le regole Firestore esistenti non cambiano. Il file firestore.rules è un modello generico, per un’installazione personale limita anche l’UID nelle regole della console. Non pubblicare identificativi personali.

### Collaudo isolato

Esegui `node --test tests/*.test.js`. Per i test di sincronizzazione usa tre terminali dalla radice del progetto con Java, Node, Chromium e Playwright Python. Scarica il JAR ufficiale dell’emulatore Firestore e sostituisci il percorso nel primo comando.

```sh
java -jar /percorso/cloud-firestore-emulator-v1.19.8.jar --host 127.0.0.1 --port 8897 --rules firestore.rules --project_id demo-fitness
bash tests/sync/serve.sh
python tests/sync/emulator.py
```

Il secondo comando compila una copia temporanea con credenziali fittizie, un progetto demo e un iframe locale. Per provare la pagina reale in copia imposta CONTROLROOM_HTML al percorso assoluto del suo HTML salvato localmente. Usa solo la build normale di `npm run build` per pubblicare.

## Piani privati

Per un pacchetto .fitness già preparato usa **Importa piani privati** dalla Home o da Altro. Confronta le due sezioni con gli originali, seleziona entrambe le conferme e premi **Attiva i due piani**. I dati non vengono pubblicati. Il pacchetto e l'archivio locale non sono cifrati. Usa un dispositivo personale.

I pacchetti compatibili possono contenere schemi a blocchi, superserie, ingredienti associati e una variante con pasto libero. I nutrienti mancanti non vengono stimati. L'importazione diretta dei singoli PDF richiede la verifica e la strutturazione manuale del testo.

## Tabelle PDF e selezione esercizi

Per i PDF nativi con struttura compatibile, la verifica ricostruisce le colonne degli esercizi oppure i gruppi di alternative della dieta con giornata ordinaria e pasto libero. Controllare le voci escluse, gli esempi e le note del PDF prima di confermare. Per altri modelli è disponibile la compilazione manuale. Durante la sessione selezionare il pulsante centrale con il numero dell’esercizio per aprire la griglia. Le frecce cambiano esercizio senza registrare serie.

Test dei parser con `node --test tests/*.test.js`.

## Alimentazione

Con una dieta attiva scegli **Giornata → Genera giornata**. Apri **Come si prepara** sotto un piatto per leggere i passaggi suggeriti. I tempi sono indicativi. **Cambia piatto** alterna le varianti disponibili per quel pasto. **Sostituisci ingredienti** mantiene insieme le combinazioni previste dal piano.

**Settimana** genera sette giorni. **Frigorifero** cerca un pasto completo tra gli alimenti selezionati. Ogni nuovo menu sposta il precedente in **I miei piani → Altri piani**. Da **Componi tu** scegli giornata o settimana e conferma i pasti uno alla volta. Puoi interrompere e riprendere da **Continua le scelte**. I pasti ancora da confermare contengono proposte iniziali. Con una nuova dieta, i menu della precedente restano consultabili. **Meal Prep** raggruppa le preparazioni e **Spesa** somma le quantità per alimento, unità e stato.

In **Valori da etichetta** usa la stessa unità e lo stesso stato dell’alimento nel piano. Il totale richiede dati completi per tutte le voci. Verifica le preparazioni con il piano originale, soprattutto per allergeni e alimenti con indicazioni speciali.

## Progressione della scheda

In Home o Allenamento scegli Settimana corrente (1–9). In Data di inizio e avanzamento imposta il primo giorno per avanzare ogni sette giorni fino alla nona settimana. La scelta manuale sospende l’automatismo. Se la scheda aveva già un blocco, viene mostrata la prima settimana di quel blocco. Durante la sessione puoi toccare un blocco per cambiare solo l’obiettivo dell’esercizio corrente. Le serie svolte mantengono il proprio obiettivo.

## Consultare i PDF

Usa **Vedi PDF allenamento** o **Vedi PDF dieta** per consultare il documento nella finestra interna. Le frecce cambiano pagina, le lenti regolano lo zoom e la X riporta alla schermata precedente. Durante un allenamento il lettore apre la pagina dell’esercizio se disponibile. Per salvare il file originale usa la freccia di download. Questi comandi sono disponibili sul dispositivo che conserva il PDF.

## Confronto carichi

Nella sessione, Prima mostra i kg dell’ultima seduta completata con lo stesso esercizio nello stesso giorno di scheda. Oggi evidenzia la serie in corso e Diff. kg indica la variazione rispetto alla stessa serie. I pesi proposti sono modificabili. Un trattino indica un dato assente. Apri Andamento per vedere il massimo delle ultime sei sedute. Al termine trovi il riepilogo nella Home e i confronti in Allenamento → Allenamenti completati → Vedi esercizi e carichi.

## Avviso di recupero

Durante la sessione seleziona Attiva avviso recupero e consenti le notifiche nel browser. La preferenza resta sul dispositivo. Tocca nuovamente la campanella per disattivarla. A fine recupero l’app in primo piano emette un suono e vibra quando possibile. La notifica richiede un browser compatibile e il permesso del sito. Su iPhone e iPad usa l’app installata sulla schermata Home (iOS/iPadOS 16.4 o successivo). Tieni Fitness Room aperta. Se il sistema sospende la pagina, l’avviso può tardare o mancare. Non è una sveglia di sistema.

Con la campanella attiva, premi la matita **Personalizza messaggio**. Scrivi fino a 100 caratteri, scegli **Anteprima** e poi **Salva messaggio**. Al termine del recupero il messaggio compare in Fitness Room per otto secondi. Per usarlo anche in background seleziona **Mostra il messaggio anche nelle notifiche del telefono** e salva. La scelta vale sul dispositivo. Il testo potrebbe essere visibile sullo schermo bloccato. Per impostazione iniziale la notifica è generica. Il sistema operativo decide se mostrare un banner.

In Home, sotto Obiettivo settimanale, **Continua** apre il primo giorno della scheda attiva ancora da svolgere nella settimana da lunedì. Compare a 1 o 2 sessioni completate. Una sessione iniziata si riapre da **Riprendi allenamento**. **Gestisci allenamenti** conserva l'accesso allo storico.

## Personalizzazione della testata

In Altro → Personalizzazione → Cambia immagine scegli una foto JPEG, PNG, WebP o AVIF. Regola posizione e zoom, poi salva o annulla. Ripristina immagine originale rimuove il ritaglio. Solo il JPEG quadrato compresso di 480 pixel entra nell’archivio e nei backup. Con Firebase il ritaglio viene sincronizzato. I PDF restano locali. Test in Chromium per annullamento, salvataggio, riapertura e ripristino.

## Giorni della scheda e obiettivo settimanale

Prima di attivare un piano, scegli **Importa scheda**. Controlla il riepilogo prima di confermare. Si possono inserire da uno a sette giorni. Il lettore riconosce le tabelle PDF compatibili con intestazioni numerate o da A a G. Per scansioni o formati diversi usa l’OCR o correggi le righe nella bozza.

Dalla Home puoi scegliere i giorni presenti nella scheda attiva. Da lunedì ogni giornata completata conta una volta per l’obiettivo. Le ripetizioni restano nello storico e nelle statistiche. Continua apre il primo giorno mancante. Se cambi scheda riparte il conteggio per la scheda nuova. Le schede già attive non richiedono una nuova importazione.

## Assistente IA (integrazione ControlRoom)
In allenamento e nella biblioteca esercizi: Spiegazione IA. Nei pasti già pianificati: Preparazione IA. Il dialogo mostra i nomi che saranno inviati prima di ogni richiesta. Non invia PDF, misure, quantità, peso o note e non modifica il piano o salva automaticamente la risposta. Richiede un account Firebase e un'autorizzazione esplicita nella Gestione IA centralizzata. In Altro → Assistente IA, Copia codice utente permette all'amministratore di associare il proprio UID Fitness Room. Modello GPT-6 Luna. Il token Firebase viene trasmesso esclusivamente all'endpoint HTTPS del servizio ControlRoom per autenticazione; la chiave OpenAI non è nell'app. Nessun invio automatico o offline; una richiesta incerta va verificata in Consumi prima di riprovare. Le risposte hanno finalità informative e culinarie generiche, non sostituiscono il professionista.

## Durata giornaliera della sessione (19 dicembre 2026)
Il timer Durata oggi conta dalla prima apertura della sessione nel giorno (continua se riaperta nello stesso giorno; riparte da zero se ripresa in un giorno diverso). Serie, carichi, identità della sessione e timer recupero restano invariati. Lo storico somma gli intervalli giornalieri fino all’ultima serie o conclusione; per sedute su più giorni è indicato un valore approssimativo, soprattutto per le sedute precedenti alla modifica. Le notifiche di recupero non cambiano.

## Correzione delle serie registrate (19 dicembre 2026)
Durante una sessione, premi la matita accanto al numero di una serie completata: puoi modificare peso e ripetizioni (anche lasciando le ripetizioni non registrate) oppure eliminare solo quella serie dopo conferma. Le altre serie, i carichi, la durata e il recupero di altre serie non cambiano. Se elimini l’ultima serie registrata, il suo recupero viene annullato. Il comando Annulla ultima serie resta invariato. Le sessioni già concluse non sono modificate. Se due dispositivi correggono contemporaneamente la stessa serie in modi incompatibili, si applica la gestione dei conflitti esistente.

## Diario allenamenti (20 dicembre 2026)
In Allenamento → Allenamenti completati, filtra per mese, giorno della scheda e settimana. Il riepilogo mostra sedute, tempo totale, durata media, serie e frequenza. Apri una seduta per il confronto dei carichi massimi con l’ultima seduta comparabile; apri un esercizio per serie, carichi, ripetizioni, record fino a quel giorno e grafico (3, 6 o tutte le sedute). Lo scorrimento è quello della pagina. Modifica abilita le matite sulle serie storiche per correggere kg e ripetizioni senza cambiare il numero di serie; Ripeti crea una nuova sessione; Elimina è un comando compatto con conferma esplicita. Il timer e le notifiche non sono modificati.

### Diario mensile e Progressi (20 dicembre 2026)
- Allenamenti raggruppati per mese: il primo mese si apre automaticamente, gli altri sono richiudibili. Prime 5 sedute visibili, altre 5 alla volta; filtri invariati. Totali comprendono anche le sedute non mostrate.
- Grafico del carico massimo visibile all'apertura dell'esercizio, con asse kg, date, carichi, record e variazione; prima registrazione mostrata senza inventare confronti. Grafici con più punti scorrono orizzontalmente.
- Progressi: frequenza e durata media negli ultimi sei mesi dal mese scelto, confronto con il mese precedente; selettore per esercizio, giorno e occorrenza, tabella ultime serie. Biblioteca IA e check personali conservati. Dati e sincronizzazione invariati.

- Biblioteca esercizi: pulsanti Spiegazione IA sempre a destra, nome a capo anche su schermi stretti.

### 21 dicembre 2026 — Riquadro allenamento compatto
Campanella (verde quando attiva) e matita nell’intestazione, accanto a Control Room. Stato permessi e personalizzazione messaggio nel dialogo della matita. Ridotti margini e altezza del pannello giorno/settimana e dei controlli serie, peso e ripetizioni. Timer, dati, notifiche e logica delle serie invariati.

### 21 dicembre 2026 — Memoria del carico per serie
Il peso impostato manualmente in un esercizio diventa proposta delle serie successive. Ogni serie conserva i kg effettivi. Nella seduta seguente, se non si cambia il peso, sono riproposti i carichi registrati per le singole serie; vecchi zeri non espliciti non azzerano il carico positivo durante la seduta. Lo zero inserito volontariamente resta valido. Dati esistenti non riscritti.

### Archivio schede e diete
Data di rilascio PDF distinta dalla data di attivazione, modificabile; vecchi piani conservati. Nel nuovo allenamento, se l'esercizio ha lo stesso nome, si recuperano anche i carichi registrati in un altro giorno (senza confondere esercizi duplicati). Il giorno di origine è indicato.

- Interfaccia allenamento: Note e tecnica e Spiegazione IA affiancate; note aperte a tutta larghezza.

- Saluto in Home senza emoji: nome predefinito Pasquale; Buongiorno/Buonasera secondo l'ora. Il nome personalizzato resta modificabile.


### Compatibilità importazione PDF — 25/12/2026
- Allenamento: riconosciuti schemi di serie composte `2x(5x5)`; ogni blocco corrisponde a una serie registrabile, con obiettivo e recuperi interni nelle note originali. Riconoscimento delle superserie mantenuto anche tra pagine; escluse le date di intestazione dalle note.
- Dieta: supporto a intestazioni aggiornate della tabella, rinvii alle alternative già presenti, spuntini opzionali senza due punti e assenza di terzo spuntino. Le quantità non definite vengono segnalate per verifica; non vengono inventate. Verificare sempre PDF e bozza prima dell'attivazione.
- Test automatici aggiunti per entrambe le variazioni. Backup codice e pubblicazione: `backup-import-pdf-20261225` e `backup-pubblicazione-import-pdf-20261225`.


### Contatore settimane di allenamento — 27/12/2026
- Home e Allenamento: contatore compatto per scheda attiva, giorni distinti completati e allenamenti extra. La settimana si chiude automaticamente al completamento di tutte le giornate previste, indipendentemente dal calendario. Con uno o più giorni completati si può scegliere Chiudi e confermare la chiusura incompleta. Le prove e le sessioni interrotte non contano.
- Storico settimane espandibile; le schede precedenti mantengono lo storico nell’archivio. I cicli precedenti all’aggiornamento vengono ricostruiti dallo storico in ordine cronologico (non è possibile ricostruire chiusure manuali mai registrate). Eventuali eliminazioni di sedute ricalcolano i conteggi. La progressione della scheda e i blocchi di ripetizioni restano separati.
- Sincronizzazione delle chiusure con l'archivio esistente; modifiche incompatibili sulla stessa scheda seguono il controllo conflitti già presente. Backup: `backup-cicli-settimane-20261227` e `backup-live-cicli-settimane-20261227`.

### Carichi per giorno di allenamento — 27/12/2026
- I carichi proposti e il confronto serie per serie seguono la stessa scheda e lo stesso giorno; se manca lo storico della scheda attiva, viene cercato lo stesso esercizio nello stesso giorno nelle schede precedenti. Solo in assenza di uno storico specifico viene suggerito il peso di un altro giorno, segnalato come tale. Le sedute già registrate non vengono modificate.
- Collaudo con dati fittizi: 50 kg Giorno 1 e 40 kg Giorno 3; cambio scheda, serie con pesi differenti, prove escluse e ripetizioni dello stesso esercizio. Backup: `backup-carichi-giorno-20261227` e `backup-live-carichi-giorno-20261227`.
