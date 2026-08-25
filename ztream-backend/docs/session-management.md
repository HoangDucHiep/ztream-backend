# 7. Quản lý Session

## Tổng quan

Hệ thống sử dụng **express-session** với **Redis** làm session store. Mỗi session chứa `userId`, `createdAt`, và `metadata` (thông tin thiết bị, vị trí địa lý, IP).

## Kiến trúc Session

```mermaid
graph TD
    subgraph Client
        Cookie[Session Cookie<br/>ztream.sid]
    end
    
    subgraph Express
        SessionMW[express-session<br/>Middleware]
        Parser[cookie-parser]
    end
    
    subgraph Redis
        S1["sessions:{uuid1}<br/>userId: '...'<br/>createdAt: '...'<br/>metadata: {...}"]
        S2["sessions:{uuid2}<br/>userId: '...'<br/>createdAt: '...'<br/>metadata: {...}"]
        S3["sessions:{uuid3}<br/>userId: '...'<br/>createdAt: '...'<br/>metadata: {...}"]
    end
    
    Cookie --> Parser
    Parser --> SessionMW
    SessionMW -->|read/write| S1
    SessionMW -->|read/write| S2
    SessionMW -->|read/write| S3
```

## Cấu hình Session

Cấu hình trong [`src/main.ts`](../src/main.ts):

```typescript
app.use(
  session({
    secret: config.getOrThrow<string>('SESSION_SECRET'),
    name: config.getOrThrow<string>('SESSION_NAME'),          // 'ztream.sid'
    resave: false,                                             // Không lưu lại nếu không thay đổi
    saveUninitialized: false,                                  // Không tạo session cho request chưa login
    cookie: {
      domain: config.getOrThrow<string>('SESSION_DOMAIN'),    // 'localhost'
      maxAge: ms(config.getOrThrow<StringValue>('SESSION_MAX_AGE')), // 30d
      httpOnly: parseBoolean(...),                             // true → chống XSS
      secure: parseBoolean(...),                               // false (dev) / true (production)
      sameSite: 'lax',                                        // Chống CSRF
    },
    store: new RedisStore({
      client: redis,                                           // RedisService instance
      prefix: `${config.getOrThrow<string>('SESSION_FOLDER')}:`, // 'sessions:'
    }),
  }),
);
```

### Session Data Structure

```typescript
// Mở rộng express-session types trong express-session.type.ts
interface SessionData {
  userId?: string;           // ID của user đã đăng nhập
  createdAt?: Date | string; // Thời điểm tạo session
  metadata: SessionMetadata; // Metadata thiết bị/vị trí
}
```

## Luồng tạo Session

```mermaid
sequenceDiagram
    participant Client
    participant Express
    participant Util as session.util.ts
    participant Redis

    Note over Client,Redis: saveSession(req, user, metadata)
    
    Client->>Express: Login request
    Express->>Util: saveSession(req, user, metadata)
    Util->>Util: req.session.userId = user.id
    Util->>Util: req.session.createdAt = new Date()
    Util->>Util: req.session.metadata = metadata
    Util->>Redis: req.session.save() → SET sessions:{uuid}
    Redis-->>Util: OK
    Util-->>Express: resolve(user)
    Express->>Client: Set-Cookie: ztream.sid={uuid}; HttpOnly
```

## Luồng hủy Session

```mermaid
sequenceDiagram
    participant Client
    participant Express
    participant Util as session.util.ts
    participant Redis

    Note over Client,Redis: destroySession(req, configService)
    
    Client->>Express: Logout request
    Express->>Util: destroySession(req, configService)
    Util->>Redis: req.session.destroy() → DEL sessions:{uuid}
    Redis-->>Util: OK
    Util->>Util: req.res.clearCookie('ztream.sid')
    Util-->>Express: resolve(true)
    Express->>Client: Clear-Cookie header
```

## Session Metadata

### Thu thập metadata

[`src/shared/utils/session-metadata.util.ts`](../src/shared/utils/session-metadata.util.ts)

```typescript
export function getSessionMetadata(
  req: Request,
  userAgent: string,
): SessionMetadata {
  // 1. Xác định IP
  const ip = IS_DEV_ENV
    ? '173.166.164.121'                    // IP mẫu cho dev
    : req.headers['cf-connecting-ip']      // Cloudflare
      || req.headers['x-forwarded-for']    // Proxy
      || req.ip;                           // Direct

  // 2. GeoIP lookup
  const location = lookup(ip);
  // → country (qua i18n-iso-countries), city, lat, lng

  // 3. Device detection
  const device = new DeviceDetector().parse(userAgent);
  // → browser, os, device type

  return {
    location: {
      country: countries.getName(location?.country, 'en') || 'Unknown',
      city: location?.city || 'Unknown',
      latitude: location?.ll?.[0] || 0,
      longitude: location?.ll?.[1] || 0,
    },
    device: {
      browser: device?.client?.name || 'Unknown',
      os: device?.os?.name || 'Unknown',
      type: device?.device?.type || 'Unknown',
    },
    ip,
  };
}
```

### IP Detection Logic

Hệ thống hỗ trợ nhiều cách lấy IP:

1. **Cloudflare** — `cf-connecting-ip` header (ưu tiên trong production)
2. **Reverse Proxy** — `x-forwarded-for` header (lấy IP đầu tiên)
3. **Direct** — `req.ip` từ kết nối trực tiếp
4. **Development** — IP cứng `173.166.164.121` (IP từ Mỹ, dùng để test)

### Metadata structure

```typescript
interface SessionMetadata {
  location: {
    country: string;   // "United States"
    city: string;      // "New York"
    latitude: number;  // 40.7128
    longitude: number; // -74.006
  };
  device: {
    browser: string;   // "Chrome"
    os: string;        // "Windows"
    type: string;      // "desktop" | "mobile" | "tablet"
  };
  ip: string;          // "173.166.164.121"
}
```

## Quản lý đa phiên

### `findSessionByUser` — Liệt kê session

```typescript
// Trong SessionService
public async findByUser(req: Request) {
  const userId = req.session.userId;

  // 1. Lấy tất cả keys từ Redis
  const keys = await this.redisService.keys('*');

  // 2. Đọc từng session, lọc theo userId
  for (const key of keys) {
    const sessionData = await this.redisService.get(key);
    const session = JSON.parse(sessionData);
    if (session.userId === userId) {
      userSessions.push({ ...session, id: key.split(':')[1] });
    }
  }

  // 3. Sắp xếp mới nhất trước
  userSessions.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // 4. Loại bỏ session hiện tại khỏi danh sách
  return userSessions.filter(session => session.id !== req.session.id);
}
```

### `findCurrentSession` — Xem session hiện tại

```typescript
public async findCurrent(req: Request) {
  const sessionId = req.session.id;
  const sessionData = await this.redisService.get(
    `${this.configService.getOrThrow('SESSION_FOLDER')}:${sessionId}`
  );
  const session = JSON.parse(sessionData);
  return { ...session, id: sessionId };
}
```

### `removeSession` — Xóa session từ xa

```typescript
public async remove(req: Request, id: string) {
  // Không cho phép xóa session hiện tại
  if (req.session.id === id) {
    throw new ConflictException('Session ID conflict');
  }
  
  // Xóa session trong Redis
  await this.redisService.del(
    `${this.configService.getOrThrow('SESSION_FOLDER')}:${id}`
  );
  return true;
}
```

### `clearSessionCookie` — Chỉ xóa cookie

Chỉ xóa cookie phía client (không xóa session trong Redis):

```typescript
public async clearSession(req: Request): Promise<boolean> {
  req.res?.clearCookie(this.configService.getOrThrow('SESSION_NAME'));
  return true;
}
```

## Redis Storage Pattern

```
Redis Keys:
  sessions:{uuid-1} → {"userId":"...","createdAt":"...","metadata":{...}}
  sessions:{uuid-2} → {"userId":"...","createdAt":"...","metadata":{...}}
  ...

Cookie gửi về client:
  ztream.sid = {uuid-1}
  (HttpOnly, SameSite=Lax)
```

### TTL

Session tự động expire theo `maxAge` (mặc định 30 ngày). Express-session + RedisStore tự xử lý TTL qua Redis `EXPIRE`.