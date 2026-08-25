# 6. Password Recovery

## Tổng quan

Tính năng quên mật khẩu gồm 2 mutation riêng biệt: `resetPassword` (yêu cầu reset) và `newPassword` (đặt mật khẩu mới). Email reset chứa metadata về thiết bị/vị trí để người dùng phát hiện yêu cầu đáng ngờ.

## Luồng khôi phục mật khẩu

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as PwdRecoveryResolver
    participant Service as PwdRecoveryService
    participant Prisma as PrismaService
    participant DB as PostgreSQL
    participant Mail as MailService
    participant SMTP as Gmail SMTP
    participant User as User's Email

    Note over Client,User: === Bước 1: Yêu cầu reset ===
    Client->>Resolver: resetPassword(data: { email })
    Resolver->>Service: resetPassword(req, input, userAgent)

    Service->>Prisma: findUnique({ email })
    Prisma->>DB: SELECT email
    DB-->>Prisma: User record

    alt Không tìm thấy user
        Service-->>Resolver: NotAcceptableException("User not found")
        Resolver-->>Client: Error
    end

    Service->>Service: generateToken(type: PASSWORD_RESET)
    Service->>Prisma: create token (UUID, expiresIn: +5min)
    Prisma->>DB: INSERT tokens

    Service->>Service: getSessionMetadata(req, userAgent)
    Note over Service: IP, GeoIP, Device info

    Service->>Mail: sendPasswordResetToken(email, token, metadata)
    Mail->>SMTP: Gửi HTML email (có metadata)
    SMTP->>User: Email reset password

    Service-->>Resolver: true
    Resolver-->>Client: true

    Note over Client,User: === Bước 2: Đặt mật khẩu mới ===
    User->>Client: Mở link reset
    Client->>Resolver: newPassword(data: { password, passwordRepeat, token })

    Note over Resolver: Validate password === passwordRepeat

    Resolver->>Service: newPassword(input)

    Service->>Service: Check password === passwordRepeat
    alt Không khớp
        Service-->>Resolver: NotAcceptableException
    end

    Service->>Prisma: findUnique({ token, type: PASSWORD_RESET })
    Prisma->>DB: SELECT token

    alt Token không tồn tại
        Service-->>Resolver: NotAcceptableException("Token not found")
    end

    alt Token hết hạn
        Service-->>Resolver: NotAcceptableException("Token expired")
    end

    Service->>Service: hash(newPassword) với Argon2
    Service->>Prisma: update user (password: hash)
    Prisma->>DB: UPDATE users

    Service->>Prisma: delete token
    Prisma->>DB: DELETE tokens

    Service-->>Resolver: true
    Resolver-->>Client: true
```

## Chi tiết các bước

### Bước 1: `resetPassword` — Yêu cầu đặt lại mật khẩu

Endpoint: `Mutation.resetPassword(data: ResetPasswordInput)`

**Input:**

```graphql
input ResetPasswordInput {
  email: String! # Email của tài khoản cần reset
}
```

**Logic:**

1. **Tìm user** — `prisma.user.findUnique({ where: { email } })`
   - Không tồn tại → `NotAcceptableException('User not found')`

2. **Sinh token** — `generateToken(prismaService, user, TokenType.PASSWORD_RESET)`
   - Token dạng UUID v4
   - Thời hạn 5 phút
   - Token cũ (nếu có) bị xóa

3. **Thu thập metadata** — `getSessionMetadata(req, userAgent)`
   - IP, vị trí địa lý, thông tin thiết bị

4. **Gửi email** — `mailService.sendPasswordResetToken(email, token, metadata)`
   - Email chứa link reset và thông tin về thiết bị/vị trí yêu cầu reset

### Bước 2: `newPassword` — Đặt mật khẩu mới

Endpoint: `Mutation.newPassword(data: NewPasswordInput)`

**Input:**

```graphql
input NewPasswordInput {
  password: String! # Mật khẩu mới (min 8 ký tự)
  passwordRepeat: String! # Nhập lại mật khẩu (phải khớp)
  token: String! # Token UUID v4 từ email
}
```

**Validation:**

- `password`: Min 8 ký tự, không rỗng
- `passwordRepeat`: Phải khớp `password` (sử dụng custom validator `IsPasswordsMatchingConstraint`)
- `token`: UUID v4

**Logic:**

1. **Kiểm tra password khớp** — `password !== passwordRepeat` → `NotAcceptableException`

2. **Tìm token** — `prisma.token.findUnique({ where: { token, type: PASSWORD_RESET } })`
   - Không tìm thấy → `NotAcceptableException('Token not found')`

3. **Kiểm tra hết hạn** — `new Date(existingToken.expiresIn) < new Date()`
   - Hết hạn → `NotAcceptableException('Token expired')`

4. **Hash mật khẩu mới** — `argon2.hash(password)`

5. **Cập nhật user** — `prisma.user.update({ where: { id }, data: { password: hash } })`

6. **Xóa token** — `prisma.token.delete({ where: { id, type: PASSWORD_RESET } })`

## Email Template

[`src/modules/libs/mail/templates/password-recovery.template.tsx`](../src/modules/libs/mail/templates/password-recovery.template.tsx)

```
From: "Ztream" <hoanghiep43211234@gmail.com>
To: user@example.com
Subject: Reset your password

┌─────────────────────────────────┐
│        Password reset           │
│                                 │
│  You requested a password       │
│  reset for your account.        │
│                                 │
│  To create a new password,      │
│  click the link below:          │
│                                 │
│      [ Reset password ]         │
│                                 │
│  ┌─ Information about the ────┐ │
│  │ request:                   │ │
│  │                            │ │
│  │ 📍 Location: US, New York  │ │
│  │ 💻 OS: Windows 11          │ │
│  │ 🌐 Browser: Chrome         │ │
│  │ 🔢 IP: 173.166.164.121    │ │
│  │                            │ │
│  │ If you did not initiate    │ │
│  │ this request, please       │ │
│  │ ignore this message.       │ │
│  └────────────────────────────┘ │
└─────────────────────────────────┘
```

## Bảo mật

- **Token UUID v4**: Không thể đoán
- **Thời hạn 5 phút**: Giới hạn window tấn công
- **Token một lần**: Bị xóa sau khi sử dụng
- **Metadata trong email**: Giúp người dùng phát hiện yêu cầu reset đáng ngờ
- **Password hashing**: Argon2 hash mật khẩu mới trước khi lưu
- **Thông báo chung**: Response không phân biệt user tồn tại hay không (cùng exception type)
- **Không tự động đăng nhập**: Sau khi reset mật khẩu, user phải đăng nhập lại (khác với email verification)
