import { Routes } from '@angular/router';
import { createSessionCheck } from '@dandy1103/common';

export const signedIn = createSessionCheck({ reuseResult: true, redirectOnNetworkError: true });
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'hrm' },
  {
    path: 'hrm',
    canActivate: [signedIn],
    loadChildren: () => import('../local-hrm/app/app.routes').then(module => module.remoteRoutes),
  },
];
