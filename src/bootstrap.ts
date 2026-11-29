import { bootstrapApplication } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { watchRemoteRebuild } from './dev-reload';

bootstrapApplication(AppComponent, appConfig)
  .then(({ injector }) => watchRemoteRebuild(injector.get(Router)))
  .catch((error: unknown) => console.error(error));
