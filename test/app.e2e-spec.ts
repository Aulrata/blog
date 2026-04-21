import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const nestApp =
      moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(nestApp);
    app = nestApp;
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET) renders news page', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.text).toContain('Новости');
        expect(res.text).toContain('MyBlog');
      });
  });

  it('/user/:id (GET) renders shell without server-side user lookup', () => {
    return request(app.getHttpServer())
      .get('/user/999999999')
      .expect(200)
      .expect((res) => {
        expect(res.text).toContain('Профиль');
        expect(res.text).toContain('MyBlog');
      });
  });

  it('/user/:id/settings (GET) renders settings shell', () => {
    return request(app.getHttpServer())
      .get('/user/1/settings')
      .expect(200)
      .expect((res) => {
        expect(res.text).toContain('Настройки');
        expect(res.text).toContain('MyBlog');
      });
  });
});
