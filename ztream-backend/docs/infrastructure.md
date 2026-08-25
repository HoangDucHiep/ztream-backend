# 8. Hạ tầng & Triển khai

## Docker Compose

File [`docker-compose.yml`](../docker-compose.yml) định nghĩa 3 services:

```yaml
services:
  db: # PostgreSQL 15.2
  redis: # Redis 5.0
  redis-insight: # RedisInsight GUI (port 5540)
```

### Network

Tất cả services nằm trong network `ztream-backend` (driver: `bridge`), cho phép chúng giao tiếp với nhau qua container name.

### Volumes

| Volume              | Mục đích                      |
| ------------------- | ----------------------------- |
| `postgres_data`     | Lưu trữ dữ liệu PostgreSQL    |
| `redis_data`        | Lưu trữ dữ liệu Redis         |
| `redisinsight_data` | Lưu trữ cấu hình RedisInsight |

## Biến môi trường

File [`.env`](../.env) chứa tất cả biến cấu hình:

### Application

| Biến               | Giá trị mặc định        | Mô tả                                     |
| ------------------ | ----------------------- | ----------------------------------------- |
| `NODE_ENV`         | `development`           | Môi trường (`development` / `production`) |
| `APPLICATION_PORT` | `4000`                  | Port chạy ứng dụng                        |
| `APPLICATION_URL`  | `http://localhost:4000` | URL ứng dụng                              |
| `GRAPHQL_PREFIX`   | `/graphql`              | Endpoint GraphQL                          |
| `ALLOWED_ORIGINS`  | `http://localhost:3000` | CORS origin (frontend)                    |

### Session & Cookie

| Biến                | Giá trị mặc định | Mô tả                                    |
| ------------------- | ---------------- | ---------------------------------------- |
| `COOKIES_SECRET`    | `secret`         | Secret cho cookie-parser                 |
| `SESSION_SECRET`    | `secret`         | Secret cho express-session               |
| `SESSION_NAME`      | `ztream.sid`     | Tên cookie session                       |
| `SESSION_DOMAIN`    | `localhost`      | Domain của cookie                        |
| `SESSION_MAX_AGE`   | `30d`            | Thời gian sống của session               |
| `SESSION_HTTP_ONLY` | `true`           | Cookie HttpOnly                          |
| `SESSION_SECURE`    | `false`          | Cookie Secure (nên bật trong production) |
| `SESSION_FOLDER`    | `sessions`       | Prefix key trong Redis                   |

### Database

| Biến                | Giá trị mặc định   | Mô tả                        |
| ------------------- | ------------------ | ---------------------------- |
| `POSTGRES_USER`     | `root`             | Username PostgreSQL          |
| `POSTGRES_PASSWORD` | `123456`           | Password PostgreSQL          |
| `POSTGRES_HOST`     | `localhost`        | Host PostgreSQL              |
| `POSTGRES_PORT`     | `5432`             | Port PostgreSQL              |
| `POSTGRES_DATABASE` | `ztream`           | Tên database                 |
| `POSTGRES_URI`      | (từ các biến trên) | Connection string cho Prisma |

### Redis

| Biến             | Giá trị mặc định                | Mô tả             |
| ---------------- | ------------------------------- | ----------------- |
| `REDIS_USER`     | (rỗng)                          | Username Redis    |
| `REDIS_PASSWORD` | `admin`                         | Password Redis    |
| `REDIS_HOST`     | `localhost`                     | Host Redis        |
| `REDIS_PORT`     | `6379`                          | Port Redis        |
| `REDIS_URL`      | `redis://:admin@localhost:6379` | Connection string |

### Mail (SMTP)

| Biến            | Giá trị          | Mô tả              |
| --------------- | ---------------- | ------------------ |
| `MAIL_HOST`     | `smtp.gmail.com` | SMTP host          |
| `MAIL_PORT`     | `587`            | SMTP port (TLS)    |
| `MAIL_LOGIN`    | (Gmail address)  | Email gửi          |
| `MAIL_PASSWORD` | (App password)   | App password Gmail |

## Cấu hình GraphQL

[`src/core/config/graphql.config.ts`](../src/core/config/graphql.config.ts)

```typescript
export function getGraphQLConfig(
  configService: ConfigService,
): ApolloDriverConfig {
  return {
    playground: isDev(configService), // Bật playground trong dev
    path: configService.getOrThrow('GRAPHQL_PREFIX'), // /graphql
    autoSchemaFile: join(process.cwd(), 'src/core/graphql/schema.gql'),
    sortSchema: true, // Sắp xếp schema alphabetically
    context: ({ req, res }) => ({ req, res }), // Truyền req/res vào context
  };
}
```

## Cấu hình Mail

[`src/core/config/mailer.config.ts`](../src/core/config/mailer.config.ts)

```typescript
export function getMailerConfig(configService: ConfigService): MailerOptions {
  return {
    transport: {
      host: configService.getOrThrow('MAIL_HOST'), // smtp.gmail.com
      port: configService.getOrThrow('MAIL_PORT'), // 587
      secure: false, // TLS (không phải SSL)
      auth: {
        user: configService.getOrThrow('MAIL_LOGIN'),
        pass: configService.getOrThrow('MAIL_PASSWORD'),
      },
    },
    defaults: {
      from: `"Ztream" ${configService.getOrThrow('MAIL_LOGIN')}`,
    },
  };
}
```

## Khởi động ứng dụng

```bash
# 1. Khởi động infrastructure
docker compose up -d

# 2. Cài đặt dependencies
yarn install

# 3. Generate Prisma client
yarn db:generate

# 4. Push schema lên database (không có migration)
yarn db:push

# 5. Chạy dev server
yarn start:dev
```

## Môi trường Development vs Production

| Cấu hình           | Development               | Production                         |
| ------------------ | ------------------------- | ---------------------------------- |
| `NODE_ENV`         | `development`             | `production`                       |
| `SESSION_SECURE`   | `false`                   | `true` (HTTPS only)                |
| GraphQL Playground | Bật                       | Tắt                                |
| `.env` file        | Đọc từ file               | Bỏ qua (dùng biến môi trường thật) |
| IP geolocation     | IP cứng `173.166.164.121` | IP thật từ request                 |

## CORS

```typescript
app.enableCors({
  origin: config.getOrThrow<string>('ALLOWED_ORIGINS'),
  credentials: true, // Cho phép gửi cookie
  exposedHeaders: ['set-cookie'], // Cho phép client đọc Set-Cookie
});
```

Frontend (`http://localhost:3000`) được phép gọi API với credentials (cookie).

## Commands hữu ích

```bash
# Development
yarn start:dev          # Hot reload
yarn start:debug        # Debug mode

# Build
yarn build              # Production build
yarn start:prod         # Chạy production

# Database
yarn db:generate        # Sinh Prisma client
yarn db:push            # Push schema → DB
yarn db:migrate         # Tạo migration
yarn db:reset           # Reset DB
yarn db:studio          # Prisma Studio GUI

# Testing
yarn test               # Unit tests
yarn test:e2e           # E2E tests
yarn test:cov           # Coverage report

# Linting
yarn lint               # ESLint + fix
yarn format             # Prettier
```
