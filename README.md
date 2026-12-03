# Ztream

A live-streaming platform: streamers go live, viewers watch and chat, follow channels and sponsor creators. The backend is a GraphQL API built with NestJS; the frontend is a Next.js app.

> The frontend was written largely with AI coding tools and reviewed by me; the backend design and integrations are my own work.

## Features

- **Accounts:** sign-up with email verification, sign-in by username or email, password recovery, account deactivation.
- **Security:** Argon2 password hashing, TOTP two-factor authentication (QR setup for authenticator apps), Redis-backed sessions with a list of devices and remote session removal.
- **Streaming:** LiveKit ingress for live streams, categories, channels.
- **Community:** follow channels, real-time chat (GraphQL subscription), notifications (including a Telegram bot).
- **Sponsorship:** sponsorship plans, subscriptions and transactions through Stripe, with a webhook for payment events.
- **Other:** S3 storage for avatars, scheduled jobs, English and Vietnamese UI.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | NestJS 11, GraphQL (Apollo), Prisma, PostgreSQL, Redis |
| Integrations | LiveKit, Stripe, AWS S3, Telegram, SMTP (React Email templates) |
| Frontend | Next.js, React, TypeScript, Apollo Client + GraphQL Code Generator, Zustand, Tailwind CSS, next-intl |

## Repository layout

```
ztream-backend/     NestJS API (src/modules, prisma/, docs/)
zstream-frontend/   Next.js app (src/app, src/graphql, src/components)
```

The API has 55 operations (22 queries, 33 mutations, 1 subscription). Detailed backend documentation, in Vietnamese with Mermaid diagrams, is in `ztream-backend/docs/`: architecture, database, API reference, authentication, sessions, TOTP and infrastructure.

## Getting started

### Backend

```bash
cd ztream-backend
docker compose up -d        # PostgreSQL, Redis, RedisInsight
# create .env (variables are listed in ztream-backend/docs/infrastructure.md)
yarn install
npx prisma migrate dev
yarn start:dev
```

### Frontend

```bash
cd zstream-frontend
npm install
npm run dev                 # http://localhost:3000
```
