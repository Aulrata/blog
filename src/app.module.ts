import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { PageViewService } from './page-view.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [AppController],
  providers: [PageViewService],
})
export class AppModule {}
