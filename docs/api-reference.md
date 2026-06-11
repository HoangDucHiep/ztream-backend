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
mutation {
  login(data: {
    login: "john_doe"   # username hoặc email
    password: "password123"
  }) {
    id
    email
    username
    displayName
    isEmailVerified
  }
}
```

**Cơ chế:**
1. Tìm user theo `username` hoặc `email` (OR query)
2. Verify password với Argon2
3. Kiểm tra `isEmailVerified` — nếu chưa verify, gửi lại email xác thực và từ chối
4. Thu thập session metadata (IP, device, location)
5. Lưu session vào Redis, set cookie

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
| `password` | `String!` | | ⚠️ Hash mật khẩu (nên ẩn trong tương lai) |
| `createdAt` | `DateTime!` | | Thời điểm tạo |
| `updatedAt` | `DateTime!` | | Thời điểm cập nhật |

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