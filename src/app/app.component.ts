import { Component, DestroyRef, HostListener, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, RouteConfigLoadStart, Router, RouterOutlet } from '@angular/router';
import { NoahLoadingMaskComponent } from '@dandy1103/ui';
import { NoahHeaderComponent } from './layout/header/header.component';
import type { NoahHeaderAction } from './layout/header/header.component';
import { NoahNavbarComponent } from './layout/navbar/navbar.component';
import type { NavCatalog, NavGroup } from './layout/navbar/nav-catalog';
import { NoahSidebarComponent } from './layout/sidebar/sidebar.component';
import type { NoahSidebarSection } from './layout/sidebar/sidebar.component';
import { OperationLoadingService } from '@dandy1103/common';
import { Subscription } from 'rxjs';
import { SHELL_APPS, appByRepo, appFromPath, remoteStylesForRoute } from './core/app-manifest';
import { CatalogStore } from './core/catalog.store';
import { ShellSessionStore } from './core/shell-session.store';
import { ProjectNavigationApiService, type ProjectNavigationItem } from './core/project-navigation-api.service';
import { signedIn } from './app.routes';
import { ToastComponent } from './toast/toast.component';
import { CatalogErrorComponent } from './shell/catalog-error/catalog-error.component';

@Component({
  selector: 'noah-root',
  standalone: true,
  imports: [RouterOutlet, NoahLoadingMaskComponent, NoahHeaderComponent, NoahNavbarComponent, NoahSidebarComponent, ToastComponent, CatalogErrorComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly catalogStore = inject(CatalogStore);
  private readonly sessionStore = inject(ShellSessionStore);
  private readonly projectNavigationApi = inject(ProjectNavigationApiService);
  private readonly subscription = new Subscription();
  private readonly operationLoading = inject(OperationLoadingService);
  private readonly abortController = new AbortController();
  readonly loading = this.operationLoading.create(this.abortController.signal);
  readonly remoteLoading = signal(false);
  private readonly pathname = signal(location.pathname);
  private readonly returnPath = signal(location.pathname + location.search);
  readonly ready = signal(false);
  readonly projectNavigation = signal<readonly ProjectNavigationItem[]>([]);
  private projectNavigationLoaded = false;
  private projectNavigationLoading = false;
  private readonly projectNavigationChanged = (event: Event): void => {
    if (!(event instanceof CustomEvent) || !Array.isArray(event.detail)) {
      void this.loadProjectNavigation(true);
      return;
    }
    const projects = event.detail.filter(isProjectNavigationItem);
    this.projectNavigation.set(sortProjectNavigation(projects));
    this.projectNavigationLoaded = true;
  };

  readonly activeApp = computed(() => appFromPath(this.pathname()));
  readonly catalog = this.catalogStore.catalog;
  readonly catalogStatus = this.catalogStore.status;
  readonly userName = this.sessionStore.userName;
  readonly navGroups = computed(() => buildNavbar(this.catalog()));
  readonly sidebar = computed(() => {
    const app = this.activeApp();
    if (app.layout !== 'sidebar') return [];
    return app.repo === 'noah-project'
      ? buildProjectSidebar(this.projectNavigation(), this.pathname())
      : buildSidebar(this.catalog(), app.repo);
  });
  readonly currentLabel = computed(() => {
    const app = this.activeApp();
    return this.catalog()?.systems.find((system) => system.repo === app.repo)?.name?.trim() || app.label;
  });
  readonly headerActions = computed((): NoahHeaderAction[] => {
    const query = new URLSearchParams({ next: this.returnPath() }).toString();
    return [
      { label: '個人資料', href: '/portal/profile' },
      { label: '我的權限', href: '/portal/permissions' },
      { label: '變更密碼', href: `/auth/change-password?${query}` },
      { label: '登出', href: `/auth/logout?${query}`, method: 'post' },
    ];
  });

  constructor() {
    window.addEventListener('noah-project-navigation-changed', this.projectNavigationChanged);
    inject(DestroyRef).onDestroy(() => {
      this.abortController.abort();
      window.removeEventListener('noah-project-navigation-changed', this.projectNavigationChanged);
    });
    void this.open();
    effect((onCleanup) => {
      const route = this.activeApp().route;
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = remoteStylesForRoute(route);
      stylesheet.dataset['noahRemoteStyles'] = route;
      document.head.append(stylesheet);
      onCleanup(() => stylesheet.remove());
    });
    this.subscription.add(
      this.router.events.subscribe((event) => {
        if (event instanceof RouteConfigLoadStart) this.remoteLoading.set(true);
        if (event instanceof NavigationCancel || event instanceof NavigationError) this.remoteLoading.set(false);
        if (event instanceof NavigationEnd) {
          this.remoteLoading.set(false);
          const url = new URL(event.urlAfterRedirects, location.origin);
          this.pathname.set(url.pathname);
          this.returnPath.set(url.pathname + url.search);
          if (this.activeApp().repo === 'noah-project') void this.loadProjectNavigation();
        }
      }),
    );
  }

  private async open(): Promise<void> {
    const hasCatalog = this.catalogStore.hasCatalog();
    await this.loading.run(async () => {
      if (!await signedIn()) return;
      await this.sessionStore.refresh();
      if (!hasCatalog) await this.catalogStore.refresh();
      this.ready.set(true);
    });
    if (this.ready() && this.activeApp().repo === 'noah-project') void this.loadProjectNavigation();
    if (this.ready() && hasCatalog) void this.catalogStore.refresh();
  }

  private async loadProjectNavigation(force = false): Promise<void> {
    if (force) this.projectNavigationLoaded = false;
    if (this.projectNavigationLoaded || this.projectNavigationLoading) return;
    this.projectNavigationLoading = true;
    try {
      const projects = await this.projectNavigationApi.loadProjectNavigation();
      this.projectNavigation.set(sortProjectNavigation(projects.filter((project) => project.status === 'ACTIVE')));
      this.projectNavigationLoaded = true;
    } catch {
      // Keep the in-memory demo projects available when the navigation API cannot be reached.
    } finally {
      this.projectNavigationLoading = false;
    }
  }

  async retryCatalog(): Promise<void> {
    await this.catalogStore.refresh();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  keepShellNavigation(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    const anchor = target instanceof Element ? target.closest('a[href]') : null;
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute('download')) return;

    const destination = new URL(anchor.href, location.href);
    if (destination.origin !== location.origin) return;
    const route = destination.pathname.replace(/^\/+/, '').split('/')[0];
    if (!SHELL_APPS.some((app) => app.route === route)) return;

    event.preventDefault();
    void this.router.navigateByUrl(`${destination.pathname}${destination.search}${destination.hash}`);
  }
}

function buildNavbar(catalog: NavCatalog | null): NavGroup[] {
  if (!catalog) return [];
  const online = new Map(catalog.systems.map((system) => [system.repo, system.online]));
  return catalog.groups.map((group) => ({
    label: catalog.systems.find((system) => system.repo === group.app)?.name?.trim() || group.label,
    sections: group.sections.map((section) => ({
      title: section.title,
      links: section.links.map((link) => ({
        label: link.label,
        href: link.app && online.get(link.app) === true ? shellHref(link.app, link.path) : null,
      })),
    })),
  }));
}

function buildSidebar(catalog: NavCatalog | null, repo: string): NoahSidebarSection[] {
  const group = catalog?.groups.find((item) => item.app === repo);
  if (!group) return [];
  return group.sections.map((section) => ({
    title: section.title,
    links: section.links
      .filter((link) => link.app === repo)
      .map((link) => ({ label: link.label, path: shellHref(repo, link.path) ?? '/' })),
  }));
}

function buildProjectSidebar(
  projects: readonly ProjectNavigationItem[],
  currentPath: string,
): NoahSidebarSection[] {
  const boardMatch = currentPath.match(/^\/project\/projects\/([^/]+)\/board$/);
  const currentSlug = boardMatch ? decodeURIComponent(boardMatch[1]) : '';
  const historicalBoard = !!currentSlug && !projects.some((project) => project.slug === currentSlug)
    ? [currentPath]
    : [];
  return [
    {
      title: '工作',
      links: [
        { label: '總覽', path: '/project/overview', exact: true },
        { label: '我的專案', path: '/project/my-projects', exact: true, activeWhen: historicalBoard },
        { label: '我的工作單', path: '/project/my-tasks', exact: true },
      ],
    },
    {
      title: '專案',
      scrollable: true,
      links: projects.map((project) => ({
        label: project.name,
        path: `/project/projects/${encodeURIComponent(project.slug)}/board`,
        exact: true,
      })),
    },
    {
      title: '資源',
      links: [{ label: '人力總覽', path: '/project/resources', exact: true }],
    },
  ];
}

function sortProjectNavigation(projects: readonly ProjectNavigationItem[]): ProjectNavigationItem[] {
  return [...projects].sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
}

function isProjectNavigationItem(value: unknown): value is ProjectNavigationItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<ProjectNavigationItem>;
  return typeof item.id === 'string'
    && typeof item.slug === 'string'
    && typeof item.name === 'string'
    && typeof item.isPinned === 'boolean'
    && item.status === 'ACTIVE';
}

function shellHref(repo: string, path: string): string | null {
  const app = appByRepo(repo);
  if (!app) return null;
  const suffix = path.replace(/^\/+/, '');
  return suffix ? `/${app.route}/${suffix}` : `/${app.route}`;
}
