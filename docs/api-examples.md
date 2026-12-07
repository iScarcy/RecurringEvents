# Esempi delle API

Gli esempi corrispondono alle action dei controller in
`RecurringEvents/src/RecurringEvents.Web/Controllers`. Sostituire
`<api-base>` con l'URL del servizio seguito da `/api`; l'esempio locale è
`http://localhost:5071/api`.

Il backend converte le route in minuscolo. I nomi delle proprietà JSON sono
mostrati in camelCase.

## Event

### `GET /event`

Restituisce gli eventi:

```json
[
  {
    "eventID": "mario-rossi",
    "description": "Compleanno Mario Rossi",
    "dateEvent": "2026-12-10T00:00:00",
    "eventTypeID": 1,
    "eventType": "Compleanno",
    "editable": true
  }
]
```

### `GET /event/{objID}[/{eventTypeID}]`

Restituisce gli eventi corrispondenti all'identificativo; il filtro numerico
per tipo è opzionale.

```text
GET <api-base>/event/mario-rossi/1
```

La risposta è una lista con la stessa struttura di `GET /event`.

### `GET /event/types`

Restituisce i tipi di evento:

```json
[
  {
    "id": 1,
    "eventType": "Compleanno",
    "entityType": null,
    "recurring": true
  }
]
```

### `POST /event`

Crea un evento. `eventType` è l'ID numerico del tipo:

```json
{
  "eventID": "mario-rossi",
  "eventType": 1,
  "dateEvent": "2026-12-10T00:00:00",
  "description": "Compleanno Mario Rossi"
}
```

Restituisce l'evento creato.

### `PATCH /event?objID={objID}&eventTypeID={eventTypeID}`

Aggiorna data, descrizione e tipo. I parametri sono nella query e il body è
un oggetto `Event`:

```http
PATCH <api-base>/event?objID=mario-rossi&eventTypeID=1
Content-Type: application/json
```

```json
{
  "eventID": "mario-rossi",
  "eventType": 1,
  "dateEvent": "2026-12-11T00:00:00",
  "description": "Compleanno Mario Rossi"
}
```

In caso di successo restituisce `200 OK` senza contenuto.

### `DELETE /event?objID={objID}&eventTypeID={eventTypeID}`

Elimina l'evento identificato dai parametri query:

```text
DELETE <api-base>/event?objID=mario-rossi&eventTypeID=1
```

In caso di successo restituisce `200 OK` senza contenuto.

## RecurringEvent

### `GET /recurringevent/systemwasstared`

Restituisce gli eventi ottenuti all'avvio del sistema:

```json
[
  {
    "id": 12,
    "eventID": "mario-rossi",
    "eventType": 1,
    "dateEvent": "2026-12-10T00:00:00",
    "description": "Compleanno Mario Rossi"
  }
]
```

La route contiene `Stared` (una sola `t`) nel codice attuale.

### `POST /recurringevent/eventwascreated`
### `PATCH /recurringevent/eventwasupdated`

Entrambe le API accettano questo body:

```json
{
  "eventID": "mario-rossi",
  "eventTypeDescription": "Compleanno",
  "dateEvent": "2026-12-10T00:00:00",
  "description": "Compleanno Mario Rossi"
}
```

Il tipo è una descrizione testuale, che deve corrispondere a un tipo presente
nel database. In caso di successo restituiscono `200 OK` senza contenuto.

## Security

### `POST /security/createtoken`

Body di esempio (usare credenziali valide per l'ambiente):

```json
{
  "username": "<username>",
  "password": "<password>"
}
```

In caso di successo restituisce il token JWT come stringa JSON; credenziali
rifiutate producono `401 Unauthorized`.
