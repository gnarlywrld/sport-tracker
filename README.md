# Sport Tracker

Webová aplikace pro sledování sportovních aktivit. Uživatel nahraje GPX soubor ze svého zařízení, aplikace ho zparsuje, vypočítá vzdálenost (Haversinův vzorec), převýšení a průměrné tempo, zobrazí trasu na interaktivní mapě a vykreslí výkonnostní grafy. Backend je postavený na Node.js + Express s Prisma ORM a PostgreSQL, frontend na React + TypeScript + Vite.

## Technologie

| Vrstva | Technologie |
|--------|-------------|
| Frontend | React 18, TypeScript, Vite, React Router, Leaflet, Chart.js, Axios |
| Backend | Node.js, Express, TypeScript, ts-node-dev, Multer, xml2js |
| Databáze | PostgreSQL 15 (Docker), Prisma ORM |
| Autentizace | JWT (jsonwebtoken), bcrypt |

## Požadavky

- Node.js 20+
- Docker Desktop

## Spuštění

**1. Rozbalit archiv**

Rozbalte ZIP archiv do libovolné složky a otevřete ji v terminálu:

```bash
cd sport-tracker
```

**2. Spustit databázi**

```bash
docker compose up -d
```

**3. Nakonfigurovat backend**

```bash
cd backend
cp .env.example .env
```

Vyplnit v souboru `.env`:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sports_tracker
JWT_SECRET=<libovolný tajný řetězec>
PORT=3001
```

**4. Nainstalovat závislosti a spustit backend**

```bash
cd backend && npm install && npm run dev
```

**5. Spustit databázové migrace**

```bash
npx prisma migrate dev
npx prisma generate
```

**6. Nainstalovat závislosti a spustit frontend**

```bash
cd frontend && npm install && npm run dev
```

**7. Otevřít [http://localhost:5173](http://localhost:5173)**

## Testovací účet

```
E-mail: demo@gmail.com
Heslo:  123456
```

Účet obsahuje 7 nahraných aktivit s GPX daty.

## Funkce

- Registrace a přihlášení uživatele pomocí JWT
- Nahrávání a parsování GPX souborů (vzdálenost Haversinem, převýšení, tempo)
- Interaktivní mapa trasy se značkami startu a cíle (Leaflet)
- Grafy výkonu — tempo, nadmořská výška, tepová frekvence (Chart.js)
- Týdenní sloupcový graf pokroku na dashboardu
- Statistiky aktivit — celková vzdálenost, čas, převýšení
- Mazání aktivit

## Struktura projektu

```
sport-tracker/
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # SQL migrace generované Prismou
│   │   └── schema.prisma      # Datový model (User, Activity, TrackPoint)
│   └── src/
│       ├── controllers/       # Logika endpointů (auth, aktivity)
│       ├── middleware/        # JWT autentizační middleware
│       ├── routes/            # Definice Express rout
│       ├── services/          # GPX parser (xml2js + Haversinův vzorec)
│       └── index.ts           # Vstupní bod Express serveru
├── frontend/
│   └── src/
│       ├── api/               # Axios klient s interceptorem pro JWT hlavičku
│       ├── components/        # ActivityMap, ActivityChart, Navbar, PrivateRoute
│       ├── contexts/          # AuthContext + useAuth hook
│       ├── pages/             # DashboardPage, ActivityPage, LoginPage, RegisterPage
│       └── utils/             # Pomocné funkce pro formátování (vzdálenost, datum)
└── docker-compose.yml         # PostgreSQL kontejner
```

## GPX soubory pro testování

Na [wikiloc.com](https://www.wikiloc.com) lze stáhnout reálně zaznamenané aktivity. Pozor — plánované trasy (bez GPS záznamu) nemají reálná časová razítka a zobrazí se s nesprávným datem.
