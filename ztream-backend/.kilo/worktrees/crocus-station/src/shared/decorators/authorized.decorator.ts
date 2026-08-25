import type { User } from '@/prisma/generated';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Request } from 'express';

export const Authorized = createParamDecorator(
  (data: keyof User, ctx: ExecutionContext) => {
    let user: User;

    if (ctx.getType() === 'http') {
      user = ctx.switchToHttp().getRequest<Request>().user!;
    } else {
      const context = GqlExecutionContext.create(ctx);
      user = context.getContext<{ req: Request }>().req.user!;
    }

    return data ? user[data] : user;
  },
);
