import { Module } from '@nestjs/common';
import { PrismaModule } from '@/src/core/prisma/prisma.module';
import { ChatService } from './chat.service';
import { ChatResolver } from './chat.resolver';

@Module({
  imports: [PrismaModule],
  providers: [ChatResolver, ChatService],
})
export class ChatModule {}
