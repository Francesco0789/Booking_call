# Giordano Solution — Sistema di Booking

Sistema di prenotazione consulenze per **Giordano Solution**, pagina `/prenota-call`,
pronto per il deploy su **Netlify**.

Stack: **React + Vite** (frontend) · **Netlify Functions** (backend) · **Postgres serverless** (database) · **Resend** (email).

> **Se compare "Non è stato possibile caricare gli slot disponibili"**: nella
> maggior parte dei casi la causa è `DATABASE_URL` non configurata (o errata)
> su Netlify. Il backend ora distingue questo caso e lo segnala in modo
> esplicito nei log della Function — vedi **Netlify → Functions →
> get-availability → Logs** — e il frontend mostra il messaggio specifico
> restituito dal server invece di un errore generico.

---

## 1. Installazione

```bash
npm install
```

## 2. Avvio locale

Per avere calendario, backend e database funzionanti in locale serve la CLI di Netlify
(gestisce sia il frontend Vite sia le Functions insieme):

```bash
npm install -g netlify-cli
netlify dev
```

Questo avvia il sito su `http://localhost:8888/prenota-call` con le Netlify Functions attive.

In alternativa, `npm run dev` avvia solo Vite (utile per la sola UI, senza backend).

## 3. Build

```bash
npm run build
```

Verifica che la build sia priva di errori prima del deploy.

---

## 4. Configurazione — Environment Variables

Copia `.env.example` in `.env` per lo sviluppo locale (non committare mai `.env`).
In produzione vanno impostate da **Netlify → Site settings → Environment variables**.

| Variabile | Descrizione |
|---|---|
| `DATABASE_URL` | Connection string Postgres, es. `postgres://user:pass@host/db?sslmode=require` |
| `EMAIL_API_KEY` | API key di [Resend](https://resend.com) (o altro provider, vedi sotto) |
| `MAIL_FROM` | Mittente delle email transazionali |
| `BOOKING_NOTIFICATION_EMAIL` | Email che riceve la notifica di ogni nuova prenotazione (`giordanosolution@gmail.com`) |
| `TIMEZONE` | Timezone di riferimento (default `Europe/Rome`) |
| `SITE_URL` | URL pubblico del sito, usato per il logo nelle email (opzionale) |

La durata della consulenza (30/45/60 minuti) è ora scelta dal cliente stesso
come primo passaggio del booking — non è più un valore fisso da configurare.

---

## 5. Database

Il progetto usa Postgres tramite la libreria `pg`, compatibile con qualunque provider
serverless che esponga una `DATABASE_URL` (Neon, Supabase, Railway, Render...).

**Setup rapido con [Neon](https://neon.tech)** (piano gratuito disponibile):

1. Crea un progetto su Neon.
2. Copia la connection string (con `?sslmode=require`) in `DATABASE_URL`.
3. Non serve lanciare manualmente lo schema: la prima invocazione delle Functions
   crea automaticamente la tabella `bookings` e gli indici necessari
   (`netlify/functions/_lib/db.js → ensureSchema()`).
   Se preferisci crearla manualmente, usa `sql/schema.sql`.

La tabella `bookings` ha un **indice UNICO parziale** su `(date, start_time)` per le
prenotazioni `CONFIRMED`: è la vera protezione anti-doppia-prenotazione, applicata
dal database stesso e non solo dal codice applicativo.

## 6. Email

Il provider di default è **[Resend](https://resend.com)** (email via HTTP API, nessuna
SDK pesante):

1. Crea un account su Resend e verifica un dominio (o usa il dominio di test in sviluppo).
2. Genera una API key e impostala in `EMAIL_API_KEY`.
3. Imposta `MAIL_FROM` con un indirizzo del dominio verificato.

Per ogni prenotazione vengono inviate **due email**:

- conferma al cliente, con oggetto *"Conferma prenotazione consulenza – Giordano Solution"*;
- notifica interna a `BOOKING_NOTIFICATION_EMAIL` (`giordanosolution@gmail.com`), con
  tutti i dettagli della prenotazione.

Se vuoi usare un provider diverso (Postmark, SendGrid, Mailgun...), modifica solo
`netlify/functions/_lib/email.js` — il resto del sistema resta invariato.

Se l'invio email fallisce, la prenotazione **resta comunque salvata**: l'errore viene
solo loggato, senza mostrare errori tecnici all'utente e senza creare doppie prenotazioni.

## 7. Logo

Il logo ufficiale Giordano Solution è già incluso in:

```
public/assets/logo/logo.png       lockup completo (usato nelle email, su sfondo bianco)
public/assets/logo/favicon.png    solo simbolo, quadrato (header del sito + icona browser)
```

Per sostituirlo in futuro basta rimpiazzare questi due file mantenendo gli stessi nomi.

---

## 8. Deploy su Netlify

1. **Crea il sito** su [app.netlify.com](https://app.netlify.com) → *Add new site*.
2. **Collega il repository** GitHub (oppure trascina la cartella del progetto per un
   deploy manuale — build command e publish directory sono già in `netlify.toml`).
3. **Configura le variabili d'ambiente** (sezione 4 sopra) in *Site settings →
   Environment variables*.
4. **Effettua il deploy**: Netlify userà automaticamente `netlify.toml`
   (`npm run build`, publish `dist`, functions `netlify/functions`).
5. **Verifica il booking**: apri `https://<tuo-sito>.netlify.app/prenota-call`,
   scegli una data, uno slot, compila il form e conferma. Controlla che:
   - la prenotazione compaia nel database (tabella `bookings`);
   - arrivi l'email di conferma al cliente;
   - arrivi la notifica a `giordanosolution@gmail.com`;
   - riprovando a prenotare lo stesso slot venga mostrato
     *"Questo orario non è più disponibile."*

---

## Struttura del progetto

```
src/                      Frontend React (pagina /prenota-call)
  pages/PrenotaCall.jsx    Orchestrazione del flusso di prenotazione
  components/              Calendario, slot, form, riepilogo, conferma
  lib/api.js               Client per le Netlify Functions
  styles/                  Design system (CSS)
shared/bookingConfig.js    Configurazione centralizzata: durata, orari, date bloccate
netlify/functions/
  get-availability.js      Restituisce gli slot liberi per una data
  create-booking.js        Crea la prenotazione in modo atomico + invia le email
  _lib/db.js                Connessione al database + creazione schema
  _lib/email.js              Invio email (Resend)
  _lib/validate.js            Validazione input lato server
  _lib/rateLimit.js            Rate limiting leggero anti-spam
sql/schema.sql              Schema SQL di riferimento (creato automaticamente a runtime)
netlify.toml                 Configurazione build/deploy/redirect
.env.example                  Variabili d'ambiente richieste
```

### Modificare orari e disponibilità

Tutto passa da un unico file: `shared/bookingConfig.js`.

- `WEEKLY_AVAILABILITY` — fasce orarie per ogni giorno della settimana (sabato incluso, 09:00–13:00).
- `BLOCKED_DATES` — date singole da bloccare (ferie, festività).
- `ALLOWED_DURATIONS` — durate selezionabili dal cliente (default: 30, 45, 60 minuti).
- `BOOKING_WINDOW_DAYS` — quanti giorni in avanti sono prenotabili.

Questo file viene importato sia dal frontend sia dalle Netlify Functions: un solo
punto di verità, nessun valore duplicato.

### Prevenzione sovrapposizioni con durate variabili

Poiché la durata è scelta dal cliente, la tabella `bookings` usa un vincolo
`EXCLUDE` a livello di database (non solo una `UNIQUE` su data/ora) che
impedisce qualsiasi sovrapposizione temporale reale tra prenotazioni
confermate, indipendentemente dalla durata di ciascuna. Viene creato
automaticamente alla prima invocazione delle Functions.
