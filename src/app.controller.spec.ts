import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { PageViewService } from './page-view.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [PageViewService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return main page view model', () => {
      expect(appController.getIndex()).toEqual(
        expect.objectContaining({
          title: 'Главная',
          activeNav: 'home',
          isLoggedIn: false,
        }),
      );
    });

    it('should treat logged=1 as signed in', () => {
      expect(appController.getIndex('1')).toEqual(
        expect.objectContaining({
          isLoggedIn: true,
          querySuffix: '?logged=1',
        }),
      );
    });
  });
});
