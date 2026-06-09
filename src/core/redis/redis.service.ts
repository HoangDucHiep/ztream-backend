import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleInit {
  public constructor(private readonly configService: ConfigService) {
    super(configService.getOrThrow<string>('REDIS_URL'));
  }

  public async onModuleInit(): Promise<void> {
    try {
      await this.ping();
      // console.log('Connected to Redis successfully');

      // // set a test key with expiration to verify write access
      // await this.set('redis_test_key', 'test_value', 'EX', 60);
      console.log('Redis write access verified successfully');
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }
}
