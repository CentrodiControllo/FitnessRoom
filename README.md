# FitnessRoom

[Apri Fitness Room](https://centrodicontrollo.github.io/FitnessRoom/)

PWA italiana per allenamenti, pianificazione dei pasti e progressi. Versione locale in collaudo. In **Altro** scegli **Scheda allenamento** oppure **Dieta** e premi **Esempio fittizio** per provare le funzioni. Controlla ogni riga prima di attivare un piano.

La versione pubblica conserva dati e PDF nel browser. Accesso Firebase facoltativo in Altro. Nessuna sincronizzazione fra dispositivi o backup remoto. Usa dati fittizi e conserva le esportazioni in un luogo privato. La cancellazione dei dati del sito rimuove anche le copie locali. L'OCR può commettere errori. La pianificazione supporta esclusivamente giornate ripetibili con alternative esplicite e nutrienti forniti per porzione. Non verifica allergeni, frequenze o vincoli clinici.

## Sviluppo

Con Node 24 eseguire `npm ci`, `npm run build` e `npm run preview`. Aprire http://localhost:4173/. La build include il worker PDF, OCR italiano e service worker. Con Playwright Python e Chromium in /usr/bin/chromium, eseguire `python tests/smoke.py` e `python tests/documents.py` mentre il server è avviato. GitHub Pages serve la radice del ramo gh-pages, con il solo contenuto di dist e .nojekyll.

La sincronizzazione e le regole Firestore sono sperimentali e disattivati nella versione pubblicata. Richiedono verifiche di sicurezza e prove di conflitto prima dell'uso.

## Piani privati

Per un pacchetto .fitness già preparato usa **Importa piani privati** dalla Home o da Altro. Confronta le due sezioni con gli originali, seleziona entrambe le conferme e premi **Attiva i due piani**. I dati non vengono pubblicati. Il pacchetto e l'archivio locale non sono cifrati. Usa un dispositivo personale.

I pacchetti compatibili possono contenere schemi a blocchi, superserie, ingredienti associati e una variante con pasto libero. I nutrienti mancanti non vengono stimati. L'importazione diretta dei singoli PDF richiede la verifica e la strutturazione manuale del testo.
