# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ztream-backend — a NestJS backend for a video streaming platform. Currently in early scaffolding stage.

## Commands

```bash
# Development (port defaults to 3000, set via PORT env var)
yarn start:dev          # Start with hot reload

# Build & production
yarn build              # nest build → dist/
yarn start:prod         # node dist/main

# Database (PostgreSQL + Prisma)
yarn db:generate        # Regenerate Prisma client to prisma/generated/
yarn db:push            # Push schema to DB (no migrations)
yarn db:migrate         # Create and apply a migration
yarn db:reset           # Reset DB (wipes data, reruns migrations)
yarn db:studio          # Open Prisma Studio GUI

# Testing
yarn test               # Unit tests (Jest)
yarn test:e2e           # E2E tests (Jest + Supertest)
yarn test:cov           # Unit tests with coverage
yarn test:watch         # Watch mode

# Linting & formatting
yarn lint               # ESLint with --fix
yarn format             # Prettier
```

**Running a single test:** Use Jest's pattern matching:
```bash
npx jest -t "test name pattern"
npx jest path/to/file.spec.ts
```

## Infrastructure

- **Docker Compose:** `docker compose up -d` starts PostgreSQL 15.2 and Redis 7.4 in a `ztream-backend` bridge network. Ports and credentials come from env vars (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, `POSTGRES_PORT`, `REDIS_PORT`, `REDIS_PASSWORD`).
- **Database:** PostgreSQL, accessed via Prisma ORM. `DATABASE_URL` env var required (e.g. `postgresql://user:pass@localhost:5432/ztream?schema=public`).
- **Redis:** Requires password auth (`REDIS_PASSWORD`). Listed as infrastructure but not yet wired into the NestJS app modules.

## Architecture

The project follows standard NestJS conventions:

```
src/
├── main.ts              # Bootstrap — creates NestFactory, listens on PORT
├── app.module.ts        # Root module (imports/controllers/providers)
├── app.controller.ts    # Single GET / → "Hello World!"
├── app.service.ts       # Injectable service
└── app.controller.spec.ts
prisma/
└── schema.prisma        # Prisma schema + DB datasource
```

### Prisma Client

The generated Prisma client outputs to `prisma/generated/` (non-standard — not `node_modules/.prisma/client`). Import with:

```ts
import { PrismaClient } from '@prisma/generated';
```

The `@prisma/generated` path alias is configured in `tsconfig.json` paths.

### Database Schema

Current model: `User` (table `users`)
- `id`: UUID primary key
- `email`, `username`: unique
- `displayName`, `avatar`, `bio`
- `password` (plaintext — should be hashed before production use)
- `createdAt`, `updatedAt` timestamps

### TypeScript Configuration

- Module: CommonJS, target ES2021
- Decorator metadata enabled (required by NestJS)
- `strictNullChecks: true`, but `noImplicitAny: false`
- `@/*` path alias maps to project root

### Code Style

- Prettier: single quotes, trailing commas everywhere
- ESLint: TypeScript-ESLint recommended type-checked + Prettier integration. `no-explicit-any` is off. `no-floating-promises` and `no-unsafe-argument` are warnings.
- End-of-line auto-detected (configured in eslint config for Prettier)