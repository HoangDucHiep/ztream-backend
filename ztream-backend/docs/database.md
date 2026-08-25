# 2. Cơ sở dữ liệu

## Prisma Schema

Backend sử dụng **Prisma ORM** với **PostgreSQL 15.2**. Schema được định nghĩa tại [`prisma/schema.prisma`](../prisma/schema.prisma).

```mermaid
erDiagram
    User ||--o{ Token : "có nhiều"
    User {
        string id PK "UUID, auto-generated"
        string email UK
        string password "Hashed (Argon2)"
        string username UK
        string displayName
        string avatar "nullable"
        string bio "nullable"
        boolean isVerified "default: false"
        boolean isEmailVerified "default: false"
        datetime createdAt
        datetime updatedAt
    }
    
    Token {
        string id PK "UUID, auto-generated"
        string token UK
        TokenType type "EMAIL_VERIFY | PASSWORD_RESET"
        datetime expiresIn "Thời gian hết hạn"
        string userId FK "nullable, cascade delete"
        datetime createdAt
        datetime updatedAt
    }
```

## Model `User` (bảng `users`)

| Cột | Kiểu | Ràng buộc | Mô tả |
|-----|------|-----------|-------|
| `id` | `String (UUID)` | `@id @default(uuid())` | Khóa chính, UUID v4 tự động |
| `email` | `String` | `@unique` | Email đăng nhập, duy nhất |
| `password` | `String` | | Mật khẩu đã hash bằng Argon2 |
| `username` | `String` | `@unique` | Tên người dùng, duy nhất |
| `displayName` | `String` | `@map("display_name")` | Tên hiển thị |
| `avatar` | `String?` | | URL ảnh đại diện (tùy chọn) |
| `bio` | `String?` | | Giới thiệu ngắn (tùy chọn) |
| `isVerified` | `Boolean` | `@default(false)` | Trạng thái xác thực chung |
| `isEmailVerified` | `Boolean` | `@default(false)` | Email đã được xác thực chưa |
| `isTotpEnabled` | `Boolean` | `@default(false)` | TOTP (2FA) đã được bật chưa |
| `totpSecret` | `String?` | | Secret key cho TOTP (Base32, nullable) |
| `createdAt` | `DateTime` | `@default(now())` | Thời điểm tạo |
| `updatedAt` | `DateTime` | `@updatedAt` | Thời điểm cập nhật cuối |

## Model `Token` (bảng `tokens`)

| Cột | Kiểu | Ràng buộc | Mô tả |
|-----|------|-----------|-------|
| `id` | `String (UUID)` | `@id @default(uuid())` | Khóa chính |
| `token` | `String` | `@unique` | Token (UUID v4 hoặc 6-digit) |
| `type` | `TokenType` | | Loại token |
| `expiresIn` | `DateTime` | | Thời gian hết hạn (5 phút từ lúc tạo) |
| `userId` | `String?` | FK → User, `onDelete: Cascade` | Liên kết đến user |
| `createdAt` | `DateTime` | `@default(now())` | Thời điểm tạo |
| `updatedAt` | `DateTime` | `@updatedAt` | Thời điểm cập nhật cuối |

### Quan hệ

- `User` ← `Token`: **One-to-Many**. Một user có thể có nhiều token (xác thực email, reset password).
- Khi user bị xóa, tất cả token liên quan cũng bị xóa (`onDelete: Cascade`).

## Enum `TokenType` (bảng `token_types`)

| Giá trị | Mô tả |
|---------|-------|
| `EMAIL_VERIFY` | Token dùng để xác thực email khi đăng ký |
| `PASSWORD_RESET` | Token dùng để đặt lại mật khẩu |

## Cơ chế Token

### Cách sinh token

Token được sinh trong [`generate-token.util.ts`](../src/shared/utils/generate-token.util.ts):

1. **Token xác thực email**: Sử dụng UUID v4 (`isUUID: true`) — dài, bảo mật, gửi qua link
2. **Token reset password**: Sử dụng UUID v4 (mặc định) — gửi trong link reset

### Thời gian hết hạn

- Token có thời gian sống **5 phút** (300,000 ms) kể từ lúc tạo
- Khi tạo token mới, token cũ cùng loại của user đó **bị xóa** (tránh trùng lặp)

### Vòng đời Token

```mermaid
stateDiagram-v2
    [*] --> Created: generateToken()
    Created --> Used: Xác thực thành công
    Created --> Replaced: Token mới cùng loại được tạo
    Created --> Expired: Quá 5 phút
    Used --> [*]: Token bị xóa
    Replaced --> [*]: Token cũ bị xóa
    Expired --> [*]: Báo lỗi "Token expired"
```

## Chiến lược khóa chính

- Tất cả khóa chính dùng **UUID v4**, sinh tự động bởi Prisma (`@default(uuid())`)
- UUID được chọn thay vì auto-increment để:
  - Tránh lộ số lượng user
  - Hỗ trợ distributed systems trong tương lai
  - Bảo mật hơn cho các public API