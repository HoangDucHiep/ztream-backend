# 4. Xác thực & Phân quyền

## Tổng quan

Hệ thống sử dụng **session-based authentication** với Redis làm session store. Khi người dùng đăng nhập thành công, một session được tạo trên Redis và session ID được gửi về client qua cookie.

## Luồng đăng ký (Registration)

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as AccountResolver
    participant Service as AccountService
    participant Prisma as PrismaService
    participant DB as PostgreSQL
    participant Mail as MailService
    
    Client->>Resolver: createUser(data)
    Resolver->>Service: create(input)
    Service->>Prisma: findUnique({ username })
    Prisma->>DB: SELECT username
    DB-->>Prisma: null (không tồn tại)
    Service->>Prisma: findUnique({ email })
    Prisma->>DB: SELECT email
    DB-->>Prisma: null (không tồn tại)
    Service->>Service: hash(password) với Argon2
    Service->>Prisma: create({ username, email, password: hash, displayName: username })
    Prisma->>DB: INSERT INTO users
    DB-->>Prisma: User created
    Service->>Mail: sendVerificationToken(user)
    Mail->>Mail: Gửi email qua SMTP
    Service-->>Resolver: true
    Resolver-->>Client: true
```

**Các bước chi tiết:**

1. **Validate input** — `ValidationPipe` với `class-validator` kiểm tra:
   - `username`: Không rỗng, regex `^[a-zA-Z0-9_]+(?:-[a-zA-Z0-9_]+)*$`
   - `email`: Không rỗng, định dạng email
   - `password`: Không rỗng, tối thiểu 8 ký tự

2. **Kiểm tra trùng lặp** — `AccountService.create()`:
   - Kiểm tra `username` đã tồn tại → `ConflictException('Username already exists')`
   - Kiểm tra `email` đã tồn tại → `ConflictException('Email already exists')`

3. **Hash password** — Sử dụng `argon2.hash(password)`. Argon2 là thuật toán hash mạnh, chống brute-force, được khuyến nghị bởi OWASP.

4. **Tạo user** — Prisma `user.create()` với `displayName` mặc định là `username`.

5. **Gửi email xác thực** — Gọi `VerificationService.sendVerificationToken(user)`:
   - Sinh UUID v4 token
   - Lưu token vào DB với `type: EMAIL_VERIFY`, `expiresIn: now + 5 min`
   - Gửi email qua MailService với link xác thực

## Luồng đăng nhập (Login)

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as SessionResolver
    participant Service as SessionService
    participant Prisma as PrismaService
    participant DB as PostgreSQL
    participant Redis
    
    Client->>Resolver: login(data, userAgent)
    Resolver->>Service: login(req, input, userAgent)
    
    Service->>Prisma: findFirst({ OR: [{username}, {email}] })
    Prisma->>DB: SELECT WHERE username = ? OR email = ?
    DB-->>Prisma: User record
    Prisma-->>Service: User
    
    Service->>Service: verify(hash, password)
    alt Password sai
        Service-->>Resolver: UnauthorizedException
        Resolver-->>Client: Error
    end
    
    alt Email chưa verify
        Service->>Service: Gửi lại email xác thực
        Service-->>Resolver: BadRequestException
        Resolver-->>Client: Error (kèm thông báo đã gửi lại email)
    end
    
    Note over Service: === TOTP Check (nếu được bật) ===
    
    alt TOTP enabled & không có pin
        Service-->>Resolver: AuthModel { message: "TOTP code required" }
        Resolver-->>Client: { message: "TOTP code required" }
        Note over Client: Frontend hiển thị form nhập TOTP
        Client->>Resolver: login({ login, password, pin })
        Resolver->>Service: login(req, input, userAgent)
    end
    
    alt TOTP enabled & có pin
        Service->>Service: TOTP.validate(pin)
        alt Invalid pin
            Service-->>Resolver: BadRequestException("Invalid TOTP code")
        end
    end
    
    Service->>Service: getSessionMetadata(req, userAgent)
    Note over Service: IP → GeoIP lookup<br/>User-Agent → Device detection
    
    Service->>Service: saveSession(req, user, metadata)
    Service->>Redis: SET session:{id} = {userId, createdAt, metadata}
    
    Service-->>Resolver: AuthModel { user, message: "Login successful" }
    Resolver-->>Client: AuthModel
```

**Chi tiết các bước:**

1. **Tìm user** — Query với `OR: [{ username }, { email }]`, cho phép đăng nhập bằng username hoặc email.

2. **Verify password** — `argon2.verify(user.password, password)`. Argon2 tự động trích xuất salt từ hash, so sánh an toàn.

3. **Kiểm tra email đã xác thực** — Nếu `user.isEmailVerified === false`:
   - Gọi `verificationService.sendVerificationToken(user)` để gửi lại email
   - Ném `BadRequestException` với message thông báo

4. **TOTP Check (2FA)** — Nếu `user.isTotpEnabled === true`:
   - Nếu client chưa gửi `pin` → trả về `AuthModel { message: "TOTP code required" }` để frontend hiển thị form nhập mã
   - Nếu client đã gửi `pin` → validate bằng `totp.validate({ token: pin })`:
     - Sai → `BadRequestException('Invalid TOTP code')`
     - Đúng → tiếp tục
   - Xem chi tiết tại [TOTP docs](./totp.md)

5. **Thu thập session metadata** — `getSessionMetadata(req, userAgent)`:
   - Lấy IP (hỗ trợ Cloudflare `cf-connecting-ip`, `x-forwarded-for`)
   - GeoIP lookup → country, city, lat/lng
   - Device detection → browser, OS, device type

6. **Lưu session** — `saveSession(req, user, metadata)`:
   - Set `req.session.userId`, `req.session.createdAt`, `req.session.metadata`
   - `req.session.save()` → Redis lưu session
   - Cookie được set tự động bởi `express-session`

> **Lưu ý:** Login giờ trả về `AuthModel` thay vì `UserModel`. `AuthModel` chứa 2 field: `user` (nullable) và `message` (nullable). Khi TOTP được bật, lần gọi login đầu tiên (không có `pin`) sẽ trả về `message: "TOTP code required"` mà không có `user`.

## Luồng đăng xuất (Logout)

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as SessionResolver
    participant Service as SessionService
    participant Redis

    Client->>Resolver: logout()
    Resolver->>Service: logout(req)
    Service->>Service: destroySession(req, configService)
    Service->>Redis: DEL session:{id}
    Service->>Redis: Clear cookie
    Service-->>Resolver: true
    Resolver-->>Client: true
```

## Hệ thống Guards & Decorators

### `GqlAuthGuard`

[`src/shared/guards/gql-auth.guard.ts`](../src/shared/guards/gql-auth.guard.ts)

- Implement `CanActivate` cho GraphQL context
- Kiểm tra `request.session.userId` tồn tại
- Nếu có, query database để lấy `user` và gán vào `request.user`
- Nếu không có session hoặc user không tồn tại → `UnauthorizedException`

```typescript
// Logic cốt lõi
if (typeof request.session.userId === 'undefined') {
  throw new UnauthorizedException('Unauthorized');
}
const user = await this.prismaService.user.findUnique({
  where: { id: request.session.userId },
});
if (user === null) {
  throw new UnauthorizedException('Unauthorized');
}
request.user = user;
return true;
```

### `@Authorization()` decorator

[`src/shared/decorators/auth.decorator.ts`](../src/shared/decorators/auth.decorator.ts)

- `applyDecorators(UseGuards(GqlAuthGuard))` — áp dụng GqlAuthGuard

```typescript
export function Authorization() {
  return applyDecorators(UseGuards(GqlAuthGuard));
}
```

### `@Authorized()` parameter decorator

[`src/shared/decorators/authorized.decorator.ts`](../src/shared/decorators/authorized.decorator.ts)

- Trích xuất user từ request (hỗ trợ cả HTTP và GraphQL)
- Nếu truyền key (ví dụ `@Authorized('id')`), trả về field cụ thể của user
- Nếu không truyền key, trả về toàn bộ user object

```typescript
// Sử dụng
@Query(() => UserModel)
async me(@Authorized('id') id: string) { ... }  // Lấy id
async me(@Authorized() user: User) { ... }      // Lấy cả user
```

### `@UserAgent()` parameter decorator

[`src/shared/decorators/user-agent.decorator.ts`](../src/shared/decorators/user-agent.decorator.ts)

- Trích xuất `User-Agent` header từ request

## Phân quyền hiện tại

Hiện tại hệ thống chỉ có một level authorization: **đã đăng nhập** hay **chưa đăng nhập**. Các route yêu cầu auth được đánh dấu bằng `@Authorization()`:

| Route | Auth |
|-------|------|
| `findProfile` | ✅ Cần |
| `findSessionByUser` | ✅ Cần |
| `findCurrentSession` | ✅ Cần |
| `logout` | ✅ Cần |
| `clearSessionCookie` | ✅ Cần |
| `removeSession` | ✅ Cần |
| `createUser` | ❌ Không cần |
| `login` | ❌ Không cần |
| `verifyAccount` | ❌ Không cần |
| `resetPassword` | ❌ Không cần |
| `newPassword` | ❌ Không cần |