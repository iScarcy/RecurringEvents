# Worker RabbitMQ

## Scopo

`RecurringEvents.Worker` e il processo console che riceve gli eventi
generati dagli altri microservizi tramite RabbitMQ e li salva nel database
MySQL. Funziona come consumer indipendente rispetto alle API REST esposte dal
progetto Web.

Il punto di ingresso e il file
`RecurringEvents/src/RecurringEvents.Worker/Worker.cs`.

## Architettura del flusso

```text
RabbitMQ
  |
  | messaggio JSON sulla routing key
  v
RecurringEvents.Worker
  |
  | deserializzazione
  v
EventService
  |
  | MediatR
  v
EventWasCreatedHandler oppure EventWasUpdatedHandler
  |
  v
MySQL tramite ApplicationDbContext
```

Il worker registra i servizi necessari nella collection dependency injection:

- `AddInfrastructure`, per Entity Framework Core e l'accesso a MySQL;
- i handler MediatR presenti nell'assembly infrastructure;
- `EventService`, per tradurre routing key e messaggi in eventi applicativi;
- logging su console e OpenTelemetry.

## Avvio

Il processo:

1. legge `appsettings.json` e le variabili di ambiente;
2. legge la sezione `RabbitSettings`;
3. legge `ConnectionStrings:DefaultConnection`;
4. configura infrastruttura, MediatR, logging e OpenTelemetry;
5. apre una connessione RabbitMQ;
6. dichiara la coda configurata come classica e durevole;
7. imposta `prefetchCount` a `1`;
8. registra un consumer asincrono;
9. attende l'input da console prima di terminare.

Se `ConnectionStrings:DefaultConnection` non e configurata, l'avvio termina
con un `InvalidOperationException`. Anche RabbitMQ deve essere raggiungibile
e la coda dichiarata dal worker deve essere disponibile secondo i permessi
dell'account configurato.

## Configurazione

La sezione `RabbitSettings` contiene:

| Proprieta | Descrizione |
|---|---|
| `HostName` | Host RabbitMQ |
| `Port` | Porta RabbitMQ |
| `UserName` | Utente RabbitMQ |
| `Password` | Password RabbitMQ |
| `EventQueue` | Nome della coda consumata |

Nel repository e presente un esempio di configurazione per
`recurring-events.addressbook`. In un ambiente reale password e connection
string devono essere fornite tramite variabili d'ambiente o secrets esterni,
senza essere aggiunte al repository.

La configurazione puo essere sovrascritta con variabili d'ambiente usando la
gerarchia standard di ASP.NET Core. Esempio:

```bash
RabbitSettings__HostName=<rabbitmq-host>
RabbitSettings__Port=5672
RabbitSettings__UserName=<rabbitmq-user>
RabbitSettings__Password=<rabbitmq-password>
RabbitSettings__EventQueue=recurring-events.addressbook
ConnectionStrings__DefaultConnection="<mysql-connection-string>"
```

## Payload del messaggio

Il worker deserializza il corpo UTF-8 nella classe `Message`.

```json
{
  "messageId": "guid",
  "timestamp": "2026-01-01T12:00:00+01:00",
  "data": {
    "eventId": "guid",
    "personId": "guid",
    "eventType": "Birthday",
    "description": "Descrizione dell'evento",
    "eventDate": "2026-01-01T12:00:00+01:00"
  }
}
```

Campi principali:

- `messageId`: identificatore del messaggio RabbitMQ, usato nei log;
- `timestamp`: istante di creazione del messaggio;
- `data.eventId`: identificatore dell'entita evento;
- `data.personId`: identificatore della persona associata;
- `data.eventType`: tipo dell'evento;
- `data.description`: descrizione dell'evento;
- `data.eventDate`: data dell'evento, convertita in UTC prima dell'invio a
  MediatR.

La classe `MessageData` richiede i campi del payload. Nel modello del worker,
`personId` viene deserializzato ma non viene utilizzato da `EventService`:
la persistenza attuale riguarda `EventID`, `EventType`, `DateEvent` e
`Description`.

## Routing key gestite

`EventService.ProcessEventAsync` riconosce due routing key:

| Routing key | Evento MediatR | Operazione |
|---|---|---|
| `adressbook.event.created` | `EventWasCreated` | Inserisce un nuovo evento |
| `adressbook.event.updated` | `EventWasUpdated` | Aggiorna un evento esistente |

Il nome della routing key `adressbook` e parte del comportamento attuale
dell'applicazione e deve essere mantenuto per compatibilita.

Prima dell'elaborazione il worker verifica che `message.Data` sia presente e
che `eventType` non sia vuoto. Il payload viene inoltrato a MediatR solo dopo
questa validazione minima.

Una routing key non supportata genera un `ArgumentOutOfRangeException`.

## Creazione e aggiornamento

Gli handler infrastrutturali cercano prima il record `EventTypes` corrispondente
a `eventType`.

### Creazione

`EventWasCreatedHandler`:

1. verifica che il tipo di evento esista;
2. converte `eventType` nel relativo identificatore numerico;
3. crea un'entita `Event`;
4. aggiunge l'entita al `DbSet`;
5. salva le modifiche nel database.

### Aggiornamento

`EventWasUpdatedHandler`:

1. verifica che il tipo di evento esista;
2. cerca l'evento con il combinato tra `EventID` e il nuovo `EventType`;
3. aggiorna tipo, data e descrizione;
4. salva le modifiche nel database.

L'aggiornamento del tipo di evento limita la ricerca a eventi che corrispondono
gia al nuovo tipo. Se la business rule richiede il cambio tipo mantenendo
invariato l'identificatore, l'handler attuale va modificato per cercare prima
per `EventID` e applicare poi il nuovo tipo.

Se il tipo non esiste o l'evento da aggiornare non viene trovato, l'handler
termina con un errore e il messaggio non viene confermato dal worker.

## Conferma dei messaggi

Il consumer usa `autoAck: false` e conferma esplicitamente il messaggio dopo
l'elaborazione:

1. deserializzazione riuscita;
2. elaborazione completata da `EventService`;
3. handler MediatR completato;
4. `BasicAckAsync` con il delivery tag del messaggio.

Il consumatore usa `prefetchCount = 1`, quindi riceve al massimo un messaggio
al momento per consentire l'elaborazione seriale.

In caso di eccezione durante deserializzazione, routing, elaborazione o
database, il worker registra l'errore ma non invia un ack esplicito. Il codice
attuale non invoca `BasicNackAsync` o `BasicRejectAsync` e non configura una
dead-letter queue. Rilanciando l'eccezione, il consumer evita di considerare
il messaggio elaborato, ma il comportamento di ridistribuzione dipende anche
dallo stato del canale e della connessione.

## Logging e OpenTelemetry

Il worker usa `Microsoft.Extensions.Logging` e registra i log sia su console
sia tramite OpenTelemetry OTLP.

Il nome predefinito della risorsa e `recurring-events-worker`. Può essere
sostituito con la variabile standard:

```bash
OTEL_SERVICE_NAME=recurring-events-worker
OTEL_EXPORTER_OTLP_ENDPOINT=http://<alloy-host>:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=<ambiente>,service.version=<versione>
```

I log includono:

- host e porta RabbitMQ durante la connessione;
- nome della coda consumata;
- `messageId`, coda e routing key quando disponibile;
- eccezioni complete in caso di elaborazione fallita;
- conferma dei messaggi elaborati.

Il worker non registra il payload completo del messaggio. Description e altri
dati evento possono essere personali: proteggere l'accesso ai log e limitarne
la retention secondo le regole del progetto.

Per l'impostazione generale della telemetria consultare
[Logging centralizzato](./centralized-logging.md).

## Avvio da sviluppo

Dal repository:

```bash
cd RecurringEvents/src/RecurringEvents.Worker
dotnet restore
dotnet run
```

Verificare prima che:

- RabbitMQ sia raggiungibile;
- utente e permessi configurati possano dichiarare e consumare la coda;
- MySQL sia raggiungibile;
- `EventTypes` contenga i tipi attesi da `eventType`;
- l'eventuale collector OTLP sia raggiungibile oppure il deployment preveda
  l'assenza temporanea del collector.

Il processo resta attivo fino alla ricezione di un INVIO da console. In
servizi o deployment in background il comando deve essere gestito da un
supervisore o come processo continuo separato.
