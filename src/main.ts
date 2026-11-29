import { initFederation } from '@angular-architects/native-federation';

// Initialize only the host's shared dependencies. Remote entries are loaded
// by the route that needs them, so starting one app does not probe every
// stopped remote in the workspace.
initFederation()
  .catch(err => console.error(err))
  .then(_ => import('./bootstrap'))
  .catch(err => console.error(err));
