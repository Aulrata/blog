import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './configure-app';
import { json, urlencoded } from 'express';
import session from 'express-session';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  if (configService.get<string>('NODE_ENV') === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(
    session({
      secret: configService.get<string>('SESSION_SECRET', 'dev-only-change-me'),
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7,
        httpOnly: true,
        secure: configService.get<string>('NODE_ENV') === 'production',
        sameSite: 'lax',
      },
    }),
  );

  configureApp(app);
  app.use(json({ limit: '6mb' }));
  app.use(urlencoded({ limit: '6mb', extended: true }));

  const logger = new Logger('Bootstrap');

  const port = configService.get<number>('PORT', 3000);

  logger.log(`Port: ${port}`);
  logger.log(`Env port: ${process.env.PORT}`);
  await app.listen(port);
}
bootstrap();
