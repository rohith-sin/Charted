# Charted

An AWS-powered, gamified travel exploration platform: discover destinations across India, plan budget-friendly trips, complete location-based side quests, unlock achievements, capture travel memories, and share a personalised annual exploration recap.

Built for **WeMakeDevs AWS Winter Hacks 2026**.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19 + Vite + TypeScript (installable PWA, mobile first) |
| Backend / infra | AWS Amplify Gen 2 (`amplify/`): Cognito auth, AppSync + DynamoDB data, S3 storage, Lambda functions |
| Language | TypeScript everywhere |
| Maps & geofences | Amazon Location Service |
| Hosting | Amplify Hosting |
| Region | `ap-southeast-2` (Sydney), the only Region our account allows ([why](docs/SETUP.md#region)) |

## Project layout

```
amplify/     backend definition (auth, data, storage, functions)
src/         React frontend
public/      static assets
scripts/     dev tooling (check-env.sh)
docs/        setup and team docs
```

## Getting started

1. Read [docs/SETUP.md](docs/SETUP.md). It covers the tools you need and how to set up your AWS profile.
2. Run the environment check:

   ```bash
   ./scripts/check-env.sh
   ```

3. Install dependencies and start the app:

   ```bash
   npm install
   npm run sandbox -- --identifier <yourname>   # terminal 1: your personal backend
   npm run dev                                  # terminal 2: frontend at http://localhost:5173
   ```

| Script | What it does |
|--------|--------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and production build |
| `npm run typecheck` | Type-check the frontend and `amplify/` |
| `npm run lint` | oxlint |
| `npm run sandbox` | Deploy your personal backend sandbox (pass `-- --identifier <yourname>`) |
| `npm run sandbox:delete` | Delete your sandbox (do this at the end of each day) |

## Team

4 developers · 4 days · one shared AWS account with $100 in credits.
