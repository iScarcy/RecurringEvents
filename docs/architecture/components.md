# Componenti

## Backend .NET

I progetti sotto `RecurringEvents/src` suddividono le responsabilità:

- **Domain**: entità e concetti di dominio, inclusi eventi e tipi di evento.
- **Application**: servizi applicativi, interfacce ed eventi MediatR.
- **Infrastructure**: accesso ai dati MySQL e handler che persistono gli eventi.
- **Web**: API REST e configurazione del backend.
- **Worker**: consumer RabbitMQ; usa MediatR per invocare gli handler
  Infrastructure in base alla routing key. Web e Worker inviano i log
  strutturati ad Alloy via OTLP.

Il worker gestisce le routing key `adressbook.event.created` e
`adressbook.event.updated`. Il messaggio contiene `data.eventType`, oltre ai
dati dell'evento, e richiede una connessione al database configurata per il
worker.

## Frontend Angular

`Events` contiene l'applicazione Angular per consultare i tipi di evento e
registrare eventi. L'URL base delle API è caricato a runtime da
`Events/src/assets/app-config.json`.

## Integrazioni

- **HTTP** collega il frontend alle API Web.
- **RabbitMQ** riceve dal resto dell'ecosistema i messaggi elaborati dal
  worker.
- **MySQL** è il database usato dai servizi Infrastructure.
- **Grafana Alloy** riceve i log OTLP dai due processi backend e li inoltra
  al sistema centralizzato.

Le API disponibili e i relativi esempi sono elencati in
[Esempi delle API](../api-examples.md).
