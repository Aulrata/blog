import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './configure-app';
import { json, urlencoded } from 'express';
import session from 'express-session';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiExceptionFilter } from './common/filters/api-exception.filter';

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

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new ApiExceptionFilter(httpAdapter));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('REST API блога')
    .setDescription(
      'Документация REST: посты, комментарии, лайки, опросы, пользователи, авторизация. GraphQL: POST /graphql',
    )
    .setVersion('1.0')
    .addCookieAuth('connect.sid')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument);

  /** GraphQL Sandbox / Studio с другого origin и интроспекция без preflight-ошибок браузера */
  app.enableCors({
    origin: true,
    credentials: true,
  });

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
