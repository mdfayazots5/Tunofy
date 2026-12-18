/**
 * Words on the website's landing page (owner, 2026-12-18). Every claim here must stay true
 * of the app as it is: no numbers that are not real, no features that do not exist.
 */
export const LANDING_CONTENT = {
  eyebrow: 'Free live radio',
  title: 'Live radio from around the world.',
  intro:
    'Tens of thousands of FM and internet stations in one place, with the ones from your country and in your language first. No account, no sign-up.',
  primaryAction: 'Start listening',
  headerAction: 'Open Tunofy',
  privacyNote: 'Your details stay on this device. Nothing to sign up for.',
  featuresTitle: 'Everything you need to listen',
  features: [
    {
      key: 'local',
      title: 'Your country and language first',
      text: "Home opens with the stations popular where you are, your region's stations and stations in your language.",
    },
    {
      key: 'search',
      title: 'Search every way',
      text: 'Find stations by name, genre, language or country, or keep to HD stations of 128 kbps and up.',
    },
    {
      key: 'favorites',
      title: 'Favorites and history',
      text: 'Save the stations you like and find the ones you played, by day.',
    },
    {
      key: 'player',
      title: 'Made for listening',
      text: 'Play and pause from the lock screen, switch stations with next and previous, and set a sleep timer.',
    },
    {
      key: 'devices',
      title: 'Phone, tablet and computer',
      text: 'The same app adapts to every screen, and installs on your Home Screen like any other app.',
    },
    {
      key: 'private',
      title: 'Private by design',
      text: 'No account and no password. Your details, favorites and history are saved only on your device.',
    },
  ],
  stepsTitle: 'Start in a minute',
  steps: [
    {
      title: 'Tell us your country and language',
      text: 'Just so the right stations come first. It stays on your device.',
    },
    { title: 'Pick a station', text: 'Tap any station to play it live.' },
    { title: 'Keep the ones you like', text: 'Tap the heart to find a station again.' },
  ],
  buildTitle: 'How it is built',
  buildIntro:
    'One codebase runs the Android app, the iPhone app and this website, so every device gets the same features.',
  buildFacts: [
    { title: 'React Native and Expo', text: 'One TypeScript app for Android, iPhone and the web.' },
    {
      title: 'Open station directory',
      text: 'Stations come live from Radio Browser, a free public directory with no keys.',
    },
    {
      title: 'No server, no accounts',
      text: 'Nothing about the listener is stored anywhere but their own device.',
    },
    {
      title: 'Real playback',
      text: 'Background audio, lock-screen and notification controls, and a sleep timer.',
    },
  ],
  installTitle: 'Add Tunofy to your Home Screen',
  installSteps: [
    { platform: 'iPhone and iPad', text: 'In Safari, tap Share, then "Add to Home Screen".' },
    { platform: 'Android', text: 'In Chrome, open the menu, then "Add to Home screen".' },
  ],
  source:
    'Station listings come from Radio Browser (radio-browser.info), a free community directory. Every station is streamed directly from its own broadcaster.',
} as const;
