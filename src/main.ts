import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');
  // Получаем экземпляр ConfigService
  const configService = app.get(ConfigService);

  // Получаем порт с значением по умолчанию
  const port = configService.get<number>('PORT', 3000);

  logger.log(`Port: ${port}`);
  logger.log(`Env port: ${process.env.PORT}`);
  await app.listen(port);
}
bootstrap();
