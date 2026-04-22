import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

@Injectable()
export class S3StorageService {
  private readonly logger = new Logger(S3StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string;
  private readonly publicObjectBase: string;

  constructor(private readonly config: ConfigService) {
    const endpoint = this.config.get<string>('S3_ENDPOINT')?.replace(/\/$/, '');
    const region = this.config.get<string>('S3_REGION', 'ru-central1');
    const accessKeyId = this.config.get<string>('S3_ACCESS_KEY');
    const secretAccessKey = this.config.get<string>('S3_SECRET_KEY');
    this.bucket = this.config.get<string>('S3_BUCKET', '').trim();

    const configured = Boolean(endpoint && accessKeyId && secretAccessKey && this.bucket);
    if (!configured) {
      this.logger.warn(
        'S3 выключен: задайте S3_ENDPOINT, S3_REGION (опц.), S3_ACCESS_KEY, S3_SECRET_KEY, S3_BUCKET; опционально S3_PUBLIC_BASE_URL.',
      );
      this.client = null;
      this.publicObjectBase = '';
      return;
    }

    this.client = new S3Client({
      region,
      endpoint: endpoint!,
      credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! },
      forcePathStyle: true,
    });
    const customBase = this.config.get<string>('S3_PUBLIC_BASE_URL')?.replace(/\/$/, '');
    this.publicObjectBase =
      customBase ?? `${endpoint}/${this.bucket}`;
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  /**
   * Загрузка объекта с публичным чтением по HTTPS (настройте bucket/policy в консоли Yandex Cloud).
   */
  async uploadPublicImage(params: {
    buffer: Buffer;
    contentType: string;
    originalName: string;
  }): Promise<string> {
    if (!this.client) {
      throw new Error('S3 not configured');
    }
    const ext = extensionFromFilename(params.originalName) ?? mimeToExt(params.contentType) ?? 'bin';
    const key = `uploads/${randomUUID()}.${ext}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: params.buffer,
        ContentType: params.contentType,
      }),
    );
    return `${this.publicObjectBase}/${key}`;
  }
}

function extensionFromFilename(name: string): string | null {
  const m = /\.([a-z0-9]+)$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : null;
}

function mimeToExt(mime: string): string | null {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
  };
  return map[mime.toLowerCase()] ?? null;
}
