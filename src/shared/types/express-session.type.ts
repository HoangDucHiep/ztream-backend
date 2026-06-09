import type { User } from '@prisma/generated';
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    createdAt?: Date | string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}
