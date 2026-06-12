# 9. TOTP (Time-based One-Time Password) — Xác thực 2 lớp

## Tổng quan

TOTP (Time-based One-Time Password) là tính năng **xác thực 2 lớp (2FA)** bổ sung thêm một lớp bảo mật cho quá trình đăng nhập. Sau khi bật TOTP, người dùng cần nhập mã 6 chữ số từ ứng dụng Authenticator (Google Authenticator, Authy, v.v.) mỗi khi đăng nhập.

## Công nghệ sử dụng

| Thư viện | Mục đích |
|----------|----------|
| [`otpauth`](https://www.npmjs.com/package/otpauth) | Tạo và validate TOTP codes |
| [`hi-base32`](https://www.npmjs.com/package/hi-base32) | Encode secret sang Base32 (định dạng chuẩn cho TOTP) |
| [`qrcode`](https://www.npmjs.com/package/qrcode) | Tạo QR code từ `otpauth://` URL |

## Database Schema

2 cột được thêm vào model `User`:

| Cột | Kiểu | Mặc định | Mô tả |
|-----|------|----------|-------|
| `isTotpEnabled` | `Boolean` | `false` | TOTP đã được bật chưa |
| `totpSecret` | `String?` | `null` | Secret key dùng để sinh TOTP code (Base32, 24 ký tự) |

## Kiến trúc

```
┌────────────────────────────────────────────────────────────────┐
│                        TOTP Flow                               │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│  │  Client  │    │   Backend    │    │ Authenticator App    │  │
│  └────┬─────┘    └──────┬───────┘    └──────────┬───────────┘  │
│       │                 │                        │              │
│  Bước 1: generateTotpSecret                       │              │
│       │───Query────────>│                        │              │
│       │                 │──Tạo secret (Base32)    │              │
│       │                 │──Tạo otpauth:// URL     │              │
│       │                 │──Tạo QR code (Data URL) │              │
│       │<──{qrcodeUrl,───│                        │              │
│       │    secret}──────│                        │              │
│       │                 │                        │              │
│  Bước 2: Quét QR / nhập secret                   │              │
│       │─────────────────────────────────────────>│              │
│       │                 │                        │              │
│  Bước 3: enableTotp                              │              │
│       │───Mutation─────>│                        │              │
│       │  {secret, pin}  │                        │              │
│       │                 │──TOTP.validate(pin)     │              │
│       │                 │──Lưu secret vào DB      │              │
│       │                 │──Set isTotpEnabled=true │              │
│       │<───true─────────│                        │              │
│       │                 │                        │              │
│  Bước 4: Login với TOTP                          │              │
│       │───login({pin})─>│                        │              │
│       │                 │──Kiểm tra isTotpEnabled │              │
│       │                 │──TOTP.validate(pin)     │              │
│       │                 │──Tạo session            │              │
│       │<──AuthModel─────│                        │              │
│       │                 │                        │              │
└────────────────────────────────────────────────────────────────┘
```

## Luồng chi tiết

### Bước 1: `generateTotpSecret` — Tạo secret và QR code

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as TotpResolver
    participant Service as TotpService
    participant DB as PostgreSQL

    Client->>Resolver: generateTotpSecret
    Note over Client: (đã đăng nhập)
    
    Resolver->>Service: generate(user)
    Service->>Service: randomBytes(15) → 15 bytes ngẫu nhiên
    Service->>Service: encode → Base32 → cắt còn 24 ký tự
    Note over Service: secret = "JBSWY3DPEHPK3PXPJBSWY3DP"
    
    Service->>Service: new TOTP({ issuer, label, algorithm, digits, secret })
    Note over Service: otpauth://totp/Ztream:user@email.com?<br/>secret=JBSWY3DPEHPK3PXPJBSWY3DP&<br/>issuer=Ztream&algorithm=SHA1&digits=6
    
    Service->>Service: toDataURL(otpauthUrl) → QR code PNG as Data URL
    
    Service-->>Resolver: { qrcodeUrl, secret }
    Resolver-->>Client: TotpModel { qrcodeUrl, secret }
```

**Endpoint:** `Query.generateTotpSecret`

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
query {
  generateTotpSecret {
    qrcodeUrl
    secret
  }
}
```

**Response:**
```json
{
  "qrcodeUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "secret": "JBSWY3DPEHPK3PXPJBSWY3DP"
}
```

**Cách sinh secret:**

```typescript
// B1: Sinh 15 bytes ngẫu nhiên
const bytes = randomBytes(15);

// B2: Encode sang Base32, loại bỏ dấu '=', cắt 24 ký tự
const secret = encode(bytes).replace(/=/g, '').substring(0, 24);
// Kết quả: "JBSWY3DPEHPK3PXPJBSWY3DP"
```

Cấu hình TOTP:
- **Algorithm:** SHA1
- **Digits:** 6 chữ số
- **Issuer:** "Ztream"
- **Label:** Email của user (hiển thị trong Authenticator app)

### Bước 2: Người dùng quét QR

Người dùng mở ứng dụng Authenticator (Google Authenticator, Authy, 1Password, v.v.) và quét QR code hoặc nhập thủ công `secret` để thêm tài khoản.

### Bước 3: `enableTotp` — Kích hoạt TOTP

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as TotpResolver
    participant Service as TotpService
    participant DB as PostgreSQL

    Client->>Resolver: enableTotp({ secret, pin })
    Note over Client: pin: 6 chữ số từ Authenticator
    
    Resolver->>Service: enable(user, input)
    
    Service->>Service: Tạo TOTP object với secret
    Service->>Service: totp.validate({ token: pin })
    
    alt Pin không hợp lệ
        Service-->>Resolver: BadRequestException("Invalid TOTP code")
        Resolver-->>Client: Error
    end
    
    Service->>DB: UPDATE users SET isTotpEnabled=true, totpSecret=secret
    DB-->>Service: OK
    
    Service-->>Resolver: true
    Resolver-->>Client: true
```

**Endpoint:** `Mutation.enableTotp(data: EnableTotpInput)`

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
mutation {
  enableTotp(data: {
    secret: "JBSWY3DPEHPK3PXPJBSWY3DP",
    pin: "123456"
  })
}
```

**Validation:**
- `secret`: String, không rỗng
- `pin`: String, không rỗng, đúng 6 ký tự

**Logic:**
1. Tạo `TOTP` object với `secret` từ input và cùng cấu hình (issuer, algorithm, digits)
2. `totp.validate({ token: pin })` — nếu pin không khớp với thời điểm hiện tại (có dung sai ±1 bước 30s) → `delta === null` → lỗi
3. Nếu hợp lệ → cập nhật `isTotpEnabled = true` và lưu `totpSecret` vào DB

### Bước 4: Login với TOTP

```mermaid
sequenceDiagram
    participant Client
    participant Resolver as SessionResolver
    participant Service as SessionService
    participant DB as PostgreSQL

    Client->>Resolver: login({ login, password, pin })
    Resolver->>Service: login(req, input, userAgent)
    
    Service->>DB: Tìm user (username/email)
    DB-->>Service: User
    
    Service->>Service: Verify password (Argon2)
    
    Service->>Service: Check isEmailVerified
    
    Note over Service: === TOTP Check ===
    
    alt user.isTotpEnabled = true
        alt pin không được gửi
            Service-->>Resolver: AuthModel { message: "TOTP code required" }
            Resolver-->>Client: { message: "TOTP code required" }
        else pin được gửi
            Service->>Service: TOTP.validate(pin)
            alt pin sai
                Service-->>Resolver: BadRequestException("Invalid TOTP code")
            else pin đúng
                Service->>Service: Tạo session
                Service-->>Resolver: AuthModel { user, message: "Login successful" }
            end
        end
    else user.isTotpEnabled = false
        Service->>Service: Tạo session (bỏ qua TOTP)
        Service-->>Resolver: AuthModel { user, message: "Login successful" }
    end
```

**Thay đổi quan trọng trong Login:**

Login input giờ có thêm field `pin` (optional):

```graphql
input LoginInput {
  login: String!
  password: String!
  pin: String   # Optional, 6 ký tự, chỉ cần khi TOTP enabled
}
```

Kết quả login giờ trả về `AuthModel` thay vì `UserModel`:

```graphql
type AuthModel {
  user: UserModel    # null khi cần TOTP code
  message: String    # "TOTP code required" hoặc "Login successful"
}
```

**Luồng 2 bước khi TOTP được bật:**

| Lần gọi | Input | Response | Ý nghĩa |
|---------|-------|----------|---------|
| Lần 1 | `{ login, password }` | `{ message: "TOTP code required" }` | Backend yêu cầu mã TOTP |
| Lần 2 | `{ login, password, pin: "123456" }` | `{ user: {...}, message: "Login successful" }` | Đăng nhập thành công |

Cơ chế này cho phép frontend hiển thị form nhập TOTP code sau khi xác thực username/password thành công.

## QR Code

QR code được sinh dưới dạng **Data URL** (base64 PNG), có thể hiển thị trực tiếp trong thẻ `<img>`:

```html
<img src="data:image/png;base64,iVBORw0KGgo..." />
```

Cấu trúc `otpauth://` URL bên trong QR:

```
otpauth://totp/Ztream:user@example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DP&issuer=Ztream&algorithm=SHA1&digits=6
```

| Parameter | Giá trị | Mô tả |
|-----------|---------|-------|
| `issuer` | `Ztream` | Tên hiển thị trong Authenticator app |
| `label` | `user@email.com` | Email người dùng |
| `secret` | Base32 (24 chars) | Secret key |
| `algorithm` | `SHA1` | Thuật toán hash |
| `digits` | `6` | Số chữ số của OTP |

## API Reference

### Queries

| Query | Auth | Trả về | Mô tả |
|-------|------|--------|-------|
| `generateTotpSecret` | ✅ | `TotpModel` | Tạo secret + QR code mới |

### Mutations

| Mutation | Auth | Input | Trả về | Mô tả |
|----------|------|-------|--------|-------|
| `enableTotp` | ✅ | `EnableTotpInput` | `Boolean` | Kích hoạt TOTP |

### Object Types

**`TotpModel`:**

| Field | Type | Mô tả |
|-------|------|-------|
| `qrcodeUrl` | `String!` | QR code dạng Data URL (PNG base64) |
| `secret` | `String!` | Secret key Base32 (24 ký tự) |

## Bảo mật

- **Secret ngẫu nhiên**: 15 bytes từ `crypto.randomBytes()` — 120 bit entropy, không thể đoán
- **Pin 6 chữ số**: 1,000,000 tổ hợp, thay đổi mỗi 30 giây
- **Time-based**: Code chỉ có hiệu lực trong 30 giây (±1 bước dung sai)
- **Secret chỉ hiển thị 1 lần**: Khi gọi `generateTotpSecret`, secret được trả về để user lưu vào Authenticator. Sau đó không thể lấy lại
- **Validate trước khi lưu**: `enableTotp` yêu cầu xác thực pin đúng → đảm bảo user đã setup Authenticator thành công trước khi bật TOTP
- **Không thể bypass**: Khi `isTotpEnabled = true`, login bắt buộc phải có pin hợp lệ

## Disable TOTP (đã implement trong Service, chưa có Resolver)

`TotpService.disable(user)` đã được implement nhưng chưa được expose qua GraphQL endpoint:

```typescript
public async disable(user: User) {
  await this.prismaService.user.update({
    where: { id: user.id },
    data: {
      isTotpEnabled: false,
      totpSecret: null,
    },
  });
}
```

Để thêm endpoint này, cần thêm vào `TotpResolver`:

```typescript
@Authorization()
@Mutation(() => Boolean, { name: 'disableTotp' })
public async disable(@Authorized() user: User) {
  return this.totpService.disable(user);
}
```