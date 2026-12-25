# RadiAi

Turns the news you follow into a daily audio briefing. You pick topics and RSS feeds, and RadiAi
filters the articles, summarizes them, writes a script and reads it out.

- `backend/`: Fastify API and background jobs (TypeScript, Prisma, BullMQ)
- `mobile/`: Expo app for iOS, Android and the web

## Run it on your computer

You need [Node.js 20+](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/), running.
No Supabase account or OpenAI key is needed.

**1. Start the database, login service, file storage and Redis**

```bash
cd backend
npm install
npm run local:up
```

The first run downloads about 5 GB. It also writes `backend/.env` and `mobile/.env`. If you already
have those files, only the connection settings change, and the old version is saved next to them
as `.env.backup-<time>`.

**2. Start the backend**

```bash
npm run dev
```

**3. Start the app**, in a second terminal

```bash
cd mobile
npm install
npm run web
```

Sign up with any email address (nothing is sent) and pick some topics and feeds.

**4. Make an episode**, in a third terminal

```bash
cd backend
npm run episode -- you@test.dev
```

Then reload the Episodes tab.

### On a phone or emulator

`127.0.0.1` means the phone itself there, so pass your computer's network address, then use
`npm start` instead of `npm run web`:

```bash
npm run local:up -- --host 192.168.1.20
```

Episodes made before changing the address keep their old audio URL. Make a new one with
`npm run episode -- you@test.dev --force`.

### Real AI

By default `AI_MODE=mock`: summaries and scripts are assembled without AI, and the audio is a
placeholder recording. For real ones, stop the backend and set these in `backend/.env`:

```
AI_MODE=openai
OPENAI_API_KEY=sk-...
```

Then clear the placeholder data, start the backend and sign up again:

```bash
npm run local:reset
npm run dev
```

Without the reset, your interest profile and saved articles keep their placeholder data, and real
articles would be filtered against a made-up profile. Reset when switching back to `mock` too.

This costs money: every new article is summarized with GPT-4o, and each episode adds a script and
text-to-speech. While the backend is running, it also builds everyone's episode daily at the time
in `EPISODE_SCHEDULE` (5 a.m. by default). Leave that empty to turn it off.

## Commands (in `backend/`)

| Command | What it does |
| --- | --- |
| `npm run local:up` | Start the local services. Safe to run again. |
| `npm run local:down` | Stop them and keep the data |
| `npm run local:reset` | **Delete all local data** and start fresh |
| `npm run episode -- <email> [--force]` | Make an episode now. `--force` makes another on the same day. |
| `npm run prisma:studio` | Browse the database |
| `npm test` | Run the tests. Needs `local:up`; uses its own database and never calls OpenAI. |
| `npm run typecheck`, `npm run build` | Check types, compile for production |

## How an episode is made

1. **Fetch** each user's feeds. For users who finished onboarding, only articles similar enough to
   their topics and keywords are kept (the relevance threshold in Preferences, 25% by default).
2. **Summarize** the new articles.
3. **Embed** the summaries for search.
4. **Generate** a script from the last 48 hours of articles, then the audio.

The steps are chained in `backend/src/jobs/pipeline.ts`.
