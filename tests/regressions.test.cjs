const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { createStore } = require('zustand/vanilla');
const { persist } = require('zustand/middleware');
const { StackRouter, StackActions, CommonActions } = require('@react-navigation/routers');
const root = path.resolve(__dirname, '..');

// Run the real TypeScript modules with isolated native/storage/network adapters.
// No fixtures are bundled into the mobile app and no directory clicks are sent.
function load(relative, mocks = {}, globals = {}) {
  const filename = path.join(root, relative);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  }).outputText;
  const exports = {};
  const module = { exports };
  vm.runInNewContext(
    code,
    {
      exports,
      module,
      require: (id) => (Object.hasOwn(mocks, id) ? mocks[id] : require(id)),
      console,
      setTimeout,
      clearTimeout,
      AbortController,
      URL,
      ...globals,
    },
    { filename },
  );
  return module.exports;
}

const station = (id) => ({
  id,
  name: id,
  logo: '',
  genre: 'Pop',
  tags: ['pop'],
  country: 'India',
  countryCode: 'IN',
  language: 'Telugu',
  streamUrl: `https://example.invalid/${id}`,
  bitrate: 128,
  votes: 0,
});

// `platform.ts` is the phone app's build; `platform.web.ts` is the website's (Metro picks it).
const nativePlatform = (net = { online: true }, shared = []) =>
  load('src/services/platform.ts', {
    // The share sheet: it records what was offered, or refuses when `net.noShare` is set.
    'react-native': {
      Share: {
        share: async (content) => {
          if (net.noShare) throw new Error('sharing unavailable');
          shared.push(content);
          return { action: 'sharedAction' };
        },
      },
    },
    '@react-native-community/netinfo': {
      __esModule: true,
      default: {
        fetch: async () => ({ isConnected: net.cached ?? net.online }),
        refresh: async () => ({ isConnected: net.online }),
      },
    },
  });

function webPlatform(net = { online: true }, clipboard = undefined) {
  const mediaActions = new Map();
  const positions = [];
  const navigator = {
    clipboard,
    get onLine() {
      return net.online;
    },
    mediaSession: {
      setActionHandler: (action, fn) => mediaActions.set(action, fn),
      setPositionState: (...args) => {
        // Like an older browser that accepts no endless length.
        if (net.refusesLive && args[0] && args[0].duration === Infinity) {
          throw new TypeError('duration must be finite');
        }
        positions.push(args);
      },
    },
  };
  // A browser audio element whose play() the browser may refuse without a tap.
  class HTMLMediaElement {
    constructor() {
      this.listeners = {};
      this.time = 0;
      this.seeking = false;
    }
    addEventListener(type, fn) {
      (this.listeners[type] ||= []).push(fn);
    }
    emit(type) {
      (this.listeners[type] || []).forEach((fn) => fn());
    }
    get currentTime() {
      return this.time;
    }
    // Setting the time seeks, as in a browser.
    set currentTime(value) {
      this.time = value;
      this.emit('seeking');
    }
    play() {
      return this.refuse
        ? Promise.reject(new DOMException('needs a tap', 'NotAllowedError'))
        : Promise.resolve();
    }
  }
  return {
    module: load('src/services/platform.web.ts', {}, { navigator, HTMLMediaElement, DOMException }),
    mediaActions,
    positions,
    mediaSession: navigator.mediaSession,
    HTMLMediaElement,
  };
}

function audioHarness(
  mode = async () => {},
  artworkFor = async (s) => `file:///art/${s.id}.png`,
  { web = false } = {},
) {
  const storeModule = load('src/store/usePlayerStore.ts');
  const playlists = [];
  const timers = new Map();
  const history = [];
  const metadata = [];
  const net = { online: true };
  const clock = { now: 1_000_000 };
  class FakeDate extends Date {
    static now() {
      return clock.now;
    }
  }
  const platform = web ? webPlatform(net) : { module: nativePlatform(net), mediaActions: null };
  let timerId = 0;
  const audio = {
    setAudioModeAsync: mode,
    createAudioPlaylist: ({ sources, loop }) => {
      const handlers = new Map();
      const player = {
        sources: [...sources],
        currentIndex: 0,
        playing: false,
        loop,
        destroyed: false,
        addListener(event, fn) {
          handlers.set(event, fn);
          return { remove: () => handlers.delete(event) };
        },
        emit(event, value) {
          handlers.get(event)?.(value);
        },
        healthy() {
          this.playing = true;
          this.emit('playlistStatusUpdate', { playing: true, isBuffering: false, isLoaded: true });
        },
        play() {
          this.playing = true;
        },
        pause() {
          this.playing = false;
          this.emit('playlistStatusUpdate', { playing: false, isBuffering: false, isLoaded: true });
        },
        skipTo(index) {
          this.skips = (this.skips ?? 0) + 1;
          this.currentIndex = index;
          this.emit('trackChanged', { currentIndex: index });
        },
        add(source) {
          this.sources.push(source);
        },
        setActiveForLockScreen(active, meta) {
          metadata.push(meta);
        },
        updateLockScreenMetadata(meta) {
          metadata.push(meta);
        },
        clearLockScreenControls() {},
        destroy() {
          this.destroyed = true;
        },
      };
      playlists.push(player);
      return player;
    },
  };
  const module = load(
    'src/services/audioService.ts',
    {
      'react-native': {
        PermissionsAndroid: { PERMISSIONS: {}, request: async () => 'granted' },
        Platform: { OS: 'android', Version: 32 },
      },
      'expo-audio': audio,
      './platform': platform.module,
      '../store/usePlayerStore': storeModule,
      '../store/useHistoryStore': {
        useHistoryStore: { getState: () => ({ addHistoryEntry: (s) => history.push(s.id) }) },
      },
      '../store/useFavoritesStore': {
        useFavoritesStore: { getState: () => ({ recordPlay() {} }) },
      },
      './radioBrowser': { getSimilarStations: async () => [], reportStationClick() {} },
      './artwork': { knownArtworkFor: () => undefined, lockScreenArtworkFor: artworkFor },
    },
    {
      setTimeout(fn, ms) {
        const id = ++timerId;
        timers.set(id, { fn, ms });
        return id;
      },
      clearTimeout(id) {
        timers.delete(id);
      },
      Date: FakeDate,
    },
  );
  return {
    clock,
    controls: module.useAudioPlayer(),
    store: storeModule.usePlayerStore,
    playlists,
    history,
    metadata,
    net,
    mediaActions: platform.mediaActions,
    platform,
    MediaElement: platform.HTMLMediaElement,
    // Fires the timers of one length: by default the connection timeout.
    timeout(ms = 10000) {
      for (const [id, timer] of [...timers]) {
        if (timer.ms === ms) {
          timers.delete(id);
          timer.fn();
        }
      }
    },
  };
}

for (const failure of ['read failure', 'corrupt JSON']) {
  test(`startup reports ${failure}, preserves saved bytes and recovers on retry`, async () => {
    const original =
      failure === 'corrupt JSON'
        ? '{broken json'
        : JSON.stringify({ state: { value: 42 }, version: 0 });
    let saved = original;
    let failRead = failure === 'read failure';
    let writes = 0;
    const storage = load('src/services/storage.ts', {
      '@react-native-async-storage/async-storage': {
        getItem: async () => {
          if (failRead) throw new Error('read failed');
          return saved;
        },
        setItem: async () => {
          writes++;
        },
        removeItem: async () => {
          writes++;
        },
      },
      './platform': nativePlatform(),
    });
    const store = createStore(
      persist(() => ({ value: 1 }), { name: 'isolated-test', storage: storage.appStorage }),
    );
    await store.persist.rehydrate();
    await assert.rejects(storage.waitForHydration([store]), /saved data/);
    assert.equal(saved, original);
    assert.equal(writes, 0);
    failRead = false;
    saved = JSON.stringify({ state: { value: 42 }, version: 0 });
    await storage.waitForHydration([store]);
    assert.equal(store.getState().value, 42);
    assert.equal(writes, 0);
  });
}

test('phone Pause keeps the paused player (and its notification); Play reconnects in place', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'), [station('A'), station('B')]);
  const player = h.playlists[0];
  player.healthy();
  player.pause();
  assert.equal(h.store.getState().playbackState, 'paused');
  assert.equal(h.store.getState().isBuffering, false);
  assert.equal(player.destroyed, false);
  h.timeout();
  assert.equal(h.store.getState().error, null);
  const skipsBefore = player.skips ?? 0;
  await h.controls.togglePlayPause();
  // Same player, its stream reloaded so it plays "now".
  assert.equal(h.playlists.length, 1);
  assert.equal(player.skips, skipsBefore + 1);
  assert.equal(player.playing, true);
  assert.equal(h.store.getState().playbackState, 'loading');
  player.healthy();
  assert.equal(h.store.getState().playbackState, 'playing');
  h.controls.stop();
  assert.equal(player.destroyed, true);
});

const settle = () => new Promise((resolve) => setImmediate(resolve));
const failStream = (player) => {
  player.playing = false;
  player.emit('playlistStatusUpdate', {
    playing: false,
    isBuffering: false,
    isLoaded: false,
    error: { message: 'connection lost' },
  });
};

test('unresponsive streams are retried silently, then fail', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  for (const wait of [0, 2000, 5000]) {
    h.playlists.at(-1).playing = false;
    h.timeout();
    if (wait) h.timeout(wait);
    await settle();
    assert.equal(h.store.getState().playbackState, 'loading');
  }
  assert.equal(h.playlists.length, 4);
  h.playlists.at(-1).playing = false;
  h.timeout();
  assert.equal(h.store.getState().playbackState, 'error');
  assert.equal(h.playlists.at(-1).destroyed, true);
  assert.equal(h.history.length, 1);
  h.controls.stop();
});

test('a dropped stream reconnects by itself on a new player', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  h.playlists[0].healthy();
  failStream(h.playlists[0]);
  await settle();
  assert.equal(h.playlists.length, 2);
  assert.equal(h.playlists[0].destroyed, true);
  h.playlists[1].healthy();
  assert.equal(h.store.getState().playbackState, 'playing');
  h.controls.stop();
});

test('Pause and Stop cancel a pending retry', async () => {
  for (const action of ['togglePlayPause', 'stop']) {
    const h = audioHarness();
    await h.controls.playStation(station('A'));
    failStream(h.playlists[0]);
    await settle();
    failStream(h.playlists[1]);
    await h.controls[action]();
    h.timeout(2000);
    await settle();
    assert.equal(h.playlists.length, 2);
    assert.equal(h.playlists[1].destroyed, true);
    h.controls.stop();
  }
});

test('phone: a call pauses without releasing the player, and the sound returns after it', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  const player = h.playlists[0];
  player.healthy();
  let pauses = 0;
  const nativePause = player.pause.bind(player);
  player.pause = () => {
    pauses += 1;
    nativePause();
  };
  player.playing = false;
  player.emit('playlistStatusUpdate', { playing: false, isBuffering: false, isLoaded: true });
  assert.equal(h.store.getState().playbackState, 'paused');
  assert.equal(pauses, 0);

  // Even a very short interruption resumes.
  h.clock.now += 500;
  player.healthy();
  await settle();
  player.healthy();
  assert.equal(h.store.getState().playbackState, 'playing');
  assert.equal(h.playlists.length, 1);
  h.controls.stop();
});

test('phone: Play after a long pause builds a new player', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  h.playlists[0].healthy();
  await h.controls.togglePlayPause();
  h.clock.now += 3 * 60 * 60 * 1000;
  await h.controls.togglePlayPause();
  assert.equal(h.playlists.length, 2);
  assert.equal(h.playlists[0].destroyed, true);
  h.controls.stop();
});

test('an old "offline" reading is checked again before reporting no internet', async () => {
  const h = audioHarness();
  h.net.cached = false;
  await h.controls.playStation(station('A'));
  assert.equal(h.playlists.length, 1);
  h.controls.stop();
});

test('same playing station from a new context synchronizes native and app Next', async () => {
  const h = audioHarness();
  const [a, b, c] = ['A', 'B', 'C'].map(station);
  await h.controls.playStation(a, [a, b]);
  h.playlists[0].healthy();
  await h.controls.playStation(a, [a, c]);
  assert.equal(h.playlists[0].destroyed, true);
  const player = h.playlists.at(-1);
  assert.equal(player.sources[1].uri, c.streamUrl);
  assert.equal(h.store.getState().stationList[1].id, 'C');
  player.healthy();
  player.skipTo(1);
  assert.equal(h.store.getState().currentStation.id, 'C');
  assert.equal(h.history.filter((id) => id === 'A').length, 1);
  h.controls.stop();
});

test('switching a healthy stream does not misinterpret its internal pause', async () => {
  const h = audioHarness();
  const [a, b] = ['A', 'B'].map(station);
  await h.controls.playStation(a, [a, b]);
  h.playlists[0].healthy();
  await h.controls.playStation(b);
  assert.equal(h.store.getState().currentStation.id, 'B');
  h.playlists.at(-1).healthy();
  assert.equal(h.store.getState().playbackState, 'playing');
  h.controls.stop();
});

test('pause and newer station requests cancel pending audio setup', async () => {
  let resolveMode;
  const h = audioHarness(
    () =>
      new Promise((resolve) => {
        resolveMode = resolve;
      }),
  );
  const first = h.controls.playStation(station('A'));
  const second = h.controls.playStation(station('B'));
  // Let the connection check run so audio setup has started.
  await new Promise((resolve) => setImmediate(resolve));
  resolveMode();
  await Promise.all([first, second]);
  assert.equal(h.playlists.length, 1);
  assert.equal(h.store.getState().currentStation.id, 'B');
  assert.equal(h.history.join(','), 'B');
  h.controls.stop();

  let resolvePausedMode;
  const paused = audioHarness(
    () =>
      new Promise((resolve) => {
        resolvePausedMode = resolve;
      }),
  );
  const pending = paused.controls.playStation(station('A'));
  await paused.controls.togglePlayPause();
  await new Promise((resolve) => setImmediate(resolve));
  resolvePausedMode();
  await pending;
  assert.equal(paused.playlists.length, 0);
  assert.equal(paused.store.getState().playbackState, 'paused');
  paused.controls.stop();
});

test('Station page pops the player and preserves one existing Tabs route', () => {
  const options = { routeNames: ['Tabs', 'FullPlayer'], routeParamList: {}, routeGetIdList: {} };
  const router = StackRouter({ initialRouteName: 'Tabs' });
  let state = router.getInitialState(options);
  const tabsKey = state.routes[0].key;
  const ref = {
    isReady: () => true,
    getRootState: () => ({ routes: [{ name: 'App', state }] }),
    dispatch(action) {
      assert.equal(action.target, state.key);
      state = router.getStateForAction(state, action, options);
    },
  };
  const navigation = load('src/navigation/navigationRef.ts', {
    '@react-navigation/native': { createNavigationContainerRef: () => ref, StackActions },
    './navigation.constants': load('src/navigation/navigation.constants.ts'),
  });
  for (const id of ['A', 'B', 'C']) {
    state = router.getStateForAction(state, CommonActions.navigate('FullPlayer'), options);
    navigation.openStationPage(id);
    assert.equal(state.routes.length, 1);
    assert.equal(state.routes[0].key, tabsKey);
    assert.equal(state.routes[0].params.params.params.stationId, id);
  }
});

test('every discovery filter can enable results without a station name', () => {
  const { hasStationFilters } = load('src/utils/searchFilters.ts');
  const empty = { genres: [], languages: [], countries: [], minBitrate: 0, sortBy: 'popularity' };
  assert.equal(hasStationFilters(empty), false);
  for (const selected of [
    { genres: ['pop'] },
    { countries: ['IN'] },
    { languages: ['telugu'] },
    { minBitrate: 128 },
    { sortBy: 'name' },
  ]) {
    assert.equal(hasStationFilters({ ...empty, ...selected }), true);
  }
  const source = fs.readFileSync(path.join(root, 'src/screens/search/SearchScreen.tsx'), 'utf8');
  assert.match(
    source,
    /const canSearch = debouncedQuery\.length >= MIN_QUERY_LENGTH \|\| isFilterActive/,
  );
  assert.match(source, /query\.trim\(\)\.length >= MIN_QUERY_LENGTH \|\| isFilterActive/);
});

// The hand-added stations, with the private demo setting as a build would see it.
const loadStationInput = () => load('src/utils/stationInput.ts');
const loadCurated = (env = {}) =>
  load('src/constants/curatedStations.ts', {
    './demoStations': load(
      'src/constants/demoStations.ts',
      { '../utils/stationInput': loadStationInput() },
      { process: { env } },
    ),
  });

// The Admin list as the station search sees it; empty unless a test fills it.
function managedService(list = [], { web = false } = {}) {
  return load('src/services/managedStations.ts', {
    '../utils/stationInput': loadStationInput(),
    './platform': web ? webPlatform().module : nativePlatform(),
  });
}

function radioHarness({ duplicates = false, failOffset = -1, tags = 'pop' } = {}) {
  const offsets = [];
  const curated = loadCurated();
  const rawStation = (i) => ({
    stationuuid: `directory-${i}`,
    name: `Station ${i}`,
    url: `https://example.invalid/${i}`,
    url_resolved: '',
    homepage: '',
    favicon: '',
    tags,
    country: 'India',
    countrycode: 'IN',
    language: 'telugu',
    votes: 1,
    codec: 'MP3',
    bitrate: 128,
  });
  const radio = load(
    'src/services/radioBrowser.ts',
    {
      '../constants/catalog': load('src/constants/catalog.ts'),
      '../constants/curatedStations': curated,
      './managedStations': managedService(),
      '../constants/regions': load('src/constants/regions.ts'),
      './platform': nativePlatform(),
    },
    {
      fetch: async (url) => {
        const parsed = new URL(url);
        if (parsed.pathname.endsWith('/servers'))
          return { ok: true, json: async () => [{ name: 'example.invalid' }] };
        const offset = Number(parsed.searchParams.get('offset'));
        offsets.push(offset);
        if (offset === failOffset) throw new Error('directory unavailable');
        const count = Math.min(Number(parsed.searchParams.get('limit')), 60 - offset);
        const rows = Array.from({ length: Math.max(0, count) }, (_, i) => rawStation(offset + i));
        if (duplicates && offset === 0) rows[29] = rows[28];
        return { ok: true, json: async () => rows };
      },
    },
  );
  return { radio, offsets, curatedId: curated.CURATED_STATIONS[0].station.id };
}

test('paginated discovery returns every directory station and inserts curated stations only once', async () => {
  for (const query of [{ countryCode: 'IN' }, { language: 'telugu' }, { tag: 'pop' }, {}]) {
    const h = radioHarness();
    const found = new Map();
    let offset = 0;
    for (let i = 0; i < 4; i++) {
      const page = await h.radio.findStationPage({ ...query, limit: 30, offset });
      if (offset > 0)
        assert.equal(
          page.stations.some((s) => s.id === h.curatedId),
          false,
        );
      page.stations.forEach((s) => found.set(s.id, s));
      offset = page.nextOffset;
      if (!page.hasMore) break;
    }
    assert.equal(h.offsets.join(','), '0,30,60');
    for (let i = 0; i < 60; i++) assert.equal(found.has(`directory-${i}`), true);
    assert.equal(found.has(h.curatedId), Object.keys(query).length > 0);
  }
});

test('directory cursor counts raw rows even when mapped results contain duplicates', async () => {
  const h = radioHarness({ duplicates: true });
  const first = await h.radio.findStationPage({ limit: 30 });
  assert.equal(first.stations.length, 29);
  assert.equal(first.nextOffset, 30);
  assert.equal(first.hasMore, true);
  const second = await h.radio.findStationPage({ limit: 30, offset: first.nextOffset });
  assert.equal(second.stations[0].id, 'directory-30');
});

test('later-page failures reject instead of repeating a curated station as a false success', async () => {
  const h = radioHarness({ failOffset: 30 });
  await assert.rejects(
    h.radio.findStationPage({ countryCode: 'IN', offset: 30, limit: 30 }),
    /directory/,
  );
});

test('a failed directory fails Home rows loudly, but a name search still finds the hand-added station', async () => {
  const h = radioHarness({ failOffset: 0 });
  await assert.rejects(h.radio.findStations({ countryCode: 'IN', limit: 12 }), /directory/);
  const named = await h.radio.findStations({ name: 'mirchi hyderabad', limit: 12 });
  assert.equal(named[0].id, h.curatedId);
});

test('a Home row holds the directory first, then the hand-added station after it', async () => {
  const h = radioHarness();
  const found = await h.radio.findStations({ countryCode: 'IN', limit: 5 });
  assert.deepEqual(
    Array.from(found, (s) => s.id),
    ['directory-0', 'directory-1', 'directory-2', 'directory-3', 'directory-4', h.curatedId],
  );
  // With no filter (Trending Worldwide) the hand-added station is not in the row at all.
  const trending = await h.radio.findStations({ order: 'trending', limit: 5 });
  assert.equal(trending.length, 5);
  assert.equal(
    trending.some((s) => s.id === h.curatedId),
    false,
  );
  // A name made only of "radio" words is not a station name the listener typed.
  const generic = await h.radio.findStations({ name: 'radio', countryCode: 'IN', limit: 5 });
  assert.equal(generic[0].id, 'directory-0');
  assert.equal(generic.at(-1).id, h.curatedId);
  // Sorting by name is one alphabetical list, the hand-added station among the others.
  const byName = await h.radio.findStations({ countryCode: 'IN', order: 'name', limit: 5 });
  const names = Array.from(byName, (s) => s.name);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => a.localeCompare(b)),
  );
});

// --- Hyderabad / region discovery -------------------------------------------------------

function regionHarness(answer, { web = false, env = {}, managed } = {}) {
  const requests = [];
  const headers = [];
  const raw = (id, extra = {}) => ({
    stationuuid: id,
    name: id,
    url: `https://example.invalid/${id}`,
    url_resolved: '',
    homepage: '',
    favicon: '',
    tags: '',
    country: 'India',
    countrycode: 'IN',
    language: 'telugu',
    votes: 1,
    codec: 'MP3',
    bitrate: 64,
    ...extra,
  });
  const radio = load(
    'src/services/radioBrowser.ts',
    {
      '../constants/catalog': load('src/constants/catalog.ts'),
      '../constants/curatedStations': loadCurated(env),
      './managedStations': managed ?? managedService([], { web }),
      '../constants/regions': load('src/constants/regions.ts'),
      './platform': web ? webPlatform().module : nativePlatform(),
    },
    {
      fetch: async (url, init) => {
        const parsed = new URL(url);
        headers.push(init?.headers ?? {});
        if (parsed.pathname.endsWith('/servers'))
          return { ok: true, json: async () => [{ name: 'example.invalid' }] };
        const params = Object.fromEntries(parsed.searchParams);
        requests.push(params);
        return { ok: true, json: async () => answer(params, raw) };
      },
    },
  );
  return { radio, requests, headers };
}

const hyderabadDirectory = (params, raw) => {
  if (params.state === 'Telangana') return [raw('tori', { votes: 50 }), raw('akashvani-hyd')];
  if (params.name === 'hyderabad')
    return [
      raw('akashvani-hyd'),
      raw('fm100-pakistan-hyderabad', { country: 'Pakistan', countrycode: 'PK' }),
    ];
  if (params.tag === 'hyderabad') return [raw('ravist', { votes: 9 })];
  // Filed under no state or city: only its name says Telangana.
  if (params.name === 'telangana') return [raw('telangana-fm', { votes: 3 })];
  return [];
};

test('a Hyderabad search also finds stations filed only under Telangana or a city tag', async () => {
  const h = regionHarness(hyderabadDirectory);
  const page = await h.radio.findStationPage({ name: 'hyderabad', limit: 50 });
  const ids = page.stations.map((s) => s.id);
  for (const id of ['tunofy-radio-mirchi-hyderabad-983', 'akashvani-hyd', 'tori', 'ravist'])
    assert.equal(ids.includes(id), true, id);
  assert.equal(new Set(ids).size, ids.length);
  // The page cursor follows the main name query only.
  assert.equal(page.nextOffset, 2);
});

test('the region list merges state, city name and city tag, keeps one country, hand-added last', async () => {
  const h = regionHarness(hyderabadDirectory);
  const page = await h.radio.findStationPage({ region: 'hyderabad' });
  const ids = page.stations.map((s) => s.id);
  assert.equal(ids.at(-1), 'tunofy-radio-mirchi-hyderabad-983');
  assert.equal(ids.includes('fm100-pakistan-hyderabad'), false);
  assert.deepEqual(Array.from(ids.slice(0, -1)), [
    'tori',
    'ravist',
    'telangana-fm',
    'akashvani-hyd',
  ]);
  assert.equal(page.hasMore, false);
  const later = await h.radio.findStationPage({ region: 'hyderabad', offset: ids.length });
  assert.equal(later.stations.length, 0);
});

test('short search words do not fan out into state and tag lookups', async () => {
  const h = regionHarness(() => []);
  await h.radio.findStationPage({ name: 'fm' });
  assert.equal(h.requests.length, 1);
});

// --- Lock-screen artwork ----------------------------------------------------------------

test('the lock screen shows the station artwork once known, never a stale one', async () => {
  const pending = new Map();
  const h = audioHarness(
    async () => {},
    (s) => new Promise((resolve) => pending.set(s.id, resolve)),
  );
  const [a, b] = ['A', 'B'].map(station);
  await h.controls.playStation(a, [a, b]);
  assert.equal(h.metadata.at(-1).title, 'A');
  assert.equal(h.metadata.at(-1).albumTitle, 'Tunofy');
  await h.controls.playStation(b, [a, b]);
  pending.get('A')('file:///art/A.png');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(
    h.metadata.some((m) => m.artworkUrl === 'file:///art/A.png'),
    false,
  );
  pending.get('B')('file:///art/B.png');
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(
    { title: h.metadata.at(-1).title, artworkUrl: h.metadata.at(-1).artworkUrl },
    { title: 'B', artworkUrl: 'file:///art/B.png' },
  );
  h.controls.stop();
});

test('artwork templates are stable per station name and spread over all 100', () => {
  const pngMocks = Object.fromEntries(
    Array.from({ length: 100 }, (_, i) => [
      `../assets/artwork/art-${String(i).padStart(3, '0')}.jpg`,
      1000 + i,
    ]),
  );
  const templates = load('src/constants/artworkTemplates.ts', pngMocks);
  assert.equal(templates.ARTWORK_TEMPLATES.length, 100);
  assert.equal(
    templates.artworkIndexFor('Radio Mirchi Hyderabad 98.3 FM'),
    templates.artworkIndexFor('Radio Mirchi Hyderabad 98.3 FM'),
  );
  const used = new Set();
  for (let i = 0; i < 2000; i++) used.add(templates.artworkIndexFor(`Station ${i} FM`));
  assert.equal(used.size, 100);
});

// --- Generated station covers (owner, 2026-12-18) ---------------------------------------------

const stationArt = () =>
  load('src/utils/stationArt.ts', { '../theme/tokens': load('src/theme/tokens.ts') });

test('frequencies are read from station names, and plain numbers are not frequencies', () => {
  const { parseFrequency } = stationArt();
  const mhz = (name) => parseFrequency(name)?.mhz ?? null;
  assert.equal(mhz('Radio City 91.1 FM'), 91.1);
  assert.equal(mhz('Red FM 93.5 Hyderabad'), 93.5);
  assert.equal(mhz('FM 98'), 98);
  assert.equal(mhz('Radio Mirchi 98.3FM'), 98.3);
  assert.equal(mhz('Vividh Bharati 102,8'), 102.8);
  assert.equal(mhz('Hit FM 95.0'), 95);
  assert.equal(mhz('Telugu Top 100'), null);
  assert.equal(mhz('90s Radio'), null);
  assert.equal(mhz('Hits 2024'), null);
  assert.equal(mhz('Radio 1'), null);
  assert.equal(mhz('Oldies 1017 kHz AM'), null);
  assert.equal(mhz('Channel 55.5'), null, 'outside the FM band');
  assert.equal(mhz('FM 1017'), null, 'part of a longer number');
  // The number and the FM beside it are taken out of the name.
  const found = parseFrequency('Radio City 91.1 FM');
  assert.equal(
    'Radio City 91.1 FM'.slice(0, found.start) + 'Radio City 91.1 FM'.slice(found.end),
    'Radio City ',
  );
  assert.equal(found.label, '91.1');
});

test('a cover title is the frequency or the name without "radio" words, and always fits', () => {
  const { coverTextFor, textWidth, TEXT_WIDTH } = stationArt();
  // Arrays made inside the loaded module belong to another realm: copy before comparing.
  const lines = (name) => Array.from(coverTextFor(name).lines);

  const fm = coverTextFor('Radio City 91.1 FM');
  assert.deepEqual(Array.from(fm.lines), ['91.1']);
  assert.equal(fm.suffix, 'FM');
  assert.equal(fm.kicker, 'RADIO CITY');
  assert.equal(fm.frequency, 91.1);

  const brand = coverTextFor('Telugu NRI Radio');
  assert.deepEqual(Array.from(brand.lines), ['TELUGU', 'NRI']);
  assert.equal(brand.kicker, 'RADIO');
  assert.equal(brand.monogram, 'TN');
  assert.equal(brand.frequency, null);

  assert.deepEqual(lines('Red FM'), ['RED']);
  assert.equal(coverTextFor('Red FM').kicker, 'FM');
  assert.deepEqual(lines(''), ['RADIO']);
  assert.equal(coverTextFor('').monogram, '?');
  assert.equal(coverTextFor('Classic Radio Hindi').monogram, 'CH');
  // Names with many words wrap on up to three lines rather than shrinking past reading.
  assert.equal(coverTextFor('Bollywood Gaane Purane').lines.length, 3);
  assert.ok(coverTextFor('Bollywood Gaane Purane').size >= 12);
  // Other scripts keep their own letters.
  assert.deepEqual(lines('తెలుగు రేడియో'), ['తెలుగు', 'రేడియో']);

  // A name made only of "radio" words is the title already: no second copy above it.
  for (const name of ['Radio FM', 'FM Radio', 'Radio', 'Online Radio Live']) {
    assert.equal(coverTextFor(name).kicker, '', `${name} repeats itself`);
  }
  // A frequency-only name has no letters, so its number is the monogram.
  assert.equal(coverTextFor('FM 98').monogram, '98');
  assert.equal(coverTextFor('FM 102.8').monogram, '102');
  // Long Chinese and Japanese names have no spaces: they are cut into even pieces, not clipped.
  const japanese = coverTextFor('日本語ラジオ放送局');
  assert.ok(japanese.lines.length >= 2);
  assert.ok(!japanese.lines.join('').includes('…'));
  assert.equal(coverTextFor('中国之声').lines.length, 1);

  // Whatever the name, the title never runs past the cover's margins.
  const names = [
    'Radio Mirchi Hyderabad 98.3 FM',
    'BBC World Service',
    'SomaFM Groove Salad',
    'Rádio Transamérica Pop',
    'Radio Paradise (Main Mix) - Lossless 320k',
    'Vividh Bharati 102.8 FM Hyderabad',
    'WWWWWWWWWWWWWWWWWWWW',
    'A',
    '日本語ラジオ放送局',
    'Hits 2024',
  ];
  for (const name of names) {
    const text = coverTextFor(name);
    for (const line of text.lines) {
      assert.ok(
        textWidth(line, text.size) <= TEXT_WIDTH + 0.5,
        `${name}: "${line}" is ${textWidth(line, text.size)} wide`,
      );
    }
    assert.ok(text.size >= 10.4 && text.size <= 32.1, `${name}: size ${text.size}`);
    const small = text.kicker === '' ? 0 : textWidth(text.kicker, text.kickerSize, 1.1);
    assert.ok(small <= TEXT_WIDTH + 0.5, `${name}: kicker ${small} wide`);
  }
});

test('a station always gets the same cover, in any case, and different stations differ', () => {
  const art = stationArt();
  const a = art.coverSpecFor('Radio Mirchi Hyderabad 98.3 FM');
  const b = art.coverSpecFor('  radio MIRCHI   hyderabad 98.3 fm ');
  assert.equal(a.paletteIndex, b.paletteIndex);
  assert.equal(a.motif, b.motif);
  assert.equal(JSON.stringify(a.layers), JSON.stringify(b.layers));

  // The owner's Home rows were full of look-alikes: a row of twelve must read as twelve.
  const row = [
    'Radio Mirchi Hyderabad 98.3 FM',
    'Red FM 93.5 Hyderabad',
    'Radio City 91.1 Hyderabad',
    'Teluguone Radio',
    'Telugu NRI Radio',
    'Melody Radio Telugu',
    'Classic Radio Hindi',
    'Malhans Hindi',
    'Hindi Gold Radio',
    'Bollywood Gaane Purane',
    'BIG 92.7 FM',
    'Cool fahrenheit',
  ];
  const looks = new Set(
    row.map((n) => `${art.coverSpecFor(n).paletteIndex}/${art.coverSpecFor(n).motif}`),
  );
  assert.ok(looks.size >= 10, `only ${looks.size} different looks in a row of 12`);
  const titles = new Set(row.map((n) => art.coverTextFor(n).lines.join(' ')));
  assert.ok(titles.size >= 11, `only ${titles.size} different titles in a row of 12`);

  // Across many stations every motif and palette is used, and nearly all looks differ.
  const kinds = new Set();
  const palettes = new Set();
  const pairs = new Set();
  for (let i = 0; i < 300; i += 1) {
    const spec = art.coverSpecFor(`Station number ${i} FM`);
    kinds.add(spec.motif);
    palettes.add(spec.paletteIndex);
    pairs.add(`${spec.paletteIndex}/${spec.motif}`);
  }
  assert.equal(kinds.size, art.MOTIF_KINDS.length);
  assert.equal(palettes.size, load('src/theme/tokens.ts').coverPalettes.length);
  assert.ok(pairs.size >= 150, `300 stations used only ${pairs.size} palette and motif pairs`);
});

test('every cover palette keeps white text readable', () => {
  const { coverPalettes } = load('src/theme/tokens.ts');
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (
      0.2126 * channel((n >> 16) & 255) +
      0.7152 * channel((n >> 8) & 255) +
      0.0722 * channel(n & 255)
    );
  };
  const contrastWithWhite = (hex) => 1.05 / (luminance(hex) + 0.05);
  assert.ok(coverPalettes.length >= 24);
  for (const palette of coverPalettes) {
    assert.ok(contrastWithWhite(palette.from) >= 3, `${palette.from} is too light for white text`);
    assert.ok(contrastWithWhite(palette.to) >= 7, `${palette.to} is too light for white text`);
    for (const colour of Object.values(palette)) assert.match(colour, /^#[0-9A-F]{6}$/);
  }
});

test('cover shapes are well formed, bounded, and the layers have room to move', () => {
  const art = stationArt();
  for (const width of art.CANVAS_WIDTHS) {
    for (let i = 0; i < 60; i += 1) {
      const spec = art.coverSpecFor(`Layer check ${i}`, width);
      let size = 0;
      for (const layer of [spec.glow, ...spec.layers]) {
        for (const shape of layer.shapes) {
          assert.doesNotMatch(shape.d, /NaN|Infinity|undefined/, `${spec.motif} ${width}`);
          assert.ok(shape.opacity > 0 && shape.opacity <= 1);
          size += shape.d.length;
        }
        // Whatever moves must still cover the whole cover while it moves.
        const [x, y, w, h] = art.layerFrame(layer.motion, spec.width, spec.height);
        if (layer.motion.type === 'spin') {
          const reach = Math.max(
            Math.hypot(layer.motion.cx, layer.motion.cy),
            Math.hypot(spec.width - layer.motion.cx, layer.motion.cy),
            Math.hypot(layer.motion.cx, spec.height - layer.motion.cy),
            Math.hypot(spec.width - layer.motion.cx, spec.height - layer.motion.cy),
          );
          assert.ok(
            w / 2 >= reach && h / 2 >= reach,
            `${spec.motif}: a turning layer leaves a corner bare`,
          );
        } else if (layer.motion.type !== 'rise') {
          assert.ok(x <= 0 && y <= 0 && x + w >= spec.width && y + h >= spec.height);
        }
        if (layer.motion.type === 'slide') {
          assert.equal(w, 3 * spec.width, 'a sliding layer is three canvases wide');
        }
      }
      assert.ok(size < 6000 * (width / 100), `${spec.motif} at ${width} is ${size} characters`);
    }
  }
  assert.equal(art.canvasWidthFor(1), 100);
  assert.equal(art.canvasWidthFor(2.1), 200);
  assert.equal(art.canvasWidthFor(0.46), 50);
  assert.equal(art.canvasWidthFor(5), 400);
});

test('a sliding signal line repeats exactly every canvas width, so its loop has no jump', () => {
  const art = stationArt();
  let checked = 0;
  for (let i = 0; i < 400 && checked < 8; i += 1) {
    const spec = art.coverSpecFor(`Signal search ${i}`, 100);
    if (spec.motif !== 'signal') continue;
    const points = spec.layers[0].shapes[1].d
      .slice(1)
      .split('L')
      .map((pair) => pair.split(' ').map(Number));
    const byX = new Map(points.map(([x, y]) => [x, y]));
    for (const [x, y] of points) {
      if (x + 100 <= 200) assert.ok(Math.abs(byX.get(x + 100) - y) < 0.11, `x=${x}`);
    }
    checked += 1;
  }
  assert.ok(checked >= 4);
});

test('the title lockup stays inside the cover and the needle shows the frequency', () => {
  const art = stationArt();
  const spec = art.coverSpecFor('Radio City 91.1 FM');
  const lockup = art.lockupFor(spec.text);
  assert.ok(lockup.kicker.y < lockup.lines[0].y);
  for (const line of lockup.lines) assert.ok(line.y <= 80 && line.y >= 24);
  // "FM" follows the number on the same line, so number + gap + "FM" must fit the margins.
  const used =
    8 +
    art.textWidth(lockup.lines[0].text, lockup.lines[0].size) +
    lockup.suffix.gap +
    art.textWidth(lockup.suffix.text, lockup.suffix.size);
  assert.ok(used <= 92.5, `the frequency line runs to ${used}`);
  assert.equal(lockup.suffix.text, 'FM');
  assert.ok(lockup.suffix.gap > 0 && lockup.suffix.size < lockup.lines[0].size);
  assert.equal(art.lockupFor(art.coverTextFor('Telugu NRI Radio')).suffix, null);
  // 91.1 MHz sits (91.1 - 87.5) / 20.5 of the way along the strip.
  const expected = 8 + 84 * ((91.1 - 87.5) / (108 - 87.5));
  assert.ok(Math.abs(spec.needleX - expected) < 0.1);
  assert.ok(spec.watermark === null, 'a square cover has no watermark');
  const banner = art.coverSpecFor('Radio City 91.1 FM', 200);
  assert.equal(banner.watermark.text, '91.1');
  assert.equal(art.coverSpecFor('Telugu NRI Radio', 200).watermark.text, 'TN');
});

test('playing while offline fails at once with an offline error and opens no stream', async () => {
  const h = audioHarness();
  h.net.online = false;
  const a = station('A');
  await h.controls.playStation(a, [a]);
  const state = h.store.getState();
  assert.equal(state.playbackState, 'error');
  assert.equal(state.errorKind, 'offline');
  assert.equal(h.playlists.length, 0);
  assert.equal(h.history.length, 0);
  h.net.online = true;
  await h.controls.retry();
  assert.equal(h.playlists.length, 1);
  assert.equal(h.store.getState().errorKind, null);
  h.controls.stop();
});

// --- Text size (stored as appSize) -----------------------------------------------------

test('text size scales every font size and nothing else, and default changes nothing', () => {
  const tokens = load('src/theme/tokens.ts');
  const { typography, scaleTypography, scaleStyleFonts, scaleSize, APP_TEXT_SCALE } = tokens;
  assert.equal(scaleTypography(typography, 1), typography);
  const large = scaleTypography(typography, APP_TEXT_SCALE.xlarge);
  assert.equal(large.size.md, Math.round(16 * 1.3));
  assert.equal(large.body.small.size, Math.round(12 * 1.3));
  assert.equal(large.heading.large.weight, typography.heading.large.weight);
  assert.equal(scaleSize(136, APP_TEXT_SCALE.small), Math.round(136 * 0.9));
  const styles = scaleStyleFonts({ a: { fontSize: 10, lineHeight: 20, width: 50 } }, 1.5);
  assert.deepEqual({ ...styles.a }, { fontSize: 15, lineHeight: 30, width: 50 });
});

test('station cards grow with text size, but about half as much as the text', () => {
  const { APP_SIZES, APP_TEXT_SCALE, APP_CARD_SCALE } = load('src/theme/tokens.ts');
  assert.equal(APP_CARD_SCALE.default, 1);
  for (const size of APP_SIZES) {
    const text = APP_TEXT_SCALE[size] - 1;
    const card = APP_CARD_SCALE[size] - 1;
    assert.equal(Math.sign(card), Math.sign(text), size);
    assert.ok(Math.abs(card) <= Math.abs(text), size);
  }
  assert.ok(APP_CARD_SCALE.xlarge <= 1.15);
  // Steps run smallest to largest, Mini first.
  assert.deepEqual(Array.from(APP_SIZES), ['mini', 'small', 'default', 'large', 'xlarge']);
});

test('tab bar, mini player and buttons shrink at Mini and grow at X-Large with the text', () => {
  const { APP_SIZES, APP_TEXT_SCALE, APP_CONTROL_SCALE } = load('src/theme/tokens.ts');
  assert.equal(APP_CONTROL_SCALE.default, 1);
  let previous = 0;
  for (const size of APP_SIZES) {
    const control = APP_CONTROL_SCALE[size];
    assert.ok(control > previous, `${size} is bigger than the step before`);
    previous = control;
    assert.equal(Math.sign(control - 1), Math.sign(APP_TEXT_SCALE[size] - 1), size);
    // Controls change less than the text, so a finger target never gets tiny.
    assert.ok(Math.abs(control - 1) <= Math.abs(APP_TEXT_SCALE[size] - 1), size);
  }
  assert.ok(APP_CONTROL_SCALE.mini < 1);
  // A 44 pt button stays at least 36 pt even at Mini.
  assert.ok(44 * APP_CONTROL_SCALE.mini >= 36);
});

test("the phone's font size and Tunofy's text size together stop at 2x", () => {
  const { textScaleFor, MAX_COMBINED_TEXT_SCALE } = load('src/theme/tokens.ts');
  assert.equal(MAX_COMBINED_TEXT_SCALE, 2);
  // Normal phone font: every step applies as chosen.
  assert.equal(textScaleFor('xlarge', 1), 1.3);
  assert.equal(textScaleFor('small', 1), 0.9);
  assert.equal(textScaleFor('mini', 1), 0.8);
  assert.equal(textScaleFor('mini', 2.5), 0.8);
  // Phone already large: X-Large is trimmed so the product is 2.
  assert.equal(textScaleFor('xlarge', 1.6), 1.25);
  assert.equal(1.6 * textScaleFor('xlarge', 1.6), 2);
  // Phone at or past 2x: Tunofy adds nothing, but never shrinks below default.
  assert.equal(textScaleFor('xlarge', 2), 1);
  assert.equal(textScaleFor('large', 3), 1);
  // Smaller-than-default always applies; unknown phone value counts as normal.
  assert.equal(textScaleFor('small', 2.5), 0.9);
  assert.equal(textScaleFor('large', 0), 1.15);
});

test('search tile labels shrink a long word to fit instead of breaking it', () => {
  const { fitFontSize } = load('src/utils/textFit.ts');
  // Plenty of room: the preferred size.
  assert.equal(fitFontSize('Pop', 120, 22, 13), 22);
  // "Languages" (9 letters) in 98 points cannot stay at 22.
  const size = fitFontSize('Languages', 98, 22, 13);
  assert.ok(size < 22 && size >= 13, String(size));
  assert.ok(9 * 0.64 * size <= 98);
  // Several words: only the longest has to fit on one line.
  assert.equal(fitFontSize('Hip Hop', 98, 22, 13), 22);
  // Never below the minimum; unknown width keeps the preferred size.
  assert.equal(fitFontSize('Supercalifragilistic', 60, 22, 13), 13);
  assert.equal(fitFontSize('Languages', 0, 22, 13), 22);
});

// --- Website (installable on iPhone, owner 2026-12-17) ----------------------------------

const mixedDirectory = (params, raw) => [
  raw('https-only', { url: 'https://a.example/live', url_resolved: 'https://a.example/live' }),
  raw('http-only', { url: 'http://b.example/live', url_resolved: 'http://b.example/live' }),
  raw('upgradable', { url: 'https://c.example/live', url_resolved: 'http://c.example/live' }),
];

test('the website asks for HTTPS streams and drops any station it cannot play', async () => {
  const h = regionHarness(mixedDirectory, { web: true });
  const page = await h.radio.findStationPage({ countryCode: 'IN' });
  assert.equal(h.requests.at(-1).is_https, 'true');
  const byId = Object.fromEntries(page.stations.map((s) => [s.id, s.streamUrl]));
  assert.equal('http-only' in byId, false);
  assert.equal(byId['https-only'], 'https://a.example/live');
  assert.equal(byId.upgradable, 'https://c.example/live');
  // The hand-added station streams over HTTPS, so it stays (after the directory's stations).
  assert.equal(page.stations.at(-1).id, 'tunofy-radio-mirchi-hyderabad-983');
  // A browser cannot name itself; only the safelisted Accept header is sent.
  assert.equal('User-Agent' in h.headers.at(-1), false);
});

test('the phone app keeps http streams and names itself to the directory', async () => {
  const h = regionHarness(mixedDirectory);
  const page = await h.radio.findStationPage({ countryCode: 'IN' });
  assert.equal(h.requests.at(-1).is_https, undefined);
  const byId = Object.fromEntries(page.stations.map((s) => [s.id, s.streamUrl]));
  assert.equal(byId['http-only'], 'http://b.example/live');
  assert.match(h.headers.at(-1)['User-Agent'], /^Tunofy\//);
});

test('the website player holds one station; lock-screen next/previous switch stations', async () => {
  const h = audioHarness(undefined, undefined, { web: true });
  const [a, b, c] = ['A', 'B', 'C'].map(station);
  await h.controls.playStation(a, [a, b, c]);
  assert.deepEqual(
    h.playlists.at(-1).sources.map((s) => s.uri),
    ['https://example.invalid/A'],
  );
  h.playlists.at(-1).healthy();
  // Playing the same station again does not reconnect it.
  await h.controls.playStation(a, [a, b, c]);
  assert.equal(h.playlists.length, 1);

  h.mediaActions.get('nexttrack')();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.store.getState().currentStation.id, 'B');
  assert.deepEqual(
    h.playlists.at(-1).sources.map((s) => s.uri),
    ['https://example.invalid/B'],
  );
  h.mediaActions.get('previoustrack')();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.store.getState().currentStation.id, 'A');
  h.controls.stop();
});

test('the website reports no internet at once from the browser', async () => {
  const h = audioHarness(undefined, undefined, { web: true });
  h.net.online = false;
  await h.controls.playStation(station('A'));
  assert.equal(h.playlists.length, 0);
  assert.equal(h.store.getState().playbackState, 'error');
});

test('the website asks the browser to keep saved data, once it is not already kept', async () => {
  const calls = [];
  const storage = {
    persisted: async () => (calls.push('persisted'), false),
    persist: async () => (calls.push('persist'), true),
  };
  const web = load('src/services/platform.web.ts', {}, { navigator: { storage } });
  web.keepSavedDataOnDevice();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, ['persisted', 'persist']);
  // The phone app's storage is permanent; nothing to ask.
  assert.doesNotThrow(() => nativePlatform().keepSavedDataOnDevice());
});

test('the install hint shows only in iPhone Safari, never once installed or in the app', () => {
  const offer = (userAgent, { standalone = false, platform = 'iPhone', touch = 5 } = {}) =>
    load(
      'src/services/platform.web.ts',
      {},
      {
        navigator: { userAgent, standalone, platform, maxTouchPoints: touch },
        window: { matchMedia: () => ({ matches: standalone }) },
      },
    ).shouldOfferInstall();
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1';
  assert.equal(offer(iphone), true);
  assert.equal(offer(iphone, { standalone: true }), false);
  assert.equal(offer('Mozilla/5.0 (Linux; Android 15) Chrome/131', { platform: 'Linux' }), false);
  assert.equal(offer('Mozilla/5.0 (Macintosh) Safari', { platform: 'MacIntel', touch: 5 }), true);
  assert.equal(offer('Mozilla/5.0 (Macintosh) Safari', { platform: 'MacIntel', touch: 0 }), false);
  assert.equal(nativePlatform().shouldOfferInstall(), false);
});

test('website: a play the browser refuses without a tap shows "Tap to play" at once', async () => {
  const h = audioHarness(undefined, undefined, { web: true });
  await h.controls.playStation(station('a'));
  assert.equal(
    h.store.getState().isBuffering || h.store.getState().playbackState !== 'error',
    true,
  );
  const media = new h.MediaElement();
  media.refuse = true;
  await media.play().catch(() => undefined);
  await new Promise((resolve) => setImmediate(resolve));
  const state = h.store.getState();
  assert.equal(state.playbackState, 'error');
  assert.equal(state.errorKind, 'needs-tap');
  assert.equal(h.playlists[0].destroyed || !h.playlists[0].playing, true);
  // The Play button is a tap, so the retry is allowed to start the sound.
  await h.controls.retry();
  assert.equal(h.store.getState().errorKind, null);
});

test('the region row fails loudly when every directory request fails', async () => {
  const h = regionHarness(() => {
    throw new Error('directory unavailable');
  });
  const regions = load('src/constants/regions.ts');
  await assert.rejects(h.radio.findRegionStations(regions.HYDERABAD_REGION, 24), /directory/);
});

test('demo stations come only from the private setting, and join search, Hindi and Hyderabad', async () => {
  // No setting (the public code and any public build): no demo stations.
  assert.equal(loadCurated().CURATED_STATIONS.length, 1);
  const { parseDemoStations } = load(
    'src/constants/demoStations.ts',
    { '../utils/stationInput': loadStationInput() },
    { process: { env: {} } },
  );
  assert.deepEqual(Array.from(parseDemoStations('not json')), []);
  assert.deepEqual(Array.from(parseDemoStations('{"name":"x"}')), []);
  // Entries without a name, a stream address or a language are skipped.
  assert.equal(
    parseDemoStations('[{"name":"A","streamUrl":"ftp://x","language":"Hindi"}]').length,
    0,
  );

  const env = {
    EXPO_PUBLIC_DEMO_STATIONS: JSON.stringify([
      {
        name: 'City Demo 91.1 Hyderabad',
        streamUrl: 'https://demo.invalid/city',
        language: 'Telugu',
        city: 'Hyderabad',
        frequency: '91.1',
      },
      { name: 'Hindi Demo', streamUrl: 'https://demo.invalid/hindi', language: 'Hindi' },
      { name: 'Hindi Demo', streamUrl: 'https://demo.invalid/again', language: 'Hindi' },
    ]),
  };
  const ids = loadCurated(env).CURATED_STATIONS.map(({ station }) => station.id);
  assert.deepEqual(Array.from(ids.slice(1)), [
    'tunofy-demo-city-demo-91-1-hyderabad',
    'tunofy-demo-hindi-demo',
  ]);

  const h = regionHarness(hyderabadDirectory, { env });
  const region = await h.radio.findStationPage({ region: 'hyderabad' });
  const regionIds = region.stations.map((s) => s.id);
  assert.equal(regionIds.includes('tunofy-demo-city-demo-91-1-hyderabad'), true);
  assert.equal(regionIds.includes('tunofy-demo-hindi-demo'), false);
  const hindi = await h.radio.findStationPage({ language: 'Hindi' });
  assert.equal(
    hindi.stations.some((s) => s.id === 'tunofy-demo-hindi-demo'),
    true,
  );
  const byNumber = await h.radio.findStationPage({ name: '91.1' });
  assert.equal(byNumber.stations[0].id, 'tunofy-demo-city-demo-91-1-hyderabad');
  // Never labelled HD: the bitrate is unknown.
  assert.equal(byNumber.stations[0].bitrate, 0);
});

// ---- Admin stations (owner, 2026-12-18) ----

function stationsServer(adminKey = 'open-sesame') {
  const api = load('netlify/stationsApi.ts', {}, { Response });
  let saved = [];
  let n = 0;
  const options = {
    store: { read: async () => saved, write: async (next) => void (saved = next) },
    adminKey,
    sameSecret: (a, b) => a === b,
    now: () => new Date('2026-12-18T10:00:00Z'),
    randomId: () => `r${++n}`,
  };
  const send = async (method, body, key = adminKey) => {
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = `Bearer ${key}`;
    const response = await api.handleStationsRequest(
      new Request('https://tunofy.example/api/stations', {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      options,
    );
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  return { send, saved: () => saved, api };
}

const ADMIN_STATION = {
  name: 'Radio Test 91.1',
  streamUrl: 'https://stream.example/test',
  language: 'Telugu',
  city: 'Hyderabad',
  frequency: '91.1',
};

test('stations server: anyone reads, only the right password changes the list', async () => {
  const server = stationsServer();
  assert.deepEqual((await server.send('GET')).body, { stations: [] });
  assert.equal((await server.send('POST', { action: 'verify' }, 'wrong')).status, 401);
  assert.equal((await server.send('POST', { action: 'verify' }, '')).status, 401);
  assert.equal((await server.send('POST', { action: 'verify' })).status, 204);
  assert.equal((await server.send('PUT', {})).status, 405);
  // A wrong password changes nothing.
  assert.equal(
    (await server.send('POST', { action: 'add', station: ADMIN_STATION }, 'x')).status,
    401,
  );
  assert.equal(server.saved().length, 0);

  const added = await server.send('POST', { action: 'add', station: ADMIN_STATION });
  assert.equal(added.status, 200);
  const [stored] = added.body.stations;
  assert.equal(stored.id, 'tunofy-admin-radio-test-91-1-r1');
  assert.equal(stored.city, 'hyderabad');
  assert.equal(stored.addedAt, '2026-12-18T10:00:00.000Z');
  // The same stream twice, or a station without a proper address, is refused.
  assert.equal((await server.send('POST', { action: 'add', station: ADMIN_STATION })).status, 409);
  const bad = await server.send('POST', {
    action: 'add',
    station: { ...ADMIN_STATION, streamUrl: 'javascript:alert(1)' },
  });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /stream address/);

  const imported = await server.send('POST', {
    action: 'import',
    stations: [
      { name: 'Hindi One', streamUrl: 'https://stream.example/h1', language: 'Hindi' },
      { name: 'No Language', streamUrl: 'https://stream.example/h2' },
      ADMIN_STATION,
    ],
  });
  assert.equal(imported.body.added, 1);
  assert.equal(imported.body.skipped.length, 2);
  assert.equal(server.saved().length, 2);

  assert.equal((await server.send('POST', { action: 'remove', id: 'nope' })).status, 404);
  const removed = await server.send('POST', { action: 'remove', id: stored.id });
  assert.deepEqual(
    removed.body.stations.map((s) => s.name),
    ['Hindi One'],
  );
});

test('stations server: without the password setting, Admin says it is not set up', async () => {
  const server = stationsServer(null);
  const answer = await server.send('POST', { action: 'verify' }, 'anything');
  assert.equal(answer.status, 503);
  assert.match(answer.body.error, /TUNOFY_ADMIN_KEY/);
  assert.equal((await server.send('GET')).status, 200);
});

function adminClient(serverList, { status = 200, html = false } = {}) {
  const calls = [];
  const service = load(
    'src/services/managedStations.ts',
    { '../utils/stationInput': loadStationInput(), './platform': nativePlatform() },
    {
      fetch: async (url, init = {}) => {
        calls.push({ url, init });
        return {
          ok: status >= 200 && status < 300,
          status,
          json: async () => {
            if (html) throw new SyntaxError('Unexpected token <');
            return status === 401 ? { error: 'Wrong admin password.' } : { stations: serverList };
          },
        };
      },
    },
  );
  return { service, calls };
}

test('Admin stations join search, language rows and the Hyderabad row, and play by id', async () => {
  const list = [
    {
      ...ADMIN_STATION,
      id: 'tunofy-admin-radio-test-r1',
      addedAt: '2026-12-18T10:00:00Z',
      city: 'hyderabad',
    },
    {
      id: 'tunofy-admin-hindi-one-r2',
      name: 'Hindi One',
      streamUrl: 'https://stream.example/h1',
      language: 'Hindi',
      addedAt: '2026-12-18T10:00:00Z',
    },
  ];
  const { service, calls } = adminClient(list);
  const h = regionHarness(hyderabadDirectory, { managed: service });
  await service.loadManagedStations();
  assert.equal(calls[0].url, 'https://tunofy.netlify.app/api/stations');

  const region = await h.radio.findStationPage({ region: 'hyderabad' });
  assert.equal(
    region.stations.some((s) => s.id === 'tunofy-admin-radio-test-r1'),
    true,
  );
  assert.equal(
    region.stations.some((s) => s.id === 'tunofy-admin-hindi-one-r2'),
    false,
  );
  const hindi = await h.radio.findStationPage({ language: 'Hindi' });
  assert.equal(
    hindi.stations.some((s) => s.id === 'tunofy-admin-hindi-one-r2'),
    true,
  );
  const byNumber = await h.radio.findStationPage({ name: '91.1' });
  assert.equal(byNumber.stations[0].id, 'tunofy-admin-radio-test-r1');
  // A shared link or a favourite to an Admin station still opens it.
  assert.equal((await h.radio.getStation('tunofy-admin-hindi-one-r2')).name, 'Hindi One');
  // Hand-added stations are not reported to the directory as plays.
  const before = h.requests.length;
  h.radio.reportStationClick('tunofy-admin-hindi-one-r2');
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(h.requests.length, before);
});

// Hand-added stations follow the directory's on Home and in lists (owner, 2026-12-18).
const SAMPLE_WORDS = [
  'Zephyr',
  'Quasar',
  'Nimbus',
  'Orchid',
  'Pebble',
  'Ripple',
  'Saffron',
  'Tundra',
  'Velvet',
  'Willow',
];
const hindiList = SAMPLE_WORDS.map((word, i) => ({
  id: `tunofy-admin-${word.toLowerCase()}-r${i}`,
  name: `${word} Hindi Radio`,
  streamUrl: `https://stream.example/${word.toLowerCase()}`,
  language: 'Hindi',
  addedAt: '2026-12-18T10:00:00Z',
}));
const popularHindi = (params, raw) =>
  Array.from({ length: Number(params.limit) }, (_, i) =>
    raw(`dir-${i}`, { language: 'hindi', votes: 100 - i }),
  );
const isAdmin = (s) => s.id.startsWith('tunofy-admin-');

test("Home rows and lists: the directory leads, the owner's stations follow, a typed name leads", async () => {
  const { service } = adminClient(hindiList);
  const h = regionHarness(popularHindi, { managed: service });
  await service.loadManagedStations();

  // A row: the directory's 5 first, then at most 5 of the 10 hand-added stations.
  const row = Array.from(await h.radio.findStations({ language: 'Hindi', limit: 5 }), (s) => s.id);
  assert.deepEqual(row.slice(0, 5), ['dir-0', 'dir-1', 'dir-2', 'dir-3', 'dir-4']);
  assert.equal(row.length, 10);
  assert.equal(
    row.slice(5).every((id) => id.startsWith('tunofy-admin-')),
    true,
  );

  // "View all": the first page is the directory's stations, then every hand-added one.
  const page = await h.radio.findStationPage({ language: 'Hindi', limit: 5 });
  assert.deepEqual(
    Array.from(page.stations.slice(0, 5), (s) => s.id),
    ['dir-0', 'dir-1', 'dir-2', 'dir-3', 'dir-4'],
  );
  assert.equal(page.stations.length, 15);
  assert.equal(page.stations.slice(5).every(isAdmin), true);
  assert.equal(page.hasMore, true);
  // Later pages are the directory's only: the hand-added stations are listed once.
  const next = await h.radio.findStationPage({
    language: 'Hindi',
    limit: 5,
    offset: page.nextOffset,
  });
  assert.equal(next.stations.some(isAdmin), false);

  // A station name the listener typed still leads: they asked for that station.
  const typed = await h.radio.findStations({ name: 'Quasar Hindi Radio', limit: 5 });
  assert.equal(typed[0].id, 'tunofy-admin-quasar-r1');
  const typedPage = await h.radio.findStationPage({ name: 'Quasar Hindi Radio', limit: 5 });
  assert.equal(typedPage.stations[0].id, 'tunofy-admin-quasar-r1');
});

test('the Hyderabad row: the directory first, then up to a row of hand-added stations', async () => {
  const local = SAMPLE_WORDS.slice(0, 4).map((word, i) => ({
    id: `tunofy-admin-${word.toLowerCase()}-h${i}`,
    name: `${word} FM Hyderabad`,
    streamUrl: `https://stream.example/h-${word.toLowerCase()}`,
    language: 'Telugu',
    city: 'hyderabad',
    addedAt: '2026-12-18T10:00:00Z',
  }));
  const { service } = adminClient(local);
  const h = regionHarness(hyderabadDirectory, { managed: service });
  await service.loadManagedStations();
  const { HYDERABAD_REGION } = load('src/constants/regions.ts');

  // The directory's three most voted, then three of the five hand-added ones.
  const row = Array.from(await h.radio.findRegionRow(HYDERABAD_REGION, 3), (s) => s.id);
  assert.deepEqual(row.slice(0, 3), ['tori', 'ravist', 'telangana-fm']);
  assert.equal(row.length, 6);
  assert.equal(row[3], 'tunofy-radio-mirchi-hyderabad-983');
  assert.equal(
    row.slice(4).every((id) => id.startsWith('tunofy-admin-')),
    true,
  );
  // "See all" lists all of the directory's stations, then every hand-added one.
  const all = Array.from(await h.radio.findRegionStations(HYDERABAD_REGION), (s) => s.id);
  assert.deepEqual(all.slice(0, 4), ['tori', 'ravist', 'telangana-fm', 'akashvani-hyd']);
  assert.equal(all.length, 9);
});

test('Home shows only trending stations in the carousel and the area row from findRegionRow', () => {
  const source = fs.readFileSync(path.join(root, 'src/screens/home/HomeScreen.tsx'), 'utf8');
  assert.match(source, /\(featured\.data \?\? \[\]\)\.slice\(0, BANNER_SIZE\)/);
  assert.match(source, /findRegionRow\(HYDERABAD_REGION, ROW_SIZE\)/);
});

test('Admin sends the password only to the stations server, and explains failures', async () => {
  const ok = adminClient([]);
  await ok.service.addManagedStation('pw', ADMIN_STATION);
  const sent = ok.calls[0].init;
  assert.equal(sent.method, 'POST');
  assert.equal(sent.headers.Authorization, 'Bearer pw');
  assert.deepEqual(JSON.parse(sent.body), { action: 'add', station: ADMIN_STATION });

  const wrong = adminClient([], { status: 401 });
  await assert.rejects(wrong.service.verifyAdmin('nope'), (error) => {
    assert.equal(error.status, 401);
    assert.match(error.message, /Wrong admin password/);
    return true;
  });
  // A login page in front of the site is not mistaken for an empty list.
  const page = adminClient([], { html: true });
  await assert.rejects(page.service.loadManagedStations(), /did not answer with a station list/);

  assert.match(ok.service.parseStationList('nope'), /not a valid list/);
  assert.match(ok.service.parseStationList('{}'), /starts with \[/);
  assert.equal(ok.service.parseStationList('[{"name":"a"}]').length, 1);
});

test('a wrong password locks Admin again; the password is never saved on the device', async () => {
  let reply = async () => [];
  const fake = {
    loadManagedStations: async () => [],
    verifyAdmin: async () => {},
    addManagedStation: (...args) => reply(...args),
    importManagedStations: async () => ({ stations: [], added: 0, skipped: [] }),
    removeManagedStation: async () => [],
  };
  const { useManagedStationsStore: store } = load('src/store/useManagedStationsStore.ts', {
    '../services/managedStations': fake,
  });
  assert.equal(store.persist, undefined);
  await store.getState().unlock('pw');
  assert.equal(store.getState().adminPassword, 'pw');
  const version = store.getState().version;
  await store.getState().add(ADMIN_STATION);
  assert.equal(store.getState().version, version + 1);
  reply = async () => {
    throw Object.assign(new Error('Wrong admin password.'), { status: 401 });
  };
  await assert.rejects(store.getState().add(ADMIN_STATION), /Wrong admin password/);
  assert.equal(store.getState().adminPassword, null);
});

test('genres drop the hashtag some stations put on their tags', async () => {
  const h = radioHarness({ tags: '#freefm,#music' });
  const page = await h.radio.findStationPage({ limit: 30 });
  assert.equal(page.stations[0].genre, 'Freefm');
  assert.deepEqual([...page.stations[0].tags], ['freefm', 'music']);
});

test('website notification: a browser that refuses "live" gets no position at all', () => {
  const web = webPlatform({ online: true, refusesLive: true });
  web.module.bindExternalControls({ play() {}, pause() {}, stop() {}, skip() {} });
  web.mediaSession.setPositionState({ duration: 134217, position: 10, playbackRate: 1 });
  assert.ok(web.positions.length > 0);
  assert.ok(web.positions.every((args) => args.length === 0));
});

test("website: the browser's own scrub and seek buttons cannot move a live station", async () => {
  const web = webPlatform();
  web.module.bindExternalControls({ play() {}, pause() {}, stop() {}, skip() {} });
  const media = new web.HTMLMediaElement();
  await media.play();
  media.time = 42;
  media.emit('timeupdate');
  // The notification's scrub bar jumps 18 hours ahead, as in the owner's screenshot.
  media.currentTime = 64778;
  assert.equal(media.currentTime, 42);
  // Its rewind button goes 10 seconds back into the buffer.
  media.currentTime = 32;
  assert.equal(media.currentTime, 42);
  // Ordinary playback carries on.
  media.time = 43;
  media.emit('timeupdate');
  assert.equal(media.currentTime, 43);
});

test('website notification: no seek bar, and play, pause and stop go through the app', async () => {
  const h = audioHarness(undefined, undefined, { web: true });
  const a = station('A');
  await h.controls.playStation(a);
  h.playlists.at(-1).healthy();
  for (const seek of ['seekto', 'seekforward', 'seekbackward']) {
    assert.equal(h.mediaActions.get(seek), null);
  }
  // Whatever length the stream claims, the browser is told the station is live.
  h.platform.mediaSession.setPositionState({ duration: 134217, position: 64778, playbackRate: 1 });
  assert.ok(h.platform.positions.length > 0);
  for (const args of h.platform.positions) {
    assert.equal(args[0].duration, Infinity);
    assert.equal(args[0].position, 0);
  }

  // Pause from the notification keeps the paused player, so the notification stays.
  h.mediaActions.get('pause')();
  assert.equal(h.store.getState().playbackState, 'paused');
  assert.equal(h.playlists.at(-1).destroyed, false);
  assert.equal(h.playlists.at(-1).playing, false);

  // Play reconnects to the live stream with a fresh player.
  h.mediaActions.get('play')();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.playlists.length, 2);
  assert.equal(h.playlists[0].destroyed, true);
  h.playlists.at(-1).healthy();
  assert.equal(h.store.getState().playbackState, 'playing');

  h.mediaActions.get('stop')();
  assert.equal(h.store.getState().currentStation, null);
  assert.equal(h.playlists.at(-1).destroyed, true);
});

test('phone: Play on the lock screen after a pause reconnects through the app', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  const player = h.playlists[0];
  player.healthy();
  await h.controls.togglePlayPause();
  assert.equal(h.store.getState().playbackState, 'paused');

  // A late "playing" event from just before the pause is not a Play press.
  player.playing = false;
  player.emit('playlistStatusUpdate', { playing: true, isBuffering: false, isLoaded: true });
  assert.equal(h.store.getState().playbackState, 'paused');

  // Minutes later, the notification's Play starts the held player by itself.
  h.clock.now += 5 * 60 * 1000;
  const skipsBefore = player.skips ?? 0;
  player.healthy();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(player.skips, skipsBefore + 1);
  assert.equal(h.playlists.length, 1);
  player.healthy();
  assert.equal(h.store.getState().playbackState, 'playing');
  h.controls.stop();
});

test('phone: Play after a pause while offline says so and keeps the station', async () => {
  const h = audioHarness();
  await h.controls.playStation(station('A'));
  h.playlists[0].healthy();
  await h.controls.togglePlayPause();
  h.net.online = false;
  await h.controls.togglePlayPause();
  assert.equal(h.store.getState().playbackState, 'error');
  assert.equal(h.store.getState().errorKind, 'offline');
  assert.equal(h.playlists[0].playing, false);
  h.net.online = true;
  await h.controls.retry();
  assert.equal(h.playlists.length, 1);
  assert.equal(h.playlists[0].playing, true);
  h.controls.stop();
});

test('layout: phones keep the bottom bar, tablets get 3 columns, wide windows a side rail', () => {
  const layout = load('src/hooks/useLayout.ts', {
    'react-native': { useWindowDimensions: () => ({ width: 0, height: 0 }) },
    '../constants/layout': load('src/constants/layout.ts', {
      '../theme/tokens': { spacing: { md: 16, sm: 8 } },
    }),
  });
  const cases = [
    [375, 'phone', 2],
    [599, 'phone', 2],
    [768, 'tablet', 3],
    [899, 'tablet', 3],
    [1024, 'wide', 4],
    [1440, 'wide', 4],
  ];
  for (const [width, size, columns] of cases) {
    assert.equal(layout.layoutSizeFor(width), size);
    assert.equal(layout.gridColumnsFor(size), columns);
  }
});

test('the landing page shows in a browser tab, never in the installed or phone app', () => {
  const landing = (standalone) =>
    load(
      'src/services/platform.web.ts',
      {},
      {
        navigator: { userAgent: 'Mozilla/5.0', standalone },
        window: { matchMedia: () => ({ matches: standalone }) },
      },
    ).shouldShowLanding();
  assert.equal(landing(false), true);
  assert.equal(landing(true), false);
  assert.equal(nativePlatform().shouldShowLanding(), false);
});

// ---- Admin: lists to choose from, and the instructions for an AI helper (owner, 2026-12-18) ----

const loadAdminOptions = () =>
  load('src/constants/adminOptions.ts', { './catalog': load('src/constants/catalog.ts') });

test('Admin copy: clipboard on the website, share sheet in the app, honest when it cannot', async () => {
  const written = [];
  const web = (clipboard) => webPlatform({ online: true }, clipboard).module;
  assert.equal(
    await web({ writeText: async (text) => void written.push(text) }).copyText('hello'),
    'copied',
  );
  assert.deepEqual(written, ['hello']);
  assert.equal(
    await web({
      writeText: async () => {
        throw new Error('blocked');
      },
    }).copyText('hello'),
    'failed',
  );
  assert.equal(await web(undefined).copyText('hello'), 'failed');

  const shared = [];
  assert.equal(await nativePlatform({ online: true }, shared).copyText('hello'), 'shared');
  assert.equal(shared.length, 1);
  assert.equal(shared[0].message, 'hello');
  assert.equal(await nativePlatform({ online: true, noShare: true }, []).copyText('x'), 'failed');
});

test('Admin lists: language, genre, city and FM frequency choices are clean and complete', () => {
  const options = loadAdminOptions();
  for (const name of ['ADMIN_LANGUAGES', 'ADMIN_GENRES', 'ADMIN_CITIES', 'ADMIN_FREQUENCIES']) {
    const list = options[name];
    assert.ok(list.length > 5, `${name} has choices`);
    assert.equal(
      new Set(list.map((v) => v.toLowerCase())).size,
      list.length,
      `${name}: no repeats`,
    );
    assert.ok(
      list.every((v) => v === v.trim() && v.length <= 40),
      `${name}: tidy values`,
    );
  }
  // Telugu and Hindi are what the owner adds most; Telugu is the form's starting value.
  assert.equal(options.ADMIN_LANGUAGES[0], 'Telugu');
  assert.ok(options.ADMIN_LANGUAGES.includes('Hindi'));
  // The whole FM band, 87.5 to 108.0 in steps of 0.1.
  const band = options.ADMIN_FREQUENCIES;
  assert.equal(band.length, 206);
  assert.equal(band[0], '87.5');
  assert.equal(band[band.length - 1], '108.0');
  assert.ok(band.includes('91.1') && band.includes('93.5') && band.includes('100.0'));
  // The cities the Hyderabad row reads are the ones the picker tells the owner about.
  const regions = load('src/constants/regions.ts');
  assert.deepEqual(
    Object.keys(options.ADMIN_REGION_CITIES).sort(),
    [...regions.HYDERABAD_REGION.cities].sort(),
  );
});

test('Admin AI instructions: the example, the rules and the languages match what the server accepts', () => {
  const { AI_STATION_INSTRUCTIONS: text, ADMIN_LANGUAGES } = loadAdminOptions();
  // The example list in the instructions is valid JSON and every station in it is accepted.
  // "https://..." is the placeholder the reader replaces with a real address.
  const block = text.slice(text.indexOf('\n[\n') + 1, text.indexOf('\n]\n') + 2);
  const example = JSON.parse(block.replaceAll('https://...', 'https://stream.example/live'));
  assert.ok(example.length >= 1);
  const { checkStation } = stationsServer().api;
  for (const item of example) {
    assert.ok('station' in checkStation(item), `${item.name} passes the server's check`);
    assert.ok(ADMIN_LANGUAGES.includes(item.language), 'the example uses a listed language');
  }
  // What a reader of the instructions must be told.
  for (const needle of [
    'ONLY a JSON list',
    '"name", "streamUrl" and "language" are required',
    'Never make up or guess',
    'not a YouTube link',
    'Up to 100 stations',
    ...ADMIN_LANGUAGES,
  ]) {
    assert.ok(text.includes(needle), `instructions mention: ${needle}`);
  }
  // The owner is told where to say what they want, and no stream is hard-coded.
  assert.ok(text.includes('[WRITE HERE'));
  assert.equal(/https?:\/\/[a-z0-9]/i.test(text), false);
  // A pasted reply goes through the same list reader the "Add all" button uses.
  const { parseStationList } = managedService();
  assert.equal(parseStationList(JSON.stringify(example)).length, example.length);
  // AI chats wrap the list in a code fence or add a sentence around it; it is still read.
  const reply = JSON.stringify(example, null, 2);
  assert.equal(parseStationList('```json\n' + reply + '\n```').length, example.length);
  assert.equal(
    parseStationList(`Here you go [as asked]:\n${reply}\nHope this helps.`).length,
    example.length,
  );
  // Nothing readable stays an honest message, and an empty answer is called empty.
  assert.match(parseStationList('Sorry, I cannot browse the web.'), /not a valid list/);
  assert.match(parseStationList('[]'), /empty/);
});
