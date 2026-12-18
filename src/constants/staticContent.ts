import { LegalDocument } from '../types/edgeStates';

export const ABOUT_CONTENT = {
  version: '1.0.10',
  tagline: 'Live radio from around the world.',
  mission:
    'Tunofy brings live radio stations from around the world to your phone and browser. Browse by country, language or genre, save the stations you like, and keep listening with the screen off.',
  stationSource:
    'Station listings come from Radio Browser (radio-browser.info), a free community directory. Every station is streamed directly from its own broadcaster.',
};

export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  lastUpdated: 'December 17, 2026',
  sections: [
    {
      title: '1. No account',
      content:
        'Tunofy has no accounts, no sign-in and no password. We do not run a server that stores information about you.',
    },
    {
      title: '2. What stays on your device',
      content:
        "The details you enter when you first open the app (your name, country, language and favourite genres), your favorite stations, your listening history and your theme choice are saved only in the app's own storage on your phone. They are never sent to us or to anyone else. Deleting the app deletes them. On the Tunofy website (including when it is added to your Home Screen), the same information is saved only in your browser's storage on that device; clearing the website's data or removing it from your Home Screen deletes it.",
    },
    {
      title: '3. What leaves your device',
      content:
        "To list stations, the app asks Radio Browser (radio-browser.info), a public station directory, for stations by country, language, genre or search text, and tells it when a station is played so its popularity lists stay accurate. To play a station, the app connects directly to that station's own stream. Like any internet connection, these requests reveal your IP address to the directory and to the station. The Tunofy website's files, and the list of stations we add ourselves, are delivered by our hosting provider, Netlify, which also sees your IP address when the website or that list loads. Your name is never included.",
    },
    {
      title: '4. Permissions',
      content:
        'Tunofy needs internet access, and permission to keep playing audio while the screen is off. On Android 13 and later it also asks to show notifications; this is used only to show the player controls (station name, play and pause) in the notification panel and on the lock screen. Tunofy sends no other notifications. It does not use your microphone, camera, contacts, photos or location. The Tunofy website asks for no permissions.',
    },
    {
      title: '5. Changes',
      content:
        'If a later version of Tunofy collects anything more, this policy will be updated before that version is released.',
    },
  ],
};

export const TERMS_AND_CONDITIONS: LegalDocument = {
  title: 'Terms & Conditions',
  lastUpdated: 'November 15, 2026',
  sections: [
    {
      title: '1. Acceptance of Terms',
      content:
        'By using Tunofy, you agree to these Terms and to the laws that apply where you live.',
    },
    {
      title: '2. What Tunofy is',
      content:
        'Tunofy is a player for live radio stations that broadcasters make publicly available on the internet. Tunofy does not host, record, store or re-broadcast any station.',
    },
    {
      title: '3. Stations and their content',
      content:
        'Station listings come from Radio Browser, a community directory. Each station is the responsibility of its own broadcaster. We do not control what a station plays and cannot promise that a station will be available, accurate or uninterrupted.',
    },
    {
      title: '4. Use of the app',
      content:
        'Use the app for personal listening and for lawful purposes only. Do not use it to record or redistribute broadcasts.',
    },
    {
      title: '5. Data charges',
      content:
        'Streaming radio uses internet data. Any charges from your mobile or internet provider are yours.',
    },
  ],
};
