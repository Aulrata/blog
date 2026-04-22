import { SetMetadata } from '@nestjs/common';
import { HTTP_CACHE_PROFILE_KEY } from '../metadata/metadata-keys';

export type HttpCacheProfileOptions = {
  /** max-age в секундах для заголовка Cache-Control */
  maxAge: number;
  /** по умолчанию public */
  public?: boolean;
  /** по умолчанию true — ETag и ответ 304 при If-None-Match */
  etag?: boolean;
};

/** Клиентское кэширование (Cache-Control) + ETag через глобальный EtagInterceptor. */
export const HttpCacheProfile = (options: HttpCacheProfileOptions) =>
  SetMetadata(HTTP_CACHE_PROFILE_KEY, options);
