const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

const shared = shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' });
const skip = [
  '@dandy1103/ui/document-preview',
  'rxjs/ajax',
  'rxjs/fetch',
  'rxjs/testing',
  'rxjs/webSocket',
];

module.exports = withNativeFederation({
  shared,
  skip,
});
