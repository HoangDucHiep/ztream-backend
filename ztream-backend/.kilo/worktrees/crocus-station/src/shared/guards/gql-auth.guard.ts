import { PrismaService } from '@/src/core/prisma/prisma.service';
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { GqlContext } from '@/src/shared/types/gql-context.type';

@Injectable()
export class GqlAuthGuard implements CanActivate {
  public constructor(private readonly prismaService: PrismaService) {}
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = GqlExecutionContext.create(context);
    const request = ctx.getContext<GqlContext>().req;

    if (typeof request.session.userId === 'undefined') {
      throw new UnauthorizedException('Unauthorized');
    }

    const user = await this.prismaService.user.findUnique({
      where: {
        id: request.session.userId,
      },
    });

    if (user === null) {
      throw new UnauthorizedException('Unauthorized');
    }

    request.user = user;

    return true;
  }
}
