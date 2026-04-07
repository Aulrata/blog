import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(200)
  async register(
    @Body()
    body: { name?: string; email?: string; password?: string },
    @Req() req: Request,
  ) {
    const user = await this.authService.register({
      name: body.name ?? '',
      email: body.email ?? '',
      password: body.password ?? '',
    });
    req.session.userId = user.id;
    return { ok: true, name: user.name };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body()
    body: { email?: string; password?: string },
    @Req() req: Request,
  ) {
    const user = await this.authService.login({
      email: body.email ?? '',
      password: body.password ?? '',
    });
    req.session.userId = user.id;
    return { ok: true, name: user.name };
  }

  @Post('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).send('Не удалось завершить сессию');
        return;
      }
      res.redirect(303, '/');
    });
  }
}
