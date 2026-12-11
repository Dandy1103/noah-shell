import { loadRemoteModule } from '@angular-architects/native-federation';
import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';
import { catchError, from, map, of, timeout } from 'rxjs';
import { createSessionCheck } from '@dandy1103/common';
import { RemoteErrorComponent } from './shell/remote-error.component';
import { remoteEntryForRoute } from './core/app-manifest';

export const signedIn = createSessionCheck({ reuseResult: true, redirectOnNetworkError: true });

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'portal' },
  remote('portal'),
  remote('hrm'),
  remote('notice'),
  remote('notify'),
  remote('docs'),
  remote('calendar'),
  remote('account'),
  remote('apps'),
  remote('crm'),
  remote('erp'),
  remote('itsm'),
  remote('lms'),
  remote('approval'),
  remote('affairs'),
  remote('payroll'),
  remote('project'),
  { path: '**', redirectTo: 'portal' },
];

interface RemoteRouteModule {
  remoteRoutes: Routes;
}

const remoteLoadTimeoutMs = 15_000;

function remote(path: string): Routes[number] {
  return {
    path,
    canActivate: [signedIn],
    loadChildren: () => from(loadRemoteModule<RemoteRouteModule>({
      remoteEntry: remoteEntryForRoute(path),
      exposedModule: './routes',
    })).pipe(
      timeout(path === 'notice' && isDevMode() ? 180_000 + remoteLoadTimeoutMs : remoteLoadTimeoutMs),
      map((module) => module.remoteRoutes),
      catchError(() => of<Routes>([{ path: '**', component: RemoteErrorComponent, data: { app: `noah-${path}` } }])),
    ),
  };
}
