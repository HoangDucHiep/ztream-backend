import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;

  public constructor(private readonly configService: ConfigService) {
    this.client = new S3Client({
      endpoint: this.configService.getOrThrow<string>('S3_ENDPOINT'),
      region: this.configService.getOrThrow<string>('S3_REGION'),
      credentials: {
        accessKeyId: this.configService.getOrThrow<string>('S3_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.getOrThrow<string>(
          'S3_SECRET_ACCESS_KEY',
        ),
      },
    });

    this.bucket = this.configService.getOrThrow<string>('S3_BUCKET_NAME');
  }

  public async upload(buffer: Buffer, key: string, mimeType: string) {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: this.normalizeKey(key),
      Body: buffer,
      ContentType: mimeType,
    });

    try {
      await this.client.send(command);
    } catch (error) {
      console.error('Error uploading file to S3:', error);
      throw new Error('Failed to upload file');
    }
  }

  public async remove(key: string) {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: this.normalizeKey(key),
    });

    try {
      await this.client.send(command);
    } catch (error) {
      console.error('Error deleting file from S3:', error);
      throw new Error('Failed to delete file');
    }
  }

  private normalizeKey(key: string) {
    return key.replace(/^\/+/, '');
  }
}
