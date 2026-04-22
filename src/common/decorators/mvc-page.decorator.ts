import { SetMetadata } from '@nestjs/common';
import { MVC_PAGE_KEY } from '../metadata/metadata-keys';

/** Помечает MVC-страницу (@Render): в шаблон передаётся serverElapsedMs рядом с X-Elapsed-Time. */
export const MvcPage = () => SetMetadata(MVC_PAGE_KEY, true);
