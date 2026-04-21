import type { Request } from 'express';
import { UnauthorizedException } from '@nestjs/common';

export type GqlContext = {
  req: Request;
};

export function optionalSessionUserId(ctx: GqlContext): number | null {
  const id = ctx.req.session?.userId;
  return typeof id === 'number' ? id : null;
}

export function requireSessionUserId(ctx: GqlContext): number {
  const id = optionalSessionUserId(ctx);
  if (id == null) {
    throw new UnauthorizedException('Сначала войдите в аккаунт');
  }
  return id;
}
