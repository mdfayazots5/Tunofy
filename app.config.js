// Expo reads app.json first and passes it here as `config`; app.json stays the source of truth.
//
// APP_VARIANT=development builds the "Tunofy Dev" test app: a separate app ID, so it installs
// next to the real Tunofy on the same phone (different signing key, no conflict, no shared
// data) and loads its code live from the PC (see scripts/dev-android.ps1).
// Without APP_VARIANT, the config is exactly app.json: release builds are unchanged.
const IS_DEV = process.env.APP_VARIANT === 'development';

module.exports = ({ config }) => {
  if (!IS_DEV) return config;
  return {
    ...config,
    name: 'Tunofy Dev',
    android: { ...config.android, package: 'com.tunofy.app.dev' },
    ios: { ...config.ios, bundleIdentifier: 'com.tunofy.app.dev' },
  };
};
