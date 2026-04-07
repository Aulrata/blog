import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

export function configureApp(app: NestExpressApplication): void {
  app.useStaticAssets(join(process.cwd(), 'public'));
  app.setBaseViewsDir(join(process.cwd(), 'src', 'views'));
  app.setViewEngine('ejs');
}
