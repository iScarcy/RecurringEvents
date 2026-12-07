# Panoramica

RecurringEvents gestisce eventi ricorrenti e non ricorrenti, con l'obiettivo
di supportare l'invio di notifiche di promemoria. Il backend è un microservizio
.NET organizzato in livelli secondo i principi della Clean Architecture.

Il microservizio espone API REST per le chiamate dirette e un worker RabbitMQ
per ricevere messaggi dagli altri servizi dell'ecosistema. Il frontend Angular
permette di consultare e registrare eventi non ricorrenti, come compleanni e
onomastici.

L'ecosistema è rilevante perché il worker integra il servizio tramite
messaggistica; questa documentazione descrive solo i componenti presenti in
questo repository, senza assumere come gli altri microservizi siano
implementati o come venga effettuato l'invio delle notifiche.

```text
Frontend Angular ──HTTP──> API Web ──> Application / Domain
                                │
                                └──> Infrastructure ──> MySQL

Altri microservizi ──RabbitMQ──> Worker ──MediatR──> handler Infrastructure
```

Per endpoint e payload delle API, vedere [Esempi delle API](../api-examples.md).
