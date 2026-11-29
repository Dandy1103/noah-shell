import { isDevMode } from '@angular/core';
import { NavigationEnd, RouteConfigLoadStart, type Router } from '@angular/router';

const reloadUrl = 'http://127.0.0.1:4390';

export function watchRemoteRebuild(router: Router): void {
  if (!isDevMode()) return;

  const loaded = new Set([activeRoute()]);
  const outdated = new Set<string>();
  router.events.subscribe((event) => {
    if (event instanceof RouteConfigLoadStart && event.route.path) loaded.add(event.route.path);
    if (!(event instanceof NavigationEnd)) return;
    const app = activeRoute();
    loaded.add(app);
    if (outdated.has(app)) location.reload();
  });

  void listen((data) => {
    if (data === 'rebuild') {
      location.reload();
      return;
    }

    try {
      const { app, rebuiltAt } = JSON.parse(data) as { app?: string; rebuiltAt?: number };
      // A relay can replay a rebuild that a full page load already picked up.
      if (!app || typeof rebuiltAt !== 'number' || rebuiltAt < performance.timeOrigin) return;
      if (activeRoute() === app) location.reload();
      else if (loaded.has(app)) outdated.add(app);
    } catch {
      // Ignore malformed notifications from other local launchers.
    }
  });
}

function activeRoute(): string {
  return location.pathname.split('/')[1];
}

async function listen(onReload: (data: string) => void): Promise<void> {
  const reconnect = () => window.setTimeout(() => void listen(onReload), 2000);
  const ready = await fetch(`${reloadUrl}/health`, { cache: 'no-store' }).then((response) => response.ok).catch(() => false);
  if (!ready) {
    reconnect();
    return;
  }
  const source = new EventSource(`${reloadUrl}/events`);
  source.addEventListener('reload', (event: MessageEvent<string>) => onReload(event.data));
  source.onerror = () => {
    source.close();
    reconnect();
  };
}
