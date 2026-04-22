import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { createHash } from 'crypto';
import type { Request } from 'express';
import { Observable, of } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import type { HttpCacheProfileOptions } from '../decorators/http-cache-profile.decorator';
import { HTTP_CACHE_PROFILE_KEY } from '../metadata/metadata-keys';

@Injectable()
export class EtagInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const req = context.switchToHttp().getRequest<Request>();
    const profile = this.reflector.getAllAndOverride<HttpCacheProfileOptions | undefined>(
      HTTP_CACHE_PROFILE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!profile || req.method !== 'GET') {
      return next.handle();
    }

    return next.handle().pipe(
      mergeMap((body) => {
        const etag = this.computeEtag(body);
        const ifNoneMatch = req.headers['if-none-match'];
        const useEtag = profile.etag !== false;
        if (useEtag && ifNoneMatch && ifNoneMatch === etag) {
          throw new HttpException('', HttpStatus.NOT_MODIFIED);
        }
        const res = context.switchToHttp().getResponse<{ setHeader(n: string, v: string): void }>();
        if (useEtag) {
          res.setHeader('ETag', etag);
        }
        const parts: string[] = [];
        parts.push(profile.public !== false ? 'public' : 'private');
        parts.push(`max-age=${profile.maxAge}`);
        res.setHeader('Cache-Control', parts.join(', '));
        return of(body);
      }),
    );
  }

  private computeEtag(body: unknown): string {
    const serialized =
      body === undefined || body === null
        ? ''
        : typeof body === 'string' || typeof body === 'number' || typeof body === 'boolean'
          ? String(body)
          : JSON.stringify(body);
    const digest = createHash('sha1').update(serialized).digest('base64url').slice(0, 22);
    return `"${digest}"`;
  }
}
