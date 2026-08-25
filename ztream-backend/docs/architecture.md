# 1. Kiến trúc hệ thống

## Tổng quan

Ztream Backend được xây dựng trên **NestJS 11**, sử dụng **GraphQL** làm API layer, **Prisma ORM** để tương tác với **PostgreSQL**, và **Redis** để lưu trữ session.

```mermaid
graph TD
    Client[Client - Browser/App] -->|GraphQL over HTTP| Apollo[Apollo Server]
    Apollo --> NestJS[NestJS Application]
    
    subgraph NestJS_App[NestJS Application]
        direction TB
        CoreModule[CoreModule - Root]
        Guards[GqlAuthGuard]
        Decorators[Authorization / UserAgent / Authorized]
        
        CoreModule --> AccountModule[AccountModule]
        CoreModule --> SessionModule[SessionModule]
        CoreModule --> VerificationModule[VerificationModule]
        CoreModule --> PasswordRecoveryModule[PasswordRecoveryModule]
        CoreModule --> MailModule[MailModule - Global]
        CoreModule --> PrismaModule[PrismaModule - Global]
        CoreModule --> RedisModule[RedisModule]
    end
    
    PrismaModule -->|Prisma Client| PostgreSQL[(PostgreSQL 15.2)]
    SessionModule -->|Session Store| Redis[(Redis 7.4)]
    MailModule -->|SMTP| Gmail[Gmail SMTP]
    RedisModule --> Redis
```

## Cấu trúc thư mục

```
ztream-backend/
├── docker-compose.yml          # PostgreSQL + Redis + RedisInsight
├── .env                        # Biến môi trường
├── package.json
├── tsconfig.json
├── prisma/
│   ├── schema.prisma           # Database schema
│   └── generated/              # Prisma Client (tự động sinh)
└── src/
    ├── main.ts                 # Bootstrap ứng dụng
    ├── core/
    │   ├── core.module.ts      # Root module
    │   ├── config/
    │   │   ├── graphql.config.ts   # Cấu hình Apollo Server
    │   │   └── mailer.config.ts    # Cấu hình Mailer
    │   ├── graphql/
    │   │   └── schema.gql          # Schema tự động sinh
    │   ├── prisma/
    │   │   ├── prisma.module.ts    # Global Prisma module
    │   │   └── prisma.service.ts   # PrismaClient wrapper
    │   └── redis/
    │       ├── redis.module.ts     # Redis module
    │       └── redis.service.ts    # ioredis wrapper
    ├── modules/
    │   ├── auth/
    │   │   ├── account/            # Đăng ký & profile
    │   │   │   ├── account.module.ts
    │   │   │   ├── account.resolver.ts
    │   │   │   ├── account.service.ts
    │   │   │   ├── inputs/
    │   │   │   │   └── create-user.input.ts
    │   │   │   └── models/
    │   │   │       ├── user.model.ts
    │   │   │       └── auth.model.ts
    │   │   ├── session/            # Đăng nhập & quản lý session
    │   │   │   ├── session.module.ts
    │   │   │   ├── session.resolver.ts
    │   │   │   ├── session.service.ts
    │   │   │   ├── inputs/
    │   │   │   │   └── login.input.ts
    │   │   │   └── models/
    │   │   │       └── session.model.ts
    │   │   ├── verification/       # Xác thực email
    │   │   │   ├── verification.module.ts
    │   │   │   ├── verification.resolver.ts
    │   │   │   ├── verification.service.ts
    │   │   │   └── inputs/
    │   │   │       └── verification.input.ts
    │   │   └── password-recovery/  # Quên mật khẩu
    │   │       ├── password-recovery.module.ts
    │   │       ├── password-recovery.resolver.ts
    │   │       ├── password-recovery.service.ts
    │   │       └── inputs/
    │   │           ├── reset-password.input.ts
    │   │           └── new-password.input.ts
    │   │   └── totp/                 # TOTP (2FA)
    │   │       ├── totp.module.ts
    │   │       ├── totp.resolver.ts
    │   │       ├── totp.service.ts
    │   │       ├── inputs/
    │   │       │   └── enable-totp.input.ts
    │   │       └── models/
    │   │           └── totp.model.ts
    │   └── libs/
    │       └── mail/               # Dịch vụ gửi email
    │           ├── mail.module.ts
    │           ├── mail.service.ts
    │           └── templates/
    │               ├── verification.template.tsx
    │               └── password-recovery.template.tsx
    └── shared/
        ├── decorators/
        │   ├── auth.decorator.ts         # @Authorization() guard
        │   ├── authorized.decorator.ts   # @Authorized() param
        │   ├── is-passwords-matching-constraint.decorator.ts
        │   └── user-agent.decorator.ts   # @UserAgent() param
        ├── guards/
        │   └── gql-auth.guard.ts         # GraphQL Auth Guard
        ├── types/
        │   ├── express-session.type.ts   # Mở rộng SessionData
        │   ├── gql-context.type.ts       # GqlContext interface
        │   └── session-metadata.type.ts  # Metadata interfaces
        └── utils/
            ├── generate-token.util.ts    # Sinh token
            ├── is-dev.util.ts            # Kiểm tra môi trường dev
            ├── ms.util.ts                # Parse thời gian (1d → ms)
            ├── parse-boolean.util.ts     # Parse boolean string
            ├── session-metadata.util.ts  # Thu thập metadata
            └── session.util.ts           # saveSession / destroySession
```

## Luồng dữ liệu tổng quát

```mermaid
sequenceDiagram
    participant Client
    participant Apollo as Apollo Server
    participant Guard as GqlAuthGuard
    participant Resolver
    participant Service
    participant Prisma as PrismaService
    participant DB as PostgreSQL
    participant Redis

    Client->>Apollo: GraphQL Request (HTTP)
    Apollo->>Apollo: Parse query/mutation
    Apollo->>Guard: Check @Authorization()
    
    alt Route cần auth
        Guard->>Redis: Check session.userId
        Guard->>Prisma: Find user by ID
        Prisma->>DB: SELECT
        DB-->>Prisma: User row
        Prisma-->>Guard: User object
        Guard->>Guard: Attach user to req
    end
    
    Guard-->>Resolver: Request (with req.user)
    Resolver->>Service: Business logic
    Service->>Prisma: Database operations
    Prisma->>DB: SQL queries
    DB-->>Prisma: Results
    Prisma-->>Service: Typed results
    Service-->>Resolver: Response
    Resolver-->>Apollo: GraphQL response
    Apollo-->>Client: JSON response
```

## Các module chính

| Module | Scope | Mô tả |
|--------|-------|-------|
| **CoreModule** | Root | Import tất cả module khác, cấu hình global |
| **PrismaModule** | `@Global()` | Cung cấp `PrismaService` cho toàn app |
| **RedisModule** | Module | Cung cấp `RedisService` (ioredis wrapper) |
| **MailModule** | `@Global()` | Cấu hình mailer, cung cấp `MailService` cho toàn app |
| **AccountModule** | Module | Đăng ký user, lấy thông tin profile |
| **SessionModule** | Module | Login, logout, quản lý session |
| **VerificationModule** | Module | Xác thực email qua token |
| **PasswordRecoveryModule** | Module | Quên mật khẩu, đặt lại mật khẩu |
| **TotpModule** | Module | TOTP (2FA) — tạo secret, QR code, kích hoạt |

## Dependency Injection

```mermaid
graph LR
    subgraph AccountModule
        AR[AccountResolver] --> AS[AccountService]
        AS --> PS[PrismaService]
        AS --> VS_ACC[VerificationService]
    end
    
    subgraph SessionModule
        SR[SessionResolver] --> SS[SessionService]
        SS --> PS2[PrismaService]
        SS --> RS[RedisService]
        SS --> CS[ConfigService]
        SS --> VS_SES[VerificationService]
    end
    
    subgraph VerificationModule
        VR[VerificationResolver] --> VS[VerificationService]
        VS --> PS3[PrismaService]
        VS --> MS[MailService]
    end
    
    subgraph PasswordRecoveryModule
        PRR[PasswordRecoveryResolver] --> PRS[PasswordRecoveryService]
        PRS --> PS4[PrismaService]
        PRS --> MS2[MailService]
    end
    
    subgraph MailModule
        MS3[MailService] --> Mailer[MailerService]
    end
```