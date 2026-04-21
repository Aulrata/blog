import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthApiController } from './auth-api.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [UsersModule],
  controllers: [AuthApiController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
