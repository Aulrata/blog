import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { MVC_PAGE_KEY } from '../metadata/metadata-keys';

@Injectable()
export class ElapsedTimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ElapsedTimeInterceptor.name);

  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = process.hrtime.bigint();
    return next.handle().pipe(
      map((data: unknown) => {
        const ms = this.elapsedMs(started);
        const res = this.getResponse(context);
        if (res && !res.headersSent) {
          res.setHeader('X-Elapsed-Time', ms.toFixed(2));
        }
        this.logger.debug(`${this.describe(context)} ${ms.toFixed(2)}мс`);

        const isMvcPage = this.reflector.getAllAndOverride<boolean>(MVC_PAGE_KEY, [
          context.getHandler(),
          context.getClass(),
        ]);
        if (
          isMvcPage &&
          data !== null &&
          typeof data === 'object' &&
          !Buffer.isBuffer(data) &&
          !(data instanceof Map)
        ) {
          return { ...(data as Record<string, unknown>), serverElapsedMs: ms };
        }
        return data;
      }),
    );
  }

  private describe(context: ExecutionContext): string {
    const t = context.getType<string>();
    if (t === 'http') {
      const r = context.switchToHttp().getRequest<{
        method?: string;
        route?: { path?: string };
        url?: string;
      }>();
      return `${r.method ?? '?'} ${r.route?.path ?? r.url ?? '?'}`;
    }
    if (t === 'graphql') {
      const info = GqlExecutionContext.create(context).getInfo();
      return `gql ${info.parentType.name}.${info.fieldName}`;
    }
    return String(t);
  }

  private getResponse(context: ExecutionContext): Response | undefined {
    try {
      if (String(context.getType()) === 'graphql') {
        return GqlExecutionContext.create(context).getContext<{ res?: Response }>().res;
      }
      return context.switchToHttp().getResponse<Response>();
    } catch {
      return undefined;
    }
  }

  private elapsedMs(started: bigint): number {
    const elapsedNs = process.hrtime.bigint() - started;
    return Number(elapsedNs) / 1_000_000;
  }
}
