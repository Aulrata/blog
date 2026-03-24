import { Injectable } from '@nestjs/common';

export type ActiveNav = 'home' | 'projects' | 'gallery' | 'about';

@Injectable()
export class PageViewService {
  buildView(
    title: string,
    activeNav: ActiveNav,
    loggedQuery: string | undefined,
    currentPath: string,
  ) {
    const isLoggedIn = loggedQuery === '1' || loggedQuery === 'true';
    const querySuffix = isLoggedIn ? '?logged=1' : '';
    return {
      title,
      activeNav,
      isLoggedIn,
      displayName: 'Роман',
      querySuffix,
      currentPath,
    };
  }
}
