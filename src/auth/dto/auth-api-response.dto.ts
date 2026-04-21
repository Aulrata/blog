import { ApiProperty } from '@nestjs/swagger';

export class AuthSuccessResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;

  @ApiProperty({ example: 'Roman' })
  name!: string;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;
}

export class AuthMeResponseDto {
  @ApiProperty({ example: true })
  authenticated!: boolean;

  @ApiProperty({ example: 1, nullable: true })
  id!: number | null;

  @ApiProperty({ example: 'Roman', nullable: true })
  name!: string | null;
}
