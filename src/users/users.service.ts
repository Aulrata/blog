import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<{ id: number; name: string } | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  }
}
