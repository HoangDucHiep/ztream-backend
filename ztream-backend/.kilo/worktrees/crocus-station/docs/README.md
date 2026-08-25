# Ztream Backend — Tài liệu kỹ thuật

Trang index cho toàn bộ tài liệu của dự án **ztream-backend** — một backend NestJS cho nền tảng video streaming.

## Mục lục

| Tài liệu | Mô tả |
|----------|-------|
| [1. Kiến trúc hệ thống](./architecture.md) | Tổng quan kiến trúc, cấu trúc thư mục, các module, Mermaid diagrams |
| [2. Cơ sở dữ liệu](./database.md) | Prisma schema, các model, quan hệ, enum |
| [3. GraphQL API Reference](./api-reference.md) | Tất cả Query, Mutation, Input/Output types |
| [4. Xác thực & Phân quyền](./authentication.md) | Luồng đăng ký, đăng nhập, đăng xuất, guards, decorators |
| [5. Email Verification](./email-verification.md) | Luồng xác thực email chi tiết |
| [6. Password Recovery](./password-recovery.md) | Luồng khôi phục mật khẩu chi tiết |
| [7. Quản lý Session](./session-management.md) | Cách session được lưu trữ, metadata, quản lý đa phiên |
| [8. Hạ tầng & Triển khai](./infrastructure.md) | Docker Compose, biến môi trường, Redis, PostgreSQL |
| [9. TOTP (Xác thực 2 lớp)](./totp.md) | Time-based One-Time Password, QR code, Authenticator app |

## Công nghệ sử dụng

| Công nghệ | Mục đích |
|-----------|----------|
| **NestJS 11** | Framework chính |
| **GraphQL (Apollo Server)** | API layer |
| **Prisma ORM** | Database access |
| **PostgreSQL 15.2** | Database chính |
| **Redis 7.4** | Session store |
| **Argon2** | Password hashing |
| **Express-session** | Session management |
| **@nestjs-modules/mailer** | Gửi email |
| **React Email** | Email templates |
| **device-detector-js** | Phân tích User-Agent |
| **geoip-lite** | Geolocation từ IP |
| **otpauth** | TOTP generation & validation |
| **hi-base32** | Encode secret sang Base32 |
| **qrcode** | Tạo QR code cho TOTP setup |

## Tính năng hiện tại

1. **Đăng ký người dùng** — Tạo tài khoản với username/email/password, tự động gửi email xác thực
2. **Xác thực email** — Token-based email verification, tự động đăng nhập sau khi xác thực
3. **Đăng nhập / Đăng xuất** — Hỗ trợ đăng nhập bằng username hoặc email, session-based
4. **Quản lý session** — Xem tất cả session, xem session hiện tại, xóa session từ xa
5. **Quên mật khẩu** — Gửi email reset password kèm metadata (vị trí, thiết bị, IP)
6. **Đổi mật khẩu** — Đặt mật khẩu mới với token
7. **Thông tin cá nhân** — Lấy thông tin user hiện tại
8. **TOTP (Xác thực 2 lớp)** — 2FA với Time-based One-Time Password, QR code setup, tích hợp Authenticator app