# Centralized Logging

## Scopo

Questo documento descrive come le applicazioni del progetto inviano i
log al sistema centralizzato di monitoraggio basato su Grafana Alloy,
Loki e Grafana.

L'obiettivo è uniformare la raccolta dei log tra applicazioni sviluppate
con tecnologie differenti, ad esempio .NET / ASP.NET Core, Node.js e
Python.

## Architettura

``` text
Applicazioni
  ├── .NET / ASP.NET Core
  ├── Node.js
  └── Python
        |
        | OpenTelemetry Protocol (OTLP)
        | HTTP :4318 (preferito) oppure gRPC :4317
        v
Grafana Alloy
        |
        | OTLP HTTP
        v
Loki
        |
        v
Grafana
```

-   **Applicazioni:** producono log attraverso il logger nativo o già
    presente nel progetto.
-   **OpenTelemetry:** standard utilizzato per esportare i log.
-   **Grafana Alloy:** riceve i log OTLP e li inoltra a Loki tramite l'endpoint
    OTLP nativo (`http://loki:3100/otlp`).
-   **Loki:** archivia i log e permette di interrogarli.
-   **Grafana:** interfaccia web per esplorare i log e creare dashboard.

Le applicazioni non devono inviare log direttamente a Loki e non devono
conoscere Grafana.

I frontend (Angular, React) non inviano log al sistema centralizzato: se
chiamano un'API, i log sono quelli del servizio backend.

## Endpoint dell'infrastruttura

L'host è l'indirizzo IP o il nome DNS della macchina che esegue Alloy.
Non assumere che l'indirizzo riportato negli esempi sia quello
effettivo: verificare la configurazione dell'ambiente.

  ------------------------------------------------------------------------------
  Servizio                Endpoint                       Utilizzo
  ----------------------- ------------------------------ -----------------------
  Alloy OTLP HTTP         `http://<ALLOY_HOST>:4318`     Endpoint preferito per
                                                         l'invio dei log

  Alloy OTLP gRPC         `http://<ALLOY_HOST>:4317`     Alternativa per client
                                                         gRPC

  Alloy UI                `http://<ALLOY_HOST>:12345`    Diagnostica
                                                         dell'agente, se
                                                         raggiungibile

  Grafana                 `http://<GRAFANA_HOST>:3000`   Consultazione dei log
  ------------------------------------------------------------------------------

La porta `12345` (Alloy UI) non è pubblicata nel `docker-compose.yml`
attuale e quindi non è raggiungibile dall'esterno della VM. Per usarla
aggiungere `"12345:12345"` alla sezione `ports` del servizio `alloy`.

L'endpoint OTLP HTTP standard per i log è
`http://<ALLOY_HOST>:4318/v1/logs`. Con gli exporter OTLP configurati
usando l'endpoint base, il percorso `/v1/logs` viene normalmente
aggiunto automaticamente. Verificare il comportamento della libreria
utilizzata.

Loki ascolta sulla porta `3100` nella rete Docker. Nel deployment
iniziale la porta è pubblicata solo su `127.0.0.1` della VM; non è
necessario esporla direttamente alla LAN.

## Configurazione delle applicazioni

Usare le variabili standard OpenTelemetry, ove supportate dalla libreria
scelta:

``` env
OTEL_SERVICE_NAME=<nome-servizio>
OTEL_EXPORTER_OTLP_ENDPOINT=http://<ALLOY_HOST>:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=<ambiente>,service.version=<versione>
```

### Backend .NET: Web e Worker

I due entry point usano `Microsoft.Extensions.Logging` con l'exporter
OpenTelemetry OTLP/HTTP verso Alloy. I log continuano a essere scritti su
console; l'export avviene in batch e la chiusura del provider scarica i log
accodati. Configurare separatamente il nome del servizio per ciascun processo:

``` env
# Processo Web
OTEL_SERVICE_NAME=recurring-events-api

# Processo Worker (impostare nel deployment del Worker)
OTEL_SERVICE_NAME=recurring-events-worker

# Valori comuni a entrambi i processi
OTEL_EXPORTER_OTLP_ENDPOINT=http://<ALLOY_HOST>:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=<ambiente>,service.version=<versione>
```

Le variabili standard dell'exporter configurano endpoint e protocollo. Se
`OTEL_SERVICE_NAME` non è impostata, Web e Worker usano rispettivamente
`recurring-events-api` e `recurring-events-worker`. Sostituire i placeholder
con i valori dell'ambiente; non inserire l'host Alloy nel codice o nei file
versionati.

Gli endpoint parametrizzati di `EventController` e `RecurringEventController`
registrano i parametri ricevuti in JSON per finalità diagnostiche. I campi
`Description` possono contenere dati personali: limitare accesso e
conservazione dei log. Il Worker registra l'avvio del consumer e
l'elaborazione dei messaggi, includendo identificativo del messaggio, coda e
routing key, ma non il payload. Gli identificativi sono attributi del log,
non label Loki.

### Publisher Python

Il publisher usa il modulo standard `logging` per scrivere in
`log/application.log` e un handler OpenTelemetry per esportare gli stessi
record tramite OTLP/HTTP protobuf. Il processor esegue l'esportazione in
batch; la chiusura ordinata effettua lo shutdown del provider per
scaricare i record in coda.

Nel publisher Python, configurare `OpenTelemetrySettings` in
`appsettings.json`:

``` json
{
  "OpenTelemetrySettings": {
    "ServiceName": "recurring-events",
    "Endpoint": "http://192.168.1.83:4318",
    "Protocol": "http/protobuf",
    "Environment": "development",
    "ServiceVersion": "0.1.0"
  }
}
```

Il publisher legge da questa sezione il nome del servizio, l'endpoint e
gli attributi di risorsa. `Endpoint` è l'URL base: il codice aggiunge
`/v1/logs`. `Protocol` deve essere `http/protobuf`, usato
dall'exporter OTLP/HTTP. I valori corrispondono rispettivamente a
`OTEL_SERVICE_NAME`, `OTEL_EXPORTER_OTLP_ENDPOINT`,
`OTEL_EXPORTER_OTLP_PROTOCOL` e agli attributi
`deployment.environment.name` e `service.version` di
`OTEL_RESOURCE_ATTRIBUTES`. L'avvio produce un record `INFO` con
`event.name=SystemWasStarted`.

Il vincolo `<1.46` in `requirements.txt` mantiene disponibile il bridge
`LoggingHandler` dello SDK. Prima di rimuoverlo, verificare una versione
successiva con un'integrazione ufficiale compatibile con `logging`.

Gli eventi restituiti dall'API sono registrati integralmente in formato
JSON nel file locale e inviati ad Alloy. Descrizioni, date e identificativi
possono essere dati personali: limitare accesso e conservazione dei log.
Il payload RabbitMQ non viene registrato. Se Alloy è irraggiungibile, il
publisher continua a elaborare; l'export avviene in background e, se il
buffer limitato si esaurisce, alcuni log possono andare persi. Verificare
l'arrivo cercando `service_name="recurring-events"` in Grafana Explore e
controllando gli attributi di ambiente e versione.

Esempio:

``` env
OTEL_SERVICE_NAME=recurring-events-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://192.168.1.83:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=development,service.version=1.0.0
```

Sostituire host, nome servizio, ambiente e versione con i valori reali.

Configurare l'endpoint tramite variabili d'ambiente o configurazione
esterna. Non inserire l'IP della VM direttamente nel codice sorgente.

Per i dettagli specifici di implementazione consultare la skill
`centralized-logging` presente in
`.github/skills/centralized-logging/SKILL.md` (se adottata nel
repository).

## Convenzioni dei log

Ogni servizio deve valorizzare, quando disponibili:

-   `service.name`: nome stabile del servizio.
-   `deployment.environment.name`: ambiente, ad esempio `development`,
    `staging` o `production`.
-   `service.version`: versione applicativa.
-   `trace_id` e `span_id`: identificativi di tracing, quando è attivo
    il contesto OpenTelemetry.
-   `request_id` o `correlation_id`: identificativo utile a correlare
    operazioni e richieste.
-   Attributi di messaggistica, ad esempio identificativo del messaggio
    e nome della coda, quando pertinenti.

Usare livelli coerenti:

  -----------------------------------------------------------------------
  Livello                             Quando usarlo
  ----------------------------------- -----------------------------------
  Debug                               Dettagli diagnostici utili durante
                                      lo sviluppo

  Information                         Operazioni normali ed eventi
                                      significativi

  Warning                             Condizioni anomale gestite

  Error                               Operazioni fallite

  Critical / Fatal                    Errori che compromettono il
                                      funzionamento del servizio
  -----------------------------------------------------------------------

Preferire log strutturati con attributi separati. Evitare messaggi
generici come `Errore` senza contesto utile.

### Correlazione tra servizi e messaggi

Quando un'operazione attraversa più servizi, propagare un identificativo
di correlazione o il contesto di tracing, se disponibile.

Per i consumer RabbitMQ, registrare almeno il nome della coda o
destinazione e l'identificativo del messaggio, quando disponibili. Non
registrare automaticamente l'intero payload del messaggio.

Non usare identificativi univoci come `request_id`, `correlation_id`,
`trace_id`, `user_id` o ID dei messaggi come label Loki: possono
generare cardinalità elevata. Mantenerli come attributi del singolo log.

## Affidabilità e comportamento in caso di indisponibilità

L'invio dei log non deve compromettere il funzionamento
dell'applicazione.

-   Preferire esportazione asincrona e batching.
-   Usare retry e timeout limitati, secondo le possibilità dell'SDK.
-   Non bloccare le richieste applicative in attesa di Loki o Alloy.
-   Gestire correttamente flush e shutdown dell'SDK.
-   Considerare che, se Alloy non è raggiungibile e il buffer si
    esaurisce, alcuni log possono andare persi.

La business logic non deve dipendere dalla disponibilità del sistema
centralizzato di logging.

## Sicurezza e dati sensibili

Non registrare:

-   password, token, API key o segreti;
-   connection string;
-   cookie o header `Authorization`;
-   dati personali non necessari;
-   payload completi di richieste, risposte o messaggi senza una
    motivazione e una sanitizzazione esplicite.

L'accesso agli endpoint OTLP e alle interfacce di amministrazione deve
essere limitato alla rete fidata. Non esporre queste porte direttamente
su Internet. Se l'infrastruttura viene resa accessibile fuori dalla LAN,
prevedere autenticazione, cifratura e regole firewall adeguate.

## Consultazione in Grafana

Aprire Grafana:

``` text
http://<GRAFANA_HOST>:3000
```

Nel primo setup:

1.  Accedere con l'account amministrativo configurato per Grafana.
2.  Aggiungere Loki come data source.
3.  Se Grafana e Loki sono nello stesso Docker Compose, usare come URL
    del data source `http://loki:3100`.
4.  Aprire **Explore** e selezionare Loki per interrogare i log.

Esempio di query LogQL, se `service_name` è disponibile come label:

``` logql
{service_name="recurring-events-api"}
```

Le label effettivamente disponibili dipendono dalla configurazione di
Alloy e Loki. Verificare le label presenti nell'Explore prima di
assumere che una query d'esempio funzioni.

Con l'ingestione OTLP nativa di Loki, `service.name` diventa
normalmente la label `service_name`, mentre gli altri attributi
(livello di severità, `trace_id`, `span_id`, ecc.) sono salvati come
metadati strutturati e si filtrano dopo il selettore, ad esempio:

``` logql
{service_name="recurring-events-api"} | detected_level="error"
```

I nomi esatti dipendono dalla versione di Loki: controllarli in Explore.

## Verifiche operative

Per verificare l'infrastruttura sulla VM:

``` bash
cd ~/monitoring   # directory che contiene docker-compose.yml
sudo docker compose ps
```

Per consultare i log dei container:

``` bash
sudo docker compose logs -f alloy
sudo docker compose logs -f loki
sudo docker compose logs -f grafana
```

Per un test rapido dell'intera catena (Alloy, Loki, Grafana) senza
alcuna applicazione, da una qualsiasi macchina della LAN:

``` bash
curl -s -w '\nHTTP %{http_code}\n' -X POST http://<ALLOY_HOST>:4318/v1/logs \
  -H 'Content-Type: application/json' \
  -d '{"resourceLogs":[{"resource":{"attributes":[{"key":"service.name","value":{"stringValue":"test"}}]},"scopeLogs":[{"logRecords":[{"severityText":"INFO","body":{"stringValue":"prova log"}}]}]}]}'
```

La risposta deve contenere `HTTP 200`. Dopo alcuni secondi il log è
cercabile in Grafana Explore con `{service_name="test"}`.

Dopo aver configurato un'applicazione:

1.  Verificare che l'applicazione raggiunga l'host Alloy sulla porta
    scelta.
2.  Generare un log di prova.
3.  Controllare i log di Alloy per eventuali errori di ricezione o
    inoltro.
4.  Cercare il log da Grafana Explore.
5.  Verificare che il nome del servizio, l'ambiente e il livello siano
    riconoscibili.

## Retention e conservazione

La configurazione iniziale di Loki prevede una retention di **7
giorni**. I log più vecchi vengono eliminati dal processo di compaction
secondo la configurazione di Loki; la cancellazione può non essere
istantanea.

I dati persistenti di Loki sono conservati nel volume montato dal
deployment Docker. Prima di modificare o rimuovere i volumi, verificare
se contengono dati da conservare.

## Manutenzione

Per aggiornare le immagini, verificare prima le note di rilascio e la
compatibilità delle versioni. Evitare di usare tag `latest` in ambienti
che richiedono aggiornamenti riproducibili: fissare versioni esplicite e
aggiornarle consapevolmente. Nel deployment attuale `grafana/grafana` e
`grafana/alloy` usano ancora `latest`: fissarne le versioni esatte.

I container hanno limiti di memoria e CPU definiti nel
`docker-compose.yml`. Per verificare il consumo reale:

``` bash
sudo docker stats --no-stream
```

Prima di modificare la configurazione:

``` bash
sudo docker compose config
```

Dopo aver modificato file di configurazione o immagini:

``` bash
sudo docker compose up -d
sudo docker compose ps
```

## Responsabilità del progetto

Ogni progetto che adotta il logging centralizzato deve:

-   usare il logger già previsto dall'applicazione, integrandolo con
    OpenTelemetry;
-   assegnare un `service.name` stabile e riconoscibile;
-   configurare endpoint e ambiente esternamente al codice;
-   mantenere log strutturati e livelli coerenti;
-   proteggere dati sensibili;
-   non rendere il funzionamento applicativo dipendente dal collector;
-   documentare eventuali attributi specifici del dominio.
