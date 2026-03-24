import { Controller, Get, Query, Render, Redirect } from '@nestjs/common';
import { PageViewService } from './page-view.service';
import { PROJECTS } from './data/projects';

@Controller()
export class AppController {
  constructor(private readonly pageView: PageViewService) {}

  @Get()
  @Render('index')
  getIndex(@Query('logged') logged?: string) {
    return this.pageView.buildView('Главная', 'home', logged, '/');
  }

  @Get('about')
  @Render('about')
  getAbout(@Query('logged') logged?: string) {
    return this.pageView.buildView('Обо мне', 'about', logged, '/about');
  }

  @Get('projects')
  @Render('projects')
  getProjects(@Query('logged') logged?: string) {
    return {
      ...this.pageView.buildView('Проекты', 'projects', logged, '/projects'),
      projects: PROJECTS,
    };
  }

  @Get('gallery')
  @Render('gallery')
  getGallery(@Query('logged') logged?: string) {
    return this.pageView.buildView('Галерея', 'gallery', logged, '/gallery');
  }

  @Get('galery')
  @Redirect('/gallery', 302)
  redirectOldGallerySpelling() {}
}
