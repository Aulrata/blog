import { Module } from '@nestjs/common';
import { S3StorageService } from './s3-storage.service';
import { UploadApiController } from './upload-api.controller';

@Module({
  controllers: [UploadApiController],
  providers: [S3StorageService],
  exports: [S3StorageService],
})
export class StorageModule {}
