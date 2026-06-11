# 5. Email Verification

## Tổng quan

Hệ thống yêu cầu người dùng **xác thực email** trước khi có thể đăng nhập. Token xác thực là **UUID v4**, có thời hạn **5 phút**, được gửi qua email sử dụng React Email template.

## Luồng xác thực email

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as AccountResolver
    participant AccService as AccountService
    participant VerService as VerificationService
    participant Prisma as PrismaService
    participant DB as PostgreSQL
    participant Mail as MailService
    participant SMTP as Gmail SMTP
    participant User as User's Email

    Note over Client,User: === Bước 1: Đăng ký ===
    Client->>Resolver: createUser(data)
    Resolver->>AccService: create(input)
    AccService->>Prisma: create user
    Prisma->>DB: INSERT users
    AccService->>VerService: sendVerificationToken(user)
    VerService->>VerService: generateToken(type: EMAIL_VERIFY)
    VerService->>Prisma: create token (UUID, expiresIn: +5min)
    Prisma->>DB: INSERT tokens
    VerService->>Mail: sendVerificationToken(email, token)
    Mail->>SMTP: Gửi HTML email
    SMTP->>User: Email với link xác thực

    Note over Client,User: === Bước 2: Click link ===
    User->>Client: Mở link xác thực
    Client->>Resolver: verifyAccount(data: { token })
    Resolver->>VerService: verify(req, input, userAgent)

    VerService->>Prisma: findUnique({ token, type: EMAIL_VERIFY })
    Prisma->>DB: SELECT token
    DB-->>Prisma: Token record

    alt Token không tồn tại
        VerService-->>Resolver: BadRequestException("Token not found")
    end

    alt Token hết hạn
        VerService-->>Resolver: BadRequestException("Token expired")
    end

    VerService->>Prisma: update user (isEmailVerified: true)
    Prisma->>DB: UPDATE users

    VerService->>Prisma: delete token
    Prisma->>DB: DELETE tokens

    VerService->>VerService: getSessionMetadata(req, userAgent)
    VerService->>VerService: saveSession(req, user, metadata)

    VerService-->>Resolver: User (đã đăng nhập)
    Resolver-->>Client: UserModel + Set-Cookie
```

## Chi tiết các bước

### Bước 1: Gửi email xác thực (khi đăng ký)

Hàm `VerificationService.sendVerificationToken(user)`:

```typescript
public async sendVerificationToken(user: User) {
  // 1. Sinh token UUID v4
  const verificationToken = await generateToken(
    this.prismaService,
    user,
    TokenType.EMAIL_VERIFY,
    true,  // isUUID = true → dùng uuid v4
  );

  // 2. Gửi email
  await this.mailService.sendVerificationToken(
    user.email,
    verificationToken.token,
  );

  return true;
}
```

### Bước 2: Xác thực token (khi click link)

Hàm `VerificationService.verify(req, input, userAgent)`:

1. **Tìm token** — `prisma.token.findUnique({ where: { token, type: EMAIL_VERIFY } })`
   - Không tìm thấy → `BadRequestException('Token not found')`
   - Token không gắn với user → `BadRequestException('Token is not linked to any user')`

2. **Kiểm tra hết hạn** — `new Date(existingToken.expiresIn) < new Date()`
   - Hết hạn → `BadRequestException('Token expired')`

3. **Cập nhật user** — `prisma.user.update({ where: { id }, data: { isEmailVerified: true } })`

4. **Xóa token** — `prisma.token.delete({ where: { id, type: EMAIL_VERIFY } })`

5. **Tự động đăng nhập** — Thu thập metadata và tạo session mới

### Gửi lại email xác thực (khi đăng nhập)

Nếu user chưa verify email mà cố gắng đăng nhập:

```typescript
// Trong SessionService.login()
if (!user.isEmailVerified) {
  await this.verificationService.sendVerificationToken(user);
  throw new BadRequestException(
    'Email not verified! A new verification token has been sent to your email.',
  );
}
```

- Token cũ (nếu có) sẽ bị xóa và thay thế bởi token mới
- Người dùng nhận được email mới với link xác thực mới

## Email Template

[`src/modules/libs/mail/templates/verification.template.tsx`](../src/modules/libs/mail/templates/verification.template.tsx)

Sử dụng **React Email** (`@react-email/components`) để render HTML email:

- **Subject:** "Verify your email"
- **Nội dung:** Heading "Confirm Your Email", text giải thích, nút "Verify Email"
- **Link:** `{domain}/account/verify?token={token}`
- **Domain:** Lấy từ config `ALLOWED_ORIGINS`

```
From: "Ztream" <hoanghiep43211234@gmail.com>
To: user@example.com
Subject: Verify your email

┌─────────────────────────────────┐
│       Confirm Your Email        │
│                                 │
│  Thank you for registering      │
│  with Ztream! To confirm     │
│  your email address, please     │
│  click the following link:      │
│                                 │
│       [ Verify Email ]          │
│                                 │
│  Contact: help@ztream.com       │
└─────────────────────────────────┘
```

## Bảo mật

- **Token UUID v4**: 122 bit entropy, không thể đoán
- **Thời hạn 5 phút**: Giới hạn window tấn công
- **Token dùng một lần**: Bị xóa sau khi sử dụng
- **Token mới ghi đè token cũ**: Mỗi user chỉ có 1 email verify token tại một thời điểm
- **Không lộ thông tin**: Response không phân biệt user tồn tại hay không
