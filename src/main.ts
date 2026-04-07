import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './configure-app';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  app.use(json({ limit: '6mb' }));
  app.use(urlencoded({ limit: '6mb', extended: true }));

  const logger = new Logger('Bootstrap');

  const configService = app.get(ConfigService);

  const port = configService.get<number>('PORT', 3000);

  logger.log(`Port: ${port}`);
  logger.log(`Env port: ${process.env.PORT}`);
  await app.listen(port);
}
bootstrap();
