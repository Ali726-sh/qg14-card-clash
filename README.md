# QG14 Card Clash

A judge-controlled competitive anime trading card battle management platform with independent Judge, Player 1, and Player 2 interfaces, strict pre-match privacy, mandatory 3:4 cards, manual HP tracking, server-validated ability approvals, independent round presentation pages, English (LTR) & Arabic (RTL) support, and real-time WebSocket synchronization.

## 1. Required Software
- Node.js 20+ (22 recommended)
- npm 10+
- Optional: PostgreSQL 15+ (schema provided in `database/schema.sql`)

## 2. Installation
```bash
npm install
```

## 3. Environment Configuration
Copy `.env.example` to `.env` and configure values as needed:
- `PORT`: Server port (default `3000`)
- `ADMIN_PASSCODE`: Optional server-side judge/admin passcode (overrides the first-run setup claim)
- `DATABASE_URL`: Optional PostgreSQL connection string for external hosted deployments

## 4. Database Setup
- Out of the box, QG14 Card Clash uses an atomic JSON file store at `data/qg14-db.json` (zero native setup required) pre-seeded with 64 unique bilingual anime cards, 8 anime series, 8 elements, 6 rarities, 8 traits, 12 abilities, and 4 game modes.
- For production PostgreSQL deployments, apply `database/schema.sql`:
```bash
psql "$DATABASE_URL" -f database/schema.sql
```

## 5. Running the Application
Development server (Express + WebSocket + Vite middleware):
```bash
npm run dev
```

Unit tests:
```bash
npm test
```

Production build & start:
```bash
npm run build
npm start
```

## 6. Creating the First Administrator / Judge
1. Open the app and click **Judge Login**.
2. If `ADMIN_PASSCODE` is unset and no passcode has been saved yet, complete the inline **First-Run Admin & Judge Setup** form.
3. The passcode is hashed using `scrypt` with a random salt and locks initial setup once saved.

## 7. Creating a Match & Sharing Private Links
1. From the **Create Match** screen, enter Player 1 name, Player 2 name, round count, starting HP (default 10), and game mode.
2. Submitting deals 30 unique, non-overlapping cards to each player and generates independent private access links (`#role=judge&...`, `#role=p1&...`, `#role=p2&...`).
3. Private tokens are parsed from the URL hash fragment and immediately stripped from the address bar while keeping the session Bearer token in React memory.

## 8. Player & Judge Privacy Architecture
- **Pre-match privacy**: During preparation, the judge sees card slot numbers (`#1`–`#30`) and readiness status only—never character names, artwork, stats, or deck order.
- **Player isolation**: Player 1 and Player 2 authenticate with separate tokens. All player mutations enforce strict slot ownership on the server.
- **Manual control**: No automatic card reveal, no automatic winner calculation, and no automatic match end at 0 HP.
- **Ability state machine**: Rejected abilities remain unused and can be re-requested; approved abilities are atomically marked used and cannot be activated a second time.
