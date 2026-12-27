# Tunofy — Project Overview & Canonical Flow

> **This file is the single source of truth for what Tunofy is and how it behaves.**
> Read it before implementing or clarifying any flow, navigation, access or scope
> question. If the code and this file disagree, **fix the code to match this file, or
> update this file deliberately — never let them silently diverge.**

_Last confirmed with the product owner: 2026-12-27 (scope = **radio only**, **Android and
iPhone app plus an installable website for iPhone**, stations from the **Radio Browser API**, **no login in version 1**,
favorites and history **saved on the device**, **first-launch details form**, **no Alerts
tab**, **no Feedback or Contact screens**)._

---

## 1. What Tunofy is

Tunofy is a **mobile app for listening to live radio stations** (FM and internet radio).
People browse stations by genre, country and language, search, play a live stream, save
favorites and see what they listened to recently.

**Locked decisions (owner, 2026-11-15):**

| Decision | Value |
| --- | --- |
| Scope | **Radio only.** No songs, albums, artists, playlists, queue or downloads. |
| Platform | **Android and iPhone app**, built with Expo / React Native, **plus the same app as an installable website** (owner, 2026-12-17) so iPhone users can add it to the Home Screen without the App Store. See §3 "Website". |
| Station source | **Radio Browser API** (free, public, no key): https://www.radio-browser.info |
| Login | **None for listeners in version 1.** No accounts, no register, no password screens. The one exception is the owner's hidden **Admin** screen (owner, 2026-12-18; see §4 "Admin"), whose password is checked by Tunofy's only server piece. |
| First-launch details | The first time the app opens it asks for the user's **name, country, language** (required) and **favourite genres** (optional), and keeps them **in the app's own storage on that phone**. It is not an account. |
| Alerts tab | **Removed.** No notifications in version 1. |
| Feedback and Contact | **Removed.** |
| Favorites and history | **Saved on the device** for everyone. They do not sync between phones. |
| Web | **The website is the same Expo app** built for the browser (`npm run build:web`), hosted on **Netlify** (owner, 2026-12-17). It plays **HTTPS stations only**. The old Vite preview from Google AI Studio stays removed. |

Anything outside this scope needs the owner's sign-off before any code is written.

---

## 2. App flow

```
Splash  (startup check)
   │
   ▼
Onboarding  (first launch only — `onboardingSeen`)
   │
   ▼
Your details  (first launch only — required before entering the app)
   │
   ▼
Main app (3 tabs: Home, Search, Favorites; Profile opens from the Home header avatar)
```

There is **no login in version 1**. Everyone uses the app the same way: browse, search,
play, save favorites and see recent listening, all without an account.

### First-launch details

- Shown once, after onboarding. The app cannot be entered until the required fields are
  filled in. There is no "skip".
- The details are saved **only on the phone**. Nothing is sent anywhere, there is no
  password, and deleting the app deletes them.
- They can be changed later from **Profile → Your details**.
- Fields:

| Field | Required | Used for |
| --- | --- | --- |
| Name | Yes | Greeting on Home and the Profile card |
| Country | Yes | "Popular in <country>" on Home and the featured carousel |
| Language | Yes | "In <language>" on Home |
| Favourite genres | No | "Because you like <genre>" on Home (uses the first one chosen) |

  The country and language lists come from the station directory, so they only offer
  values that really have stations. Email, mobile number and photo are **not** collected:
  with no backend they have no use, and collecting them would add privacy obligations.
  Adding a field needs the owner's approval.

### App-wide states (shown over everything)

| State | Trigger | Screen |
| --- | --- | --- |
| No internet | The phone reports it is offline | `OfflineBanner` under the header (owner, 2026-12-05). The app stays usable (favorites, history, profile); playing shows "No internet" at once instead of waiting for the stream timeout |
| Saved data could not be loaded | A storage read or JSON hydration fails | Startup error with **Try Again**. Existing saved data is preserved; the app waits for recovery before routing. |

There is no maintenance or forced-update screen: nothing could trigger one without a backend.

---

## 3. Tabs and screens

| Tab | Screens |
| --- | --- |
| **Home** | Home (no search bar — the Search tab is one tap away): featured carousel (trending in the user's country), Recently Played, Popular in <country>, Hyderabad & Telangana (India only), Popular in Hindi (India, when the listener's language is not Hindi; owner, 2026-12-18), HD Stations, In <language>, Because You Like <genre> and Trending Worldwide. Stations to play only: browsing by genre, language and country lives in the Search tab (owner, 2026-12-05). Every row lists the directory's stations first and the hand-added ones after them (owner, 2026-12-18; see "Order of stations") |
| **Search** | Search (by station name, with genre / language / country / quality / sort filters), a "Browse all" grid of colour tiles (HD, Trending, Languages, Countries and every genre), Explore Genres, Explore Languages, Explore Countries. Filters and the typed text reset whenever the user leaves the Search tab. Recent searches are **not** kept (owner, 2026-11-15). |
| **Favorites** | Favorites (sort by name, recently added, most played) |
| Profile (no tab; owner 2026-12-05) | Opened from the avatar in Home's header, with a Back button. Profile, Your details (edit), Settings (**text size**, theme), **Offline FM** (phone app only), Listening History, About, Privacy, Terms |

Reachable from any tab: **Station List** (every "view all" and every genre, language or
country), **Station Details** and the **Full Player**. Station List and Station Details
open *inside* the current tab, so the **tab bar and Mini Player stay on screen** (owner,
2026-11-15). The **Full Player** is a sheet over the app: pull it down, or tap the arrow, to
put it away. A **Mini Player** sits above the tab bar whenever a station is loaded; it has
one button, play or pause.

### Look and feel (owner, 2026-11-15)

- The header, tab bar, mini player, search bars and round buttons are **glass**. Content
  scrolls behind the header and the floating tab bar.
- iPhone on iOS 26 or later gets Apple's real **Liquid Glass** (`expo-glass-effect`). Older
  iPhones and Android 12+ get a real blur; older Android gets a near-solid fill.
- All of it goes through one component, `src/components/common/GlassSurface.tsx`, and
  screens are framed by `src/components/layout/GlassScreen.tsx`.

Search filters for genre, language, country, quality or sort can show results without
typing a station name. Station-list pagination tracks directory offsets separately
from the curated station shown on the first page.

### Website (owner, 2026-12-17)

- **Why:** an iPhone cannot install the APK, and the App Store or TestFlight needs a paid
  Apple developer account. The website, added to the Home Screen (Safari: Share → Add to
  Home Screen; Chrome on recent iOS: Share → Add to Home Screen), opens full screen with
  the Tunofy icon, like an app.
- **Same app, same flow.** It is the Expo app built for the browser (`react-native-web`),
  so onboarding, details, tabs, player and settings are identical. Android users keep using
  the APK.
- **HTTPS stations only.** Browsers refuse `http://` audio on an HTTPS page, so the website
  asks the directory for HTTPS streams only and hides any station without one. The phone
  app still plays both. A relay server would fix it, but there is no backend in version 1.
- **Saved data** (details, favorites, history, settings) stays in that browser's storage on
  that device. It does not sync with the phone app.
- **"Remember on this device", not a login** (owner, 2026-12-17). Asked whether the website
  should keep a sign-in token, the owner chose *no accounts*: once the details are filled
  in, the website never asks again on that device. At startup it asks the browser for
  persistent storage (`keepSavedDataOnDevice()`), because Safari may otherwise clear a
  website's data after 7 days without a visit; a Home Screen app is exempt. Safari and the
  Home Screen app keep **separate** data on iPhone. Real accounts would need a backend and
  stay out of version 1.
- **Landing page** (owner, 2026-12-18): new visitors in a browser first see a page about
  Tunofy: what it does, its features, how to start, how it is built (for clients and
  recruiters), how to add it to the Home Screen, and the Privacy Policy and Terms. The
  button at the top right says **"Open Tunofy"**, not "Sign in": there are still no
  accounts (owner chose this, 2026-12-18). It leads to the welcome slides and the details
  form. Anyone whose details are already saved on the device goes straight to Home and never
  sees it, and the Home Screen app opens straight in. The page also has its own address,
  **/welcome**, and a button in About Tunofy, so it can be shown to someone at any time.
  Its text is in `src/constants/landingContent.ts` and must stay true of the app.
- **Install banner** (owner, 2026-12-17; made compact after the UI audit the same day): in
  iPhone/iPad Safari, when not opened from the Home Screen and **once a station has been
  played**, Home shows a one-line "Add Tunofy to your Home Screen" banner. "How?" opens the
  steps in place (Share → Add to Home Screen; the Home Screen app keeps its own data).
  Closing it is remembered on the device (`installHintDismissed`). Never shown in the
  phone app or on Android/desktop.
- **Web addresses and shareable links** (owner, 2026-12-17): every screen of the website has
  its own address (`src/navigation/linking.ts`), so the browser's Back button, a refresh and
  bookmarks work. A station's page is `https://tunofy.netlify.app/station/<id>`; **Share**
  (app and website) sends that link, which opens the station on any phone or computer. A
  link opened on a first visit opens after the intro and details. The Full Player, splash
  and first-launch screens have no address. The phone app has no web addresses.
- **"Tap to play"** (2026-12-17): when the browser refuses to start sound that the person did
  not tap for, the player says so at once and shows a **Tap to play** button, instead of
  leaving the spinner turning until the retries run out.
- **Offline FM is hidden on the website** (owner, 2026-12-17): iPhones and computers have no
  FM receiver, so the guide is shown in the phone app only.
- **Opens offline** (owner, 2026-12-17): `public/sw.js` caches only Tunofy's own files
  (pages network-first, hashed app files cache-first), so the installed app opens without
  internet and shows the offline banner, favorites and history. Streams and the station
  directory are never cached.
- **Player:** one station at a time (the browser would otherwise pre-download the next
  live stream). Lock-screen play/pause, next and previous use the browser's media
  controls. iOS may pause audio when a Home Screen web app has been in the background for
  a long time; that is an iOS limit.
- **Media notification** (checked 2026-12-18 from the owner's Android screenshot): the
  notification shows no seek bar and no time (live radio has neither; it used to show a
  made-up "00:00 / 04:00"). Some stations' servers claim a fixed length (one sends "2 GB",
  which Edge on Android showed as a 37-hour track with a working scrub bar and ⏪ ⏩; owner's
  screenshot, 2026-12-18): the browser is now told every station is **live** (an endless
  length), and any seek the browser makes on its own is sent straight back, so the station
  stays live whatever the notification offers. Play, pause, stop, next and previous there go through the app.
  Pausing keeps the station loaded, so the notification stays with a Play button that
  reconnects to the live stream; Stop ends playback and closes the mini player. Genres
  drop a leading "#" some stations put on their tags ("#freefm" → "Freefm").
- **No notification permission** and no other permissions on the website.
- **Hosting:** Netlify (`netlify.toml`): the website's files plus one function, the Admin
  stations list (§4 "Admin", owner, 2026-12-18). No keys in the code. The Privacy Policy
  names Netlify, which sees the IP address of visitors and of the phone app when it loads
  that list.
- **Code:** the only per-platform files are `src/services/platform.ts` / `platform.web.ts`
  and `src/components/common/glassSupport.ts` / `glassSupport.web.ts`. Screens and
  components never branch on the platform. PWA files live in `public/` (manifest, icons,
  HTML template with the iPhone Home Screen tags).

### Hyderabad & Telangana (owner, 2026-12-05)

- Listeners whose country is **India** get a **Hyderabad & Telangana** row on Home, after
  "Popular in India", with a "See all" list. It gathers directory stations filed under the
  state (Telangana), with Hyderabad/Secunderabad in the name, or with a city tag, from India
  only (`src/constants/regions.ts`), most voted first, and then the city's hand-added stations
  (Radio Mirchi Hyderabad and those added in Admin) after them (owner, 2026-12-18).
  Also stations with only "Telangana" in their name and no state (e.g. **Telangana FM**,
  added after the 2026-12-18 directory survey).
- **Directory survey, 2026-12-18:** the directory's part of the row lists 10 stations:
  Vividh Bharati 102.8 FM Hyderabad, FM Rainbow Hyderabad (two streams), VB Telugu
  Hyderabad, Akashvani Hyderabad, Akashvani Nizamabad, Akashvani Kothagudem, Telangana FM,
  Ravist Radio, and TORi Live Radio (phone app only: no HTTPS stream), then the hand-added
  Radio Mirchi Hyderabad and the city's Admin stations.
  Hindi has about 350 stations in the directory (about 290 with HTTPS), reached through
  "In Hindi" on Home for Hindi listeners, **"Popular in Hindi"** on Home for every other
  listener in India (owner, 2026-12-18; `INDIA_SHARED_LANGUAGE`), and Search → Languages →
  Hindi.
- A name search also matches the word as a **state** and as a **tag**, and a city or state
  word (e.g. "hyderabad") brings in its whole region on the first page. Other filters
  still apply.
- Red FM, Big FM and Radio City Hyderabad are **not** in the directory, and no stream
  published by the broadcasters themselves was found (2026-12-05, checked again
  2026-12-18); only third-party relays. They are not added to the public app unless the
  owner approves a specific, publicly offered stream.
- **Demo stations (owner, 2026-12-18).** For a private demo before asking broadcasters
  for permission, the owner chose to add third-party streams of Telugu and Hindi stations
  that are not in the directory. They are **never in the code** (the repository is
  public): they come from the build setting `EXPO_PUBLIC_DEMO_STATIONS`, set only in the
  Netlify site's environment variables (the site is behind a Netlify login since
  2026-12-18) and in an uncommitted `.env` for phone builds. The value is a JSON list:
  `[{"name": "…", "streamUrl": "https://…", "language": "Telugu", "city": "hyderabad",
  "frequency": "91.1"}]` (`genre`, `city`, `frequency`, `homepage` optional). They join
  search, language rows and the city's Home row like the hand-added station, are never
  labelled HD, and fail loudly when a stream stops. **Before the site is made public or
  the app goes to a store, the setting must be emptied** unless each broadcaster has
  given permission. Code: `src/constants/demoStations.ts`. Since the Admin screen
  (below), the demo setting is a fallback; Admin is the everyday way to add stations.

### Admin: stations the owner adds (owner, 2026-12-18)

- **Opening it:** double-tap the profile card on the Profile screen (a single tap still opens
  Your details). Also at `/profile/admin` on the website. There is no visible button.
- **Who sees the stations:** every listener. They are kept on Tunofy's one server piece, a
  Netlify Function (`netlify/functions/stations.mts`, rules in `netlify/stationsApi.ts`)
  storing the list in **Netlify Blobs**, served at `/api/stations`. The owner approved this
  backend on 2026-12-18; it holds only the station list, nothing about listeners.
- **Password:** reading the list is open; adding, importing and deleting need the admin
  password, set as **`TUNOFY_ADMIN_KEY`** in the Netlify settings (never in the app or the
  code). The app keeps it in memory only, so closing the app locks Admin; a wrong or changed
  password locks it again. Without the setting, Admin says it is not set up.
- **What Admin does:** add one station (name, stream address and language; genre, city,
  frequency and website optional), **Test play** before adding (it needs only the stream
  address), paste a list to add many at once, play or delete (second tap confirms) any
  station. The server refuses a station without a name, an http(s) stream address or a
  language, a stream address already in the list, and more than 500 stations.
- **Dropdowns (owner, 2026-12-18):** Language, Genre, City and Frequency are chosen from
  searchable lists (`src/constants/adminOptions.ts`; frequency is the FM band 87.5–108.0).
  Language, genre and city can also be typed in the list's search box when the value is
  missing (the row reads "Use “…”"); the FM band is closed. Choosing the city Hyderabad or
  Secunderabad tells the owner the station will show in the Hyderabad & Telangana row.
- **Copy instructions for an AI helper (owner, 2026-12-18):** the "Add a list" card has a
  **Copy instructions** button (clipboard on the website; the share sheet, which offers Copy,
  in the phone app — no new package) and the full text to read. The owner pastes it into any
  AI chat, replaces `[WRITE HERE …]` with the stations wanted, and pastes the reply back.
  The reply is read even inside a code fence or with a sentence around it. The text asks
  for exactly the shape the server accepts (a test keeps them in step), forbids made-up
  addresses and playlist files, and lists the languages. An AI may still name a dead or
  wrong stream: always **Test play** before listeners rely on one.
- **Messages:** results and errors show in a banner pinned under the header (so they are seen
  wherever the page is scrolled); good news fades after 6 seconds, a problem stays until
  closed.
- **How the stations appear:** like the hand-added station — in search (by name, city or
  frequency), in language rows ("In Telugu", "Popular in Hindi"), in the Hyderabad row when
  the city is "hyderabad", and in country rows for India, always **after** the directory's
  stations (see "Order of stations" below). Never labelled HD (bitrate
  unknown), never reported to the directory as plays. The list loads at start-up without
  holding the splash screen; if it fails, listeners still get the directory's stations and
  Admin shows the error with Retry. A new station reaches listeners the next time they open
  Tunofy.
- **The website login catch:** while the website is behind the Netlify team login (since
  2026-12-18), only people logged in to Netlify can load `/api/stations`, so the **phone app
  cannot read the list** until the list (or the site) is open to everyone. Open decision §5.
- **Legal:** Admin can add any stream. Third-party copies of broadcasters' stations need the
  broadcaster's permission before Tunofy is public or in a store (§4 Demo stations, CLAUDE.md
  §5).

### Order of stations (owner, 2026-12-18)

The owner found the same few hand-added stations repeating across Home, so the **directory's
stations now come first and the hand-added ones after them**. "Hand-added" means Radio
Mirchi Hyderabad (built in), the Admin list, and the private demo setting.

- **A Home row** (Popular in <country>, In <language>, Popular in Hindi, Because You Like
  <genre>, Hyderabad & Telangana) holds the directory's 12 most popular stations, then up to
  12 of the hand-added ones that fit the row, so a few of the owner's stations still show at
  the end of a row without crowding the first screen.
- **"View all" lists** (and the Search lists for a genre, language or country): the
  directory's first page, then every hand-added station that fits, then the directory's
  later pages. The Hyderabad list is the directory's stations, then the hand-added ones.
- **The featured carousel** is the directory's five trending stations only. **Trending
  Worldwide** and **HD Stations** never contain hand-added stations (they have no trend or
  quality data).
- **Exception: a name the listener types.** Searching for a hand-added station by its name,
  city or frequency puts that station first, because they asked for it. A name made only of
  "radio", "fm", "live", "online" or "station" is not a station name. Sorting by name is one
  alphabetical list.
- Code: `src/services/radioBrowser.ts` (`arrange`, `findStations`, `findStationPage`,
  `findRegionRow`); tests keep the order (`npm test`).

### Station covers (owner, 2026-12-18)

The owner found every card looking the same, so a station's picture is now designed from
its name ("tune") instead of one gradient and a big letter.

- **A station without a usable logo** (none, a dead link, or SVG/ICO) gets a **generated
  cover**, drawn in code from its name alone: the same name gives the same cover on every
  phone and every visit, in any letter case. Nothing is stored and no picture files are
  used. `src/utils/stationArt.ts` decides what to draw, `src/components/station/StationCover.tsx`
  draws it, and `StationLogo` chooses between the logo and the cover.
- **What makes covers differ:** one of **24 colour palettes** (white text stays readable on
  every one; a test checks it), one of **nine motifs** (waves, rings, rays, bars, tiles,
  orbits, signal, stripes, dots), and the title. The title is the **FM frequency read from
  the name** ("Radio City 91.1 FM" → big "91.1 FM", with "RADIO CITY" small above it), or
  else the station's name on one to three lines, with "radio"-type words (Radio, FM, Live,
  Online…) kept as the small line. A number that is not a frequency ("Telugu Top 100",
  "90s") is not shown as one. A **tuning strip** runs along the bottom; its needle sits at
  the station's real frequency when the name has one. Tiles under 80 points show a
  monogram (initials, or the number for a frequency-only name) instead of the title.
- **Same design on the big surfaces:** the featured banner, the station page header and the
  Full Player background use the cover as a wide or tall backdrop (wide ones carry a big
  faint frequency or monogram). A station **with a logo** keeps its logo as the picture: on a
  palette-coloured tile, and blurred over the cover on the banner, the header and the player.
- **It moves while the station plays** (playing, not buffering): slow slides, turns and
  swells, and the needle drifts, on cards, the visible banner slide, the station page
  header and the Full Player. It stops on a screen that is not in view and when the phone
  or browser asks for reduced motion. **This is a designed animation, not a real
  audio-reactive visualiser:** the audio library gives no sound data, so a true one needs a
  native add-on, which needs the owner's decision (§5).
- The **lock screen and notification panel** need a picture file, so they still show the
  station's logo or one of **100 original artwork templates** (`src/assets/artwork/`, from
  `scripts/generate-artwork.mjs`; no text, logos or third-party marks), chosen by name, with
  the station name, its genre and country, and "Tunofy". They do not yet use the new cover
  designs. The Android notification icon is Tunofy's radio-wave mark
  (`plugins/withNotificationIcon.js`).

### Text size (owner, 2026-12-05; reworked 2026-12-17)

- Settings → **Display → Text size** (it was called "App size" until 2026-12-17): Mini,
  Small, Default, Large, X-Large, picked from five growing letters "A". Mini was added
  on the owner's request (2026-12-17). The picker itself is
  drawn at the base size so it stays readable at every step. A live preview shows a
  station row and a line of text. Saved on the device (stored as `appSize`, so earlier
  choices carry over).
- **Text** is 80% / 90% / 100% / 115% / 130%. **Station cards and artwork** change about
  half as much (90% / 95% / 100% / 108% / 115%), so large text still shows several stations per row
  (owner, 2026-12-17). The featured banner grows to fit its text.
- **Controls follow the text size too** (owner, 2026-12-18): the bottom tab bar (and the
  side rail on wide screens), the mini player, the header, the search box, input boxes,
  icon buttons, the Search colour tiles, genre and country cards and the Profile and
  Settings rows change at 86% / 93% / 100% / 108% / 115% (`APP_CONTROL_SCALE`,
  `useTheme().cz()`). Screens are padded by the scaled heights (`useChromeInsets`), so
  nothing hides behind the tab bar or mini player at any step. A 44 pt button stays at
  least 36 pt at Mini.
- **The phone's own font size applies on top, capped at 2× combined** (owner,
  2026-12-17): when the phone's font size is already large, Tunofy's step is trimmed so the
  product stays at 2×. Tunofy never makes text smaller than the phone asks for. The
  website has no system font size (iPhone's text size does not reach Home Screen web
  apps), so this setting is the only one there.
- Search's colour tiles shrink a long word to fit instead of breaking it in half
  (`fitFontSize`, `src/utils/textFit.ts`).
- No step larger than X-Large: one was considered and not added (owner, 2026-12-17).
- Code: `APP_TEXT_SCALE`, `APP_CARD_SCALE`, `textScaleFor` and `scaleTypography` /
  `scaleSize` / `scaleStyleFonts` in `src/theme/tokens.ts`; `useTheme().sz()` for card
  sizes, `useScaledStyles()` for static style sheets; `TextSizePicker` in
  `src/components/profile/`.

### Offline FM (owner, 2026-12-05)

- Over-the-air FM needs an FM tuner chip. Android gives normal apps no access to it: only
  the phone maker's own FM app can use it, with wired earphones as the antenna. Tunofy
  streams internet radio and **cannot receive FM**, and recording or caching streams for
  offline play is not allowed (§5 of CLAUDE.md).
- Profile → **Offline FM** explains this honestly: how to listen with the phone's own FM
  Radio app, what to do on phones without an FM chip (many new phones, every iPhone;
  the owner's OnePlus IV2201 has none), data use (about 30 MB/hour standard, 60 MB/hour
  HD), and cars (the car stereo's FM, or Tunofy over Bluetooth).
- A one-tap "Open FM radio" button needs the `expo-intent-launcher` native package. Its
  install is pending the owner's permission; until then the screen gives instructions.
- Android Auto (Tunofy on the car screen) is a possible future decision for the owner.

### Android permissions (2026-12-05)

- Declared: `INTERNET`, `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MEDIA_PLAYBACK`
  (background playback), `MODIFY_AUDIO_SETTINGS`, `VIBRATE`, and `POST_NOTIFICATIONS`
  (owner-approved 2026-11-15, for the player controls only). Libraries add network-state,
  Wi-Fi-state and wake-lock.
- `POST_NOTIFICATIONS` was missing from the manifest before 1.0.4, so Android 13+
  silently refused the request and the lock-screen and notification controls never showed.
- Removed (unused template defaults; they also make Play Protect warier of a sideloaded
  APK): `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`
  (`android.blockedPermissions` in `app.json`).

### Uninstall and backup (owner, 2026-12-05)

- Tunofy opts out of Android backup and device transfer (`plugins/withNoBackup.js`), so
  uninstalling removes everything it saved and a reinstall always starts clean.

### HD stations (owner, 2026-11-15)

- A station is **HD** when the directory reports **128 kbps or more**
  (`src/utils/stationQuality.ts`). Stations that report no bitrate are never called HD.
- HD shows as a gold badge on station cards, the station page and the full player; as an
  **HD Stations** row on Home (for the user's country); as the **HD Stations** tile in
  Search's Browse all; and as **Filters → Audio Quality** in Search. The separate
  "HD stations" chip under the search box was removed (owner, 2026-12-18).

### Player rules

- One station plays at a time. Starting another station stops the current one.
- A station is a **live stream**: there is no seek bar and no queue of songs.
- **Next and previous switch station** (owner, 2026-11-15). They move through the list the
  current station was started from (search results, a station list, favorites, history);
  when it was started on its own, through stations like it from the directory. They are in
  the Mini Player, the Full Player, **the lock screen and the notification panel** (the
  last two came with the Expo SDK 58 upgrade, owner decision 2026-11-15).
- **Pause keeps the lock screen and notification controls** (owner, 2026-12-18), on the
  phone and the website. Pausing used to drop the player, which removed the station and
  its controls from the lock screen and notification panel, so it could not be resumed from
  there. Now the paused player stays loaded and the controls stay with a Play button.
  Play there (or in the app) reloads the stream so it plays live "now", not from where it
  was paused; the app reloads it itself if the system starts the old player on its own.
  Stop ends playback and removes the controls.
- **Repeat for stations** (owner, 2026-11-15): a switch in the Full Player's menu. On (the
  default), Next after the last station starts again from the first; off, it stops there.
  The choice lasts until the app is closed.
- **Notification permission** (owner approved, 2026-11-15): on Android 13+ the app asks to
  show notifications the first time a station is played, only so the player controls appear
  in the notification panel and on the lock screen. No other notifications are sent.
- **Sleep timer** (owner, 2026-11-15): the Full Player's top-right menu can stop the radio
  after 15, 30, 45, 60 or 90 minutes. There is no "repeat": radio is live.
- **Pause drops the connection; play reconnects at "now".** Radio is live, so resuming
  never plays old buffered audio.
- Audio keeps playing in the background and when the phone is on silent.
- **The station comes back after a call** (owner, 2026-12-27): when a call or another app
  stops the sound, the radio reconnects by itself once it ends. Unplugged headphones and a
  notification or lock-screen Pause stay paused. After a pause of over 5 minutes, Play opens
  a new connection.
- **Failed or dropped streams are retried silently** (owner, 2026-12-27): the same station is
  tried 3 more times, about 10 seconds each. Only then does the Full Player show an error with
  **Try Again** — never a silent failure. It does not move to another station by itself.
- **No "Connecting" label** (owner, 2026-12-27): while a station connects, the Play button
  shows a spinner and can still be tapped to cancel.
- **A failed station directory fails loudly everywhere** (2026-12-17): Home's rows show the
  error with Try Again. The hand-added station (§4) is shown only next to real results, or
  when someone searches its name while the directory is down — never alone under
  "Popular" or "Trending", which made a broken directory look like a one-station list.
- The station that is playing shows small moving sound bars on its card and row (owner,
  2026-12-17); they stand still when the device asks for reduced motion.
- The Full Player always fits the screen: the artwork shrinks to leave room for the title,
  status and controls. The control row is previous, play/pause and next only;
  **favourite and share are in the ⋮ menu** at the top right (owner, 2026-12-18), above the
  sleep timer, repeat and the station page.

### Tablet and desktop layout (owner approved, 2026-12-18)

Same app and screens; only the arrangement changes with the window width
(`src/hooks/useLayout.ts`, sizes in `src/constants/layout.ts`):

| Window width | Layout |
| --- | --- |
| Under 600 (phones) | As before: bottom tab bar, two-column grids. |
| 600–899 (tablets in portrait) | Bottom tab bar as a centred capsule (max 480 wide), mini player max 640 wide, three-column grids, bigger player artwork. |
| 900 and up (landscape tablets, computers) | The tabs move to a **rail on the left**; screens sit beside it and stop growing at 1200 wide (centred); mini player centred at the bottom; four-column grids; the Full Player puts the artwork on the left and the station and controls on the right; the ⋮ menu is a centred sheet. |

Onboarding and the details form are a centred column on wide windows. The phone app uses
the same rules, so Android tablets get this layout too.
- Starting a station adds it to the listening history and tells the station directory it
  was played (the directory asks every app to do this).

---

## 4. Current status (2026-11-15)

| Area | State |
| --- | --- |
| Phone setup | Done: Expo SDK 58 (upgraded from 55 on 2026-11-15), mobile entry point, Android + iOS config, app icon and splash. `npx expo-doctor` passes 20/20. |
| Station data | Real, from the Radio Browser API ([src/services/radioBrowser.ts](src/services/radioBrowser.ts)). **One owner-approved exception:** "Radio Mirchi Hyderabad 98.3 FM" is hand-added in [src/constants/curatedStations.ts](src/constants/curatedStations.ts) because the directory does not list it (owner chose to keep it, 2026-11-15). Its stream address is the same one the directory lists as "Radio Mirchi Lucknow", so the city is unconfirmed. Do not add more hand-added stations without the owner's decision. |
| Glass look | Built with `expo-glass-effect` + `expo-blur`. Checked only on Android so far; real Liquid Glass needs an iPhone on iOS 26. |
| Saved data | In the app's own storage on the phone (AsyncStorage) through one adapter ([src/services/storage.ts](src/services/storage.ts)). |
| Audio | `expo-audio`, background playback enabled ([src/services/audioService.ts](src/services/audioService.ts)). |
| First-launch details | Built ([src/screens/onboarding/YourDetailsScreen.tsx](src/screens/onboarding/YourDetailsScreen.tsx)). |
| Login, guest mode, Alerts, Feedback, Contact, old Vite web preview | Removed. |
| Website (2026-12-17) | Live at https://tunofy.netlify.app (Netlify builds `main`). Checked against the real station directory (it allows browser requests). Built: `npm run build:web` → `dist/`, Netlify config in `netlify.toml`. Checked in a headless iPhone-size browser (onboarding, Home, Station, play, mini player, light and dark) with the directory stubbed; still to check on a real iPhone: Add to Home Screen, the notch, lock-screen controls, background audio. |
| Checks | Strict TypeScript: 0 errors. ESLint: 0 errors (unused-import warnings remain in older component files). Android JS bundle builds. |
| **Tested on a real phone** | **Partial review completed, 2026-11-17.** Installed 1.0.0 was audited on the connected IV2201 / Android 13 with 63 captured states; see [phone review](share/phone-review-2026-11-17/REVIEW.md). Subsequently installed 1.0.1 / code 2 as an update at the owner's request, confirmed Home opens and the existing profile/history remain. The update's failing-flow retests are still pending; separate native Android 15 emulator checks passed. |
| Tests | 60 regression tests pass (`npm test`): storage recovery, native playback state, playlist context, navigation, filter gates and pagination, the website, Admin, and the generated station covers (frequency reading, titles, palettes, variety, motion layers). Emulator checks also cover a data-preserving upgrade, startup retry, native Pause/Next and short-screen player scrolling. |

### Known gaps

1. The physical-phone review found player rendering loss, overlapping error/retry
   controls, navigation, filter and accessibility issues. The prepared 1.0.1 fixes the
   earlier six source findings but does not resolve every new review finding. Native
   Pause/Next passed on the emulator; the update still needs this phone's failing flows
   replayed. Long-running background audio, actual lock-screen presentation, calls,
   headsets and sleep-timer expiry remain unverified. See the review for exact coverage.
2. Some stations in the directory have no logo or a dead stream. Logos fall back to a
   cover drawn from the station's name so it always looks the same (see "Station covers");
   dead streams show the retry error.
3. The Privacy Policy and Terms were rewritten to match how the app really works, but they
   are still drafts and need a proper review before a store release.
4. iOS has not been built (it needs a Mac).

---

## 5. Open decisions (not settled — ask the owner, do not assume)

| Question | Notes |
| --- | --- |
| Recent searches | The owner decided against them earlier; asked again 2026-12-17 and not approved. Do not add without asking. |
| Admin list and the website login | The phone app cannot load the Admin stations while the whole site needs a Netlify login. Options: open only `/api/stations` to everyone (needs a change to the site's access settings), or wait until the site is public. Ask the owner. |
| Real audio-reactive cover | The cover motion is a designed animation. Moving with the actual sound needs a native audio-analysis add-on (an Expo native dependency, so the owner must approve it) and would work on the phone app only, not the website. Not decided. |
| Lock-screen artwork from the new covers | The lock screen and notification panel still use the 100 bundled pictures. They could be regenerated from the new designs (a build-time script, no new dependency in the app). Not decided. |

**Settled, for reference:** no accounts and no cloud storage (such as Cloudflare R2) in
version 1. The one server piece is the Admin stations list on Netlify (owner, 2026-12-18);
do not add anything else to it without the owner's decision. **Home order** (owner,
2026-12-18): the directory's stations first, the hand-added ones after (see "Order of
stations").

---

## 6. Change control

If the owner changes the scope or a flow, **update this file in the same change** and
change the date at the top. Do not ask the owner to re-explain something already written
here — read this file first, then ask only about what is undocumented.
