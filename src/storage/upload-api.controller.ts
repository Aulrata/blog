import {
  BadRequestException,
  Controller,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { S3StorageService } from './s3-storage.service';

const imageMime = /^image\//i;

@Controller('api/upload')
@ApiTags('Upload')
export class UploadApiController {
  constructor(private readonly storage: S3StorageService) {}

  @Post('image')
  @ApiCookieAuth('connect.sid')
  @ApiUnauthorizedResponse({ description: 'Нужна сессия' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiCreatedResponse({
    description: 'Публичный URL загруженного изображения',
    schema: { type: 'object', properties: { url: { type: 'string' } } },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!imageMime.test(file.mimetype)) {
          cb(new BadRequestException('Допустимы только файлы image/*'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  async uploadImage(
    @Req() req: Request,
    @UploadedFile()
    file?: { buffer: Buffer; mimetype: string; originalname: string },
  ) {
    if (!req.session?.userId) {
      throw new UnauthorizedException('Сначала войдите в аккаунт');
    }
    if (!file?.buffer?.length) {
      throw new BadRequestException('Файл не передан');
    }
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException(
        'Загрузка файлов не настроена (переменные S3 в окружении).',
      );
    }
    const url = await this.storage.uploadPublicImage({
      buffer: file.buffer,
      contentType: file.mimetype,
      originalName: file.originalname,
    });
    return { url };
  }
}
