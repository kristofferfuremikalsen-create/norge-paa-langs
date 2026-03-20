# Norge på langs – Oppsettguide

Alt du trenger for å få sponsor-appen opp og kjøre med en delt URL som hele familien kan bruke.

**Tid:** ca. 20 minutter | **Kostnad:** Gratis

---

## Steg 1: Opprett Supabase-database (gratis)

1. Gå til **https://supabase.com** og klikk "Start your project"
2. Logg inn med GitHub, eller opprett en konto
3. Klikk **"New Project"**
4. Velg et navn (f.eks. `norge-paa-langs`), sett et database-passord, og velg region **West EU (Ireland)**
5. Vent ca. 1 minutt mens prosjektet opprettes

### Kjør database-oppsett

1. I Supabase, gå til **SQL Editor** (i venstre meny)
2. Klikk **"New query"**
3. Lim inn **hele innholdet** fra filen `supabase-setup.sql`
4. Klikk **"Run"** – du skal se "Success" for alle kommandoer

### Hent API-nøkler

1. Gå til **Project Settings** (tannhjul-ikon) → **API**
2. Kopier **Project URL** (ser ut som `https://abc123.supabase.co`)
3. Kopier **anon public** key (den lange tekststrengen under "Project API keys")

---

## Steg 2: Sett opp prosjektet lokalt

Du trenger **Node.js** installert. Last ned fra https://nodejs.org hvis du ikke har det.

Åpne terminal/kommandolinje i prosjektmappen og kjør:

```bash
npm install
```

Opprett filen `.env` i prosjektmappen (kopier fra `.env.example`):

```bash
cp .env.example .env
```

Åpne `.env` og lim inn dine Supabase-verdier:

```
VITE_SUPABASE_URL=https://ditt-prosjekt.supabase.co
VITE_SUPABASE_ANON_KEY=din-anon-key-her
```

Test at alt fungerer lokalt:

```bash
npm run dev
```

Åpne http://localhost:5173 i nettleseren. Du skal se innloggingsskjermen.

---

## Steg 3: Deploy til Vercel (gratis)

### Alternativ A: Via GitHub (anbefalt)

1. Opprett en GitHub-konto hvis du ikke har en: https://github.com
2. Opprett et nytt repository og push prosjektmappen dit
3. Gå til **https://vercel.com** og logg inn med GitHub
4. Klikk **"Add New Project"** → velg ditt repository
5. Under **Environment Variables**, legg til:
   - `VITE_SUPABASE_URL` = din Supabase URL
   - `VITE_SUPABASE_ANON_KEY` = din Supabase anon key
6. Klikk **"Deploy"**
7. Etter ca. 1 minutt har du en URL som `norge-paa-langs.vercel.app`

### Alternativ B: Via Vercel CLI (uten GitHub)

```bash
npm install -g vercel
vercel login
vercel
```

Følg instruksjonene. Legg til environment variables når du blir spurt.

### Alternativ C: Netlify (annet gratis alternativ)

1. Gå til https://netlify.com og opprett konto
2. Kjør `npm run build` lokalt
3. Dra `dist`-mappen inn i Netlify-dashboardet
4. Legg til environment variables under Site settings → Environment variables

---

## Steg 4: Del lenken!

Når appen er deployet, får du en URL. Send denne til Jonathan og kona:

> *"Hei! Her er sponsor-appen vår: https://din-app.vercel.app – opprett en bruker med navnet ditt så kan vi jobbe sammen!"*

Alle som åpner lenken kan:
- Opprette sin egen bruker
- Legge til og redigere sponsorer
- Se endringer fra andre **i sanntid**
- Generere e-poster og kopiere dem

---

## Teknisk oversikt

| Komponent | Tjeneste | Kostnad |
|-----------|----------|--------|
| Database + Sanntid | Supabase Free | Gratis (500 MB, 50K requests/mnd) |
| Hosting | Vercel Free | Gratis (100 GB bandwidth/mnd) |
| Bedriftssøk | BRREG API | Gratis (offentlig API) |

### Sanntidssynkronisering

Appen bruker Supabase Realtime – når noen legger til en sponsor eller endrer status, oppdateres det automatisk hos alle som har appen åpen. Ingen manuell refresh nødvendig.

---

## Feilsøking

**"Mangler VITE_SUPABASE_URL"** → Sjekk at `.env`-filen finnes og har riktige verdier

**Sponsorer dukker ikke opp** → Sjekk at du kjørte SQL-scriptet i Supabase SQL Editor

**Realtime fungerer ikke** → Gå til Supabase → Database → Replication og sjekk at tabellene er listet

**BRREG-søk fungerer ikke** → Sjekk nettverkstilkobling. API-et er åpent og krever ingen nøkkel.
