---
name: centralized-logging
description: Integra il progetto con il logging centralizzato via OpenTelemetry (OTLP verso Grafana Alloy, Loki e Grafana). Usare per progetti .NET / ASP.NET Core, Node.js e Python quando l'applicazione deve inviare i log al sistema centralizzato.
---

# Skill: Centralized Logging with OpenTelemetry

## Obiettivo

Adeguare il progetto corrente affinché invii i propri log al sistema
centralizzato di logging tramite **OpenTelemetry (OTLP)**.

L'infrastruttura centrale è composta da:

-   **Grafana Alloy**: riceve i log OTLP dalle applicazioni.
-   **Loki**: archivia i log, con retention configurata a 7 giorni.
-   **Grafana**: permette di consultare e analizzare i log.

La skill deve essere riutilizzabile in progetti **.NET / ASP.NET Core,
Node.js e Python**. Non presumere quale stack sia presente: analizza
prima il repository.

## Architettura e protocollo

Le applicazioni inviano i log direttamente ad Alloy. Non devono
collegarsi direttamente a Loki o Grafana.

Endpoint Alloy disponibili:

-   OTLP HTTP: `http://<ALLOY_HOST>:4318`
-   OTLP gRPC: `http://<ALLOY_HOST>:4317`

Preferire **OTLP HTTP/protobuf sulla porta 4318** per semplicità e
interoperabilità, salvo vincoli tecnici del progetto.

Per OTLP/HTTP, configurare l'endpoint base `http://<ALLOY_HOST>:4318` e
lasciare che l'exporter utilizzi il percorso standard `/v1/logs`, oppure
configurare esplicitamente l'endpoint logs completo se richiesto dalla
libreria scelta.

L'host deve essere configurabile: non inserire IP o hostname
dell'infrastruttura direttamente nel codice.

## Configurazione tramite variabili d'ambiente

Usare le variabili standard OpenTelemetry, quando supportate dall'SDK:

``` env
OTEL_SERVICE_NAME=<nome-servizio>
OTEL_EXPORTER_OTLP_ENDPOINT=http://<ALLOY_HOST>:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=<ambiente>,service.version=<versione>
```

Esempi di `OTEL_SERVICE_NAME`:

-   `recurring-events-api`
-   `me14-api`
-   `feeling-area-api`

Non inserire credenziali o segreti nei log. Non committare file `.env`
con valori reali.

Se il progetto usa una configurazione propria, mantenere un unico punto
di configurazione e documentare la corrispondenza con le variabili
OpenTelemetry.

## Metadati e convenzioni

Ogni record deve includere, ove disponibili, i seguenti attributi:

-   `service.name`: nome stabile dell'applicazione/servizio.
-   `deployment.environment.name`: ambiente (`development`, `staging`,
    `production`).
-   `service.version`: versione applicativa.
-   `event.name`: nome dell'evento applicativo, se utile.
-   `trace_id` e `span_id`: quando è disponibile il contesto di tracing.
-   `request_id` o `correlation_id`: identificativo di correlazione
    della richiesta o dell'operazione.
-   `messaging.message.id` e `messaging.destination.name`: quando il log
    riguarda un messaggio di coda e tali dati sono disponibili.

Usare livelli coerenti:

-   `Trace` / `Debug`: diagnostica dettagliata.
-   `Information`: operazioni normali ed eventi significativi.
-   `Warning`: condizioni inattese gestite.
-   `Error`: operazioni fallite.
-   `Critical` / `Fatal`: errori che compromettono il funzionamento del
    servizio.

Preferire messaggi descrittivi e attributi strutturati, evitando di
concatenare tutti i dati in una singola stringa.

### Cardinalità delle etichette Loki

Non trasformare valori variabili in etichette Loki ad alta cardinalità.
In particolare, non usare come label `request_id`, `correlation_id`,
`trace_id`, `user_id`, ID di messaggi o altri identificativi univoci.
Questi dati devono restare attributi del log/structured metadata.

Mantenere come dimensioni di ricerca stabili valori come servizio e
ambiente. Il livello di severità viene normalmente salvato come
metadato strutturato (`detected_level`) e non come label: verificare in
Grafana Explore quali campi sono label e quali metadati.

## Istruzioni operative per l'agente AI

Quando questa skill viene utilizzata:

1.  **Analizza il progetto prima di modificare file.**

    -   Identifica linguaggio, framework, versione, sistema di logging
        esistente e architettura.
    -   Individua dove vengono configurati logger, dependency injection,
        bootstrap e variabili d'ambiente.
    -   Verifica se OpenTelemetry è già presente: evita duplicazioni e
        configurazioni concorrenti.

2.  **Proponi un piano breve** con i file da modificare e i pacchetti
    necessari. Non riscrivere il sistema di logging esistente senza
    motivo.

3.  **Integra OpenTelemetry Logs con OTLP.**

    -   Usa le librerie ufficiali/stabili appropriate allo stack e alla
        versione effettivamente rilevata.
    -   Configura l'exporter OTLP e il resource `service.name`.
    -   Mantieni la normale scrittura su console/file se già necessaria:
        l'invio centralizzato deve essere un'integrazione, non una
        regressione.
    -   Rispetta il modello asincrono e il ciclo di vita dell'SDK.
    -   Assicurati che i log vengano esportati anche durante uno
        shutdown ordinato, eseguendo il flush/dispose previsto dalla
        libreria.

4.  **Mantieni il comportamento applicativo.**

    -   Non modificare la business logic.
    -   Non sostituire i logger applicativi con chiamate HTTP manuali.
    -   Non creare un client custom verso Loki.
    -   Non introdurre dipendenze non necessarie.

5.  **Gestisci l'indisponibilità di Alloy.**

    -   L'applicazione deve continuare a funzionare se il collector non
        è raggiungibile.
    -   Non bloccare le richieste applicative in attesa
        dell'esportazione dei log.
    -   Usa buffering/batching e retry previsti dall'SDK, con limiti
        ragionevoli.
    -   Evita retry infiniti, crescita incontrollata della memoria o
        eccezioni di logging che interrompano il servizio.
    -   Documenta che, se il collector è irraggiungibile e il buffer si
        esaurisce, alcuni log potrebbero andare persi.

6.  **Proteggi i dati.**

    -   Non registrare password, token, API key, connection string,
        cookie, header `Authorization` o dati personali non necessari.
    -   Non registrare payload completi di richieste, risposte o
        messaggi RabbitMQ senza una motivazione e una sanitizzazione
        esplicite.
    -   Maschera o escludi i campi sensibili.

7.  **Verifica il risultato.**

    -   Compila o esegui i test pertinenti.
    -   Aggiungi un log di prova all'avvio o in un punto diagnostico
        controllato.
    -   Verifica che il log venga esportato all'endpoint configurato,
        quando l'ambiente di sviluppo dispone del collector.
    -   Se Alloy non è raggiungibile durante lo sviluppo, verifica
        almeno configurazione, build e avvio; dichiara chiaramente cosa
        non è stato verificato.

8.  **Documenta le modifiche.**

    -   Elenca pacchetti aggiunti e file modificati.
    -   Documenta le variabili d'ambiente richieste.
    -   Specifica come cambiare endpoint, servizio e ambiente.
    -   Riporta test eseguiti ed eventuali limiti.

## Indicazioni specifiche per stack

### .NET / ASP.NET Core

-   Analizza il logging già configurato (`Microsoft.Extensions.Logging`,
    Serilog o altro).
-   Preferisci integrare l'esportazione OpenTelemetry nel provider di
    logging esistente, evitando provider duplicati.
-   Valuta i pacchetti OpenTelemetry compatibili con il target
    framework, in particolare `OpenTelemetry.Extensions.Hosting` e
    `OpenTelemetry.Exporter.OpenTelemetryProtocol` quando appropriati.
-   Configura l'export dei log tramite il builder OpenTelemetry e il
    provider `ILogger`.
-   Non introdurre Serilog solo per poter inviare i log: usalo se è già
    presente o se esiste una motivazione architetturale.
-   Gestisci correttamente il lifetime del provider e lo shutdown
    dell'host.

### Node.js

-   Identifica il logger esistente (ad esempio Pino, Winston o il logger
    nativo).
-   Integra l'SDK OpenTelemetry Logs e l'OTLP Logs Exporter compatibili
    con la versione Node.js del progetto.
-   Se il logger esistente non è integrabile direttamente con l'SDK,
    valuta un bridge/appender supportato; evita di riscrivere tutte le
    chiamate di logging.
-   Inizializza l'SDK prima dei moduli applicativi che producono log.
-   Configura batch processing, resource attributes e flush/ shutdown in
    chiusura del processo.
-   Non usare chiamate HTTP artigianali a Loki o Alloy.

### Python

-   Identifica il sistema di logging esistente (`logging`, structlog,
    Loguru o altro).
-   Preferisci integrare il logging standard Python con OpenTelemetry
    tramite le integrazioni ufficiali compatibili.
-   Valuta `opentelemetry-sdk` e l'exporter OTLP HTTP o gRPC, in base al
    protocollo scelto.
-   Configura il provider, il processor batch e l'handler di
    esportazione.
-   Evita di aggiungere handler duplicati o di esportare due volte lo
    stesso record.
-   Esegui il flush/shutdown del provider alla chiusura ordinata del
    processo.

## Casi particolari

### Applicazione senza logging

Se il progetto non ha alcun sistema di logging strutturato (o usa solo
`print`, `console.log` o `Console.WriteLine`):

-   usare il logger standard dello stack (`Microsoft.Extensions.Logging`
    per .NET, il modulo `logging` per Python, per Node.js un logger
    consolidato come Pino) e collegarlo a OpenTelemetry;
-   non introdurre framework di logging pesanti o non necessari;
-   aggiungere pochi log mirati: avvio e arresto dell'applicazione,
    errori ed eccezioni gestite, eventi di business principali; non
    cospargere il codice di log in ogni funzione;
-   sostituire `print`, `console.log` o `Console.WriteLine` solo dove
    sono chiaramente log diagnostici, senza toccare l'output destinato
    all'utente (CLI, risposte API);
-   elencare nel piano i punti in cui verranno aggiunti i log, prima di
    modificarli.

### Applicazione che scrive log su file di testo

-   Integrare il logger esistente con OpenTelemetry (provider, sink,
    handler o appender, a seconda dello stack), in modo che ogni record
    venga scritto sia nel file sia inviato ad Alloy.
-   Il file locale resta com'è: formato, percorso e rotazione non
    cambiano.
-   Non leggere né seguire (`tail`) il file per rispedirne il contenuto,
    non creare parser dei log esistenti e non reinviare i log passati.
-   Se la scrittura su file è manuale (apertura e append senza
    libreria), proporre nel piano il passaggio al logger standard dello
    stack, mantenendo la scrittura su file.
-   Verificare di non inviare due volte lo stesso record (per esempio
    con più handler registrati sullo stesso logger).

### Frontend (Angular, React)

-   Non integrare OpenTelemetry e non inviare log dal browser ad Alloy:
    gli endpoint OTLP sono pensati per la rete fidata, senza
    autenticazione, e non vanno esposti ai client.
-   I log centralizzati sono responsabilità dei backend: se il frontend
    chiama un'API, i log restano quelli del servizio backend.
-   Solo se richiesto esplicitamente, per correlare le richieste, il
    frontend può inviare al backend un header di correlazione (ad
    esempio `X-Correlation-Id` o `traceparent`) che il backend registra
    come attributo. Non modificare altro nel frontend.
-   Se il progetto contiene solo un frontend, fermarsi e comunicarlo
    all'utente senza modificare il codice.

### Linguaggi non previsti

-   Se il backend usa un linguaggio diverso da .NET, Node.js e Python
    (ad esempio Java, Go o PHP), usare solo l'SDK OpenTelemetry ufficiale
    del linguaggio e un bridge supportato per il logger esistente,
    seguendo le stesse regole: variabili d'ambiente standard, flush allo
    shutdown, nessun client custom verso Loki o Alloy.
-   Se non esiste una soluzione ufficiale e stabile, non improvvisare:
    fermarsi, spiegare il motivo e proporre alternative lasciando la
    decisione all'utente.

## Configurazione di esempio per ambiente

Valori indicativi; sostituire i placeholder con quelli reali
dell'ambiente:

``` env
OTEL_SERVICE_NAME=my-service
OTEL_EXPORTER_OTLP_ENDPOINT=http://192.168.1.83:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=development,service.version=1.0.0
```

Non assumere che `192.168.1.83` sia l'indirizzo effettivo: verificare
l'IP della VM che ospita Alloy.

## Criteri di completamento

L'integrazione è completata quando:

-   l'applicazione usa il proprio logger abituale;
-   i log sono esportati via OTLP verso Alloy;
-   il nome del servizio e l'ambiente sono identificabili;
-   i livelli e gli attributi strutturati sono preservati per quanto
    supportato dallo stack;
-   l'applicazione continua a funzionare se Alloy non è disponibile;
-   non vengono esposti segreti o dati sensibili;
-   la build e i test pertinenti passano;
-   la documentazione spiega configurazione e verifica.

**Prima di concludere, mostra un riepilogo delle scelte effettuate e
segnala esplicitamente eventuali parti non verificate.**
