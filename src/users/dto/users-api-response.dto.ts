import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserOkResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;
}

export class UserPublicCardDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Roman' })
  name!: string;

  @ApiProperty({ example: '2025-01-01T12:00:00.000Z' })
  createdAt!: Date;
}

/** Ответ GET /api/users/:id: без email — чужой профиль; с email — свой при активной сессии */
export class UserProfileViewDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Roman' })
  name!: string;

  @ApiProperty({ example: '2025-01-01T12:00:00.000Z' })
  createdAt!: Date;

  @ApiPropertyOptional({
    example: 'user@example.com',
    description: 'Только если id совпадает с пользователем в сессии',
  })
  email?: string;
}

export class UsersPageResponseDto {
  @ApiProperty({ type: [UserPublicCardDto] })
  items!: UserPublicCardDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}
