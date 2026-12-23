# BIDDING WARS

### Build Your Squad. Win The War.

Bidding Wars is a real-time multiplayer cricket auction simulator inspired by the IPL Mega Auction experience. Create private rooms with invite codes, compete with friends or personality-driven AI franchises, manage your purse reserve, drop IPL-style Right To Match (RTM) cards, and build the strongest Playing XI.

## Features

- **Real-time Multiplayer Auctions** — Instant WebSocket synchronization via Socket.io with server-authoritative countdown timers and anti-snipe extensions.
- **Private Rooms & Invite Codes** — Share a 6-character code or join active public rooms from the lobby hub.
- **Authentic IPL Bidding Mechanics** — Dynamic increment slabs (+₹5 L / +₹10 L / +₹20 L / +₹25 L / +₹50 L), Jump Bids, `Space` keyboard shortcut, `GOING ONCE` / `GOING TWICE` / `SOLD!` broadcast calls, and Web Audio gavel sound effects.
- **Right To Match (RTM) Counter-Raise Flow** — Optional IPL-2025 style RTM window with Invoke / Final Counter-Raise / Match or Fold state machine.
- **Smart AI-Controlled Franchises** — 4 distinct personalities (`Aggressive`, `Balanced`, `Value Hunter`, `Youth Focused`) that evaluate rating, positional scarcity, overseas slots, purse preservation, and RTM decisions.
- **Hard Purse & Squad Enforcement** — Server-enforced mandatory minimum squad reserve (`Max Safe Bid`), overseas slot caps, and full squad tracking.
- **72 Cricket Players Across 8 Auction Sets** — Marquee Sets 1 & 2, Batters, Wicketkeepers, All-Rounders, Fast Bowlers, Spinners, and Uncapped Rising Stars. Choose **Quick Mode (28 players)** or **Full Mega Auction (72 players)**.
- **Accelerated Round & Host Controls** — Pause/Resume, force hammer, trigger Accelerated Round for unsold players, or finalize early.
- **Auction History, Player Scouting & Live Chat** — Live bid tape, searchable/filterable pool browser, interactive player stat modal, squad inspector, and trash-talk chat with auctioneer commentary.
- **Post-Auction Results & Best XI** — Power Score leaderboard, auto-selected Playing XI (enforcing max 4 overseas players), awards (Most Expensive Buy, Biggest Steal, Longest Bidding War), spend comparison bars, and CSV/JSON export.
- **Seamless Session Reconnect** — Refreshing the browser automatically restores your franchise, purse, squad, and active room state.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, Lucide Icons, Socket.io Client, Web Audio API
- **Backend:** Node.js, Express, TypeScript, Socket.io, Zod
- **Database:** Prisma ORM (SQLite zero-config by default; PostgreSQL 16 schema + `docker-compose.yml` included for production)

## Project Structure

```
Bidding-Wars/
├── frontend/              # React + Vite + Tailwind web client
│   ├── public/            # Static visual assets (stadium-hero.jpg)
│   └── src/
│       ├── components/    # FranchiseCrest, PlayerAvatar, AuctionStage, FranchiseRail, UtilityPanel, SquadInspector, PlayerCardModal
│       ├── views/         # HomeView, LobbyView, AuctionView, ResultsView
│       └── lib/           # API client, Socket.io singleton, Web Audio synth, session storage
├── backend/               # Express + Socket.io auction engine & API
│   ├── prisma/
│   │   ├── schema.prisma              # Zero-config SQLite schema
│   │   ├── schema.postgresql.prisma   # Ready-to-use PostgreSQL schema
│   │   └── seed.ts                    # 72 curated cricketers across 8 sets
│   └── src/
│       ├── engine/        # AuctionRoom state machine, AuctionManager, AIBidder, unit tests
│       ├── routes/        # REST API (/api/health, /api/players, /api/rooms)
│       ├── socket/        # Real-time Socket.io event handlers
│       └── server.ts      # Server entrypoint
├── shared/                # Shared TypeScript types, constants, IPL bid rules & Best XI scoring
│   ├── types/
│   └── constants/
└── docker-compose.yml     # Optional PostgreSQL 16 container for production
```

## Quick Start (Zero Config)

Requires **Node.js 20+** and **npm**.

```bash
# 1. Install dependencies for backend and frontend
npm run install:all

# 2. Configure backend env (uses SQLite by default)
cp backend/.env.example backend/.env

# 3. Generate Prisma client, push schema, and seed 72 players
npm run db:setup

# 4. Run backend (port 4000) and frontend (port 5173) together
npm run dev
```

Open `http://localhost:5173` in your browser! Click **Solo Quick Play vs 5 AI** for an instant auction, or create a room and share the 6-character code with friends.

## Switching to PostgreSQL

1. Start PostgreSQL (or use the included Compose file):
   ```bash
   docker compose up -d
   ```
2. Swap the schema and update `backend/.env`:
   ```bash
   cp backend/prisma/schema.postgresql.prisma backend/prisma/schema.prisma
   ```
   Set `DATABASE_URL="postgresql://biddingwars:biddingwars_dev_password@localhost:5432/bidding_wars?schema=public"` in `backend/.env`.
3. Push & seed:
   ```bash
   npm run db:setup
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run install:all` | Install dependencies in both `backend/` and `frontend/` |
| `npm run db:setup` | Generate Prisma client, sync schema, and seed 72 players |
| `npm run dev` | Run backend and frontend dev servers concurrently |
| `npm run build` | Build both backend and frontend for production |
| `npm run typecheck` | Typecheck backend and frontend |
| `npm test` | Run backend auction rules & AI unit tests |

## Development Status

Complete, playable end-to-end MVP+ with real-time multiplayer, AI franchises, RTM counter-raise mechanics, audio cues, database persistence, and post-auction analytics.
