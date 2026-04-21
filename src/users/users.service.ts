import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

export type UserPublicCard = {
  id: number;
  name: string;
  createdAt: Date;
};

/** Полный профиль владельца (для GET/PATCH своего /api/users/:id) */
export type UserOwnerProfile = {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
};

export interface UsersPage {
  items: UserPublicCard[];
  total: number;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<{ id: number; name: string } | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  }

  async findPublicById(id: number): Promise<UserPublicCard | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, createdAt: true },
    });
  }

  async findOwnerById(id: number): Promise<UserOwnerProfile | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  }

  async getPage(page: number, limit: number): Promise<UsersPage> {
    const skip = (page - 1) * limit;
    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: { id: true, name: true, createdAt: true },
      }),
    ]);
    return { items, total };
  }

  async updateProfile(
    userId: number,
    input: {
      name?: string;
      newPassword?: string;
      currentPassword?: string;
    },
  ): Promise<UserOwnerProfile> {
    const nameTrimmed = input.name?.trim() ?? '';
    const hasName = input.name !== undefined && nameTrimmed.length > 0;
    const hasPassword =
      input.newPassword !== undefined && input.newPassword.length > 0;

    if (!hasName && !hasPassword) {
      throw new BadRequestException('Укажите новое имя или новый пароль');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    const data: { name?: string; password?: string } = {};

    if (hasName) {
      data.name = nameTrimmed;
    }

    if (hasPassword) {
      if (!input.currentPassword?.length) {
        throw new BadRequestException('Укажите текущий пароль');
      }
      const ok = await bcrypt.compare(input.currentPassword, user.password);
      if (!ok) {
        throw new UnauthorizedException('Неверный текущий пароль');
      }
      data.password = await bcrypt.hash(input.newPassword!, 10);
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Нет данных для обновления');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    const updated = await this.findOwnerById(userId);
    if (!updated) {
      throw new NotFoundException('Пользователь не найден');
    }
    return updated;
  }

  async remove(userId: number): Promise<void> {
    await this.prisma.user.delete({ where: { id: userId } });
  }
}
