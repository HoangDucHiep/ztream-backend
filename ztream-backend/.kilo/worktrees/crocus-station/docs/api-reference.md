# 3. GraphQL API Reference

GraphQL endpoint: `POST /graphql`

## Schema tổng quan

Schema được tự động sinh từ NestJS decorators, lưu tại [`src/core/graphql/schema.gql`](../src/core/graphql/schema.gql).

## Queries

### `findProfile` — Lấy thông tin user hiện tại

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
query {
  findProfile {
    id
    email
    username
    displayName
    avatar
    bio
    isVerified
    isEmailVerified
    createdAt
    updatedAt
  }
}
```

**Cơ chế:** Lấy `userId` từ session, truy vấn user từ database qua `user.findUnique({ where: { id } })`.

---

### `findSessionByUser` — Lấy tất cả session của user

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
query {
  findSessionByUser {
    id
    userId
    createdAt
    metadata {
      ip
      location {
        country
        city
        latitude
        longitude
      }
      device {
        browser
        os
        type
      }
    }
  }
}
```

**Cơ chế:** Quét tất cả session trong Redis, lọc session có `userId` trùng với user hiện tại, loại trừ session hiện tại, sắp xếp theo thời gian tạo giảm dần.

---

### `findCurrentSession` — Lấy session hiện tại

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
query {
  findCurrentSession {
    id
    userId
    createdAt
    metadata {
      ip
      location { country city latitude longitude }
      device { browser os type }
    }
  }
}
```

**Cơ chế:** Đọc session data từ Redis theo `sessionId` hiện tại.

---

### `generateTotpSecret` — Tạo TOTP secret và QR code

**Yêu cầu:** `@Authorization()` (đã đăng nhập)

```graphql
query {
  generateTotpSecret {
    qrcodeUrl
    secret
  }
}
```

**Cơ chế:** Sinh 15 bytes ngẫu nhiên, encode Base32 → tạo `otpauth://` URL → render QR code PNG dạng Data URL. Xem chi tiết tại [TOTP docs](./totp.md).

---

## Mutations

### `createUser` — Đăng ký tài khoản mới

**Yêu cầu:** Không cần auth

```graphql
mutation {
  createUser(data: {
    username: "john_doe"
    email: "john@example.com"
    password: "password123"
  })
}
```

**Validation:**
- `username`: Không rỗng, regex `^[a-zA-Z0-9_]+(?:-[a-zA-Z0-9_]+)*$`
- `email`: Không rỗng, định dạng email hợp lệ
- `password`: Không rỗng, tối thiểu 8 ký tự

**Cơ chế:**
1. Kiểm tra username và email chưa tồn tại
2. Hash password với Argon2
3. Tạo user trong database (với `displayName` = `username`)
4. Gửi email xác thực

---

### `login` — Đăng nhập

**Yêu cầu:** Không cần auth

```graphql
# Lần 1: Không có pin (nếu TOTP được bật, server sẽ yêu cầu)
mutation {
  login(data: {
    login: "john_doe"
    password: "password123"
  }) {
    user { id email username displayName isEmailVerified }
    message
  }
}

# Lần 2: Có pin (sau khi server yêu cầu TOTP)
mutation {
  login(data: {
    login: "john_doe"
    password: "password123"
    pin: "123456"
  }) {
    user { id email username displayName isEmailVerified }
    message
  }
}
```

**Response không có TOTP hoặc đã có pin đúng:**
```json
{
  "user": { "id": "...", "email": "...", ... },
  "message": "Login successful"
}
```

**Response khi TOTP được bật nhưng chưa gửi pin:**
```json
{
  "user": null,
  "message": "TOTP code required"
}
```

**Cơ chế:**
1. Tìm user theo `username` hoặc `email` (OR query)
2. Verify password với Argon2
3. Kiểm tra `isEmailVerified` — nếu chưa verify, gửi lại email xác thực và từ chối
4. **TOTP Check:** Nếu `isTotpEnabled`:
   - Không có `pin` → trả về `{ message: "TOTP code required" }`
   - Có `pin` → validate TOTP code
5. Thu thập session metadata (IP, device, location)
6. Lưu session vào Redis, set cookie
7. Trả về `AuthModel { user, message }`

---

### `logout` — Đăng xuất

**Yêu cầu:** `@Authorization()`

```graphql
mutation {
  logout
}
```

**Cơ chế:** Destroy session trong Redis, clear cookie.

---

### `clearSessionCookie` — Xóa cookie session

**Yêu cầu:** `@Authorization()`

```graphql
mutation {
  clearSessionCookie
}
```

**Cơ chế:** Chỉ clear cookie (không xóa session trong Redis).

---

### `enableTotp` — Kích hoạt TOTP (2FA)

**Yêu cầu:** `@Authorization()`

```graphql
mutation {
  enableTotp(data: {
    secret: "JBSWY3DPEHPK3PXPJBSWY3DP"
    pin: "123456"
  })
}
```

**Cơ chế:** Validate TOTP pin với secret → lưu `totpSecret` và set `isTotpEnabled = true` trong DB. Xem chi tiết tại [TOTP docs](./totp.md).

---

---

### `removeSession` — Xóa một session cụ thể

**Yêu cầu:** `@Authorization()`

```graphql
mutation {
  removeSession(id: "session-id-here")
}
```

**Cơ chế:** Xóa session trong Redis theo ID. Từ chối nếu đó là session hiện tại.

---

### `verifyAccount` — Xác thực email

**Yêu cầu:** Không cần auth

```graphql
mutation {
  verifyAccount(data: {
    token: "uuid-v4-token"
  }) {
    id
    email
    isEmailVerified
  }
}
```

**Cơ chế:** (Xem chi tiết tại [Email Verification](./email-verification.md))

---

### `resetPassword` — Yêu cầu đặt lại mật khẩu

**Yêu cầu:** Không cần auth

```graphql
mutation {
  resetPassword(data: {
    email: "john@example.com"
  })
}
```

**Cơ chế:** (Xem chi tiết tại [Password Recovery](./password-recovery.md))

---

### `newPassword` — Đặt mật khẩu mới

**Yêu cầu:** Không cần auth

```graphql
mutation {
  newPassword(data: {
    password: "newPassword123"
    passwordRepeat: "newPassword123"
    token: "uuid-v4-token"
  })
}
```

**Validation:**
- `password`: Không rỗng, tối thiểu 8 ký tự
- `passwordRepeat`: Không rỗng, tối thiểu 8 ký tự, phải khớp `password` (custom validator `IsPasswordsMatchingConstraint`)
- `token`: UUID v4, không rỗng

**Cơ chế:** (Xem chi tiết tại [Password Recovery](./password-recovery.md))

---

## Object Types

### `UserModel`

| Field | Type | Nullable | Mô tả |
|-------|------|----------|-------|
| `id` | `ID!` | | UUID |
| `email` | `String!` | | Email |
| `username` | `String!` | | Tên người dùng |
| `displayName` | `String!` | | Tên hiển thị |
| `avatar` | `String` | ✅ | URL ảnh đại diện |
| `bio` | `String` | ✅ | Tiểu sử |
| `isVerified` | `Boolean!` | | Trạng thái xác thực |
| `isEmailVerified` | `Boolean!` | | Email đã xác thực |
| `isTotpEnabled` | `Boolean!` | | TOTP đã được bật |
| `totpSecret` | `String` | ✅ | TOTP secret (Base32, nullable) |
| `password` | `String!` | | ⚠️ Hash mật khẩu (nên ẩn trong tương lai) |
| `createdAt` | `DateTime!` | | Thời điểm tạo |
| `updatedAt` | `DateTime!` | | Thời điểm cập nhật |

### `AuthModel`

| Field | Type | Nullable | Mô tả |
|-------|------|----------|-------|
| `user` | `UserModel` | ✅ | User object (null khi cần TOTP) |
| `message` | `String` | ✅ | "TOTP code required" hoặc "Login successful" |

### `TotpModel`

| Field | Type | Mô tả |
|-------|------|-------|
| `qrcodeUrl` | `String!` | QR code dạng Data URL (PNG base64) |
| `secret` | `String!` | Secret key Base32 (24 ký tự) |

### `SessionModel`

| Field | Type | Mô tả |
|-------|------|-------|
| `id` | `ID!` | Session ID |
| `userId` | `String!` | ID của user |
| `createdAt` | `String!` | Thời điểm tạo session |
| `metadata` | `SessionMetadataModel!` | Metadata của session |

### `SessionMetadataModel`

| Field | Type | Mô tả |
|-------|------|-------|
| `ip` | `String!` | Địa chỉ IP |
| `location` | `LocationModel!` | Thông tin vị trí địa lý |
| `device` | `DeviceModel!` | Thông tin thiết bị |

### `LocationModel`

| Field | Type | Mô tả |
|-------|------|-------|
| `country` | `String!` | Tên quốc gia |
| `city` | `String!` | Tên thành phố |
| `latitude` | `Float!` | Vĩ độ |
| `longitude` | `Float!` | Kinh độ |

### `DeviceModel`

| Field | Type | Mô tả |
|-------|------|-------|
| `browser` | `String!` | Trình duyệt |
| `os` | `String!` | Hệ điều hành |
| `type` | `String!` | Loại thiết bị (desktop/mobile/tablet) |