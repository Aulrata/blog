import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ id: number; name: string }> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;
    if (!name || !email || password.length < 6) {
      throw new BadRequestException(
        'Заполните имя, email и пароль (минимум 6 символов)',
      );
    }
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('Пользователь с таким email уже зарегистрирован');
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: { name, email, password: hash },
      select: { id: true, name: true },
    });
    return user;
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ id: number; name: string }> {
    const email = input.email.trim().toLowerCase();
    const password = input.password;
    if (!email || !password) {
      throw new UnauthorizedException('Укажите email и пароль');
    }
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    return { id: user.id, name: user.name };
  }
}
