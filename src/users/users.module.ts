import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UsersApiController } from './users-api.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UserController, UsersApiController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
